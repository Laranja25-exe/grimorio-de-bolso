import type { ContentPack, Feature, Spell } from "@dnd/content-schema";
import { spellTable, type BookFeatureText, type BookSubclassEntry } from "./classes";
import { bookSpellId } from "./content";
import { normalize } from "./link";
import { plain, titleCase, type Line } from "./origins";

/**
 * Subclasses dos suplementos 2014 (Guia de Xanathar, Caldeirão de Tasha), 0.5.13. Os livros do
 * jogador põem cada subclasse logo depois do título do grupo ("CÍRCULOS DRUÍDICOS"); os suplementos
 * não, então aqui há dois leitores:
 *
 * - **Tabela** (Xanathar): "CARACTERÍSTICAS DO CÍRCULO DOS SONHOS" / "Nível de Druida Característica"
 *   / "22 Bálsamo da Corte de Verão" … O "º" do nível costuma sair como um algarismo ("22" = 2º,
 *   "19" = 1º, "3!!" = 3º); a sequência crescente a partir do nível da subclasse decide.
 * - **Etiqueta** (Tasha): "Mapa Estelar" / "Característica de 2º nível do Círculo das Estrelas"; a
 *   classe é a do capítulo (página que começa com o nome da classe).
 *
 * Como o resto do M33, só nomes e níveis viram campos; o texto fica no banco local.
 */

const CLASS_ALIASES: Record<string, string> = { guardiao: "ranger", patrulheiro: "ranger", bruxo: "warlock" };

const slug = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const letters = (s: string) => normalize(s).replace(/[^a-z]/g, "");

/** Semelhança de 0 a 1 (Levenshtein normalizado). */
export function similarity(a: string, b: string): number {
  if (!a.length || !b.length) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return 1 - row[b.length]! / Math.max(a.length, b.length);
}

/** Vocabulário do próprio livro (palavras que aparecem pelo menos duas vezes). */
function vocabulary(all: Line[]): Set<string> {
  const count = new Map<string, number>();
  for (const l of all)
    for (const w of l.line.toLowerCase().match(/[a-zà-ÿ]+/g) ?? []) count.set(w, (count.get(w) ?? 0) + 1);
  return new Set(
    [...count].filter(([w, n]) => n >= 2 && (w.length > 1 || w === "e" || w === "o")).map(([w]) => w),
  );
}

/**
 * Título com espaços quebrados pelo PDF ("C OLÉ G I O D O GLA M O U R"): junta as letras e separa de
 * novo com as palavras do livro ("colégio do glamour"). Sem uma divisão completa, devolve o original.
 */
export function respace(title: string, vocab: Set<string>): string {
  const tokens = title.trim().split(/\s+/);
  if (!isBroken(title)) return title;
  const s = tokens.join("").toLowerCase();
  // Programação dinâmica: menor número de palavras conhecidas.
  const best: Array<string[] | null> = Array.from({ length: s.length + 1 }, () => null);
  best[0] = [];
  for (let i = 1; i <= s.length; i++)
    for (let j = Math.max(0, i - 20); j < i; j++) {
      const w = s.slice(j, i);
      if (best[j] && vocab.has(w) && (!best[i] || best[j]!.length + 1 < best[i]!.length))
        best[i] = [...best[j]!, w];
    }
  return best[s.length] ? best[s.length]!.join(" ").toUpperCase() : title;
}

const STOP = new Set(["de", "da", "do", "das", "dos", "e", "o", "a"]);
const isBroken = (title: string) =>
  title
    .trim()
    .split(/\s+/)
    .some((t) => t.length <= 2 && !STOP.has(t.toLowerCase()));

/** "Manto da Inspi ração" → "Manto da Inspiração"; tira letra solta do começo ("Q Lâminas"). */
export function fixWords(name: string, vocab: Set<string>): string {
  const tokens = name.split(" ").filter(Boolean);
  if (tokens.length > 1 && tokens[0]!.length === 1 && !STOP.has(tokens[0]!.toLowerCase())) tokens.shift();
  const out: string[] = [];
  for (let x = 0; x < tokens.length; x++) {
    const t = tokens[x]!;
    const next = tokens[x + 1];
    const known = (w: string) => vocab.has(w.toLowerCase()) || STOP.has(w.toLowerCase());
    // Palavra partida: junta se a junção é conhecida, ou se o pedaço de baixo começa em minúscula
    // e um dos dois não existe no livro ("Vigi lante", "I nquebrável").
    const lowerNext = !!next && /^\p{Ll}/u.test(next) && /^\p{Lu}/u.test(t);
    if (next && (known(t + next) || lowerNext) && (!known(t) || !known(next))) {
      out.push(t + next);
      x++;
    } else out.push(t);
  }
  return out.join(" ");
}

/** Nome de característica de verdade: metade das palavras conhecidas pelo livro, sem lixo do PDF. */
function looksLikeName(name: string, vocab: Set<string>): boolean {
  const words = name.split(" ").filter(Boolean);
  if (name.length < 3 || !words.length) return false;
  const known = words.filter((w) => vocab.has(w.toLowerCase()) || STOP.has(w.toLowerCase())).length;
  return known * 2 >= words.length && /\p{L}{3}/u.test(name);
}

const vocabOk = (name: string, vocab: Set<string>) =>
  name.split(" ").every((w) => vocab.has(w.toLowerCase()) || STOP.has(w.toLowerCase()));

const isCleanTitle = (s: string) =>
  s.length >= 4 && s.length <= 45 && s === s.toUpperCase() && !/[^A-ZÀ-Ú -]/.test(s.replace(/-+$/, ""));

/** Nível "da tabela": candidatos de cada número (com ou sem o algarismo que era o "º"). */
function levelsOf(rows: string[], first: number): number[] | null {
  const out: number[] = [];
  for (const d of rows) {
    const opts = [Number(d)];
    if (d.length >= 2) opts.push(Number(d.slice(0, -1)));
    const prev = out.at(-1);
    const ok = opts.filter((n) => n >= 1 && n <= 20 && (prev === undefined ? n === first : n > prev));
    if (!ok.length) return null;
    out.push(Math.min(...ok));
  }
  return out;
}

const cleanFeature = (s: string) =>
  s
    .replace(/\([^)]*\)?/g, "")
    .replace(/[ºª°]/g, "")
    .replace(/[^\p{L}\s'’:-]/gu, "")
    .replace(/(^|\s)-+|-+(\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

interface Found {
  classId: string;
  name: string;
  at: number;
  page: number;
  features: Array<{ name: string; level: number; page: number; text: string }>;
}

/** Xanathar: tabela de características da subclasse. */
function fromTables(all: Line[], srd: ContentPack, vocab: Set<string>): Found[] {
  const classByName = new Map(srd.classes.map((c) => [plain(c.name.pt), c]));
  const out: Found[] = [];
  for (let i = 0; i + 1 < all.length; i++) {
    const head = /^CARACTE.{0,6}STICAS? D[OAE]S?\s+(.+)$/.exec(all[i]!.line);
    if (!head) continue;
    // "Nível de Druida Característica", às vezes em duas linhas ("Nível de" / "Bruxo Característica").
    let headerEnd = i + 1;
    let lvLine = all[i + 1]!.line;
    if (/^N[íi]vel d[eoa]s?$/i.test(lvLine) && all[i + 2]) {
      lvLine += ` ${all[i + 2]!.line}`;
      headerEnd = i + 2;
    }
    const lv = /^N[íi]vel d[eoa]s?\s+(\S+)\s+Caracter/i.exec(lvLine);
    if (!lv) continue;
    const cls = classByName.get(plain(lv[1]!));
    if (!cls) continue;
    // Linhas da tabela: "22 Bálsamo…" e continuações, até a primeira linha vazia depois de começar.
    // Linha sem número que não continua a anterior (sem vírgula no fim) é outra linha da tabela,
    // com o nível perdido pelo PDF: ele sai do texto da característica ("No 7º nível").
    const rows: Array<{ n: string | null; names: string }> = [];
    let k = headerEnd + 1;
    for (; k < all.length && k < i + 30; k++) {
      const t = all[k]!.line;
      if (!t) {
        if (rows.length) break;
        continue;
      }
      if (/^[º°ª·]$/.test(t)) continue;
      const m = /^(\d{1,3})\s*[ºª°]?[^\s\p{L}]*\s*(.*)$/u.exec(t);
      if (m && m[2]) rows.push({ n: m[1]!, names: m[2] });
      else if (rows.length && /^\p{Lu}/u.test(t) && !isCleanTitle(t)) {
        if (/,\s*$/.test(rows.at(-1)!.names)) rows.at(-1)!.names += ` ${t}`;
        else rows.push({ n: null, names: t });
      } else if (rows.length) break;
    }
    const numbered = rows.filter((r) => r.n !== null);
    const known = levelsOf(
      numbered.map((r) => r.n!),
      cls.subclassLevel,
    );
    if (!known || !known.length) continue;
    // Nível de cada linha (null = perdido; vem do texto da característica mais abaixo).
    let ni = 0;
    const levels: Array<number | null> = rows.map((r) => (r.n === null ? null : known[ni++]!));
    // Nome: um título limpo parecido logo antes (o da tabela às vezes sai embaralhado).
    let name = head[1]!;
    let best = 0.75;
    for (let j = Math.max(0, i - 80); j < i; j++) {
      const c = all[j]!.line;
      if (!isCleanTitle(c)) continue;
      const r = similarity(letters(c), letters(head[1]!));
      if (r >= best) [best, name] = [r, c.replace(/-+$/, "")];
    }
    const tries = [respace(name, vocab), respace(head[1]!, vocab)];
    name = tries.find((t) => !isBroken(t)) ?? tries[0]!;
    name = titleCase(name.toLowerCase());
    const features = rows.flatMap((r, x) =>
      r.names
        .split(",")
        .map((f) => fixWords(cleanFeature(f), vocab))
        .filter((f) => looksLikeName(f, vocab))
        .map((f) => ({ name: f, level: levels[x] ?? 0, page: all[i]!.page, text: f })),
    );
    // Texto de cada característica: do título dela (maiúsculas) até o próximo título conhecido.
    const heads = features.map((f) => {
      for (let j = k; j < Math.min(all.length, k + 220); j++) {
        const t = all[j]!.line;
        if (t.length > 3 && t === t.toUpperCase() && similarity(letters(t), letters(f.name)) >= 0.85)
          return j;
      }
      return -1;
    });
    features.forEach((f, x) => {
      const at = heads[x]!;
      if (at < 0) return;
      if (!f.level) {
        const m = /(\d{1,2})\s*[°ºo]?\s*n[íi]vel/i.exec(
          all
            .slice(at, at + 8)
            .map((l) => l.line)
            .join(" ")
            .replace(/[°º]\s*/g, ""),
        );
        if (m) f.level = Number(m[1]);
      }
      const next = heads.filter((h) => h > at).sort((a, b) => a - b)[0] ?? Math.min(all.length, at + 40);
      f.page = all[at]!.page;
      f.text = all
        .slice(at, next)
        .map((l) => l.line)
        .join("\n");
    });
    // Nome ainda estranho: a tabela costuma repetir ("Magia do Exterminador de Monstros").
    const own = features
      .map((f) => /^Magias? d[oae]s? (.+)$/i.exec(f.name)?.[1])
      .find((x) => x && similarity(letters(x), letters(name)) >= 0.8);
    if (own && !vocabOk(name, vocab)) name = titleCase(own.toLowerCase());
    // Ordem dos níveis tem que fazer sentido; característica sem nível achado fica de fora.
    const ok = features.filter((f) => f.level >= cls.subclassLevel && f.level <= 20);
    out.push({ classId: cls.id, name, at: i, page: all[i]!.page, features: ok });
  }
  return out;
}

/** Tasha: "Nome da característica" / "Característica de 2º nível do Círculo das Estrelas". */
function fromTags(all: Line[], srd: ContentPack): Found[] {
  const classByName = new Map(srd.classes.map((c) => [plain(c.name.pt), c]));
  // Nomes de classe de outras traduções ("Guardião" no lugar de Patrulheiro).
  for (const [alias, id] of Object.entries(CLASS_ALIASES)) {
    const c = srd.classes.find((x) => x.id === id);
    if (c && !classByName.has(alias)) classByName.set(alias, c);
  }
  const TAG = /^Caracter[íi]stica de (\d{1,2})\s*[°ºo]?\s*n[íi]vel d[oae]s?\s+(.+)$/iu;
  const tags: Array<{ i: number; level: number; who: string; classId: string | null }> = [];
  let chapter: string | null = null;
  for (let i = 0; i < all.length; i++) {
    const l = all[i]!.line;
    const prev = all[i - 1];
    // Capítulo de classe: página que começa com o nome da classe.
    const c = classByName.get(plain(l));
    if (c && (!prev || prev.page !== all[i]!.page)) chapter = c.id;
    const m = TAG.exec(l);
    if (m) tags.push({ i, level: Number(m[1]), who: m[2]!.trim(), classId: chapter });
  }
  // Subclasses: nomes que aparecem com o nível da subclasse da classe do capítulo.
  const names = new Map<string, { classId: string; display: string }>();
  for (const t of tags) {
    const cls = srd.classes.find((c) => c.id === t.classId);
    if (!cls || t.level !== cls.subclassLevel) continue;
    if (/[,;]| que /.test(t.who) || classByName.has(plain(t.who))) continue;
    // Palavra única em minúscula ("de guardião") é nome de classe na frase, não subclasse.
    if (tags.some((o) => plain(o.who) === plain(t.who) && /^\p{Ll}/u.test(o.who) && !o.who.includes(" ")))
      continue;
    names.set(plain(t.who), { classId: cls.id, display: t.who });
  }
  // "Trilha da Magia Selvagem Com" (linha emendada) vira "Trilha da Magia Selvagem".
  for (const k of [...names.keys()])
    if ([...names.keys()].some((o) => o !== k && k.startsWith(`${o} `))) names.delete(k);
  const keys = [...names.keys()].sort((a, b) => b.length - a.length);
  const owner = (who: string) => keys.find((k) => plain(who) === k || plain(who).startsWith(`${k} `));
  const out = new Map<string, Found>();
  const mine = tags.filter((t) => owner(t.who));
  mine.forEach((t, x) => {
    const key = owner(t.who)!;
    let n = t.i - 1;
    while (n >= 0 && !all[n]!.line) n--;
    const fname = cleanFeature(all[n]!.line);
    if (fname.length < 3 || fname.length > 60) return;
    const end = mine[x + 1] ? mine[x + 1]!.i - 1 : Math.min(all.length, t.i + 60);
    const found =
      out.get(key) ??
      out
        .set(key, {
          classId: names.get(key)!.classId,
          name: titleCase(names.get(key)!.display.toLowerCase()),
          at: n,
          page: all[n]!.page,
          features: [],
        })
        .get(key)!;
    found.features.push({
      name: fname,
      level: t.level,
      page: all[t.i]!.page,
      text: all
        .slice(n, end)
        .map((l) => l.line)
        .join("\n"),
    });
  });
  return [...out.values()];
}

/** Subclasses dos suplementos 2014 que o app ainda não tem. */
export function supplementSubclasses(
  all: Line[],
  srd: ContentPack,
  spells: Spell[] = srd.spells,
): BookSubclassEntry[] {
  const vocab = vocabulary(all);
  const out: BookSubclassEntry[] = [];
  for (const f of [...fromTables(all, srd, vocab), ...fromTags(all, srd)]) {
    const cls = srd.classes.find((c) => c.id === f.classId)!;
    if (cls.subclasses.some((s) => normalize(s.name.pt) === normalize(f.name))) continue;
    if (new Set(f.features.map((x) => x.level)).size < 2) continue;
    const id = bookSpellId(f.name);
    const features: Feature[] = [];
    const texts: BookFeatureText[] = [];
    for (const x of f.features) {
      let fid = `${id}-${slug(x.name)}`;
      while (features.some((y) => y.id === fid)) fid += `-${x.level}`;
      features.push({
        id: fid,
        name: { pt: x.name, en: x.name },
        level: x.level,
        effects: [],
        choices: [],
        mechanics: "pending",
      });
      texts.push({ key: `${f.classId}/${fid}`, page: x.page, text: x.text });
    }
    const entityId = `${f.classId}/${id}`;
    if (out.some((o) => o.entityId === entityId)) continue;
    // Tabela de magias da subclasse, no texto das características ("Nível de" / "Druida Magias").
    const lines: string[] = [];
    for (const l of f.features.flatMap((x) => x.text.split("\n"))) {
      const prev = lines.at(-1);
      if (prev !== undefined && /^n[ií]vel de$/i.test(prev)) lines[lines.length - 1] = `${prev} ${l}`;
      else if (prev !== undefined && /^n[ií]vel de \p{L}+$/iu.test(prev) && /^magias$/i.test(l)) continue;
      else lines.push(l);
    }
    const table = spellTable(lines, f.classId, id, spells);
    out.push({
      entityId,
      page: f.page,
      at: f.at,
      texts,
      missingSpells: table.missing,
      data: {
        classId: f.classId,
        subclass: { id, name: { pt: f.name, en: f.name }, features },
        ...(table.spells ? { spells: table.spells } : {}),
      },
    });
  }
  return out;
}
