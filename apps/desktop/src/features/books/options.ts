import type { BookOptionList, ContentPack } from "@dnd/content-schema";
import type { BookFeatureText, BookSubclassEntry } from "./classes";
import { bookSpellId } from "./content";
import { normalize, type PageText } from "./link";
import { linesOf, looksLikeTitle, plain, titleCase, type Line } from "./origins";

/**
 * Listas de opções de classe lidas do livro do jogador (M33): Invocações Místicas, Metamagia,
 * Manobras do Mestre da Batalha e Disciplinas Elementais. Daqui saem só os nomes e os
 * pré-requisitos (fatos de regra); o texto de cada opção fica no banco local, como o resto do
 * livro. Quantas escolher em cada nível vem de `OPTION_LIST_RULES` (content-srd).
 */

export interface BookOptionListEntry {
  data: BookOptionList;
  entityId: string;
  page: number;
  texts: BookFeatureText[];
}

type Kind = BookOptionList["kind"];

interface Section {
  kind: Kind;
  /** Título da seção (a linha seguinte começa a explicação: "As manobras são…", "No 3° nível…"). */
  title: RegExp;
  intro: RegExp;
  /** "inline": "Nome. Texto"; "upper": TÍTULO EM CAIXA ALTA; "title": Título numa linha. */
  format: "inline" | "upper" | "title";
  /** Palavra que toda opção desta lista menciona (separa as opções do que vem depois). */
  mentions?: RegExp;
  name: { pt: string; en: string };
}

const SECTIONS: Record<"2014" | "2024", Section[]> = {
  "2014": [
    {
      kind: "invocations",
      title: /^INVOCAÇÕES MÍSTICAS$/u,
      intro: /^Se uma invocação/u,
      format: "upper",
      name: { pt: "Invocações Místicas", en: "Eldritch Invocations" },
    },
    {
      kind: "metamagic",
      title: /^METAMÁGICA$/u,
      intro: /^No \d+\s*[°º] nível/u,
      format: "upper",
      mentions: /pontos? de feiticaria/,
      name: { pt: "Metamágica", en: "Metamagic" },
    },
    {
      kind: "maneuvers",
      title: /^MANOBRAS$/u,
      intro: /^As manobras/u,
      format: "inline",
      mentions: /superioridade/,
      name: { pt: "Manobras", en: "Maneuvers" },
    },
    {
      kind: "disciplines",
      title: /^DISCIPLINAS ELEMENTAIS$/u,
      intro: /^As disciplinas/u,
      format: "inline",
      mentions: /\bchi\b|sintonia/,
      name: { pt: "Disciplinas Elementais", en: "Elemental Disciplines" },
    },
  ],
  "2024": [
    {
      kind: "invocations",
      title: /^Opções de Invocações Místicas$/u,
      intro: /^As opções/u,
      format: "title",
      name: { pt: "Invocações Místicas", en: "Eldritch Invocations" },
    },
    {
      kind: "metamagic",
      title: /^Opções de Metamagia$/u,
      intro: /^As (seguintes )?opções/u,
      format: "title",
      mentions: /pontos? de feiticaria/,
      name: { pt: "Metamagia", en: "Metamagic" },
    },
    {
      kind: "maneuvers",
      title: /^Opções de Manobras?$/u,
      intro: /^As manobras/u,
      format: "inline",
      mentions: /superioridade/,
      name: { pt: "Manobras", en: "Maneuvers" },
    },
  ],
};

const isUpper = (s: string) =>
  s.length >= 4 && s.length <= 50 && s === s.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(s) && !/\d/.test(s);
const isChapter = (s: string) => /^(\p{Lu}\p{Ll}+)\1$/u.test(s); // "LadinoLadino"
const INLINE = /^([\p{Lu}][^.:]{2,70}?)\.\s+(.*)$/u;
const PREREQ = /^pr[ée]-?requisitos?:\s*(.*)$/iu;

/** "Bruxo Nível 5 ou superior, Pacto da Lâmina" → nível 5 + "Pacto da Lâmina". */
function prerequisite(text: string): { minLevel: number | null; text: string | null } | undefined {
  const t = text.trim();
  if (!t) return undefined;
  const lvl = /(?:n[ií]vel (\d+)|(\d+)\s*[°º]\s*n[ií]vel)/iu.exec(t);
  const rest = t
    .replace(/(?:\p{Lu}\p{Ll}+ )?n[ií]vel \d+( ou superior)?|\d+\s*[°º]\s*n[ií]vel( requerido)?/giu, "")
    .replace(/^[\s,;]+|[\s,;]+$/g, "")
    .replace(/\s{2,}/g, " ");
  return { minLevel: lvl ? Number(lvl[1] ?? lvl[2]) : null, text: rest || null };
}

interface RawOption {
  name: string;
  page: number;
  pre: string;
  lines: string[];
}

function readOptions(all: Line[], start: number, end: number, section: Section): RawOption[] {
  const out: RawOption[] = [];
  let cur: RawOption | null = null;
  // "Sopro do Inverno (17° nível" / "Requerido). Você…": junta a linha quebrada no meio do parêntese.
  const lines: Line[] = [];
  for (const l of all.slice(start, end)) {
    const last = lines.at(-1);
    if (last && /\(\d+\s*[°º]\s*n[ií]vel\s*$/u.test(last.line)) last.line = `${last.line} ${l.line}`;
    else lines.push({ ...l });
  }
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]!;
    // Linha anterior de texto (pulando linhas vazias e créditos de ilustração em caixa alta).
    let p = k - 1;
    while (p >= 0 && (!lines[p]!.line || (section.format === "inline" && isUpper(lines[p]!.line)))) p--;
    const prev = p >= 0 ? lines[p]!.line : "";
    let started: RawOption | null = null;
    if (section.format === "inline" && isUpper(l.line)) continue; // crédito de ilustração
    if (section.format === "inline") {
      // "Onda de Pedras Rolantes (17° nível Requerido)." com o texto só na linha de baixo.
      const m = INLINE.exec(l.line) ?? /^(.+?\(\d+\s*[°º]\s*n[ií]vel[^)]*\))\.\s*$/u.exec(l.line);
      // Opção nova só no começo de parágrafo ("…turno." / "Ataque de Finta. Você…").
      if (m && (!prev || /[.:]$/.test(prev) || k === 0)) {
        // "Cavalgar o Vento (11° nível Requerido)"
        const req = /^(.*?)\s*\((\d+\s*[°º]\s*n[ií]vel[^)]*)\)$/u.exec(m[1]!);
        const name = (req?.[1] ?? m[1]!).trim();
        if (looksLikeTitle(name)) started = { name, page: l.page, pre: req?.[2] ?? "", lines: [l.line] };
      }
    } else if (section.format === "upper") {
      if (isUpper(l.line)) started = { name: titleCase(l.line), page: l.page, pre: "", lines: [l.line] };
    } else if (
      looksLikeTitle(l.line) &&
      !l.line.includes(":") &&
      (!prev || /[.:]$/.test(prev)) &&
      lines[k + 1] &&
      (PREREQ.test(lines[k + 1]!.line) ||
        /^custo:/iu.test(lines[k + 1]!.line) ||
        /^\p{Lu}/u.test(lines[k + 1]!.line))
    ) {
      started = { name: l.line, page: l.page, pre: "", lines: [l.line] };
    }
    if (started) {
      if (cur) out.push(cur);
      cur = started;
      continue;
    }
    if (!cur) continue;
    const pre = PREREQ.exec(l.line);
    if (pre && cur.lines.length <= 2) {
      cur.pre = pre[1]!;
      // O pré-requisito pode continuar na linha de baixo ("…um Truque de" / "Bruxo que Cause Dano").
      while (lines[k + 1] && !/[.]$/.test(cur.pre) && /\s(de|do|da|um|uma|com|que|e)$/u.test(cur.pre))
        cur.pre += ` ${lines[++k]!.line}`;
    }
    cur.lines.push(l.line);
  }
  if (cur) out.push(cur);
  const ordered = alphabetical(out);
  return section.mentions ? cutAtFirstStranger(ordered, section.mentions) : ordered;
}

/**
 * As listas do livro vêm em ordem alfabética: um "título" fora de ordem entre dois vizinhos em ordem
 * é um pedaço de texto ("Correr. Se você…"), e o texto dele volta para a opção anterior.
 */
function alphabetical(list: RawOption[]): RawOption[] {
  const key = (o: RawOption) => plain(o.name);
  const out: RawOption[] = [];
  list.forEach((o, i) => {
    const prev = out.at(-1);
    const next = list[i + 1];
    if (prev && next && key(o) > key(next) && key(prev) <= key(next)) {
      prev.lines.push(...o.lines);
      return;
    }
    out.push(o);
  });
  return out;
}

/**
 * As opções vêm juntas: a primeira que não fala da palavra da lista — ou que é uma característica
 * de classe ("No 4° nível…") — encerra a lista.
 */
function cutAtFirstStranger(list: RawOption[], mentions: RegExp): RawOption[] {
  const i = list.findIndex(
    (o) =>
      !mentions.test(plain(o.lines.join(" "))) ||
      /^(no|a partir do|ao atingir o|quando voce atinge o) \d+\s*[°ºo] nivel/.test(
        plain(o.lines.slice(1, 3).join(" ")),
      ),
  );
  return i < 0 ? list : list.slice(0, i);
}

/** Onde a seção termina: capítulo seguinte, próxima classe/subclasse ou título em caixa alta. */
function sectionEnd(all: Line[], from: number, section: Section, srd: ContentPack): number {
  const classNames = new Set(srd.classes.map((c) => plain(c.name.pt)));
  for (let i = from + 1; i < Math.min(all.length, from + 500); i++) {
    const t = all[i]!.line;
    if (isChapter(t) || /^Subclasses de /u.test(t) || /^Nível \d+: /u.test(t)) return i;
    if (classNames.has(plain(t)) && isUpper(t)) return i;
    if (/^Lista de Magias/u.test(t)) return i;
    // Título em caixa alta depois de um parágrafo; no meio de um parágrafo é crédito de ilustração.
    const prev = all[i - 1]?.line ?? "";
    // (Crédito também pode vir entre duas opções: aí a linha seguinte já é outra opção.)
    const next = all[i + 1]?.line ?? "";
    if (
      section.format === "inline" &&
      isUpper(t) &&
      !INLINE.test(t) &&
      (!prev || /[.:]$/.test(prev)) &&
      !INLINE.test(next)
    )
      return i;
  }
  return Math.min(all.length, from + 500);
}

export function bookOptionLists(
  pages: PageText[],
  edition: "2014" | "2024",
  srd: ContentPack,
  /** Subclasses lidas do mesmo livro: Manobras e Disciplinas pertencem a uma delas. */
  subclasses: BookSubclassEntry[] = [],
): BookOptionListEntry[] {
  const all = linesOf(pages);
  const out: BookOptionListEntry[] = [];
  for (const section of SECTIONS[edition]) {
    const at = all.findIndex(
      (l, i) => section.title.test(l.line) && section.intro.test(all[i + 1]?.line ?? ""),
    );
    if (at < 0) continue;
    const end = sectionEnd(all, at + 1, section, srd);
    const raw = readOptions(all, at + 2, end, section);
    if (raw.length < 2) continue;
    // Manobras e Disciplinas: a subclasse do livro que começa antes da lista (e é da classe certa).
    const classId = {
      invocations: "warlock",
      metamagic: "sorcerer",
      maneuvers: "fighter",
      disciplines: "monk",
    }[section.kind];
    let subclassId: string | null = null;
    if (section.kind === "maneuvers" || section.kind === "disciplines") {
      const owner = subclasses
        .filter((s) => s.data.classId === classId && s.at < at)
        .sort((a, b) => b.at - a.at)[0];
      if (!owner) continue; // sem a subclasse, a lista não tem onde entrar
      subclassId = owner.data.subclass.id;
    }
    const listId = bookSpellId(section.name.pt);
    const options: BookOptionList["options"] = [];
    const texts: BookFeatureText[] = [];
    for (const o of raw) {
      let id = `${listId}-${normalize(o.name)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;
      while (options.some((x) => x.id === id)) id += "-2";
      const pre = prerequisite(o.pre);
      options.push({
        id,
        name: { pt: o.name, en: o.name },
        effects: [],
        mechanics: "pending",
        ...(pre ? { prerequisite: pre } : {}),
        ...(/\brepetivel\b/.test(plain(o.lines.join(" "))) ? { repeatable: true } : {}),
      });
      texts.push({ key: `${classId}/${id}`, page: o.page, text: o.lines.join("\n") });
    }
    out.push({
      entityId: listId,
      page: all[at]!.page,
      texts,
      data: { id: listId, edition, kind: section.kind, classId, subclassId, name: section.name, options },
    });
  }
  return out;
}
