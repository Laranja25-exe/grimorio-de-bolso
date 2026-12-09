import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useServices } from "../../app/services";
import { LivingPortrait } from "../../components/LivingPortrait";
import {
  frameStyle,
  frameView,
  imageSize,
  makeFrame,
  moveRig,
  type PortraitFrame,
} from "../../components/portraitFrame";
import type { PortraitRig } from "../../components/portraitMotion";
import { common, frameText as t } from "../../i18n/pt-BR/common";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  portrait: string;
  frame: PortraitFrame | null;
  rig: PortraitRig | null;
  /** Recebe o enquadramento novo (`null` = quadrado central) e as marcas já levadas para ele. */
  onSave: (frame: PortraitFrame | null, rig: PortraitRig | null) => Promise<void>;
};

/**
 * Enquadrar o retrato: escolher o quadrado da imagem que aparece no círculo, para aproximar o rosto
 * em imagens de corpo inteiro. Só aparência; as marcas do retrato vivo acompanham o mesmo ponto.
 */
export function PortraitFrameDialog(props: DialogProps) {
  const helpId = useId();
  return (
    <Dialog.Root open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog frame-dialog" aria-describedby={helpId}>
          {/* Montado a cada abertura: começa sempre do enquadramento salvo. */}
          <FrameEditor {...props} helpId={helpId} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface View {
  cx: number;
  cy: number;
  zoom: number;
}

function FrameEditor(props: DialogProps & { helpId: string }) {
  const { storage } = useServices();
  const [img, setImg] = useState<{ src: string; w: number; h: number } | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const zoomId = useId();

  useEffect(() => {
    let current = true;
    storage
      .readPortrait(props.profileId, props.portrait)
      .then(async (src) => {
        const { w, h } = await imageSize(src);
        if (!current) return;
        setImg({ src, w, h });
        setView(frameView(w, h, props.frame));
      })
      .catch(() => current && setImg(null));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao abrir
  }, [props.profileId, props.portrait, storage]);

  const frame = img && view ? makeFrame(img.w, img.h, view.cx, view.cy, view.zoom) : null;
  // O centro de verdade (o quadrado encosta na borda da imagem perto dela).
  const centerOf = (f: PortraitFrame) => ({ cx: (f.x0 + f.x1) / 2, cy: (f.y0 + f.y1) / 2 });

  function pointer(e: PointerEvent<HTMLDivElement>) {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (!view || !frame) return;
    const step = e.shiftKey ? 0.04 : 0.01;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = d[e.key];
    if (!delta) return;
    e.preventDefault();
    const c = centerOf(frame);
    setView({ ...view, cx: c.cx + delta[0], cy: c.cy + delta[1] });
  }

  async function finish() {
    if (!img || !frame) return;
    // Sem aproximar e no centro, é o quadrado central de sempre: guarda `null`.
    const v = frameView(img.w, img.h, frame);
    const central = v.zoom < 1.001 && Math.abs(v.cx - 0.5) < 0.002 && Math.abs(v.cy - 0.5) < 0.002;
    const next = central ? null : frame;
    const rig = props.rig ? moveRig(props.rig, img.w, img.h, props.frame, next) : null;
    setBusy(true);
    try {
      await props.onSave(next, rig);
      props.onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  const previewRig = img && props.rig && frame ? moveRig(props.rig, img.w, img.h, props.frame, frame) : null;
  const pc = (v: number) => `${v * 100}%`;

  return (
    <>
      <Dialog.Title>{t.title}</Dialog.Title>
      <p id={props.helpId} className="note">
        {t.help}
      </p>
      {!img || !view || !frame ? (
        <p className="note">{t.loading}</p>
      ) : (
        <div className="frame-body">
          <div
            ref={areaRef}
            className="frame-area"
            role="group"
            aria-label={t.image}
            style={{ aspectRatio: `${img.w} / ${img.h}`, ["--ar" as string]: img.w / img.h }}
            onPointerDown={(e) => {
              const p = pointer(e);
              if (!p) return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              const c = centerOf(frame);
              const inside = p.x >= frame.x0 && p.x <= frame.x1 && p.y >= frame.y0 && p.y <= frame.y1;
              // Dentro do quadrado: arrasta mantendo o ponto pego; fora: o quadrado vai para lá.
              drag.current = inside ? { dx: c.cx - p.x, dy: c.cy - p.y } : { dx: 0, dy: 0 };
              if (!inside) setView({ ...view, cx: p.x, cy: p.y });
            }}
            onPointerMove={(e) => {
              const p = drag.current && pointer(e);
              if (!p || !drag.current) return;
              setView({ ...view, cx: p.x + drag.current.dx, cy: p.y + drag.current.dy });
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <img src={img.src} alt="" draggable={false} />
            <button
              type="button"
              className="frame-square"
              aria-label={t.square(centerOf(frame).cx, centerOf(frame).cy)}
              style={{
                left: pc(frame.x0),
                top: pc(frame.y0),
                width: pc(frame.x1 - frame.x0),
                height: pc(frame.y1 - frame.y0),
              }}
              onKeyDown={onKey}
            />
          </div>

          <div className="frame-side">
            <div className="rig-preview">
              <span className="rig-preview-label">{t.preview}</span>
              {previewRig ? (
                <LivingPortrait
                  src={img.src}
                  rig={previewRig}
                  vital="ok"
                  frame={frame}
                  className="portrait portrait-l"
                />
              ) : (
                <span className="portrait portrait-l portrait-framed">
                  <img src={img.src} alt="" style={frameStyle(frame)} />
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor={zoomId}>{t.zoom}</label>
              <input
                id={zoomId}
                type="range"
                min={1}
                max={6}
                step={0.05}
                value={view.zoom}
                onChange={(e) => setView({ ...centerOf(frame), zoom: Number(e.target.value) })}
              />
            </div>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => setView({ cx: 0.5, cy: 0.5, zoom: 1 })}
            >
              {t.reset}
            </button>
          </div>
        </div>
      )}
      <div className="dialog-actions">
        <Dialog.Close className="btn" type="button">
          {common.cancel}
        </Dialog.Close>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !frame}
          onClick={() => void finish()}
        >
          {t.save}
        </button>
      </div>
    </>
  );
}
