import type { ContentPack } from "@dnd/content-schema";

/**
 * Liga o conteúdo do app (magias, talentos, características de classe) ao trecho do livro do
 * jogador (M26). É tudo "extraído automaticamente": o jogador revisa e valida, e nada disso muda
 * as regras que o app aplica.
 *
 * Como acha: o nome em português aparece sozinho numa linha (o título da entrada) e a linha de
 * baixo tem a cara da entrada (círculo da magia, "Talento de Origem"…). O trecho vai do título
 * até o próximo título conhecido do mesmo tipo, no máximo até a página seguinte.
 */

export type LinkKind = "spell" | "feat" | "feature";

export interface LinkEntity {
  kind: LinkKind;
  /** Chave estável: id da magia/talento; `classe/característica` nas características. */
  key: string;
  name: string;
  /** Características: a classe (para separar nomes repetidos como "Conjuração"). */
  group: string | null;
}

export interface PageText {
  number: number;
  text: string;
}

export interface FoundLink {
  kind: LinkKind;
  key: string;
  page: number;
  text: string;
}

const MAX_CHARS = 8_000;

/** Para comparar nomes: sem acento, minúsculo, espaços simples, sem "Nível 3:" na frente. */
export function normalize(s: string): string {
  return (
    s
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/^n[ií]vel \d+\s*:\s*/u, "")
      // "Crítico Brutal (+1 dado)", "Canalizar Divindade (2/descanso)": o livro usa só o nome.
      .replace(/\s*\([^)]*\)\s*$/u, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** Começo típico das características no LdJ 2014. */
const LEVEL_INTRO = /^(a partir do \d+|no \d+\s*[º°o]? nivel|quando voce alcancar o \d+|ao alcancar o \d+)/;

/** Linha logo abaixo do nome de um talento no LdJ 2024. */
const FEAT_LINE = /^talento (de origem|geral|de estilo de luta|de dadiva epica)/;

/** A linha seguinte ao título confirma que é a entrada, e não uma lista ou o índice. */
const HEADER: Record<LinkKind, (next: string) => boolean> = {
  // 2024: "3º Círculo, Evocação (…)" / "Truque de Invocação (…)"; 2014: "3° nível de evocação" / "Truque de conjuração"
  spell: (n) => /^(\d+\s*[º°o]?\s*(circulo|nivel)\b|truque de )/.test(normalize(n)),
  // 2024: "Talento de Origem" / "Talento Geral (Pré-requisito…)"; 2014: texto corrido (vale a vizinhança)
  feat: (n) =>
    /^(talento (de origem|geral|de estilo de luta|de dadiva epica)|pre-?requisito)/.test(normalize(n)),
  // características: texto corrido logo abaixo do título (vale a região da classe)
  // tabelas de classe ("18° +6 Característica…", "2 +2 …") não são o título da característica
  feature: (n) => n.trim() !== "" && !/^[\d+\-–]/.test(n.trim()),
};

interface Hit {
  page: number;
  line: number;
}

/** Índice: nome normalizado da linha → onde aparece. */
function indexLines(pages: PageText[]) {
  const lines = pages.map((p) => p.text.split("\n"));
  const index = new Map<string, Hit[]>();
  lines.forEach((ls, pi) =>
    ls.forEach((l, li) => {
      const k = normalize(l);
      if (k.length < 3 || k.length > 80) return;
      const list = index.get(k) ?? [];
      list.push({ page: pi, line: li });
      index.set(k, list);
    }),
  );
  return { lines, index };
}

/** Cabeçalho/rodapé corrido do livro ("CAPÍTULO 3 | CLASSES DE PERSONAGEM 137"). */
const RUNNING_HEAD = /^(cap[ií]tulo|ap[eê]ndice)\s+[\w.]+\s*\|/iu;

/**
 * Recorta do título até o próximo título (conhecido do app, ou com a cara de título do mesmo
 * tipo, como um talento que o SRD não traz), no máximo até o fim da página seguinte.
 */
function cut(lines: string[][], hit: Hit, kind: LinkKind, stops: Set<string>): string {
  const out: string[] = [];
  let size = 0;
  const lineAt = (pi: number, li: number) =>
    lines[pi]?.[li] ?? (li >= (lines[pi]?.length ?? 0) ? lines[pi + 1]?.[0] : undefined);
  for (let pi = hit.page; pi <= Math.min(hit.page + 1, lines.length - 1); pi++) {
    const page = lines[pi]!;
    for (let li = pi === hit.page ? hit.line : 0; li < page.length; li++) {
      const l = page[li]!;
      if (RUNNING_HEAD.test(l.trim())) continue;
      const first = pi === hit.page && li === hit.line;
      const nextLine = lineAt(pi, li + 1) ?? "";
      const k = normalize(l);
      const looksLikeTitle = k.length > 2 && k.length < 60;
      const isHeading =
        stops.has(k) ||
        // Título de outra magia ou talento (mesmo que o app não o conheça) também encerra o trecho.
        (looksLikeTitle && (HEADER.spell(nextLine) || FEAT_LINE.test(normalize(nextLine)))) ||
        (kind === "feature" &&
          (/^n[ií]vel \d+\s*:/iu.test(l.trim()) ||
            /^caracteristicas d[eoa]s? /.test(k) ||
            // LdJ 2014: títulos em maiúsculas seguidos de "A partir do 2º nível…", "No 3º nível…"
            (looksLikeTitle &&
              l === l.toUpperCase() &&
              /\p{Lu}{3}/u.test(l) &&
              LEVEL_INTRO.test(normalize(nextLine)))));
      if (!first && isHeading) return out.join("\n").trim();
      out.push(l);
      size += l.length + 1;
      if (size > MAX_CHARS) return out.join("\n").trim();
    }
  }
  return out.join("\n").trim();
}

/** Liga todas as entidades que achar. Entidades não achadas simplesmente ficam sem texto. */
export function findLinks(pages: PageText[], entities: LinkEntity[]): FoundLink[] {
  const { lines, index } = indexLines(pages);
  const headings = (k: LinkKind) =>
    new Set(entities.filter((e) => e.kind === k).map((e) => normalize(e.name)));
  const stopsByKind: Record<LinkKind, Set<string>> = {
    spell: headings("spell"),
    feat: headings("feat"),
    feature: new Set([...headings("feature"), ...headings("feat"), ...headings("spell")]),
  };
  const next = (h: Hit) => lines[h.page]![h.line + 1] ?? lines[h.page + 1]?.[0] ?? "";
  const hitsOf = (e: LinkEntity) => index.get(normalize(e.name)) ?? [];

  // Vizinhança: uma entrada de verdade fica perto de outras do mesmo tipo (listas de talentos,
  // seções de classe). Conta títulos do mesmo tipo/grupo na mesma página e nas vizinhas.
  const near = (h: Hit, others: LinkEntity[]) =>
    others.filter((o) => hitsOf(o).some((x) => Math.abs(pages[x.page]!.number - pages[h.page]!.number) <= 1))
      .length;

  // Região de cada classe: páginas dos nomes que só existem nessa classe.
  const featureNames = new Map<string, Set<string>>();
  for (const e of entities.filter((x) => x.kind === "feature")) {
    const k = normalize(e.name);
    featureNames.set(k, new Set([...(featureNames.get(k) ?? []), e.group ?? ""]));
  }
  const region = new Map<string, { from: number; to: number }>();
  for (const e of entities.filter((x) => x.kind === "feature")) {
    if (featureNames.get(normalize(e.name))!.size !== 1) continue;
    for (const h of hitsOf(e)) {
      const r = region.get(e.group ?? "");
      region.set(
        e.group ?? "",
        r ? { from: Math.min(r.from, h.page), to: Math.max(r.to, h.page) } : { from: h.page, to: h.page },
      );
    }
  }

  const found: FoundLink[] = [];
  for (const e of entities) {
    let candidates: Hit[];
    if (e.kind === "feat") {
      // 2024: "Talento de Origem" logo abaixo; 2014: texto corrido, então vale estar no meio de
      // outros talentos (a lista do capítulo 6), e não numa menção solta.
      const feats = entities.filter((x) => x.kind === "feat" && x.key !== e.key);
      const all = hitsOf(e);
      const typed = all.filter((h) => HEADER.feat(next(h)));
      candidates = typed.length ? typed : all.filter((h) => near(h, feats) >= 2);
    } else {
      candidates = hitsOf(e).filter((h) => HEADER[e.kind](next(h)));
    }
    if (e.kind === "feature") {
      // Primeiro os títulos com cara de característica: "Nível 3: …" (2024) ou "No 3º nível…" (2014).
      const strong = (h: Hit) =>
        /^n[ií]vel \d+\s*:/iu.test(lines[h.page]![h.line]!.trim()) || LEVEL_INTRO.test(normalize(next(h)));
      candidates = [...candidates.filter(strong), ...candidates.filter((h) => !strong(h))];
    }
    if (e.kind === "feature") {
      const r = region.get(e.group ?? "");
      // Fora da região da classe não serve; sem região conhecida, só nomes que não se repetem.
      candidates = r
        ? candidates.filter((h) => h.page >= r.from - 1 && h.page <= r.to + 1)
        : featureNames.get(normalize(e.name))!.size === 1
          ? candidates
          : [];
    }
    const hit = candidates[0];
    if (!hit) continue;
    const text = cut(lines, hit, e.kind, stopsByKind[e.kind]);
    if (text.split("\n").length < 2) continue;
    found.push({ kind: e.kind, key: e.key, page: pages[hit.page]!.number, text });
  }
  return found;
}

/** Tudo do pacote da edição que pode ser ligado ao livro. */
export function linkEntities(pack: ContentPack): LinkEntity[] {
  const out: LinkEntity[] = [];
  for (const s of pack.spells) out.push({ kind: "spell", key: s.id, name: s.name.pt, group: null });
  for (const f of pack.feats) {
    if (f.id === "ability-score-improvement") continue;
    out.push({ kind: "feat", key: f.id, name: f.name.pt, group: null });
  }
  for (const c of pack.classes) {
    const seen = new Set<string>();
    for (const f of [...c.features, ...c.subclasses.flatMap((s) => s.features)]) {
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      out.push({ kind: "feature", key: featureKey(c.id, f.id), name: f.name.pt, group: c.id });
    }
  }
  return out;
}

export const featureKey = (classId: string, featureId: string) => `${classId}/${featureId}`;

/**
 * Confere o cabeçalho da magia no livro com o que o app usa (§17: mostrar divergências e deixar o
 * jogador decidir). Só fatos que dá para ler com segurança: círculo, Concentração e Ritual.
 */
export function spellDivergences(
  spell: { level: number; concentration: boolean; ritual: boolean },
  text: string,
): Array<{ fact: string; book: string; app: string }> {
  const lines = text.split("\n");
  const header = normalize(lines[1] ?? "");
  const out: Array<{ fact: string; book: string; app: string }> = [];
  const lvl = /^(\d+)\s*[º°o]?\s*(circulo|nivel)/.exec(header);
  const bookLevel = /^truque/.test(header) ? 0 : lvl ? Number(lvl[1]) : null;
  const circle = (n: number) => (n === 0 ? "truque" : `${n}º círculo`);
  if (bookLevel !== null && bookLevel !== spell.level) {
    out.push({ fact: "círculo", book: circle(bookLevel), app: circle(spell.level) });
  }
  const duration = lines.find((l) => /^dura[cç][aã]o\s*:/i.test(l.trim()));
  if (duration) {
    const conc = /concentra/i.test(duration);
    if (conc !== spell.concentration) {
      out.push({
        fact: "Concentração",
        book: conc ? "sim" : "não",
        app: spell.concentration ? "sim" : "não",
      });
    }
  }
  const time = lines.find((l) => /^tempo de conjura[cç][aã]o\s*:/i.test(l.trim()));
  if (time) {
    const ritual = /ritual/i.test(time) || /\(ritual\)/i.test(lines[1] ?? "");
    if (ritual !== spell.ritual) {
      out.push({ fact: "Ritual", book: ritual ? "sim" : "não", app: spell.ritual ? "sim" : "não" });
    }
  }
  return out;
}
