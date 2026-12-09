import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import {
  detectTables,
  extractPdf,
  orderByColumns,
  pageItems,
  type DetectedTable,
  type ExtractedBook,
} from "./extract";

/**
 * pdf.js no app: o trabalho pesado roda num worker embutido (sem internet). Carregado só quando
 * o jogador abre a biblioteca, para não pesar na abertura do app.
 */
pdfjs.GlobalWorkerOptions.workerSrc = worker;

export function readBook(
  data: Uint8Array,
  onProgress?: (page: number, total: number) => void,
): Promise<ExtractedBook> {
  return extractPdf(pdfjs, data, onProgress);
}

/** Páginas lidas coluna por coluna (listas de magias do LdJ 2014, em três colunas). */
export async function readColumns(data: Uint8Array, numbers: number[]) {
  const out: Array<{ number: number; text: string }> = [];
  for (const n of numbers) {
    const { items } = await pageItems(pdfjs, data, n);
    out.push({ number: n, text: orderByColumns(items) });
  }
  return out;
}

/** Tabelas de uma página, lidas das posições do texto do PDF (M28). */
export async function readPageTables(data: Uint8Array, number: number): Promise<DetectedTable[]> {
  const { items, width } = await pageItems(pdfjs, data, number);
  return detectTables(items, width);
}

/** Uma página desenhada em imagem (para conferir a página e as tabelas lidas). */
export async function renderPage(data: Uint8Array, number: number): Promise<PageImage> {
  const doc = await openForOcr(data);
  try {
    return await doc.render(number, 2000);
  } finally {
    await doc.close();
  }
}

/** Página desenhada em imagem para o reconhecimento de texto (M28). */
export interface PageImage {
  png: Uint8Array;
  width: number;
  height: number;
}

/**
 * Abre o PDF para desenhar páginas em imagem. ~200 pontos por polegada (bom para o OCR do Windows),
 * sem passar do maior lado aceito pelo Windows.
 */
export async function openForOcr(data: Uint8Array) {
  const task = pdfjs.getDocument({ data: data.slice(), verbosity: 0 });
  const doc = await task.promise;
  return {
    pageCount: doc.numPages,
    async render(number: number, maxDimension: number): Promise<PageImage> {
      const page = await doc.getPage(number);
      const base = page.getViewport({ scale: 1 });
      const limit = maxDimension > 0 ? maxDimension : 4000;
      const scale = Math.min(200 / 72, limit / Math.max(base.width, base.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      page.cleanup();
      const blob = await new Promise<Blob>((ok, fail) =>
        canvas.toBlob(
          (b) => (b ? ok(b) : fail(new Error("não foi possível desenhar a página"))),
          "image/png",
        ),
      );
      return { png: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
    },
    close: () => task.destroy(),
  };
}
