import type {
  ContentPack,
  Effect,
  Feature,
  Race,
  Spell,
  Subclass,
  SubclassSpells,
  Subrace,
  Trait,
} from "@dnd/content-schema";
import { bookSpellId } from "./content";
import { normalize, type PageText } from "./link";
import { supplementSubclasses } from "./supplements";
import { abilitiesIn, bookMeta, linesOf, looksLikeTitle, plain, titleCase, type Line } from "./origins";

/**
 * Conteúdo dos livros do jogador (M33, etapas 3 e 4): espécies, sub-raças e subclasses que não
 * estão no SRD. Como o resto do M33, tudo é "extraído automaticamente", fica só neste computador
 * e aparece marcado "do seu livro". Viram campos só os fatos de regra (tamanho, deslocamento,
 * aumento de atributo, nível de cada característica); o texto fica no banco local.
 */

/** Texto de cada traço/característica, para mostrar na ficha (chave do vínculo `feature`). */
export interface BookFeatureText {
  key: string;
  page: number;
  text: string;
}

export interface BookRaceEntry {
  /** Espécie inteira nova (2024) ou sub-raça nova de uma raça que o app já tem (2014). */
  data: Race | { raceId: string; subrace: Subrace };
  entityId: string;
  page: number;
  texts: BookFeatureText[];
}

export interface BookSubclassEntry {
  /** Nomes da tabela de magias que não foram achados entre as magias do app (para o relatório). */
  missingSpells: string[];
  /** Linha (em `linesOf(pages)`) onde a subclasse começa — para achar listas de opções dela. */
  at: number;
  data: { classId: string; subclass: Subclass; spells?: SubclassSpells };
  entityId: string;
  page: number;
  texts: BookFeatureText[];
}

const slug = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Só as letras: "Pés-Leves" = "PÉS LEVES". */
const letters = (s: string) => normalize(s).replace(/[^a-z]/g, "");

/** "18 metros" → 60 pés; "10,5 metros" → 35 pés (o app guarda pés, como o SRD). */
const feetOf = (m: string) => Math.round(Number(m.replace(",", ".")) / 0.3);

/** Mecânicas simples reconhecidas pelo texto de um traço (o resto fica como texto do livro). */
function traitEffects(text: string): Effect[] {
  const p = plain(text);
  const out: Effect[] = [];
  const dark = /visao no escuro[^.]*?(?:alcance|raio)[^.]*?(\d+(?:,\d+)?) metros/.exec(p);
  if (dark) out.push({ type: "sense", sense: "darkvision", rangeFt: feetOf(dark[1]!) });
  const speed = /deslocamento base de caminhada aumenta para (\d+(?:,\d+)?) metros/.exec(p);
  if (speed) out.push({ type: "speed_set", valueFt: feetOf(speed[1]!) });
  const armor = /proficiencia (?:em|com) armaduras? (leves?)?(?: e )?(medias?)?/.exec(p);
  if (armor?.[1]) out.push({ type: "proficiency", kind: "armor", id: "light-armor" });
  if (armor?.[2]) out.push({ type: "proficiency", kind: "armor", id: "medium-armor" });
  return out;
}

const TRAIT = /^([\p{Lu}][^.:]{2,45})\.\s+(.*)$/u;

/** Traços no formato "Nome. Texto…" (o texto continua nas linhas de baixo). */
function traitsOf(lines: Line[], idPrefix: string, keyOf: (traitId: string) => string) {
  const traits: Trait[] = [];
  const texts: BookFeatureText[] = [];
  let cur: { name: string; page: number; text: string[] } | null = null;
  let options = false;
  const flush = () => {
    if (!cur) return;
    const text = cur.text.join("\n");
    const effects = traitEffects(text);
    let id = `${idPrefix}-${slug(cur.name)}`;
    while (traits.some((t) => t.id === id)) id += "-2";
    traits.push({
      id,
      name: { pt: cur.name, en: cur.name },
      effects,
      choices: [],
      mechanics: effects.length ? "partial" : "pending",
    });
    texts.push({ key: keyOf(id), page: cur.page, text });
    cur = null;
  };
  for (const l of lines) {
    const m = TRAIT.exec(l.line);
    if (m && !options && looksLikeTitle(m[1]!)) {
      flush();
      cur = { name: m[1]!, page: l.page, text: [l.line] };
    } else if (cur) cur.text.push(l.line);
    // "Aqui estão as opções:" — o que vem depois são opções do traço, não traços novos.
    if (cur && /:\s*$/.test(l.line)) options = true;
  }
  flush();
  return { traits, texts };
}

const isUpperTitle = (s: string) =>
  s.length >= 4 &&
  s.length <= 45 &&
  s === s.toUpperCase() &&
  /[A-ZÀ-Ú]{3}/.test(s) &&
  !/\d/.test(s) &&
  !s.includes(":");

// ───────────────────────────── Espécies ─────────────────────────────

/** 2024: "Traços de Aasimar" / "Tipo de Criatura: …" / "Tamanho: …" / "Deslocamento: 9 metros" / traços. */
function races2024(all: Line[], srd: ContentPack): BookRaceEntry[] {
  const known = new Set(srd.races.map((r) => normalize(r.name.pt)));
  const starts: number[] = [];
  for (let i = 0; i < all.length - 1; i++)
    if (/^traços de /iu.test(all[i]!.line) && /^tipo de criatura:/.test(plain(all[i + 1]!.line)))
      starts.push(i);
  const out: BookRaceEntry[] = [];
  starts.forEach((s, k) => {
    const name = all[s]!.line.replace(/^traços de /iu, "").trim();
    if (!name || known.has(normalize(name))) return;
    const block = all.slice(s + 1, Math.min(starts[k + 1] ?? all.length, s + 90));
    const field = (label: string) => {
      const i = block.findIndex((l) => plain(l.line).startsWith(`${label}:`));
      if (i < 0) return { at: -1, text: "" };
      let text = block[i]!.line;
      let j = i + 1;
      while (j < block.length && !/^[^.]{2,40}:/.test(block[j]!.line) && !TRAIT.test(block[j]!.line)) {
        text += ` ${block[j]!.line}`;
        j++;
      }
      return { at: j, text: plain(text) };
    };
    const size = field("tamanho");
    const speed = field("deslocamento");
    const sizes = [
      ...(/\bmedio\b/.test(size.text) ? (["medium"] as const) : []),
      ...(/\bpequeno\b/.test(size.text) ? (["small"] as const) : []),
    ];
    const m = /(\d+(?:,\d+)?) metros/.exec(speed.text);
    if (!sizes.length || !m) return;
    const id = bookSpellId(name);
    // Os traços acabam onde começa a próxima espécie (título sozinho seguido de descrição).
    const traitLines = block.slice(Math.max(size.at, speed.at));
    const end = traitLines.findIndex(
      (l, i) => i > 0 && looksLikeTitle(l.line) && !TRAIT.test(l.line) && l.line.split(" ").length <= 3,
    );
    const { traits, texts } = traitsOf(
      end > 0 ? traitLines.slice(0, end) : traitLines,
      id,
      (t) => `raca/${t}`,
    );
    out.push({
      entityId: id,
      page: all[s]!.page,
      texts,
      data: {
        id,
        ...bookMeta("2024"),
        kind: "race",
        name: { pt: name, en: name },
        sizeOptions: [...sizes],
        speedFt: feetOf(m[1]!),
        effects: [],
        choices: [],
        traits,
        subraceLabel: null,
        subraces: [],
      },
    });
  });
  return out;
}

/** 2014: sub-raças ("ANÃO DA MONTANHA" + descrição + "Aumento no Valor de Habilidade. …") das raças do app. */
function subraces2014(all: Line[], srd: ContentPack): BookRaceEntry[] {
  const stem = (s: string) =>
    plain(s)
      .split(/[^a-z]+/)
      .filter(Boolean)
      .map((w) => w.slice(0, 2)) // "ANÕES" × "Anão": só as duas primeiras letras batem
      .join(" ");
  const knownSub = new Set(srd.races.flatMap((r) => r.subraces.map((s) => letters(s.name.pt))));
  const out: BookRaceEntry[] = [];
  let race: (typeof srd.races)[number] | null = null;
  for (let i = 0; i < all.length; i++) {
    const line = all[i]!.line;
    const heading = /^TRAÇOS RACIAIS D[OAE]S? (.+)$/u.exec(line);
    if (heading) {
      const want = stem(heading[1]!);
      race = srd.races.find((r) => stem(r.name.pt) === want) ?? null;
      continue;
    }
    if (!race || !race.subraceLabel || !isUpperTitle(line) || /^TRAÇOS/u.test(line)) continue;
    const asi = all
      .slice(i + 1, i + 30)
      .findIndex((l) => plain(l.line).startsWith("aumento no valor de habilidade."));
    if (asi < 0) continue;
    // Nada de outro título no caminho: o aumento é desta sub-raça.
    if (all.slice(i + 1, i + 1 + asi).some((l) => isUpperTitle(l.line))) continue;
    const name = titleCase(line);
    if (knownSub.has(letters(name))) continue;
    const start = i + 1 + asi;
    let end = start + 1;
    while (end < all.length && end < start + 60 && !isUpperTitle(all[end]!.line)) end++;
    const body = all.slice(start, end);
    const bonuses = /seu valor de ([^.]*?) aumenta em (\d)/.exec(plain(body.map((l) => l.line).join(" ")));
    const id = bookSpellId(name);
    const { traits, texts } = traitsOf(
      body.filter((l, k) => k > 0 || !plain(l.line).startsWith("aumento no valor")),
      id,
      (t) => `raca/${t}`,
    );
    // O traço do aumento de atributo vira efeito da sub-raça, não traço. Traço com o mesmo nome de um
    // que o app já tem nesta raça (ex.: Treinamento Élfico com Armas) usa a mecânica já conferida.
    const knownTraits = [...race.traits, ...race.subraces.flatMap((s) => s.traits)];
    const realTraits = traits
      .filter((t) => !/^aumento no valor/.test(normalize(t.name.pt)))
      .map((t) => {
        const same = knownTraits.find((k) => letters(k.name.pt) === letters(t.name.pt));
        return same ? { ...t, effects: same.effects, choices: same.choices, mechanics: same.mechanics } : t;
      });
    out.push({
      entityId: `${race.id}/${id}`,
      page: all[i]!.page,
      texts,
      data: {
        raceId: race.id,
        subrace: {
          id,
          name: { pt: name, en: name },
          effects: bonuses
            ? abilitiesIn(bonuses[1]!).map((ability) => ({
                type: "ability_bonus" as const,
                ability,
                value: Number(bonuses[2]),
              }))
            : [],
          traits: realTraits,
        },
      },
    });
    i = end - 1;
  }
  return out;
}

export function bookRaces(pages: PageText[], edition: "2014" | "2024", srd: ContentPack): BookRaceEntry[] {
  const all = linesOf(pages);
  return edition === "2024" ? races2024(all, srd) : subraces2014(all, srd);
}

// ───────────────────────────── Subclasses ─────────────────────────────

/** "proteção contra o bem e mal" = "Proteção contra o Bem e o Mal": só as palavras que contam. */
const spellKey = (name: string) =>
  plain(name)
    .replace(/\s*\/\s*/g, "/")
    .replace(/[^a-z/ ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !["o", "a", "os", "as", "e", "de", "do", "da", "dos", "das", "contra"].includes(w))
    .join(" ");

/**
 * Tabela de magias de uma subclasse ("Nível de Clérigo | Magias" e linhas "1° comando, identificação"
 * ou "3 Heroísmo, Raio Guia"). "Nível de Magia" (Magias Expandidas do bruxo 2014) é por círculo:
 * entra na lista da classe a partir do nível de bruxo que conjura aquele círculo (2n − 1).
 * Devolve também os nomes que não foram achados entre as magias do app.
 */
/** Nomes de magias em outras traduções → id do app (só nomes; conferidos nos suplementos). */
const SPELL_ALIASES: Array<[string, string]> = [
  ["Toque Necrótico", "chill-touch"],
  ["Raio Guia", "guiding-bolt"],
  ["Auxílio", "aid"],
  ["Crescimento de Plantas", "plant-growth"],
  ["Remeter", "sending"],
  ["Aprimorar Atributo", "enhance-ability"],
  ["Celeridade", "haste"],
  ["Contramagia", "counterspell"],
  ["Indetectável", "nondetection"],
  ["Escudo Ardente", "fire-shield"],
  ["Vínculo de Proteção", "warding-bond"],
];

export function spellTable(
  lines: string[],
  classId: string,
  subclassId: string,
  spells: Spell[],
): { spells: SubclassSpells | null; missing: string[] } {
  const byKey = new Map(spells.map((sp) => [spellKey(sp.name.pt), sp.id]));
  // Outras traduções do mesmo nome (os suplementos não usam os nomes do SRD em português).
  for (const [alias, id] of SPELL_ALIASES)
    if (!byKey.has(spellKey(alias)) && spells.some((sp) => sp.id === id)) byKey.set(spellKey(alias), id);
  const rows: Array<[number, string[]]> = [];
  const missing: string[] = [];
  let expanded = false;
  for (let i = 0; i < lines.length; i++) {
    const head = /^n[ií]vel de (\p{L}+)/iu.exec(lines[i]!);
    if (!head || /^n[ií]vel \d/iu.test(lines[i]!)) continue;
    expanded = plain(head[1]!) === "magia";
    for (let j = i + 1; j < lines.length; j++) {
      const row = /^(\d{1,2})\s*[°º]?\s+(.+)$/u.exec(lines[j]!);
      if (!row) break;
      let text = row[2]!;
      // A linha continua embaixo: "…Presença Régia de" / "Yolande", "Fagulha Estelar," / "Raio Lunar".
      // Também quando o último nome ainda não é uma magia ("Sono, Força" / "Fantasmagórica").
      const lastKnown = () => byKey.has(spellKey(text.split(/,\s*/).at(-1)!));
      while (
        lines[j + 1] &&
        !/^\d/.test(lines[j + 1]!) &&
        !/^n[ií]vel \d+:/iu.test(lines[j + 1]!) &&
        lines[j + 1]!.length <= 60 &&
        !lines[j + 1]!.includes(".") &&
        (/(,|\s(de|do|da|dos|das|e|em|o|a|os|as))$/u.test(text) ||
          /^(\p{Ll}|(de|do|da|dos|das) )/u.test(lines[j + 1]!) ||
          !lastKnown())
      )
        text += ` ${lines[++j]!}`;
      const ids: string[] = [];
      for (const name of text.split(/,\s*/)) {
        const id = byKey.get(spellKey(name));
        if (id) ids.push(id);
        else if (name.trim() && !/\d/.test(name)) missing.push(name.trim()); // "D6 4": outra tabela
      }
      const n = Number(row[1]);
      const level = expanded ? 2 * n - 1 : n;
      if (ids.length && level >= 1 && level <= 20) rows.push([level, ids]);
      i = j;
    }
    if (rows.length) break; // uma tabela por subclasse
  }
  if (!rows.length) return { spells: null, missing };
  return {
    spells: {
      classId,
      subclassId,
      mode: expanded ? "expanded" : "prepared",
      choiceId: null,
      lists: { all: rows },
    },
    missing,
  };
}

function makeSubclass(
  classId: string,
  name: string,
  features: Array<{ name: string; level: number; page: number; text: string }>,
): { subclass: Subclass; texts: BookFeatureText[] } {
  const id = bookSpellId(name);
  const out: Feature[] = [];
  const texts: BookFeatureText[] = [];
  for (const f of features) {
    let fid = `${id}-${slug(f.name)}`;
    if (out.some((x) => x.id === fid)) fid += `-${f.level}`;
    while (out.some((x) => x.id === fid)) fid += "-2";
    out.push({
      id: fid,
      name: { pt: f.name, en: f.name },
      level: f.level,
      effects: [],
      choices: [],
      mechanics: "pending",
    });
    texts.push({ key: `${classId}/${fid}`, page: f.page, text: f.text });
  }
  return { subclass: { id, name: { pt: name, en: name }, features: out }, texts };
}

/** Subclasse que o app já tem (mesmo nome, ou duas características com o mesmo nome). */
function alreadyKnown(srd: ContentPack, classId: string, name: string, featureNames: string[]) {
  const cls = srd.classes.find((c) => c.id === classId);
  const mine = new Set(featureNames.map(normalize));
  return (cls?.subclasses ?? []).some((s) => {
    const same = s.features.filter((f) => mine.has(normalize(f.name.pt))).length;
    return normalize(s.name.pt) === normalize(name) || (same >= 2 && same * 2 >= mine.size);
  });
}

/** 2024: "Subclasses de Bardo" … "Colégio da Dança" / frase de efeito / descrição / "Nível 3: …". */
function subclasses2024(all: Line[], srd: ContentPack, spells: Spell[]): BookSubclassEntry[] {
  const classByName = new Map(srd.classes.map((c) => [normalize(c.name.pt), c.id]));
  const isTagline = (s: string) =>
    /^\p{Lu}/u.test(s) && s.length <= 80 && !/[.:;,]/.test(s) && s.split(/\s+/).length >= 3;
  const isChapter = (s: string) => /^(\p{Lu}\p{Ll}+)\1$/u.test(s); // "BruxoBruxo"
  const out: BookSubclassEntry[] = [];
  let classId: string | null = null;
  /** Nomes listados em "Esta seção apresenta as subclasses A, B, C e D." */
  let listed: string[] = [];
  const words = (x: string) =>
    plain(x)
      .split(/[^a-z]+/)
      .filter((w) => w.length > 2)
      .sort()
      .join(" ");
  const starts: Array<{ i: number; classId: string }> = [];
  for (let i = 0; i < all.length - 1; i++) {
    const line = all[i]!.line;
    const group = /^Subclasses de (.+)$/u.exec(line);
    if (group) {
      classId = classByName.get(normalize(group[1]!)) ?? null;
      const para = all
        .slice(i + 1, i + 14)
        .map((l) => l.line)
        .join(" ");
      const names = /apresenta as subclasses (.+?)\./u.exec(para)?.[1] ?? "";
      listed = names
        .split(/,\s*|\s+e\s+/u)
        .map(words)
        .filter(Boolean);
      continue;
    }
    if (isChapter(line)) classId = null;
    if (!classId || line.includes(":") || line === line.toUpperCase() || !isTagline(all[i + 1]!.line))
      continue;
    // Com a lista do livro, só vale o nome listado; sem ela, um título seguido de frase de efeito.
    if (listed.length ? !listed.includes(words(line)) : !looksLikeTitle(line)) continue;
    if (/^(subclasse|magias)\b/.test(plain(line))) continue;
    const firstLevel = all.slice(i + 2, i + 40).findIndex((l) => /^Nível \d+: /u.test(l.line));
    if (firstLevel < 0) continue;
    if (starts.some((x) => x.classId === classId && words(all[x.i]!.line) === words(line))) continue;
    starts.push({ i, classId });
  }
  starts.forEach((s, k) => {
    let end = Math.min(starts[k + 1]?.i ?? all.length, s.i + 400);
    const stop = all
      .slice(s.i + 1, end)
      .findIndex((l) => isChapter(l.line) || /^Subclasses de /u.test(l.line));
    if (stop >= 0) end = s.i + 1 + stop;
    const features: Array<{ name: string; level: number; page: number; text: string }> = [];
    const body = all.slice(s.i + 2, end);
    for (let b = 0; b < body.length; b++) {
      const l = body[b]!;
      const m = /^Nível (\d+): (.+)$/u.exec(l.line);
      if (m && Number(m[1]) >= 2 && Number(m[1]) <= 20) {
        let name = m[2]!.trim();
        // "Nível 3: Magias do" / "Juramento da Vingança": o nome continua na linha de baixo.
        if (/\s(de|do|da|dos|das|em|com|e|a|o|no|na)$/u.test(name) && body[b + 1])
          name += ` ${body[++b]!.line}`;
        features.push({ name, level: Number(m[1]), page: l.page, text: `Nível ${m[1]}: ${name}` });
      } else if (features.length) features.at(-1)!.text += `\n${l.line}`;
    }
    const name = all[s.i]!.line;
    if (
      features.length < 2 ||
      alreadyKnown(
        srd,
        s.classId,
        name,
        features.map((f) => f.name),
      )
    )
      return;
    const made = makeSubclass(s.classId, name, features);
    const table = spellTable(
      all.slice(s.i, end).map((l) => l.line),
      s.classId,
      made.subclass.id,
      spells,
    );
    out.push({
      entityId: `${s.classId}/${made.subclass.id}`,
      page: all[s.i]!.page,
      texts: made.texts,
      missingSpells: table.missing,
      at: s.i,
      data: {
        classId: s.classId,
        subclass: made.subclass,
        ...(table.spells ? { spells: table.spells } : {}),
      },
    });
  });
  return dedupe(out);
}

/**
 * 2014: títulos em CAIXA ALTA. Em cada capítulo de classe ("BÁRBARO"), as subclasses vêm depois do
 * último título com o nome do grupo ("CAMINHO PRIMITIVO", "COLÉGIOS DE BARDO"…). Uma subclasse é um
 * título cuja primeira característica (pulando listas de magias) diz o nível de subclasse da classe.
 */
function subclasses2014(all: Line[], srd: ContentPack, spells: Spell[]): BookSubclassEntry[] {
  const stems = (s: string) =>
    plain(s)
      .split(/[^a-z]+/)
      .filter((w) => w.length > 2)
      .map((w) => w.slice(0, 4))
      .join(" ");
  const classByName = new Map(srd.classes.map((c) => [plain(c.name.pt), c]));
  // Títulos, com a classe do capítulo e o texto até o próximo título.
  const heads: Array<{ i: number; title: string; page: number; cls: string | null; body: string }> = [];
  let cls: string | null = null;
  for (let i = 0; i < all.length; i++) {
    const line = all[i]!.line;
    // Aqui vale título com dois-pontos ("CANALIZAR DIVINDADE: LER PENSAMENTOS").
    if (!isUpperTitle(line.replace(/:/g, ""))) continue;
    const c = classByName.get(plain(line));
    if (c) cls = c.id;
    heads.push({ i, title: line, page: all[i]!.page, cls, body: "" });
  }
  heads.forEach((h, k) => {
    const end = heads[k + 1]?.i ?? all.length;
    h.body = all
      .slice(h.i + 1, end)
      .map((l) => l.line)
      .join(" ");
  });
  const levelOf = (body: string) => {
    // "(11° nível Requerido)" é pré-requisito de uma opção, não o nível da característica.
    const text = plain(body)
      .replace(/\(\d+\s*[°ºo]\s*nivel requerido\)/g, "")
      .replace(/pre-?requisito[^.]*\./g, "");
    const m = /(\d+)\s*[°ºo]\s*n[ií]vel/.exec(text.slice(0, 400));
    return m ? Number(m[1]) : null;
  };
  const isSpellList = (t: string) => /^(magias|lista|dogmas)\b/.test(plain(t));
  const out: BookSubclassEntry[] = [];
  for (const c of srd.classes) {
    const chapter = heads.map((h, k) => ({ ...h, k })).filter((h) => h.cls === c.id);
    if (!chapter.length) continue;
    const label = stems(c.subclassLabel.pt);
    const group = chapter.filter((h) => stems(h.title) === label).at(-1);
    if (!group) continue;
    // As subclasses ficam logo depois do título do grupo (algumas páginas); o capítulo da última
    // classe emendaria no resto do livro.
    const region = chapter.filter((h) => h.k > group.k && h.page <= group.page + 8);
    /** Título de subclasse em j? Devolve onde começa a primeira característica. */
    const isStart = (j: number): { first: number; titleEnd: number } | null => {
      let t = j + 1;
      // O título pode continuar na linha de baixo ("CONCLAVE DO RASTREADOR" / "SUBTERRÂNEO").
      if (!region[j]!.body.trim() && region[t] && levelOf(region[t]!.title) === null) t++;
      if (levelOf(region[t - 1]!.body) !== null) return null;
      let n = t;
      while (region[n] && isSpellList(region[n]!.title)) n++;
      return region[n] && levelOf(region[n]!.body) === c.subclassLevel ? { first: n, titleEnd: t } : null;
    };
    for (let j = 0; j < region.length; j++) {
      const start = isStart(j);
      if (start === null) continue;
      const name = titleCase(
        region
          .slice(j, start.titleEnd)
          .map((h) => h.title)
          .join(" "),
      );
      const features: Array<{ name: string; level: number; page: number; text: string }> = [];
      let level = c.subclassLevel;
      let lastPage = region[start.first]!.page;
      let k = start.first;
      for (; k < region.length; k++) {
        const h = region[k]!;
        // Outra subclasse só começa depois que esta passou do primeiro nível.
        if (k > start.first && level > c.subclassLevel && isStart(k) !== null) break;
        if (h.page > lastPage + 1) break;
        if (isSpellList(h.title)) continue;
        // Título quebrado em duas linhas ("CANALIZAR DIVINDADE:" / "BÊNÇÃO DO DEUS DA GUERRA").
        if (!h.body.trim() && region[k + 1]) {
          region[k + 1] = { ...region[k + 1]!, title: `${h.title} ${region[k + 1]!.title}` };
          continue;
        }
        const explicit = levelOf(h.body);
        if (explicit !== null && explicit < level) break; // nível voltou: acabou a subclasse
        // Quadro sem nível depois das características altas ("O DRUIDA E OS DEUSES").
        if (explicit === null && level > c.subclassLevel) break;
        if (explicit !== null) {
          level = explicit;
          lastPage = h.page;
        }
        features.push({ name: titleCase(h.title), level, page: h.page, text: `${h.title}\n${h.body}` });
      }
      const page = region[j]!.page;
      const j0 = j;
      j = Math.max(j, k - 1);
      // Uma subclasse de verdade dá características em pelo menos três níveis diferentes (isso
      // descarta listas como a das Invocações Místicas). Com menos, só se o nome segue o
      // padrão das outras subclasses da classe ("CAMINHO DOS QUATRO ELEMENTOS" × "Caminho da Sombra").
      const levels = new Set(features.map((f) => f.level)).size;
      const firstWord = (x: string) =>
        plain(x)
          .split(/[^a-z]+/)
          .find((w) => w.length > 2) ?? "";
      const siblings = [
        ...c.subclasses.map((x) => x.name.pt),
        ...out.filter((o) => o.data.classId === c.id).map((o) => o.data.subclass.name.pt),
      ];
      if (levels < 3 && !siblings.some((x) => firstWord(x) === firstWord(name))) continue;
      if (
        alreadyKnown(
          srd,
          c.id,
          name,
          features.map((f) => f.name),
        )
      )
        continue;
      const made = makeSubclass(c.id, name, features);
      // A tabela de magias fica entre o título da subclasse e a última característica.
      // Só as linhas dos títulos de lista de magias desta subclasse ("MAGIAS DO DOMÍNIO DA LUZ").
      const tableLines = region
        .slice(j0, k)
        .filter((h) => isSpellList(h.title))
        .flatMap((h) => all.slice(h.i, heads[h.k + 1]?.i ?? h.i + 12).map((l) => l.line));
      const table = spellTable(tableLines, c.id, made.subclass.id, spells);
      out.push({
        entityId: `${c.id}/${made.subclass.id}`,
        page,
        texts: made.texts,
        missingSpells: table.missing,
        at: region[j0]!.i,
        data: { classId: c.id, subclass: made.subclass, ...(table.spells ? { spells: table.spells } : {}) },
      });
    }
  }
  return dedupe(out);
}

function dedupe<T extends { entityId: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter((x) => (seen.has(x.entityId) ? false : (seen.add(x.entityId), true)));
}

export function bookSubclasses(
  pages: PageText[],
  edition: "2014" | "2024",
  srd: ContentPack,
  /** Magias para achar as da tabela pelo nome: as do app e as lidas deste livro. */
  spells: Spell[] = srd.spells,
): BookSubclassEntry[] {
  const all = linesOf(pages);
  if (edition === "2024") return subclasses2024(all, srd, spells);
  // Livros do jogador e, se não acharem nada, os suplementos (Xanathar, Tasha).
  const main = subclasses2014(all, srd, spells);
  const extra = supplementSubclasses(all, srd, spells).filter(
    (x) => !main.some((m) => m.entityId === x.entityId),
  );
  return [...main, ...extra];
}
