/**
 * Leitura do texto dos PDFs da biblioteca (M25, prompt mestre §17). Roda no próprio app com o
 * pdf.js, página por página. O resultado é sempre "extraído automaticamente": nunca vira regra.
 *
 * Os Livros do Jogador são diagramados em duas colunas; sem cuidado, o texto sai misturado linha a
 * linha. `orderPageText` separa as colunas e mantém na ordem os trechos que atravessam a página
 * (títulos, tabelas largas).
 */

export interface TextItem {
  str: string;
  /** Posição do início do trecho (pontos, origem embaixo à esquerda, como no PDF). */
  x: number;
  y: number;
  width: number;
  /** Altura da letra. */
  height: number;
}

export interface ExtractedPage {
  number: number;
  /** Número impresso na página (rótulo do PDF ou o número no rodapé/cabeçalho), quando houver. */
  label: string | null;
  chapter: string | null;
  text: string;
}

export interface ExtractedBook {
  pageCount: number;
  title: string | null;
  pages: ExtractedPage[];
}

type Region = "left" | "right" | "full";
interface Line {
  y: number;
  height: number;
  region: Region;
  items: TextItem[];
}

/** Junta os trechos de uma linha, com espaço onde há um vão entre eles. */
function joinLine(items: TextItem[]): string {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  let out = "";
  let end = -Infinity;
  for (const it of sorted) {
    const gap = it.x - end;
    if (out && gap > Math.max(1, it.height * 0.15) && !out.endsWith(" ") && !it.str.startsWith(" "))
      out += " ";
    out += it.str;
    end = it.x + it.width;
  }
  return out.replace(/\s+/g, " ").trim();
}

/** Agrupa trechos de uma mesma região em linhas (mesma altura na página). */
function toLines(items: TextItem[], region: Region): Line[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  for (const it of sorted) {
    const last = lines[lines.length - 1];
    const tol = Math.max(1.5, Math.min(it.height, last?.height ?? it.height) * 0.5);
    if (last && Math.abs(last.y - it.y) <= tol) {
      last.items.push(it);
      last.height = Math.max(last.height, it.height);
    } else {
      lines.push({ y: it.y, height: it.height, region, items: [it] });
    }
  }
  return lines;
}

/** Linhas em texto, com linha em branco onde o espaço vertical indica outro parágrafo. */
function renderLines(lines: Line[]): string[] {
  const out: string[] = [];
  let prev: Line | null = null;
  for (const l of lines) {
    const text = joinLine(l.items);
    if (!text) continue;
    if (prev && prev.y - l.y > Math.max(prev.height, l.height) * 1.9) out.push("");
    out.push(text);
    prev = l;
  }
  return out;
}

/**
 * Ordena o texto de uma página: o que fica de um lado do meio é coluna; o que atravessa o meio é
 * "página inteira" e divide a página em faixas. Em cada faixa: coluna da esquerda, depois a da direita.
 */
export function orderPageText(items: TextItem[], pageWidth: number): string {
  const real = items.filter((i) => i.str.trim() !== "");
  if (!real.length) return "";
  const mid = pageWidth / 2;
  const margin = pageWidth * 0.01;
  const region = (i: TextItem): Region =>
    i.x + i.width <= mid + margin ? "left" : i.x >= mid - margin ? "right" : "full";

  // Só existe "duas colunas" se houver texto dos dois lados; senão, a página é de uma coluna só.
  const regions = real.map(region);
  const twoColumns = regions.includes("left") && regions.includes("right");
  if (!twoColumns) return renderLines(toLines(real, "full")).join("\n");

  const full = toLines(
    real.filter((_, n) => regions[n] === "full"),
    "full",
  );
  const left = toLines(
    real.filter((_, n) => regions[n] === "left"),
    "left",
  );
  const right = toLines(
    real.filter((_, n) => regions[n] === "right"),
    "right",
  );

  // Faixa de cada linha de coluna = quantas linhas de página inteira estão acima dela.
  const band = (l: Line) => full.filter((f) => f.y > l.y + 0.5).length;
  const out: string[] = [];
  for (let b = 0; b <= full.length; b++) {
    const l = renderLines(left.filter((x) => band(x) === b));
    const r = renderLines(right.filter((x) => band(x) === b));
    for (const part of [l, r]) {
      if (part.length) {
        if (out.length && out[out.length - 1] !== "") out.push("");
        out.push(...part);
      }
    }
    const f = full[b];
    if (f) {
      if (out.length && out[out.length - 1] !== "") out.push("");
      out.push(joinLine(f.items));
    }
  }
  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Texto de uma página lida de imagem (M28): as palavras do reconhecimento do Windows viram trechos
 * com posição, e o mesmo `orderPageText` separa as colunas. A imagem tem origem em cima; o PDF, embaixo.
 */
export function ocrPageText(
  words: Array<{ text: string; x: number; y: number; w: number; h: number }>,
  width: number,
  height: number,
): string {
  const items: TextItem[] = words.map((w) => ({
    str: w.text,
    x: w.x,
    y: height - (w.y + w.h),
    width: w.w,
    height: w.h,
  }));
  return dehyphenate(orderPageText(items, width));
}

/** Tabela achada numa página (M28): linhas × colunas de texto, para o jogador conferir. */
export interface DetectedTable {
  rows: string[][];
}

/** Uma linha da página quebrada em células onde há um vão largo entre os trechos. */
function cellsOf(line: Line): Array<{ x: number; end: number; text: string }> {
  const sorted = [...line.items].sort((a, b) => a.x - b.x);
  const cells: Array<{ x: number; end: number; parts: TextItem[] }> = [];
  for (const it of sorted) {
    if (!it.str.trim()) continue;
    const last = cells[cells.length - 1];
    // Vão de mais de ~1,2 letra de altura separa células; espaço normal entre palavras é menor.
    if (last && it.x - last.end < Math.max(2, it.height * 1.2)) {
      last.parts.push(it);
      last.end = Math.max(last.end, it.x + it.width);
    } else {
      cells.push({ x: it.x, end: it.x + it.width, parts: [it] });
    }
  }
  return cells.map((c) => ({ x: c.x, end: c.end, text: joinLine(c.parts) }));
}

/**
 * Acha tabelas pelas posições do texto: três ou mais linhas seguidas com duas ou mais células cujas
 * colunas se alinham. É uma leitura automática — sempre mostrada para revisão, nunca vira regra.
 */
export function detectTables(items: TextItem[], pageWidth: number): DetectedTable[] {
  const real = items.filter((i) => i.str.trim() !== "");
  if (!real.length) return [];

  // 1ª passada: tabelas largas, que atravessam as duas colunas da página (ex.: tabela de armas).
  // Exige 3+ colunas de células curtas, para não confundir duas colunas de texto com uma tabela.
  const wide = findTables(real, 3, true);
  const used = new Set(wide.flatMap((t) => t.items));
  const rest = real.filter((i) => !used.has(i));

  // 2ª passada: tabelas dentro de uma coluna da página.
  const mid = pageWidth / 2;
  const margin = pageWidth * 0.01;
  const region = (i: TextItem): Region =>
    i.x + i.width <= mid + margin ? "left" : i.x >= mid - margin ? "right" : "full";
  const regions = rest.map(region);
  const twoColumns = regions.includes("left") && regions.includes("right");
  const groups: TextItem[][] = twoColumns
    ? (["full", "left", "right"] as const).map((r) => rest.filter((_, n) => regions[n] === r))
    : [rest];
  const narrow = groups.flatMap((g) => findTables(g, 2, false));

  return [...wide, ...narrow].sort((x, y) => y.top - x.top || x.left - y.left).map((t) => ({ rows: t.rows }));
}

interface FoundTable {
  rows: string[][];
  items: TextItem[];
  top: number;
  left: number;
}

function findTables(group: TextItem[], minColumns: number, shortCells: boolean): FoundTable[] {
  const lines = toLines(group, "full").map((l) => ({ line: l, cells: cellsOf(l) }));
  const tables: FoundTable[] = [];
  let run: typeof lines = [];
  const flush = () => {
    const t = buildTable(run, minColumns, shortCells);
    if (t) tables.push(t);
    run = [];
  };
  for (const l of lines) {
    const prev = run[run.length - 1];
    const tooFar = prev && prev.line.y - l.line.y > Math.max(prev.line.height, l.line.height) * 3;
    if (l.cells.length >= minColumns && !tooFar) run.push(l);
    else {
      flush();
      if (l.cells.length >= minColumns) run.push(l);
    }
  }
  flush();
  return tables;
}

/** Unidades soltas numa coluna própria ("0,5" | "kg") voltam para a coluna do número. */
const UNIT = /^(kg|g|m|km|po|pp|pc|pe|pl|PO|PP|PC|PE|PL|lb|pés|metros)$/;

function buildTable(
  run: Array<{ line: Line; cells: Array<{ x: number; end: number; text: string }> }>,
  minColumns: number,
  shortCells: boolean,
): FoundTable | null {
  if (run.length < 3) return null;
  const tol = Math.max(4, Math.min(...run.map((r) => r.line.height)) * 1.5);
  // Colunas: inícios de célula que se repetem em pelo menos metade das linhas.
  const starts = run.flatMap((r) => r.cells.map((c) => c.x)).sort((a, b) => a - b);
  const clusters: number[][] = [];
  for (const x of starts) {
    const last = clusters[clusters.length - 1];
    if (last && x - last[last.length - 1]! <= tol) last.push(x);
    else clusters.push([x]);
  }
  const anchors = clusters.filter((c) => c.length >= Math.ceil(run.length / 2)).map((c) => Math.min(...c));
  if (anchors.length < minColumns) return null;
  let rows = run.map((r) => {
    const row = anchors.map(() => "");
    for (const c of r.cells) {
      // Coluna = a última âncora que começa antes (ou quase) da célula.
      let k = 0;
      for (let i = 0; i < anchors.length; i++) if (anchors[i]! <= c.x + tol) k = i;
      row[k] = row[k] ? `${row[k]} ${c.text}` : c.text;
    }
    return row;
  });
  for (let k = rows[0]!.length - 1; k > 0; k--) {
    const values = rows
      .slice(1)
      .map((r) => r[k]!)
      .filter(Boolean);
    if (values.length && values.every((v) => UNIT.test(v))) {
      rows = rows.map((r) => {
        const merged = [...r];
        merged[k - 1] = [merged[k - 1], merged[k]].filter(Boolean).join(" ");
        merged.splice(k, 1);
        return merged;
      });
    }
  }
  // Linhas que só ocupam uma coluna são continuação de texto, não da tabela.
  const filled = rows.filter((r) => r.filter(Boolean).length >= 2);
  if (filled.length < 3 || filled[0]!.length < minColumns) return null;
  if (shortCells) {
    // Texto corrido em duas colunas não é tabela: as "células" dele são longas.
    const columns = filled[0]!.map((_, k) => filled.map((r) => r[k]!).filter(Boolean));
    if (columns.some((c) => c.reduce((n, v) => n + v.length, 0) / Math.max(1, c.length) > 45)) return null;
  }
  return {
    rows: filled,
    items: run.flatMap((r) => r.line.items),
    top: Math.max(...run.map((r) => r.line.y)),
    left: Math.min(...anchors),
  };
}

/**
 * Texto de uma página em N colunas (listas de magias do LdJ 2014 vêm em três): acha onde as colunas
 * começam pelas posições do texto e lê cada coluna de cima para baixo, uma depois da outra.
 */
export function orderByColumns(items: TextItem[]): string {
  const real = items.filter((i) => i.str.trim() !== "");
  if (!real.length) return "";
  const xs = real.map((i) => i.x).sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const x of xs) {
    const last = groups[groups.length - 1];
    if (last && x - last[last.length - 1]! <= 25) last.push(x);
    else groups.push([x]);
  }
  const min = Math.max(5, real.length * 0.1);
  const starts = groups.filter((g) => g.length >= min).map((g) => g[0]!);
  if (starts.length < 2) return renderLines(toLines(real, "full")).join("\n");
  const column = (i: TextItem) => {
    let k = 0;
    for (let c = 0; c < starts.length; c++) if (starts[c]! <= i.x + 5) k = c;
    return k;
  };
  const out: string[] = [];
  for (let c = 0; c < starts.length; c++) {
    const lines = renderLines(
      toLines(
        real.filter((i) => column(i) === c),
        "full",
      ),
    );
    if (lines.length) out.push(...lines, "");
  }
  return out.join("\n").trim();
}

/** Tabela em texto separado por tabulação (cola direto numa planilha). */
export const tableToTsv = (t: DetectedTable) => t.rows.map((r) => r.join("\t")).join("\n");

/** Trechos de texto de uma página com posição, lidos com o pdf.js (para achar tabelas). */
export async function pageItems(
  pdfjs: PdfJs,
  data: Uint8Array,
  number: number,
): Promise<{ items: TextItem[]; width: number }> {
  const task = pdfjs.getDocument({ data: data.slice(), useSystemFonts: false, verbosity: 0 });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(number);
    const [, , width] = page.view as [number, number, number, number];
    const content = await page.getTextContent();
    const items: TextItem[] = [];
    for (const it of content.items) {
      if (!("str" in it)) continue;
      const t = it.transform as number[];
      items.push({ str: it.str, x: t[4]!, y: t[5]!, width: it.width, height: it.height || Math.abs(t[3]!) });
    }
    return { items, width };
  } finally {
    await task.destroy();
  }
}

/** Junta palavras quebradas no fim da linha ("Desvan-\ntagem" → "Desvantagem"). */
export function dehyphenate(text: string): string {
  return text.replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1$2");
}

/**
 * Tira o número impresso da página (linha só com o número, no começo ou no fim do texto) e o
 * devolve como rótulo: a referência ao livro usa a página impressa, não a posição no PDF.
 */
export function splitPrintedNumber(text: string): { text: string; label: string | null } {
  const lines = text.split("\n");
  const isNumber = (l: string | undefined) => !!l && /^\d{1,4}$/.test(l.trim());
  if (isNumber(lines[lines.length - 1])) {
    const label = lines.pop()!.trim();
    return { text: lines.join("\n").trim(), label };
  }
  if (isNumber(lines[0])) {
    const label = lines.shift()!.trim();
    return { text: lines.join("\n").trim(), label };
  }
  return { text, label: null };
}

/**
 * Páginas sem número achado (no LdJ 2014 o número das páginas ímpares cai no meio do texto)
 * ganham o número pelas vizinhas, quando elas concordam; a linha solta com esse número sai do texto.
 */
export function fillLabels<P extends { label: string | null; text: string }>(pages: P[]): P[] {
  const num = (p: P | undefined) => (p?.label && /^\d+$/.test(p.label) ? Number(p.label) : null);
  return pages.map((p, i) => {
    if (p.label) return p;
    const prev = num(pages[i - 1]);
    const next = num(pages[i + 1]);
    const guess =
      prev !== null && next !== null
        ? next - prev === 2
          ? prev + 1
          : null
        : prev !== null
          ? prev + 1
          : next !== null
            ? next - 1
            : null;
    if (guess === null || guess < 1) return p;
    const label = String(guess);
    const lines = p.text.split("\n");
    const at = lines.findIndex((l) => l.trim() === label);
    if (at >= 0) lines.splice(at, 1);
    return {
      ...p,
      label,
      text: lines
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
    };
  });
}

/** Capítulo de cada página a partir dos marcadores de nível mais alto do PDF. */
export function chaptersByPage(
  pageCount: number,
  marks: Array<{ title: string; page: number }>,
): Array<string | null> {
  const sorted = [...marks].filter((m) => m.page >= 1 && m.page <= pageCount).sort((a, b) => a.page - b.page);
  const out: Array<string | null> = [];
  let k = -1;
  for (let p = 1; p <= pageCount; p++) {
    while (k + 1 < sorted.length && sorted[k + 1]!.page <= p) k++;
    out.push(k >= 0 ? sorted[k]!.title.trim() : null);
  }
  return out;
}

/**
 * Sugestão de edição a partir do título e das primeiras páginas. É só sugestão: quem confirma é
 * o jogador (nunca misturar 2014 e 2024).
 */
export function suggestEdition(
  title: string,
  sample: string,
): { edition: "2014" | "2024" | null; reason: string } {
  const text = `${title}\n${sample}`;
  if (/\b2024\b/.test(text) && !/\b2014\b/.test(text))
    return { edition: "2024", reason: "o livro cita 2024" };
  if (/\b2014\b/.test(text) && !/\b2024\b/.test(text))
    return { edition: "2014", reason: "o livro cita 2014" };
  const count = (re: RegExp) => (text.match(re) ?? []).length;
  const species = count(/\bEsp[ée]cies?\b/gi);
  const races = count(/\bRa[çc]as?\b/gi);
  if (species > races * 2 && species >= 3)
    return { edition: "2024", reason: 'usa "Espécie" no lugar de "Raça"' };
  if (races > species * 2 && races >= 3)
    return { edition: "2014", reason: 'usa "Raça" no lugar de "Espécie"' };
  return { edition: null, reason: "não deu para saber pelo texto" };
}

// ───────────────────────────── pdf.js ─────────────────────────────

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

/** Lê o livro inteiro. `onProgress(page, total)` a cada página. */
export async function extractPdf(
  pdfjs: PdfJs,
  data: Uint8Array,
  onProgress?: (page: number, total: number) => void,
): Promise<ExtractedBook> {
  // pdf.js pode ficar com o buffer; passa uma cópia para não estragar o do chamador.
  const task = pdfjs.getDocument({
    data: data.slice(),
    useSystemFonts: false,
    verbosity: 0,
  });
  const doc = await task.promise;
  try {
    const pageCount = doc.numPages;
    const marks: Array<{ title: string; page: number }> = [];
    const outline = (await doc.getOutline()) ?? [];
    for (const o of outline) {
      try {
        const dest = typeof o.dest === "string" ? await doc.getDestination(o.dest) : o.dest;
        const ref = dest?.[0];
        if (ref && typeof ref === "object")
          marks.push({ title: o.title, page: (await doc.getPageIndex(ref)) + 1 });
        else if (typeof ref === "number") marks.push({ title: o.title, page: ref + 1 });
      } catch {
        // marcador quebrado: ignora, o capítulo dessa parte fica em branco
      }
    }
    const chapters = chaptersByPage(pageCount, marks);
    const labels = await doc.getPageLabels().catch(() => null);
    const meta = await doc.getMetadata().catch(() => null);
    const title = ((meta?.info as { Title?: string } | undefined)?.Title ?? "").trim() || null;

    const pages: ExtractedPage[] = [];
    for (let n = 1; n <= pageCount; n++) {
      const page = await doc.getPage(n);
      const [, , width] = page.view as [number, number, number, number];
      const content = await page.getTextContent();
      const items: TextItem[] = [];
      for (const it of content.items) {
        if (!("str" in it)) continue;
        const t = it.transform as number[];
        items.push({
          str: it.str,
          x: t[4]!,
          y: t[5]!,
          width: it.width,
          height: it.height || Math.abs(t[3]!),
        });
      }
      const printed = splitPrintedNumber(dehyphenate(orderPageText(items, width)));
      // Rótulo do PDF só vale se não for a própria posição (muitos PDFs repetem 1, 2, 3…).
      const pdfLabel = labels?.[n - 1]?.trim() || null;
      const label = pdfLabel && pdfLabel !== String(n) ? pdfLabel : printed.label;
      pages.push({ number: n, label, chapter: chapters[n - 1] ?? null, text: printed.text });
      page.cleanup();
      onProgress?.(n, pageCount);
    }
    return { pageCount, title, pages: fillLabels(pages) };
  } finally {
    await task.destroy();
  }
}
