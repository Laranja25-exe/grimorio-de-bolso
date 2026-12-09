import { BeastSchema, type Beast, type ContentPack, type DamageType } from "@dnd/content-schema";
import type { PageText } from "./link";

/**
 * Feras (e os quatro elementais da Forma Selvagem do Círculo da Lua) lidas dos blocos de
 * estatísticas dos livros 2014 do usuário — Manual dos Monstros, Guia de Volo (0.5.12). O texto fica
 * só no computador do usuário, como o resto do conteúdo dos livros (M33).
 *
 * Bloco: NOME / "Besta Grande, imparcial" / Classe de Armadura / Pontos de Vida / Deslocamento /
 * FOR DES CON INT SAB CAR / Perícias / Testes de Resistência / Sentidos / Nível de Desafio / traços /
 * AÇÕES / ações ("Nome. Ataque Corpo-a-Corpo com Arma: +6 para atingir … Acerto: 15 (2d10 + 4) de dano
 * perfurante.").
 */
export interface BookBeastEntry {
  entityId: string;
  page: number;
  data: Beast;
}

const TYPE_RE =
  /^(Besta|Fera|Elemental)\s+(Miúd[oa]|Pequen[oa]|Médi[oa]|Grande|Enorme|Imens[oa]|Colossal)\b/i;
const SIZES: Record<string, Beast["size"]> = {
  miud: "tiny",
  pequen: "small",
  medi: "medium",
  grande: "large",
  enorme: "huge",
  imens: "gargantuan",
  colossal: "gargantuan",
};
const DAMAGE: Record<string, DamageType> = {
  acido: "acid",
  concussao: "bludgeoning",
  concussivo: "bludgeoning",
  contundente: "bludgeoning",
  frio: "cold",
  gelido: "cold",
  fogo: "fire",
  igneo: "fire",
  energia: "force",
  eletrico: "lightning",
  relampago: "lightning",
  necrotico: "necrotic",
  perfurante: "piercing",
  veneno: "poison",
  venenoso: "poison",
  psiquico: "psychic",
  radiante: "radiant",
  cortante: "slashing",
  trovejante: "thunder",
  trovao: "thunder",
};
const SAVE_ABBR: Record<string, Beast["saves"][number][0]> = {
  for: "str",
  des: "dex",
  con: "con",
  int: "int",
  sab: "wis",
  car: "cha",
};

export const normalizeText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
const slug = (s: string) =>
  normalizeText(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w, i) =>
      i > 0 && ["de", "da", "do", "das", "dos", "e"].includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
/** Metros dos livros em pés (1,5 m = 5 pés). */
const feet = (m: string) => Math.round((Number(m.replace(",", ".")) / 1.5) * 5);
/** Títulos com a fonte decorada saem triplicados no PDF ("DDDEINONICOEINONICOEINONICO"). */
export function untriple(line: string): string {
  return line
    .split(" ")
    .map((w) => {
      const m = w.match(/^(.)\1\1(.+)\2\2$/u);
      return m ? m[1]! + m[2]! : w;
    })
    .join(" ");
}
const isHeading = (l: string) => /^[A-ZÀ-Ý][A-ZÀ-Ý0-9 ,'’()-]{2,}$/.test(l) && !/[a-zà-ÿ]/.test(l);

function speedOf(text: string): Beast["speed"] {
  const speed: Beast["speed"] = { walk: 0 };
  for (const part of text.split(",")) {
    const m = part.match(/([\d,]+)\s*m\b/);
    if (!m) continue;
    const v = feet(m[1]!);
    const p = normalizeText(part);
    if (/escalada/.test(p)) speed.climb = v;
    else if (/natacao|nado/.test(p)) speed.swim = v;
    else if (/voo/.test(p)) speed.fly = v;
    else if (/escavacao/.test(p)) speed.burrow = v;
    else speed.walk = v;
  }
  return speed;
}

function sensesOf(text: string): Beast["senses"] {
  const t = normalizeText(text);
  const at = (re: RegExp) => {
    const m = t.match(re);
    return m ? feet(m[1]!) : undefined;
  };
  const senses: Beast["senses"] = {
    passivePerception: Number(t.match(/percepcao passiva\s+(\d+)/)?.[1] ?? 10),
  };
  const dv = at(/visao no escuro\s+([\d,]+)\s*m/);
  const bs = at(/(?:percepcao|visao) as cegas\s+([\d,]+)\s*m/);
  const ts = at(/sentido sismico\s+([\d,]+)\s*m/);
  if (dv) senses.darkvision = dv;
  if (bs) senses.blindsight = bs;
  if (ts) senses.tremorsense = ts;
  return senses;
}

/** Parágrafos "Nome. Texto" (traços e ações). */
function paragraphs(lines: string[]): Array<{ name: string; text: string }> {
  const out: Array<{ name: string; text: string }> = [];
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) continue;
    const m = l.match(/^([A-ZÀ-Ý][^.:]{1,48}?(?:\s\([^)]*\))?)\.\s+(.*)$/);
    if (m && !/^(Ataque|Acerto)/.test(m[1]!)) out.push({ name: m[1]!.trim(), text: m[2]! });
    else if (out.length) out[out.length - 1]!.text += ` ${l}`;
  }
  return out.map((p) => ({ ...p, text: p.text.replace(/\s+/g, " ").trim() }));
}

function attackOf(a: { name: string; text: string }): Beast["attacks"][number] | null {
  // "Ataque Corpo-a-Corpo com Arma: +6 para atingir", "Ataque de arma corpo-a-corpo: +7 para acertar"…
  const hit = a.text.match(/Ataque[^:]*?(corpo-a-corpo|à distância)[^:]*:\s*\+(\d+)/i);
  if (!hit) return null;
  const dmg = a.text.match(
    /Acerto:\s*\d+\s*\((\d+d\d+(?:\s*[+–-]\s*\d+)?)\)(?:\s*(?:pontos\s+)?de\s+dano\s+(?:de\s+)?(\p{L}+))?/iu,
  );
  const flat = dmg ? null : a.text.match(/Acerto:\s*(\d+)\s*(?:pontos\s+)?de dano\s+(?:de\s+)?(\p{L}+)/u);
  const expr = dmg ? dmg[1]!.replace(/\s+/g, "").replace("–", "-") : flat ? flat[1]! : null;
  const type = (dmg ?? flat)?.[2];
  return {
    id: slug(a.name) || "ataque",
    name: { pt: a.name, en: a.name },
    kind: /^à distância/i.test(hit[1]!) ? "ranged" : "melee",
    toHit: Number(hit[2]),
    damage: expr,
    damageType: type ? (DAMAGE[normalizeText(type)] ?? null) : null,
    text: a.text.slice(0, 1200),
  };
}

function parseBlock(
  name: string,
  typeLine: string,
  lines: string[],
  skills: ContentPack["skills"],
): Omit<Beast, "id"> | null {
  const all = lines.join("\n");
  const sizeKey = Object.keys(SIZES).find((k) => normalizeText(typeLine).includes(` ${k}`));
  const ac = all.match(/Classe de Armadura\s+(\d+)/);
  const hp = all.match(/Pontos de Vida\s+(\d+)\s*\(([^)]+)\)/);
  const cr = all.match(/(?:Nível de )?Desafio\s+(\d+\/\d+|\d+)/);
  const speedLine = all.match(/Deslocamento\s+([^\n]+)/);
  const headerAt = lines.findIndex((l) => /^FOR\s+DES\s+CON/.test(l.trim()));
  const scores = headerAt >= 0 ? [...(lines[headerAt + 1] ?? "").matchAll(/(\d+)\s*\([+–-]?\d+\)/g)] : [];
  if (!sizeKey || !ac || !hp || !cr || !speedLine || scores.length < 6) return null;
  const [str, dex, con, int, wis, cha] = scores.map((m) => Number(m[1]));
  const crNum = cr[1]!.includes("/")
    ? Number(cr[1]!.split("/")[0]) / Number(cr[1]!.split("/")[1])
    : Number(cr[1]);
  const skillLine = all.match(/Perícias?\s+([^\n]+)/)?.[1] ?? "";
  const beastSkills: Beast["skills"] = [];
  for (const m of skillLine.matchAll(/([\p{L} ]+?)\s*\+(\d+)/gu)) {
    const sk = skills.find((s) => normalizeText(s.name.pt) === normalizeText(m[1]!));
    if (sk) beastSkills.push([sk.id, Number(m[2])]);
  }
  const saveLine = all.match(/Testes de Resistência\s+([^\n]+)/)?.[1] ?? "";
  const saves: Beast["saves"] = [];
  for (const m of saveLine.matchAll(/(For|Des|Con|Int|Sab|Car)\s*\+(\d+)/g))
    saves.push([SAVE_ABBR[m[1]!.toLowerCase()]!, Number(m[2])]);
  const sensesLine = all.match(/Sen\s?(?:ti)?dos\s+([^\n]+)/)?.[1] ?? "";
  // Traços entre o Nível de Desafio e AÇÕES; ações até REAÇÕES/AÇÕES LENDÁRIAS ou outro título.
  const crAt = lines.findIndex((l) => /(?:Nível de )?Desafio\s+\d/.test(l));
  const actAt = lines.findIndex((l, i) => i > crAt && /^A[CÇ]ÕES$/.test(l.trim()));
  const traitLines = lines.slice(crAt + 1, actAt >= 0 ? actAt : undefined);
  const actionLines: string[] = [];
  if (actAt >= 0)
    for (const l of lines.slice(actAt + 1)) {
      if (isHeading(l.trim())) break;
      actionLines.push(l);
    }
  const actions = paragraphs(actionLines);
  const multi = actions.find((a) => /^Ataques? Múltiplos?$/i.test(a.name));
  const out = {
    name: { pt: titleCase(name), en: titleCase(name) },
    size: SIZES[sizeKey]!,
    cr: crNum,
    ac: Number(ac[1]),
    hp: Number(hp[1]),
    hitDice: (hp[2]!.match(/\d+d\d+/) ?? [hp[2]!])[0]!,
    speed: speedOf(speedLine[1]!),
    abilities: { str: str!, dex: dex!, con: con!, int: int!, wis: wis!, cha: cha! },
    senses: sensesOf(sensesLine),
    skills: beastSkills,
    saves,
    attacks: actions.map(attackOf).filter((a): a is Beast["attacks"][number] => a !== null),
    multiattack: multi ? multi.text.slice(0, 400) : null,
    traits: paragraphs(traitLines)
      .filter((p) => !/^(Perícias?|Sentidos|Idiomas|Linguagens|Testes)/.test(p.name))
      .map((p) => ({ name: { pt: p.name, en: p.name }, text: p.text.slice(0, 1200) })),
    creatureType: /^elemental/i.test(typeLine.trim()) ? ("elemental" as const) : ("beast" as const),
  };
  return out;
}

/**
 * Feras dos blocos de estatísticas do livro. Não repete as do conteúdo aberto (mesmo nome, ou os
 * mesmos números de CA, PV, ND e deslocamento). Só os elementais da Forma Selvagem entram como
 * elementais.
 */
export function bookBeasts(pages: PageText[], srd: ContentPack): BookBeastEntry[] {
  const lines: Array<{ text: string; page: number }> = [];
  for (const p of pages)
    for (const t of p.text.split("\n")) lines.push({ text: untriple(t.trim()), page: p.number });
  const starts: Array<{ at: number; name: string; type: string; page: number }> = [];
  for (let i = 1; i < lines.length; i++) {
    if (!TYPE_RE.test(lines[i]!.text)) continue;
    let j = i - 1;
    while (j >= 0 && !lines[j]!.text) j--;
    const name = lines[j]?.text ?? "";
    if (!isHeading(name)) continue;
    starts.push({ at: i, name, type: lines[i]!.text, page: lines[i]!.page });
  }
  const known = srd.beasts ?? [];
  const seen = new Set(known.map((b) => normalizeText(b.name.pt)));
  const out: BookBeastEntry[] = [];
  starts.forEach((s, k) => {
    const end = Math.min(starts[k + 1] ? starts[k + 1]!.at - 1 : lines.length, s.at + 140);
    const block = lines.slice(s.at + 1, end).map((l) => l.text);
    const parsed = parseBlock(s.name, s.type, block, srd.skills);
    if (!parsed) return;
    if (
      parsed.creatureType === "elemental" &&
      !/^elemental d[oa] (ar|terra|fogo|agua)$/.test(normalizeText(parsed.name.pt))
    )
      return;
    const key = normalizeText(parsed.name.pt);
    // Mesma fera com outro nome na tradução: os mesmos números (CA, PV, ND e os seis atributos).
    const sameNumbers = known.some(
      (b) =>
        b.ac === parsed.ac &&
        b.hp === parsed.hp &&
        b.cr === parsed.cr &&
        (["str", "dex", "con", "int", "wis", "cha"] as const).every(
          (a) => b.abilities[a] === parsed.abilities[a],
        ),
    );
    if (seen.has(key) || sameNumbers) return;
    seen.add(key);
    const id = `livro-${slug(parsed.name.pt)}`;
    const valid = BeastSchema.safeParse({ id, ...parsed });
    if (valid.success) out.push({ entityId: id, page: s.page, data: valid.data });
  });
  return out;
}
