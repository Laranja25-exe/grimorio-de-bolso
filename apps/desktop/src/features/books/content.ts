import type { ContentPack, Spell } from "@dnd/content-schema";
import { normalize, type PageText } from "./link";

/**
 * Conteúdo dos livros do jogador (M33): magias que não estão no SRD, lidas do PDF que ele importou.
 * Tudo aqui é "extraído automaticamente" — entra marcado como "do seu livro, não revisado" e fica
 * só neste computador (nunca no código nem nas fichas exportadas).
 *
 * As magias do LdJ têm sempre o mesmo formato:
 *   Nome
 *   3º Círculo, Evocação (Feiticeiro, Mago)        ← 2024 (2014: "3° nível de evocação")
 *   Tempo de Conjuração: Ação
 *   Alcance: 45 metros
 *   Componentes: V, S, M (…)
 *   Duração: Instantânea
 *   texto…
 */

export interface BookSpell {
  spell: Spell;
  /** Página do PDF (posição) onde começa. */
  page: number;
  /** Texto da magia no livro (do nome até a próxima magia). */
  text: string;
}

const SCHOOLS: Record<string, Spell["school"]> = {
  abjuracao: "abjuration",
  adivinhacao: "divination",
  conjuracao: "conjuration",
  invocacao: "conjuration",
  encantamento: "enchantment",
  evocacao: "evocation",
  ilusao: "illusion",
  necromancia: "necromancy",
  transmutacao: "transmutation",
};

const CLASSES: Record<string, string> = {
  bardo: "bard",
  bruxo: "warlock",
  clerigo: "cleric",
  druida: "druid",
  feiticeiro: "sorcerer",
  guardiao: "ranger",
  patrulheiro: "ranger",
  mago: "wizard",
  paladino: "paladin",
};

const DAMAGE: Record<string, NonNullable<Spell["damage"]>["type"]> = {
  acido: "acid",
  concussao: "bludgeoning",
  contundente: "bludgeoning",
  cortante: "slashing",
  eletrico: "lightning",
  energetico: "force",
  energia: "force",
  fogo: "fire",
  igneo: "fire",
  gelido: "cold",
  frio: "cold",
  gelo: "cold",
  necrotico: "necrotic",
  perfurante: "piercing",
  psiquico: "psychic",
  radiante: "radiant",
  trovejante: "thunder",
  trovao: "thunder",
  veneno: "poison",
  venenoso: "poison",
};

const ABILITIES: Record<string, NonNullable<Spell["save"]>> = {
  forca: "str",
  destreza: "dex",
  constituicao: "con",
  inteligencia: "int",
  sabedoria: "wis",
  carisma: "cha",
};

/** "3º Círculo, Evocação (Feiticeiro, Mago)" / "Truque de Evocação (Mago)" / "3° nível de evocação (ritual)". */
export function parseSpellHeader(
  line: string,
): { level: number; school: Spell["school"]; classes: string[]; ritual: boolean } | null {
  const n = normalize(line.replace(/\(([^)]*)\)\s*$/, " ($1)"));
  const raw = line.match(/\(([^)]*)\)\s*$/)?.[1] ?? "";
  const parens = normalize(raw);
  let m = /^(\d)\s*[º°o]?\s*circulo,\s*([a-z]+)/.exec(n);
  let level: number | null = null;
  let school: string | null = null;
  if (m) [level, school] = [Number(m[1]), m[2]!];
  else if ((m = /^(\d)\s*[º°o]?\s*nivel de ([a-z]+)/.exec(n))) [level, school] = [Number(m[1]), m[2]!];
  else if ((m = /^truque de ([a-z]+)/.exec(n))) [level, school] = [0, m[1]!];
  if (level === null || !school || !SCHOOLS[school]) return null;
  const classes = parens
    .split(/,\s*|\s+e\s+/)
    .map((c) => CLASSES[c.trim()])
    .filter((c): c is string => !!c);
  return {
    level,
    school: SCHOOLS[school]!,
    classes: [...new Set(classes)],
    ritual: /\britual\b/.test(parens),
  };
}

/** Sem acento, minúsculo e espaços simples — sem cortar parênteses (o `normalize` dos títulos corta). */
const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const FIELD = /^(tempo de conjuracao|alcance|componentes|duracao)\s*:\s*(.*)$/;

/** Acha os blocos de magia do livro: título + cabeçalho + "Tempo de Conjuração" logo abaixo. */
export function findSpellBlocks(pages: PageText[]): Array<{ name: string; page: number; lines: string[] }> {
  const all: Array<{ page: number; line: string }> = [];
  for (const p of pages) for (const line of p.text.split("\n")) all.push({ page: p.number, line });
  const isStart = (i: number) => {
    const title = all[i]?.line.trim() ?? "";
    const header = all[i + 1]?.line ?? "";
    const next = normalize(all[i + 2]?.line ?? "");
    return (
      title.length >= 3 &&
      title.length <= 60 &&
      !/^\d/.test(title) &&
      parseSpellHeader(header) !== null &&
      next.startsWith("tempo de conjuracao")
    );
  };
  const starts: number[] = [];
  for (let i = 0; i < all.length - 2; i++) if (isStart(i)) starts.push(i);
  return starts.map((s, k) => {
    const end = Math.min(starts[k + 1] ?? all.length, s + 160);
    const lines = all
      .slice(s, end)
      .map((l) => l.line)
      .filter((l) => !/^(cap[ií]tulo|ap[eê]ndice)\s+[\w.]+\s*\|/iu.test(l.trim()) && !/^\d+$/.test(l.trim()));
    return { name: titleCase(all[s]!.line.trim()), page: all[s]!.page, lines };
  });
}

/** Os títulos do LdJ 2014 vêm em CAIXA ALTA ("BOLA DE FOGO"); viram "Bola de Fogo". */
function titleCase(s: string): string {
  if (s !== s.toUpperCase()) return s;
  const small = new Set(["de", "da", "do", "das", "dos", "e", "a", "o", "em", "com", "para"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** "9 metros" → "9 m"; o resto fica como no livro. */
const meters = (s: string) => s.replace(/(\d+(?:,\d+)?)\s*metros?\b/g, "$1 m").trim();

function dice(s: string) {
  return s.replace(/\s+/g, "").replace(/^(\d+d\d+)\+(\d+)$/, "$1+$2");
}

/** Lê um bloco de magia. `null` quando falta algo essencial. */
export function parseSpellBlock(block: { name: string; lines: string[] }): Omit<Spell, "id"> | null {
  const header = parseSpellHeader(block.lines[1] ?? "");
  if (!header) return null;
  const fields: Record<string, string> = {};
  let i = 2;
  let current: string | null = null;
  for (; i < block.lines.length; i++) {
    const line = block.lines[i]!;
    const m = FIELD.exec(normalize(line));
    if (m) {
      current = m[1]!;
      fields[current] = line.slice(line.indexOf(":") + 1).trim();
      if (current === "duracao") {
        i++;
        break;
      }
    } else if (current && line.trim()) {
      fields[current] += ` ${line.trim()}`;
    } else if (current === "duracao" || !line.trim()) {
      if (current === "duracao") break;
    }
  }
  const time = fields["tempo de conjuracao"];
  const range = fields["alcance"];
  const comps = fields["componentes"];
  const duration = fields["duracao"];
  if (!time || !range || !comps || !duration) return null;

  const text = block.lines.slice(i).join("\n").trim();
  const flat = normalize(text.replace(/\n/g, " "));

  const timeN = normalize(time);
  const ritual = header.ritual || /\bou ritual\b/.test(timeN);
  const timePt = time.replace(/\s+ou\s+ritual\b/i, "").trim();
  const kind: Spell["castingTime"]["kind"] = /^(1 )?acao bonus/.test(timeN)
    ? "bonus"
    : /^(1 )?reacao/.test(timeN)
      ? "reaction"
      : /^(1 )?acao\b/.test(timeN)
        ? "action"
        : "time";

  const compN = plain(comps);
  const material = /\bm\b\s*\(/.test(compN) ? (comps.match(/M\s*\((.*)\)\s*$/s)?.[1]?.trim() ?? null) : null;

  const attack = /ataque (corpo a corpo|a distancia) com magia/.exec(flat);
  const save =
    /(?:teste|salvaguarda) de (?:resistencia de )?(forca|destreza|constituicao|inteligencia|sabedoria|carisma)/.exec(
      flat,
    );

  let damage: Spell["damage"] = null;
  // "8d6 de dano de fogo" (2014) / "8d6 pontos de dano ígneo" (2024) / "dano de energia igual a 1d8 + seu modificador"
  const d1 = /(\d+d\d+(?:\s*\+\s*\d+)?)\s+(?:pontos? de |de )?dano (?:de |do tipo )?([a-z]+)/.exec(flat);
  const d2 = /dano (?:de |do tipo )?([a-z]+) igual a (\d+d\d+)( \+ (?:o )?seu modificador)?/.exec(flat);
  const pick =
    d1 && DAMAGE[d1[2]!] && (!d2 || d1.index <= d2.index)
      ? { dice: d1[1]!, type: d1[2]!, mod: false }
      : d2 && DAMAGE[d2[1]!]
        ? { dice: d2[2]!, type: d2[1]!, mod: !!d2[3] }
        : null;
  if (pick) {
    const base = dice(pick.dice);
    let bySlot: Record<string, string> | null = null;
    let byCharacterLevel: Record<string, string> | null = null;
    if (header.level === 0) {
      const c =
        /5[^\d(]{0,12}\((\d+d\d+)\),? 11[^\d(]{0,12}\((\d+d\d+)\),? e 17[^\d(]{0,12}\((\d+d\d+)\)/.exec(flat);
      byCharacterLevel = c ? { "1": base, "5": c[1]!, "11": c[2]!, "17": c[3]! } : { "1": base };
    } else {
      bySlot = { [String(header.level)]: base };
      // "aumenta em 1d6 para cada círculo de espaço de magia acima do 3" / "para cada dois níveis do espaço acima do 2°"
      const up = /aumenta em (\d+)d(\d+) para cada (dois )?(?:circulo|nivel)[^.]{0,40}?acima d[oe] (\d)/.exec(
        flat,
      );
      const b = /^(\d+)d(\d+)(\+\d+)?$/.exec(base);
      if (up && b && up[2] === b[2]) {
        const step = up[3] ? 2 : 1;
        for (let lv = header.level + 1; lv <= 9; lv++)
          bySlot[String(lv)] =
            `${Number(b[1]) + Number(up[1]) * Math.floor((lv - header.level) / step)}d${b[2]}${b[3] ?? ""}`;
      }
    }
    damage = { type: DAMAGE[pick.type]!, bySlot, byCharacterLevel, addModifier: pick.mod, extra: [] };
  }

  return {
    name: { pt: block.name, en: block.name },
    level: header.level,
    school: header.school,
    castingTime: { kind, pt: timePt },
    ritual,
    range: meters(range),
    components: {
      verbal: /(^|[,\s])v([,\s]|$)/.test(compN),
      somatic: /(^|[,\s])s([,\s]|$)/.test(compN),
      material,
    },
    duration,
    concentration: /^concentracao/.test(normalize(duration)),
    classes: header.classes,
    attack: attack ? (attack[1] === "corpo a corpo" ? "melee" : "ranged") : null,
    save: save ? ABILITIES[save[1]!]! : null,
    damage,
    heal: null,
    description: { en: "", higherLevels: null },
  };
}

/** Id estável de uma magia do livro (não colide com as do SRD). */
export const bookSpellId = (name: string) =>
  `livro-${normalize(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

/**
 * Listas de magias por classe do LdJ 2014 ("MAGIAS DE BARDO" … "Nome (escola)"), porque no 2014 o
 * cabeçalho da magia não diz as classes. Devolve, para cada nome normalizado, as classes.
 */
/** Página das listas de magias por classe (muitas entradas "Nome (escola)"). */
export const isSpellListPage = (text: string) =>
  (
    normalize(text).match(
      /\((abjuracao|adivinhacao|conjuracao|encantamento|evocacao|ilusao|necromancia|transmutacao)/g,
    ) ?? []
  ).length >= 15;

export function classListsFromBook(pages: PageText[], names: string[]): Map<string, string[]> {
  const text = pages.map((p) => p.text).join("\n");
  const re = /MAGIAS DE (BARDO|BRUXO|CL[EÉ]RIGO|DRUIDA|FEITICEIRO|MAGO|PALADINO|PATRULHEIRO)\b/g;
  const marks = [...text.matchAll(re)].map((m) => ({ cls: CLASSES[normalize(m[1]!)]!, at: m.index! }));
  const out = new Map<string, string[]>();
  marks.forEach((mk, k) => {
    const section = plain(text.slice(mk.at, marks[k + 1]?.at ?? mk.at + 20_000));
    for (const name of names) {
      const n = normalize(name);
      if (section.includes(`${n} (`)) out.set(n, [...new Set([...(out.get(n) ?? []), mk.cls])]);
    }
  });
  return out;
}

/** Todas as magias do livro, já com id; as do SRD (mesmo nome) ficam de fora — o app já as tem. */
export function bookSpells(
  pages: PageText[],
  edition: "2014" | "2024",
  srd: ContentPack,
  /** Texto das páginas de listas de magias lido coluna por coluna (`orderByColumns`), no LdJ 2014. */
  listPages: PageText[] = [],
): BookSpell[] {
  const known = new Set(srd.spells.map((s) => normalize(s.name.pt)));
  const blocks = findSpellBlocks(pages);
  const parsed = blocks
    .map((b) => ({ b, s: parseSpellBlock(b) }))
    .filter((x): x is { b: (typeof blocks)[number]; s: Omit<Spell, "id"> } => x.s !== null);
  const lists =
    edition === "2014"
      ? classListsFromBook(
          listPages.length ? listPages : pages.filter((p) => isSpellListPage(p.text)),
          parsed.map((x) => x.s.name.pt),
        )
      : null;
  const seen = new Set<string>();
  const out: BookSpell[] = [];
  for (const { b, s } of parsed) {
    const key = normalize(s.name.pt);
    if (known.has(key) || seen.has(key)) continue;
    seen.add(key);
    const classes = lists ? (lists.get(key) ?? []) : s.classes;
    out.push({
      spell: { ...s, id: bookSpellId(s.name.pt), classes },
      page: b.page,
      text: b.lines.join("\n"),
    });
  }
  return out;
}
