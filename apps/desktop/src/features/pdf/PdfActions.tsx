import type { ContentPack } from "@dnd/content-schema";
import type { CharacterState, DerivedSheet } from "@dnd/rules-engine";
import { useId, useState } from "react";
import { usePack, useSheetLayout } from "../../app/layout";
import { errorMessage, useServices } from "../../app/services";
import { pdfText as t } from "../../i18n/pt-BR/pdf";
import { PDF_LOOKS, type PdfLookId } from "./looks";
import { buildPdfSheet } from "./sheetModel";

type Busy = null | "save" | "print";

/** Botões "Salvar em PDF" e "Imprimir" da ficha (M24). O PDF é gerado no app, sem internet. */
export function PdfActions(props: {
  profileId: string;
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
}) {
  const { storage } = useServices();
  const [busy, setBusy] = useState<Busy>(null);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  // Começa no visual que o jogador está usando; os estilos simples ficam com o clássico.
  const pack = usePack();
  const themed = useSheetLayout() === "themed";
  const [look, setLook] = useState<PdfLookId>(themed ? pack : "classic");
  const lookId = useId();

  const generate = async () => {
    const { renderSheetPdf, pdfImage } = await import("./render");
    const raw = props.state.portrait
      ? await storage.readPortrait(props.profileId, props.state.portrait).catch(() => null)
      : null;
    const model = buildPdfSheet(props.state, props.sheet, props.pack, {
      portrait: await pdfImage(raw, props.state.portraitFrame),
      now: new Date(),
    });
    return renderSheetPdf(model, look);
  };

  const run = async (kind: Exclude<Busy, null>) => {
    setBusy(kind);
    setStatus({ kind: "ok", text: t.generating });
    try {
      const bytes = await generate();
      if (kind === "save") {
        const path = await storage.savePdf(fileName(props.state.name), bytes);
        setStatus(path ? { kind: "ok", text: t.saved(path) } : null);
      } else {
        await storage.printPdf(props.state.name, bytes);
        setStatus({ kind: "ok", text: t.printOpened });
      }
    } catch (e) {
      setStatus({ kind: "error", text: t.failed(errorMessage(e)) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <span className="pdf-look">
        <label htmlFor={lookId}>{t.look}</label>
        <select
          id={lookId}
          className="input"
          value={look}
          disabled={busy !== null}
          onChange={(e) => setLook(e.target.value as PdfLookId)}
        >
          {PDF_LOOKS.map((l) => (
            <option key={l} value={l}>
              {t.looks[l]}
            </option>
          ))}
        </select>
      </span>
      <button className="btn" disabled={busy !== null} onClick={() => void run("save")}>
        {busy === "save" ? t.working : t.save}
      </button>
      <button className="btn" disabled={busy !== null} onClick={() => void run("print")}>
        {busy === "print" ? t.working : t.print}
      </button>
      <p
        className={status?.kind === "error" ? "alert" : "note"}
        role={status?.kind === "error" ? "alert" : "status"}
        style={{ flexBasis: "100%", margin: 0 }}
      >
        {status?.text ?? ""}
      </p>
    </>
  );
}

/** "Lia.pdf"; nomes vazios ou com caracteres proibidos no Windows ficam seguros. */
export function fileName(name: string): string {
  const safe = [...name]
    .map((c) => (c.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(c) ? "_" : c))
    .join("")
    .trim()
    .slice(0, 80);
  return `${safe || "ficha"}.pdf`;
}
