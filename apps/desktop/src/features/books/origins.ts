import type { Ability, Background, Choice, ContentPack, Feat, ProficiencyItem } from "@dnd/content-schema";
import { normalize, type PageText } from "./link";
import { bookSpellId } from "./content";

/**
 * Conteúdo dos livros do jogador (M33, etapa 2): talentos e antecedentes que não estão no SRD.
 * Como as magias, tudo aqui é "extraído automaticamente": entra marcado "do seu livro, não
 * revisado" e fica só neste computador. Só os dados de regra viram campos (perícias, ferramentas,
 * atributos, talento de origem, pré-requisitos); o texto do livro fica só no banco local.
 *
 * Formatos:
 *   2024 talento:     Nome / "Talento Geral (Pré-requisito: Nível 4 ou superior, Força 13 ou superior)"
 *   2024 antecedente: Nome / "Valores de Atributo: …" / "Talento: …" / "Proficiências em Perícias: …"
 *                     / "Proficiência com Ferramentas: …" / "Equipamento: …"
 *   2014 antecedente: NOME (caixa alta) / descrição / "Proficiência em Perícias: …"
 *                     / "Proficiência em Ferramentas: …" / "Idiomas: …" / "Equipamento: …"
 */

export interface BookEntry<T> {
  entity: T;
  /** Página do PDF (posição) onde começa. */
  page: number;
  /** Texto da entrada no livro (fica só no banco local). */
  text: string;
}

export const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const ABILITY_NAMES: Record<string, Ability> = {
  forca: "str",
  destreza: "dex",
  constituicao: "con",
  inteligencia: "int",
  sabedoria: "wis",
  carisma: "cha",
};

/** Atributos citados no texto, na ordem em que aparecem ("Força ou Destreza 13" → str, dex). */
export function abilitiesIn(s: string): Ability[] {
  const out: Ability[] = [];
  for (const m of plain(s).matchAll(/forca|destreza|constituicao|inteligencia|sabedoria|carisma/g)) {
    const a = ABILITY_NAMES[m[0]]!;
    if (!out.includes(a)) out.push(a);
  }
  return out;
}

const NUMBERS: Record<string, number | undefined> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4 };

export const bookMeta = (edition: "2014" | "2024") => ({
  edition,
  source: { document: "user-book", license: "personal-copy" } as const,
  status: "from_book" as const,
});

export interface Line {
  page: number;
  line: string;
}

export function linesOf(pages: PageText[]): Line[] {
  const all: Line[] = [];
  for (const p of pages)
    for (const line of p.text.split("\n")) {
      const t = line.trim();
      // Rodapés ("178 CAPÍTULO 4 | ORIGENS…"), números de página e créditos de ilustração.
      if (/^\d*\s*(cap[ií]tulo|ap[eê]ndice)\s+[\w.]+\s*\|/iu.test(t) || /^\d+$/.test(t)) continue;
      all.push({ page: p.number, line: t });
    }
  return all;
}

// ───────────────────────────── Talentos (2024) ─────────────────────────────

const FEAT_HEADER = /^talento (de origem|geral|de estilo de luta|de dadiva epica)\b(.*)$/;
const CATEGORY: Record<string, Feat["category"]> = {
  "de origem": "origin",
  geral: "general",
  "de estilo de luta": "fighting-style",
  "de dadiva epica": "epic-boon",
};

/** Lê a linha de categoria + pré-requisito (às vezes quebrada em duas linhas). */
export function parseFeatHeader(
  header: string,
): { category: Feat["category"]; prerequisites: Feat["prerequisites"] } | null {
  const m = FEAT_HEADER.exec(plain(header));
  if (!m) return null;
  const pre = /pre-requisito:([^)]*)/.exec(m[2] ?? "")?.[1] ?? "";
  const level = /nivel (\d+)/.exec(pre);
  const ability = /(\d+) ou superior/.exec(pre.replace(/nivel \d+ ou superior/, ""));
  const abilities = abilitiesIn(pre);
  let armor: string | null = null;
  if (/treinamento com armadura leve/.test(pre)) armor = "light-armor";
  else if (/treinamento com armadura media/.test(pre)) armor = "medium-armor";
  else if (/treinamento com armadura pesada/.test(pre)) armor = "heavy-armor";
  else if (/treinamento com escudo/.test(pre)) armor = "shields";
  return {
    category: CATEGORY[m[1]!]!,
    prerequisites: {
      minLevel: level ? Number(level[1]) : null,
      abilityAtLeast: ability && abilities.length ? { anyOf: abilities, value: Number(ability[1]) } : null,
      spellcasting: /conjuracao|magia de pacto/.test(pre),
      ...(armor ? { armorProficiency: armor } : {}),
    },
  };
}

/** "Tocado Pelas Sombras", "Luta às Cegas" — e não um pedaço de frase ("Você aprimorou suas…"). */
export function looksLikeTitle(s: string): boolean {
  const words = s.split(/\s+/);
  return (
    s.length >= 3 &&
    s.length <= 50 &&
    words.length <= 6 &&
    /^\p{Lu}/u.test(s) &&
    !/[:.,;]$/.test(s) &&
    !/^n[ií]vel \d/iu.test(s) &&
    words.every((w) => w.length <= 3 || /^\p{Lu}/u.test(w) || /^(com|pelas|pelo|para)$/i.test(w))
  );
}

export function findFeatBlocks(
  pages: PageText[],
): Array<{ name: string; header: string; page: number; lines: string[] }> {
  const all = linesOf(pages);
  const starts: Array<{ i: number; header: string; bodyAt: number }> = [];
  for (let i = 1; i < all.length; i++) {
    if (!FEAT_HEADER.test(plain(all[i]!.line))) continue;
    const name = all[i - 1]!.line;
    if (!looksLikeTitle(name)) continue;
    let header = all[i]!.line;
    let bodyAt = i + 1;
    // "(Pré-requisito: Nível 19 ou" + "superior)" — junta até fechar o parêntese.
    while (header.includes("(") && !header.includes(")") && bodyAt < all.length && bodyAt <= i + 2) {
      const next = all[bodyAt]!.line;
      bodyAt++;
      if (/^[A-ZÀ-Ú\s]+$/.test(next) && next.length > 3) continue; // crédito de ilustração no meio
      header += ` ${next}`;
    }
    starts.push({ i: i - 1, header, bodyAt });
  }
  return starts.map((s, k) => {
    const end = Math.min(starts[k + 1]?.i ?? all.length, s.i + 80);
    return {
      name: all[s.i]!.line,
      header: s.header,
      page: all[s.i]!.page,
      lines: all.slice(s.i, end).map((l) => l.line),
    };
  });
}

/** "Aumente seu valor de Força ou Destreza em 1, até no máximo 20." → escolha de +1. */
function featIncrease(body: string, cap: 20 | 30): Choice | null {
  const m =
    /aumente (?:seu valor|um valor de atributo|o valor) (?:de )?([^.]*?) em 1, ate (?:no )?maximo (?:de )?(\d+)/.exec(
      plain(body),
    );
  if (!m) return null;
  const from = /atributo a sua escolha|qualquer atributo|um valor de atributo/.test(m[0])
    ? []
    : abilitiesIn(m[1]!);
  return {
    id: "ability",
    type: "ability_increase",
    points: 1,
    maxPerAbility: 1,
    cap: Number(m[2]) === 30 ? 30 : cap,
    from: from.length ? from : ["str", "dex", "con", "int", "wis", "cha"],
  };
}

/**
 * Mecânicas simples reconhecidas pelo texto (não pelo nome): PV extras por nível, proficiência em
 * ferramentas/instrumentos à escolha e proficiência na salvaguarda do atributo aumentado.
 */
function featMechanics(body: string, srd: ContentPack, inc: Choice | null) {
  const p = plain(body);
  const effects: Feat["effects"] = [];
  const choices: Choice[] = [];
  if (/pontos de vida maximos aumentam em um valor igual ao dobro do seu nivel/.test(p))
    effects.push({ type: "hp_max_per_level", value: 2 });
  const tools =
    /proficiencia com (\w+) (ferramentas de artesao|instrumentos musicais)\b[^.]*a sua escolha/.exec(p);
  const count = tools ? NUMBERS[tools[1]!] : undefined;
  if (tools && count) {
    const category = tools[2]!.startsWith("ferramentas") ? "artisans-tools" : "musical-instrument";
    choices.push({
      id: "tools",
      type: "proficiency",
      kind: "tool",
      choose: count,
      from: srd.proficiencies.filter((x) => x.category === category).map((x) => x.id),
    });
  }
  if (inc && inc.type === "ability_increase") {
    choices.unshift(
      /proficiencia em salvaguardas? com o atributo escolhido/.test(p.replace(/- /g, ""))
        ? { ...inc, grantsSaveProficiency: true }
        : inc,
    );
  }
  return { effects, choices };
}

export const bookFeatId = bookSpellId;

/** Talentos do livro (só 2024 — o LdJ 2014 já está todo no app desde o M22). */
export function bookFeats(pages: PageText[], edition: "2014" | "2024", srd: ContentPack): BookEntry<Feat>[] {
  if (edition !== "2024") return [];
  const known = new Set(srd.feats.map((f) => normalize(f.name.pt)));
  const seen = new Set<string>();
  const out: BookEntry<Feat>[] = [];
  for (const b of findFeatBlocks(pages)) {
    const head = parseFeatHeader(b.header);
    const key = normalize(b.name);
    if (!head || known.has(key) || seen.has(key)) continue;
    seen.add(key);
    // Sem créditos de ilustração ("WAYNE ENGLAND") no meio do texto.
    const body = b.lines
      .slice(2)
      .filter((l) => !/^[A-ZÀ-Ú\s]{4,}$/.test(l))
      .join(" ");
    const inc = featIncrease(body, head.category === "epic-boon" ? 30 : 20);
    const mech = featMechanics(body, srd, inc);
    out.push({
      entity: {
        id: bookFeatId(b.name),
        ...bookMeta(edition),
        kind: "feat",
        name: { pt: b.name, en: b.name },
        category: head.category,
        repeatable: /\brepetivel\b/.test(plain(body)),
        variants: [],
        prerequisites: head.prerequisites,
        choices: mech.choices,
        effects: mech.effects,
        // Só o que foi reconhecido é aplicado; o resto aparece como texto do livro.
        mechanics: mech.choices.length || mech.effects.length ? "partial" : "pending",
      },
      page: b.page,
      text: b.lines.join("\n"),
    });
  }
  return out;
}

// ───────────────────────────── Antecedentes ─────────────────────────────

const TOOL_CATEGORY: Array<[RegExp, ProficiencyItem["category"]]> = [
  [/artesao/, "artisans-tools"],
  [/jogo/, "gaming-set"],
  [/instrumento/, "musical-instrument"],
];

/** Encontra um item da lista (perícia ou ferramenta) pelo nome em português, tolerando variações. */
function matcher<T extends { id: string; name: { pt: string } }>(items: T[]) {
  const stem = (s: string) =>
    plain(s)
      .split(/[^a-z]+/)
      .filter((w) => w.length > 2)
      .map((w) => w.slice(0, 6));
  return (name: string): T | null => {
    const p = plain(name);
    const exact = items.find((i) => plain(i.name.pt) === p);
    if (exact) return exact;
    const want = stem(name);
    if (!want.length) return null;
    return (
      items.find((i) => {
        const have = stem(i.name.pt);
        return have.length === want.length && have.every((w, k) => w === want[k]);
      }) ?? null
    );
  };
}

interface Parsed {
  skills: string[];
  tools: string[];
  choices: Choice[];
}

function parseProficiencies(
  id: string,
  skillsText: string,
  toolsText: string,
  langText: string,
  srd: ContentPack,
): Parsed {
  const skillOf = matcher(srd.skills);
  const tools = srd.proficiencies.filter((p) => !["armor", "weapon", "weapon-category"].includes(p.category));
  const toolOf = matcher(tools);
  const out: Parsed = { skills: [], tools: [], choices: [] };
  for (const s of skillsText.split(/,| e /)) {
    const hit = skillOf(s.trim());
    if (hit) out.skills.push(hit.id);
  }
  for (const raw of toolsText.split(/,(?![^(]*\))| e (?=um tipo|ferramentas|kit|suprimentos)/i)) {
    const t = raw.replace(/\(veja[^)]*\)/i, "").trim();
    if (!t) continue;
    const p = plain(t);
    if (/^(escolha )?(um|uma) tipo de|a sua escolha|qualquer/.test(p)) {
      const cat = TOOL_CATEGORY.find(([re]) => re.test(p))?.[1];
      if (cat)
        out.choices.push({
          id: `${id}-tool-${out.choices.length + 1}`,
          type: "proficiency",
          kind: "tool",
          choose: 1,
          from: tools.filter((x) => x.category === cat).map((x) => x.id),
        });
      continue;
    }
    const hit = toolOf(t);
    if (hit) out.tools.push(hit.id);
  }
  const lang = plain(langText);
  const n = NUMBERS[/^(\w+)/.exec(lang)?.[1] ?? ""];
  if (n && /escolha/.test(lang))
    out.choices.push({ id: `${id}-languages`, type: "language", choose: n, from: "any" });
  return out;
}

/** Campo "Rótulo: valor" que pode continuar nas linhas de baixo até o próximo rótulo. */
function fields(lines: string[], labels: RegExp): Map<string, string> {
  const out = new Map<string, string>();
  let cur: string | null = null;
  for (const l of lines) {
    const m = /^([^:]{3,40}):\s*(.*)$/.exec(l);
    const label = m ? plain(m[1]!) : null;
    if (label && labels.test(label)) {
      cur = label;
      out.set(cur, m![2]!);
    } else if (cur && l && !/^[A-ZÀ-Ú\s:]+$/.test(l)) {
      out.set(cur, `${out.get(cur)!} ${l}`.trim());
    } else cur = null;
    if (cur === "equipamento") cur = null; // o equipamento não vira campo
  }
  return out;
}

const BG_LABELS =
  /^(valores de atributo|talento|proficiencias? em pericias?|proficiencias? (com|em) ferramentas|idiomas|equipamento)$/;

/** Acha o talento de origem pelo nome ("Iniciado em Magia (Clérigo)") entre os do SRD e os do livro. */
function originFeatOf(text: string, feats: Feat[]): Background["originFeat"] {
  const t = text.replace(/\(veja[^)]*\)/i, "").trim();
  const variant = /\(([^)]+)\)\s*$/.exec(t)?.[1];
  const name = normalize(t.replace(/\([^)]*\)\s*$/, ""));
  const feat = feats.find((f) => normalize(f.name.pt) === name);
  if (!feat) return null;
  const v = variant ? feat.variants.find((x) => normalize(x.name.pt) === normalize(variant)) : null;
  return { id: feat.id, variant: v?.id ?? null };
}

export const bookBackgroundId = bookSpellId;

function findBackgroundBlocks(pages: PageText[], edition: "2014" | "2024") {
  const all = linesOf(pages);
  const skillLine = /^proficiencias? em pericias?:/;
  const out: Array<{ name: string; page: number; at: number; lines: string[] }> = [];
  for (let i = 0; i < all.length; i++) {
    const l = plain(all[i]!.line);
    if (edition === "2024") {
      if (!l.startsWith("valores de atributo:")) continue;
      // O nome é a linha anterior que não está vazia.
      let j = i - 1;
      while (j >= 0 && !all[j]!.line) j--;
      const name = all[j]?.line ?? "";
      if (!name || name.length > 40 || name.includes(":")) continue;
      const block: string[] = [];
      for (let k = i; k < Math.min(all.length, i + 14); k++) {
        if (k > i && /^valores de atributo:/.test(plain(all[k]!.line))) break;
        block.push(all[k]!.line);
      }
      if (!block.some((x) => skillLine.test(plain(x)))) continue;
      out.push({ name, page: all[j]!.page, at: j, lines: block });
    } else {
      if (!skillLine.test(l)) continue;
      // O nome é o último título em CAIXA ALTA antes do bloco (pode estar na página anterior).
      let j = i - 1;
      const isTitle = (s: string) =>
        s.length >= 4 &&
        s.length <= 30 &&
        s === s.toUpperCase() &&
        /[A-ZÀ-Ú]/.test(s) &&
        !s.includes(":") &&
        !/^CARACTER/.test(s) &&
        !/\d/.test(s);
      while (j >= 0 && i - j < 160 && !isTitle(all[j]!.line)) j--;
      if (j < 0 || i - j >= 160) continue;
      const block: string[] = [];
      for (let k = i; k < Math.min(all.length, i + 12); k++) block.push(all[k]!.line);
      out.push({ name: titleCase(all[j]!.line), page: all[j]!.page, at: j, lines: block });
    }
  }
  return { all, blocks: out };
}

export function titleCase(s: string): string {
  const small = new Set([
    "de",
    "da",
    "do",
    "das",
    "dos",
    "e",
    "em",
    "com",
    "o",
    "a",
    "os",
    "as",
    "à",
    "às",
    "ao",
    "no",
    "na",
    "por",
    "que",
  ]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      if (i > 0 && small.has(w)) return w;
      const k = w.startsWith("(") ? 1 : 0; // "(drow)" → "(Drow)"
      return w.slice(0, k) + w.charAt(k).toUpperCase() + w.slice(k + 1);
    })
    .join(" ");
}

/** Antecedentes do livro que o app ainda não tem. `feats`: os do SRD + os do livro (2024). */
export function bookBackgrounds(
  pages: PageText[],
  edition: "2014" | "2024",
  srd: ContentPack,
  feats: Feat[] = srd.feats,
): BookEntry<Background>[] {
  const known = new Set(srd.backgrounds.map((b) => normalize(b.name.pt)));
  const { all, blocks } = findBackgroundBlocks(pages, edition);
  const seen = new Set<string>();
  const out: BookEntry<Background>[] = [];
  blocks.forEach((b, k) => {
    const key = normalize(b.name);
    if (known.has(key) || seen.has(key)) return;
    const f = fields(b.lines, BG_LABELS);
    const get = (re: RegExp) => [...f].find(([label]) => re.test(label))?.[1] ?? "";
    const id = bookBackgroundId(b.name);
    const p = parseProficiencies(id, get(/pericias?$/), get(/ferramentas/), get(/^idiomas$/), srd);
    if (!p.skills.length) return;
    seen.add(key);
    const abilities = abilitiesIn(get(/^valores de atributo$/));
    const abilityOptions =
      edition === "2024" && abilities.length === 3 ? (abilities as [Ability, Ability, Ability]) : null;
    const end = Math.min(blocks[k + 1]?.at ?? all.length, b.at + 120);
    out.push({
      entity: {
        id,
        ...bookMeta(edition),
        kind: "background",
        name: { pt: b.name, en: b.name },
        skills: p.skills,
        tools: p.tools,
        choices: p.choices,
        abilityOptions,
        originFeat: edition === "2024" ? originFeatOf(get(/^talento$/), feats) : null,
      },
      page: b.page,
      text: all
        .slice(b.at, end)
        .map((l) => l.line)
        .join("\n"),
    });
  });
  return out;
}
