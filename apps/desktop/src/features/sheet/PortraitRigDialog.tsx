import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useServices } from "../../app/services";
import { LivingPortrait } from "../../components/LivingPortrait";
import {
  colorAt,
  DEFAULT_RIG,
  rigGeometry,
  sampleSkin,
  type PortraitRig,
  type Vital,
} from "../../components/portraitMotion";
import { frameSquare, frameStyle, type PortraitFrame } from "../../components/portraitFrame";
import { common, livingText as t } from "../../i18n/pt-BR/common";

type Mark = "eye0" | "eye1" | "neck";
const MARKS: Mark[] = ["eye0", "eye1", "neck"];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Marcar olhos e pescoço no retrato e ajustar respiração, balanço e piscada (guia de design §1.4).
 * Prévia ao vivo ao lado, inclusive em PV baixo, caído e morto. Só aparência.
 */
type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  portrait: string;
  rig: PortraitRig | null;
  frame: PortraitFrame | null;
  onSave: (rig: PortraitRig | null) => Promise<void>;
  /** Fecha esta tela e abre a de enquadrar (quando o rosto está pequeno no retrato). */
  onFrame: () => void;
};

export function PortraitRigDialog(props: DialogProps) {
  const helpId = useId();
  return (
    <Dialog.Root open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog rig-dialog" aria-describedby={helpId}>
          {/* Montado a cada abertura: começa sempre das marcações salvas. */}
          <RigEditor {...props} helpId={helpId} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RigEditor(props: DialogProps & { helpId: string }) {
  const { storage } = useServices();
  const [src, setSrc] = useState<string | null>(null);
  const [rig, setRig] = useState<PortraitRig>(props.rig ?? DEFAULT_RIG);
  const [active, setActive] = useState<Mark>("eye0");
  const [vital, setVital] = useState<Vital>("ok");
  const [skinTouched, setSkinTouched] = useState(props.rig !== null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  // Conta-gotas: o próximo toque na imagem pega a cor da pálpebra em vez de mover a marca.
  const [picking, setPicking] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const ids = { help: props.helpId, breath: useId(), sway: useId(), blink: useId(), skin: useId() };

  useEffect(() => {
    let current = true;
    storage
      .readPortrait(props.profileId, props.portrait)
      .then((s) => current && setSrc(s))
      .catch(() => current && setSrc(null));
    return () => {
      current = false;
    };
  }, [props.profileId, props.portrait, storage]);

  const skinOf = (img: HTMLImageElement, r: PortraitRig) =>
    sampleSkin(img, r, frameSquare(img.naturalWidth, img.naturalHeight, props.frame));

  const label: Record<Mark, string> = { eye0: t.eyeLeft, eye1: t.eyeRight, neck: t.neck };
  const pos = (m: Mark) => (m === "neck" ? rig.neck : (rig.eyes[m === "eye0" ? 0 : 1] ?? rig.neck));

  function move(m: Mark, x: number, y: number) {
    setTouched(true);
    setRig((r) => {
      const p = { x: clamp(x), y: clamp(y) };
      const next: PortraitRig =
        m === "neck"
          ? { ...r, neck: p }
          : { ...r, eyes: m === "eye0" ? [p, r.eyes[1] ?? p] : [r.eyes[0] ?? p, p] };
      if (m !== "neck" && !skinTouched && imgRef.current) {
        const skin = skinOf(imgRef.current, next);
        if (skin) return { ...next, skin };
      }
      return next;
    });
  }

  function pointAt(e: PointerEvent<HTMLDivElement>) {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    move(active, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  }

  function onKey(m: Mark, e: KeyboardEvent<HTMLButtonElement>) {
    const step = e.shiftKey ? 0.02 : 0.005;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = d[e.key];
    if (!delta) return;
    e.preventDefault();
    setActive(m);
    const p = pos(m);
    move(m, p.x + delta[0], p.y + delta[1]);
  }

  async function finish(next: PortraitRig | null) {
    setBusy(true);
    try {
      await props.onSave(next);
      props.onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  const g = rigGeometry(rig);

  return (
    <>
      <Dialog.Title>{t.title}</Dialog.Title>
      <p id={ids.help} className="note">
        {t.help}
      </p>
      {!src ? (
        <p className="note">{t.loading}</p>
      ) : (
        <div className="rig-body">
          <div className="rig-edit">
            <fieldset className="rig-marks">
              <legend>{t.marks}</legend>
              {MARKS.map((m) => (
                <label key={m} className="rig-mark-choice" data-mark={m}>
                  <input type="radio" name="rig-mark" checked={active === m} onChange={() => setActive(m)} />
                  {label[m]}
                </label>
              ))}
            </fieldset>
            {/* Rosto pequeno (corpo inteiro na imagem): piscar e balançar quase não aparecem. */}
            {props.rig !== null || touched
              ? g.head.rx < 0.16 && (
                  <p className="note rig-small">
                    {t.smallFace}{" "}
                    <button type="button" className="btn btn-quiet" onClick={props.onFrame}>
                      {t.frameFirst}
                    </button>
                  </p>
                )
              : null}
            <div
              ref={areaRef}
              className="rig-area"
              role="group"
              aria-label={t.image}
              data-picking={picking || undefined}
              onPointerDown={(e) => {
                if (picking) {
                  const box = areaRef.current?.getBoundingClientRect();
                  const img = imgRef.current;
                  if (box && img && box.width > 0) {
                    const c = colorAt(
                      img,
                      frameSquare(img.naturalWidth, img.naturalHeight, props.frame),
                      (e.clientX - box.left) / box.width,
                      (e.clientY - box.top) / box.height,
                    );
                    if (c) setRig((r) => ({ ...r, skin: c }));
                    setSkinTouched(true);
                  }
                  setPicking(false);
                  return;
                }
                if ((e.target as HTMLElement).closest(".rig-pin")) return;
                dragging.current = true;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                pointAt(e);
              }}
              onPointerMove={(e) => dragging.current && pointAt(e)}
              onPointerUp={() => (dragging.current = false)}
              onPointerCancel={() => (dragging.current = false)}
            >
              <img ref={imgRef} src={src} alt="" draggable={false} style={frameStyle(props.frame)} />
              <svg className="rig-guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <ellipse
                  cx={g.head.cx * 100}
                  cy={g.head.cy * 100}
                  rx={g.head.rx * 100}
                  ry={g.head.ry * 100}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {MARKS.map((m) => {
                const p = pos(m);
                return (
                  <button
                    key={m}
                    type="button"
                    className="rig-pin"
                    data-mark={m}
                    aria-pressed={active === m}
                    aria-label={t.markAt(label[m], p.x, p.y)}
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                    onClick={() => setActive(m)}
                    onKeyDown={(e) => onKey(m, e)}
                  />
                );
              })}
            </div>
          </div>

          <div className="rig-side">
            <div className="rig-preview">
              <span className="rig-preview-label">{t.preview}</span>
              <LivingPortrait
                src={src}
                rig={rig}
                vital={vital}
                frame={props.frame}
                className="portrait portrait-l"
              />
            </div>
            <fieldset className="rig-vital">
              <legend>{t.previewState}</legend>
              {(Object.keys(t.vital) as Vital[]).map((v) => (
                <label key={v}>
                  <input type="radio" name="rig-vital" checked={vital === v} onChange={() => setVital(v)} />
                  {t.vital[v]}
                </label>
              ))}
            </fieldset>

            <div className="field">
              <label htmlFor={ids.breath}>{t.breath}</label>
              <input
                id={ids.breath}
                type="range"
                min={0}
                max={100}
                value={rig.breath}
                onChange={(e) => setRig({ ...rig, breath: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label htmlFor={ids.sway}>{t.sway}</label>
              <input
                id={ids.sway}
                type="range"
                min={0}
                max={100}
                value={rig.sway}
                onChange={(e) => setRig({ ...rig, sway: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label htmlFor={ids.blink}>{t.blink}</label>
              <select
                id={ids.blink}
                className="input"
                value={rig.blink}
                onChange={(e) => setRig({ ...rig, blink: e.target.value as PortraitRig["blink"] })}
              >
                {(Object.keys(t.blinkOptions) as PortraitRig["blink"][]).map((b) => (
                  <option key={b} value={b}>
                    {t.blinkOptions[b]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field rig-skin">
              <label htmlFor={ids.skin}>{t.skin}</label>
              <input
                id={ids.skin}
                type="color"
                value={rig.skin}
                onChange={(e) => {
                  setSkinTouched(true);
                  setRig({ ...rig, skin: e.target.value.toLowerCase() });
                }}
              />
              <button
                type="button"
                className="btn btn-quiet"
                aria-pressed={picking}
                onClick={() => setPicking((p) => !p)}
              >
                {picking ? t.pickingSkin : t.pickSkin}
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => {
                  const s = imgRef.current && skinOf(imgRef.current, rig);
                  if (s) setRig({ ...rig, skin: s });
                  setSkinTouched(false);
                  setPicking(false);
                }}
              >
                {t.autoSkin}
              </button>
              {picking && (
                <p className="note" role="status">
                  {t.pickHint}
                </p>
              )}
            </div>
            <p className="note">{t.reduceNote}</p>
          </div>
        </div>
      )}
      <div className="dialog-actions">
        <Dialog.Close className="btn" type="button">
          {common.cancel}
        </Dialog.Close>
        {props.rig && (
          <button type="button" className="btn" disabled={busy} onClick={() => void finish(null)}>
            {t.off}
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !src}
          onClick={() => void finish(rig)}
        >
          {t.save}
        </button>
      </div>
    </>
  );
}
