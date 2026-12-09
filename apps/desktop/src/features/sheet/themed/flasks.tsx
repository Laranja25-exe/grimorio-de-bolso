import { useMemo, useState, type ReactNode } from "react";
import { usePack, type SheetPack } from "../../../app/layout";
import { VESSEL_FX } from "./vesselFx";
import { VESSEL_SHAPES } from "./vesselShapes";

/**
 * Recipiente de PV de cada pacote. O comportamento é o mesmo em todos (enche e esvazia com os
 * PV, faixa de PV temporários, verde com veneno, rachadura com PV baixo); só o recipiente muda:
 * Bosque — frasco de seiva com galhos; Arcano — fiala de cristal lapidado com tampa de estrela;
 * Forja — garrafa anã com gaiola de ferro e rebites; Cripta — garrafa em forma de crânio.
 */
export interface FlaskProps {
  current: number;
  max: number;
  temporary: number;
  poisoned: boolean;
  label: string;
  /** Estado em 0 PV e testes contra a morte: racha, costura e quebra o recipiente. */
  status?: "ok" | "dying" | "stable" | "dead";
  successes?: number;
  failures?: number;
}

interface Vessel {
  /** Contorno do vidro (também recorta o líquido). */
  body: string;
  /** Faixa vertical que o líquido ocupa (cheio = top, vazio = bottom). */
  top: number;
  bottom: number;
  /** Desenho atrás do vidro (sombra, aura). */
  back?: ReactNode;
  /** Desenho por cima do líquido (gaiola, facetas, olhos, tampa). */
  front: ReactNode;
  /** Rachadura com PV baixo. */
  crack: string;
  /** Reflexo do vidro. */
  shine: string;
  /** A peça da frente fica de pé quando o vidro quebra (a gaiola da Forja). */
  keepFront?: boolean;
}

const BOSQUE: Vessel = {
  ...VESSEL_SHAPES.bosque,
  crack: "M86 66 L76 84 L84 92 L72 112 M76 84 L64 88",
  shine: "M28 88 C27 98 30 110 38 118",
  front: (
    <>
      <path
        d="M48 4 C50 10 52 12 50 16 M72 4 C70 10 68 12 70 16 M44 54 C30 58 20 70 16 84 C12 96 14 110 20 120 M76 54 C90 58 100 70 104 84 M30 140 C24 146 18 148 12 148"
        fill="none"
        stroke="var(--tk-wood, #7a5534)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M36 38 C30 32 32 26 38 26 C40 32 40 34 36 38 Z M84 38 C90 32 88 26 82 26 C80 32 80 34 84 38 Z"
        fill="var(--tk-accent, #8fbf6a)"
      />
      <path
        d="M44 54 C38 50 34 44 36 38 M76 54 C82 50 86 44 84 38"
        fill="none"
        stroke="var(--tk-wood, #7a5534)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
};

const star = (cx: number, cy: number, r: number, w = r * 0.28) =>
  `M${cx} ${cy - r} L${cx + w} ${cy - w} L${cx + r} ${cy} L${cx + w} ${cy + w} L${cx} ${cy + r} L${cx - w} ${cy + w} L${cx - r} ${cy} L${cx - w} ${cy - w} Z`;

const ARCANO: Vessel = {
  ...VESSEL_SHAPES.arcano,
  crack: "M84 72 L74 90 L82 98 L70 118 M74 90 L62 94",
  shine: "M34 74 V116",
  back: <circle cx="60" cy="100" r="54" fill="var(--tk-accent, #8fa8ff)" opacity=".08" />,
  front: (
    <>
      {/* facetas do cristal */}
      <path
        d="M26 66 L60 80 L94 66 M60 80 V156 M26 124 L60 112 L94 124 M52 44 L60 80 L68 44"
        fill="none"
        stroke="var(--tk-soft, #c8d0e8)"
        strokeWidth="1"
        opacity=".45"
      />
      {/* gargalo de prata */}
      <rect x="48" y="26" width="24" height="6" rx="2" fill="var(--tk-soft, #c8d0e8)" />
      <rect x="50" y="38" width="20" height="4" rx="1.5" fill="var(--tk-soft, #c8d0e8)" opacity=".8" />
      {/* tampa: estrela dourada */}
      <path d={star(60, 14, 13)} fill="var(--tk-gold, #f0d27a)" stroke="var(--tk-gold-dim, #c9a046)" />
      <circle cx="60" cy="14" r="2.4" fill="var(--tk-gold-hi, #fff2c4)" />
      {/* brilhos */}
      <path d={star(104, 46, 5)} fill="var(--tk-gold-hi, #fff2c4)" opacity=".85" />
      <path d={star(16, 138, 4)} fill="var(--tk-accent-hi, #dfe6ff)" opacity=".75" />
      <path d={star(102, 142, 3)} fill="var(--tk-gold, #f0d27a)" opacity=".6" />
    </>
  ),
};

const FORJA: Vessel = {
  ...VESSEL_SHAPES.forja,
  keepFront: true,
  crack: "M84 70 L76 86 L84 94 L74 112 M76 86 L64 90",
  shine: "M28 70 V128",
  front: (
    <>
      {/* gaiola de ferro */}
      <g fill="none" stroke="var(--tk-wood, #5c524b)" strokeWidth="5" strokeLinejoin="round">
        <path d="M18 76 H102 M18 128 H102" />
        <path d="M40 46 V152 M80 46 V152" strokeWidth="4" />
      </g>
      <g fill="none" stroke="var(--tk-wood-deep, #46413e)" strokeWidth="1">
        <path d="M18 73.5 H102 M18 125.5 H102" />
      </g>
      {/* rebites de latão */}
      <g fill="var(--tk-bronze, #c9a046)" stroke="var(--tk-wood-deep, #46413e)" strokeWidth=".8">
        {[20, 40, 80, 100].flatMap((x) =>
          [76, 128].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" />),
        )}
      </g>
      {/* gargalo com anéis de latão e tampa de ferro */}
      <rect x="46" y="30" width="28" height="7" rx="2" fill="var(--tk-bronze, #c9a046)" />
      <rect
        x="44"
        y="8"
        width="32"
        height="16"
        rx="3"
        fill="var(--tk-wood, #5c524b)"
        stroke="var(--tk-wood-deep, #46413e)"
      />
      <path d="M48 12 H72" stroke="var(--tk-soft, #bbb7b4)" strokeWidth="1.2" opacity=".6" />
      <circle cx="50" cy="18" r="2" fill="var(--tk-bronze, #c9a046)" />
      <circle cx="70" cy="18" r="2" fill="var(--tk-bronze, #c9a046)" />
      {/* brasa no fundo */}
      <path
        d="M30 158 Q60 150 90 158"
        fill="none"
        stroke="var(--tk-accent, #ff9a4a)"
        strokeWidth="2"
        opacity=".55"
      />
    </>
  ),
};

const CRIPTA: Vessel = {
  ...VESSEL_SHAPES.cripta,
  crack: "M78 56 L70 72 L78 80 L68 96 M70 72 L60 76",
  shine: "M28 76 C26 86 28 96 32 104",
  back: <ellipse cx="60" cy="96" rx="52" ry="58" fill="var(--tk-accent, #7fe0a0)" opacity=".06" />,
  front: (
    <>
      {/* órbitas e nariz (vidro escuro por cima do líquido) */}
      <g fill="rgba(10,12,11,.55)" stroke="var(--tk-soft, #d8d2bc)" strokeWidth="1.4">
        <path d="M30 92 C30 80 40 76 50 80 C54 84 52 98 44 102 C36 104 30 100 30 92 Z" />
        <path d="M90 92 C90 80 80 76 70 80 C66 84 68 98 76 102 C84 104 90 100 90 92 Z" />
        <path d="M60 104 L66 118 H54 Z" />
      </g>
      <circle cx="42" cy="90" r="2.4" fill="var(--tk-accent, #7fe0a0)" />
      <circle cx="78" cy="90" r="2.4" fill="var(--tk-accent, #7fe0a0)" />
      {/* dentes */}
      <path
        d="M36 130 H84 M46 130 V150 M54 130 V150 M62 130 V150 M70 130 V150 M78 130 V148"
        fill="none"
        stroke="var(--tk-soft, #d8d2bc)"
        strokeWidth="1.3"
        opacity=".8"
      />
      {/* gargalo e rolha de osso */}
      <rect x="49" y="34" width="22" height="5" rx="2" fill="var(--tk-soft, #d8d2bc)" opacity=".85" />
      <path
        d="M36 14 C30 8 22 14 28 18 C22 22 30 28 36 22 H84 C90 28 98 22 92 18 C98 14 90 8 84 14 Z"
        fill="var(--tk-soft, #d8d2bc)"
        stroke="var(--tk-wood-deep, #2a2c28)"
        strokeWidth="1"
      />
      <rect x="52" y="18" width="16" height="6" fill="var(--tk-soft, #d8d2bc)" />
    </>
  ),
};

const VESSELS: Record<SheetPack, Vessel> = { bosque: BOSQUE, arcano: ARCANO, forja: FORJA, cripta: CRIPTA };

export function vesselOf(pack: SheetPack): Vessel {
  return VESSELS[pack];
}

/**
 * Brilho rápido no recipiente quando os PV mudam: vermelho no dano, a cor do pacote na cura. Só
 * mudanças depois de a ficha abrir. A classe alterna (a/b) para reiniciar a animação sem
 * remontar o desenho — remontar cortava a descida do líquido.
 */
function useHit(current: number): { kind: "damage" | "heal"; id: number } | null {
  const [prev, setPrev] = useState(current);
  const [hit, setHit] = useState<{ kind: "damage" | "heal"; id: number } | null>(null);
  if (prev !== current) {
    setPrev(current);
    setHit({ kind: current < prev ? "damage" : "heal", id: (hit?.id ?? 0) + 1 });
  }
  return hit;
}

/** Quantas rachaduras abertas: uma a cada quarto de vida perdido; em 0 PV, mais uma por falha. */
export function cracksOpen(current: number, max: number, failures: number): number {
  if (max <= 0) return 0;
  if (current <= 0) return Math.min(6, 3 + failures);
  const r = current / max;
  return r >= 0.75 ? 0 : r >= 0.5 ? 1 : r >= 0.25 ? 2 : 3;
}

const WAVE = "M-60 2 Q-45 -2 -30 2 T0 2 T30 2 T60 2 T90 2 T120 2 T150 2 T180 2";

/**
 * Onde cada caco para no chão: menor, deitado ao pé do recipiente e espalhado da esquerda
 * para a direita na ordem em que estava, sem empilhar um monte de vidro por cima do outro.
 */
export function shardLanding(
  shards: ReadonlyArray<{ pts: string }>,
  floor: number,
): Array<{ dx: number; dy: number; s: number }> {
  const boxes = shards.map((sh) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const pair of sh.pts.trim().split(/\s+/)) {
      const [x, y] = pair.split(",").map(Number);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        xs.push(x!);
        ys.push(y!);
      }
    }
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, size: Math.max(x1 - x0, y1 - y0) };
  });
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a]!.cx - boxes[b]!.cx);
  const out = boxes.map(() => ({ dx: 0, dy: 0, s: 1 }));
  const n = order.length;
  order.forEach((idx, k) => {
    const b = boxes[idx]!;
    const s = Math.max(0.35, Math.min(0.7, 20 / Math.max(1, b.size)));
    const x = n > 1 ? 22 + (k / (n - 1)) * 76 : 60;
    const jitter = ((idx * 37) % 7) - 3;
    out[idx] = { dx: x + jitter - b.cx, dy: floor - (b.size * s) / 2.6 - (k % 2) * 2 - b.cy, s };
  });
  return out;
}

export function Flask(props: FlaskProps) {
  const pack = usePack();
  const v = VESSELS[pack];
  const fx = VESSEL_FX[pack];
  const hit = useHit(props.current);
  const status = props.status ?? "ok";
  const dead = status === "dead";
  // Já estava quebrado ao abrir a ficha: os cacos aparecem no chão, sem cair de novo.
  const [deadAtMount, setDeadAtMount] = useState(dead);
  if (!dead && deadAtMount) setDeadAtMount(false);
  const landing = useMemo(() => shardLanding(fx.shards, v.bottom + 6), [fx, v.bottom]);
  const span = v.bottom - v.top;
  const ratio = props.max > 0 ? Math.max(0, Math.min(1, props.current / props.max)) : 0;
  const liquidY = v.top + (1 - ratio) * span;
  const tempH = props.max > 0 ? Math.min(liquidY - v.top, (props.temporary / props.max) * span) : 0;
  const low = ratio > 0 && ratio <= 0.25;
  const failures = props.failures ?? 0;
  const open = cracksOpen(props.current, props.max, failures);
  const sealed = status === "dying" || status === "stable" ? Math.min(open, props.successes ?? 0) : 0;
  const [a, b] = props.poisoned
    ? ["#7fd69a", "#2f7a45"]
    : ["var(--tk-liquid-hi, #f0b84a)", "var(--tk-liquid-lo, #9c5d14)"];
  const glint = props.poisoned ? "#c9f2d5" : "var(--tk-liquid-glint, #ffe7a8)";
  return (
    <svg
      role="img"
      aria-label={props.label}
      width="196"
      height="262"
      viewBox="0 0 120 162"
      className={`tk-flask${low ? " tk-flask-low" : ""}`}
      data-vessel={pack}
      data-hit={hit ? `${hit.kind}-${hit.id % 2 ? "a" : "b"}` : undefined}
      data-state={status}
      style={{ overflow: "visible" }}
    >
      <defs>
        <clipPath id="tk-flask">
          <path d={v.body} />
        </clipPath>
        <linearGradient id="tk-sap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      {!dead && (
        <>
          {v.back}
          <path d={v.body} fill="rgba(238,240,226,.08)" stroke="var(--tk-soft, #b9c4a8)" strokeWidth="2" />
          <g clipPath="url(#tk-flask)">
            <g className="tk-liquid" style={{ transform: `translateY(${(liquidY - 2).toFixed(1)}px)` }}>
              {tempH > 0 && (
                <rect
                  x="0"
                  y={-tempH}
                  width="120"
                  height={tempH + 2}
                  fill="var(--tk-liquid-top, #e8d27a)"
                  opacity=".85"
                />
              )}
              <path className="tk-wave tk-wave-back" d={`${WAVE} V200 H-60 Z`} fill={b} opacity=".8" />
              <path className="tk-wave" d={`${WAVE} V200 H-60 Z`} fill="url(#tk-sap)" />
              <path className="tk-wave" d={WAVE} fill="none" stroke={glint} strokeWidth="1.4" />
              <circle className="tk-bubble" cx="44" cy="40" r="1.8" fill="rgba(255,255,255,.7)" />
              <circle
                className="tk-bubble"
                cx="70"
                cy="56"
                r="1.3"
                fill="rgba(255,255,255,.7)"
                style={{ animationDelay: "1.3s" }}
              />
              <circle
                className="tk-bubble"
                cx="58"
                cy="34"
                r="2.2"
                fill="rgba(255,255,255,.6)"
                style={{ animationDelay: "2.4s" }}
              />
            </g>
          </g>
          <g clipPath="url(#tk-flask)">
            {fx.cracks.map((d, i) => {
              const shown = i < open;
              const gold = shown && i >= open - sealed;
              return (
                <path
                  key={i}
                  className="tk-crack"
                  data-gold={gold || undefined}
                  pathLength={1}
                  d={d}
                  style={{ strokeDashoffset: shown ? 0 : 1 }}
                />
              );
            })}
          </g>
          {status === "dying" &&
            fx.mends
              .slice(0, Math.min(2, failures))
              .map(([x, y], i) => (
                <circle
                  key={i}
                  className="tk-drip"
                  cx={x}
                  cy={y}
                  r="1.6"
                  fill={a}
                  style={{ animationDelay: `${i * 0.7}s` }}
                />
              ))}
        </>
      )}
      {dead && v.keepFront && (
        // A gaiola de ferro fica de pé: só o vidro de dentro quebrou.
        <path d={v.body} fill="none" stroke="var(--tk-wood, #5c524b)" strokeWidth="3" />
      )}
      {(!dead || v.keepFront) && v.front}
      {!dead && (
        <path d={v.shine} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".3" />
      )}
      {dead && (
        <g className={deadAtMount ? "tk-broken tk-landed" : "tk-broken"}>
          {fx.shards.map((p, i) => (
            <g
              key={i}
              className="tk-shard"
              style={
                {
                  "--dx": `${landing[i]!.dx.toFixed(1)}px`,
                  "--dy": `${landing[i]!.dy.toFixed(1)}px`,
                  "--s": landing[i]!.s.toFixed(2),
                  "--r": p.r,
                  animationDuration: p.dur,
                  animationDelay: p.delay,
                } as React.CSSProperties
              }
            >
              <g clipPath="url(#tk-flask)">
                <polygon
                  points={p.pts}
                  fill="rgba(238,240,226,.1)"
                  stroke="rgba(240,240,250,.5)"
                  strokeWidth=".6"
                />
              </g>
              {p.edge && (
                <polyline points={p.edge} fill="none" stroke="var(--tk-soft, #b9c4a8)" strokeWidth="2" />
              )}
            </g>
          ))}
          {fx.glints.map((g, i) => (
            <path
              key={i}
              className="tk-shard tk-glint"
              d={`M${g.x} ${g.y} l2 -3 l2 4 z`}
              fill="#eef2ff"
              style={
                {
                  "--dx": g.dx,
                  "--dy": g.dy,
                  "--r": g.r,
                  animationDuration: g.dur,
                  animationDelay: g.delay,
                } as React.CSSProperties
              }
            />
          ))}
          {!deadAtMount && (
            <>
              <g clipPath="url(#tk-flask)">
                {fx.web.map((pts, i) => (
                  <polyline key={i} className="tk-web" pathLength={1} points={pts} />
                ))}
              </g>
              <circle
                className="tk-flash"
                cx={fx.flash[0]}
                cy={fx.flash[1]}
                r="18"
                fill="rgba(255,255,255,.6)"
              />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
