import { useEffect, useState } from "react";
import { usePack, useSheetLayout } from "../../app/layout";
import { reducedMotion } from "../../components/portraitMotion";
import { DieShape, diceOf, spinFor, type DieLook } from "./dice3d";
import { useDiceState } from "./DiceTray";

const ROLL_MS = 1500;
const HOLD_MS = 1300;
const FADE_MS = 400;

/**
 * Dados em 3D por cima da ficha (opção "Dados 3D por cima da ficha"). Só enfeite: o resultado já
 * está gravado e escrito na ficha; a camada não recebe cliques e o leitor de tela não a lê.
 */
export function DiceOverlay() {
  const dice = useDiceState();
  const themedPack = usePack();
  const look: DieLook = useSheetLayout() === "themed" ? themedPack : "plain";
  const last = dice?.last ?? null;
  const on = dice?.anim === "3d";
  const [play, setPlay] = useState<{ seq: number; start: number } | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!on || !last || reducedMotion()) return;
    const seq = last.seq;
    let raf = 0;
    let start = 0;
    const tick = () => {
      const t = performance.now();
      if (!start) {
        start = t;
        setPlay({ seq, start });
      }
      setNow(t);
      if (t - start < ROLL_MS + HOLD_MS + FADE_MS + 50) raf = requestAnimationFrame(tick);
      else setPlay(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, last]);

  if (!on || !last || !play || play.seq !== last.seq) return null;
  const list = diceOf(last.result, 6);
  if (!list.length) return null;
  const el = now - play.start;
  const fade = el > ROLL_MS + HOLD_MS ? 1 - (el - ROLL_MS - HOLD_MS) / FADE_MS : 1;
  const W = typeof window === "undefined" ? 1200 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const n = list.length;
  const size = Math.min(120, W / (n * 2.6));
  const gap = size * 2.3;
  const landed = el > ROLL_MS + (n - 1) * 80;
  const r = last.result;
  return (
    <div className="dice-overlay" aria-hidden="true" style={{ opacity: Math.max(0, fade) }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {list.map((d, i) => {
          const t0 = Math.max(0, Math.min(1, (el - i * 80) / ROLL_MS));
          const tx = W / 2 + (i - (n - 1) / 2) * gap;
          const ty = H * 0.45;
          const e = Math.pow(1 - t0, 2.2);
          const lift =
            -H * 0.35 * Math.pow(1 - t0, 1.5) * Math.abs(Math.cos(Math.PI * 2.5 * Math.pow(t0, 0.85)));
          const cx = tx + W * 0.55 * e;
          const cy = ty + lift + H * 0.2 * e;
          return (
            <g key={i} opacity={d.kept ? 1 : 0.4}>
              <ellipse
                cx={cx}
                cy={ty + size * 0.95}
                rx={size * 0.7}
                ry={size * 0.16}
                fill="#000"
                opacity={0.35 * t0}
              />
              <DieShape
                sides={d.sides}
                value={d.value}
                spin={spinFor(last.seq * 7919 + i * 613 + d.value * 31)}
                t={t0}
                cx={cx}
                cy={cy}
                size={size}
                look={look}
              />
            </g>
          );
        })}
        {landed && (
          <text
            x={W / 2}
            y={H * 0.45 + size * 1.9}
            textAnchor="middle"
            className="num dice-overlay-total"
            fontSize={Math.max(48, size * 0.8)}
          >
            {r.total}
          </text>
        )}
      </svg>
    </div>
  );
}
