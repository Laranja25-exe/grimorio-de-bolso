import { frameSquare, type PortraitFrame } from "../../components/portraitFrame";
import { pdf } from "@react-pdf/renderer";
import { createElement } from "react";
import displayBold from "@fontsource/alegreya/files/alegreya-latin-800-normal.woff?url";
import displaySemi from "@fontsource/alegreya/files/alegreya-latin-600-normal.woff?url";
import body from "@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff?url";
import bodyBold from "@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff?url";
import bodyItalic from "@fontsource/alegreya-sans/files/alegreya-sans-latin-400-italic.woff?url";
import uncial from "@fontsource/uncial-antiqua/files/uncial-antiqua-latin-400-normal.woff?url";
import fondamento from "@fontsource/fondamento/files/fondamento-latin-400-normal.woff?url";
import cinzel from "@fontsource/cinzel/files/cinzel-latin-700-normal.woff?url";
import cinzelDecorative from "@fontsource/cinzel-decorative/files/cinzel-decorative-latin-700-normal.woff?url";
import cormorant from "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff?url";
import metamorphous from "@fontsource/metamorphous/files/metamorphous-latin-400-normal.woff?url";
import fellSc from "@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff?url";
import pirata from "@fontsource/pirata-one/files/pirata-one-latin-400-normal.woff?url";
import type { PdfLookId } from "./looks";
import { registerPdfFonts, SheetPdf } from "./SheetPdf";
import type { PdfSheet } from "./sheetModel";

/**
 * Gera os bytes do PDF no próprio app (offline). Carregado só quando o jogador pede o PDF,
 * para não pesar na abertura do app.
 */
export async function renderSheetPdf(model: PdfSheet, look: PdfLookId = "classic"): Promise<Uint8Array> {
  registerPdfFonts(
    { displayBold, displaySemi, body, bodyBold, bodyItalic },
    { uncial, fondamento, cinzel, cinzelDecorative, cormorant, metamorphous, fellSc, pirata },
  );
  const blob = await pdf(
    createElement(SheetPdf, { sheet: model, look }) as Parameters<typeof pdf>[0],
  ).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * O PDF aceita PNG e JPEG; retratos WebP são convertidos para PNG aqui. Com enquadramento, recorta o
 * quadrado escolhido (o mesmo que aparece no círculo da ficha).
 */
export async function pdfImage(
  dataUrl: string | null,
  frame: PortraitFrame | null = null,
): Promise<string | null> {
  if (!dataUrl || (!frame && !dataUrl.startsWith("data:image/webp"))) return dataUrl;
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  if (frame) {
    const sq = frameSquare(img.naturalWidth, img.naturalHeight, frame);
    const side = Math.round(Math.min(sq.side, 1200));
    canvas.width = side;
    canvas.height = side;
    canvas.getContext("2d")?.drawImage(img, sq.x, sq.y, sq.side, sq.side, 0, 0, side, side);
  } else {
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d")?.drawImage(img, 0, 0);
  }
  return canvas.toDataURL("image/png");
}
