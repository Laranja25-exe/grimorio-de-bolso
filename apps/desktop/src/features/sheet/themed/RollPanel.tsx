import * as Popover from "@radix-ui/react-popover";
import type { RollMode, SheetRollResult } from "@dnd/rules-engine";
import { usePack, type SheetPack } from "../../../app/layout";
import { useEffect, useMemo, useState } from "react";
import { signed } from "../../../i18n/pt-BR/common";
import { diceText as dt } from "../../../i18n/pt-BR/dice";
import { sheetText as t } from "../../../i18n/pt-BR/sheet";
import { DiceTraySlot, useDiceState } from "../../dice/DiceTray";
import { DieShape, diceOf, spinFor } from "../../dice/dice3d";
import { Panel, SectionHead } from "./kit";

const tt = t.themed;

const DUR = 1300;

function reducedMotion() {
  const m = document.documentElement.dataset.motion;
  if (m === "reduce") return true;
  if (m === "show") return false;
  return (
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type BoardDie = { sides: number; value: number; kept: boolean };

/** Os dados da rolagem no tabuleiro (até 4), girando e caindo com o número sorteado para cima. */
function DiceBoard(props: {
  dice: BoardDie[];
  seed: number;
  start: number;
  now: number;
  pending: boolean;
  pack: SheetPack;
}) {
  const n = props.dice.length;
  const size = n <= 1 ? 62 : n === 2 ? 54 : 44;
  const gap = n <= 1 ? 0 : n === 2 ? 120 : 96;
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 420 210" className="tk-die">
      {n === 0 && (
        <text
          x="210"
          y="112"
          textAnchor="middle"
          className="tk-die-none"
          fill="var(--tk-soft, #bbb)"
          fontSize="22"
        >
          {dt.noDice}
        </text>
      )}
      {props.dice.map((d, i) => {
        const delay = i * 90;
        const raw = props.pending ? 0 : props.start ? (props.now - props.start - delay) / DUR : 1;
        const t0 = Math.max(0, Math.min(1, raw));
        const lift = -140 * Math.pow(1 - t0, 1.6) * Math.abs(Math.cos(Math.PI * 2.7 * Math.pow(t0, 0.85)));
        const tx = 210 + (i - (n - 1) / 2) * gap;
        const cx = tx - 260 * Math.pow(1 - t0, 2.2);
        const cy = 104 + lift;
        return (
          <g key={i} opacity={d.kept ? 1 : 0.45}>
            <ellipse
              cx={cx}
              cy="172"
              rx={size * 0.55 + 10 * t0}
              ry="8"
              fill="#000"
              opacity={0.25 + 0.2 * t0}
              style={{ filter: "blur(4px)" }}
            />
            <DieShape
              sides={d.sides}
              value={d.value}
              spin={spinFor(props.seed * 9301 + i * 977 + d.value * 49297)}
              t={t0}
              cx={cx}
              cy={cy}
              size={size}
              look={props.pack}
            />
          </g>
        );
      })}
    </svg>
  );
}

const keptD20 = (r: SheetRollResult) => (r.kind === "d20" ? r.dice[r.keptIndex]! : null);

/**
 * Painel "Rolagem" da ficha temática: tabuleiro com o d20 de madeira e o cartão do resultado.
 * O resultado vem do motor (a mesma rolagem gravada no histórico); o dado só mostra.
 */
/** `strip`: versão baixa para o topo das outras abas (dado pequeno à esquerda, resultado ao lado). */
export function RollPanel(props: { strip?: boolean } = {}) {
  const pack = usePack();
  const dice = useDiceState();
  const last = dice?.last ?? null;
  const [now, setNow] = useState(0);
  const [anim, setAnim] = useState<{ seq: number; start: number }>({ seq: -1, start: 0 });
  // Pose e giro vêm da própria rolagem (determinísticos): o dado só mostra o número sorteado.
  const boardDice = useMemo<BoardDie[]>(
    () => (last ? diceOf(last.result, 4) : [{ sides: 20, value: 20, kept: true }]),
    [last],
  );
  const still = !last || reducedMotion() || dice?.anim !== "board";

  useEffect(() => {
    if (!last || still || boardDice.length === 0) return;
    const seq = last.seq;
    let raf = 0;
    let start = 0;
    const tick = () => {
      const tnow = performance.now();
      if (!start) {
        start = tnow;
        setAnim({ seq, start });
      }
      setNow(tnow);
      if (tnow - start < DUR + 50 + (boardDice.length - 1) * 90) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [last, still, boardDice.length]);

  const playing = !still && last !== null && anim.seq === last.seq;
  const pending = !still && last !== null && anim.seq !== last.seq && boardDice.length > 0;
  const start = playing ? anim.start : 0;
  const landed = still || (!pending && (!start || now >= start + DUR + (boardDice.length - 1) * 90));
  const r = last?.result ?? null;
  // Dados 3D por cima da ficha ainda rolando: o total espera o dado parar.
  const rolling3d = last !== null && dice?.settling === last.seq;
  const shown = r && landed && !rolling3d;
  const nat = r ? keptD20(r) : null;
  const color = nat === 20 ? "#f0d27a" : nat === 1 ? "#ff9a8a" : "#f6f2dc";

  const chips = useMemo(() => {
    if (!r) return [];
    if (r.kind === "d20") {
      const out: Array<{ text: string; cls: string }> = [];
      out.push({
        text: r.dice.length > 1 ? `d20 ${r.dice.join(" · ")}` : `d20 ${r.dice[0]}`,
        cls: "tk-chip-die",
      });
      if (r.modifier !== 0) out.push({ text: signed(r.modifier), cls: "tk-chip-bonus" });
      if (r.natural === 20) out.push({ text: tt.crit, cls: "tk-chip-crit" });
      if (r.natural === 1) out.push({ text: tt.fumble, cls: "tk-chip-fumble" });
      return out;
    }
    return r.terms.map((term) => ({
      text: term.rolls.length ? `${term.text} [${term.rolls.join(", ")}]` : term.text,
      cls: "tk-chip-die",
    }));
  }, [r]);

  const sub = !r
    ? ""
    : r.kind === "d20"
      ? [
          dt.withMode[r.mode],
          r.advantage.length ? dt.advantageFrom(r.advantage.map((n) => n.pt).join(", ")) : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : dt.expressionShort;

  return (
    <Panel
      shape="r1"
      className={props.strip ? "tk-roll tk-roll-strip" : "tk-roll"}
      labelledBy="tk-roll"
      corners={["tl", "br"]}
    >
      <SectionHead
        id="tk-roll"
        extra={
          <Popover.Root>
            <Popover.Trigger className="b tk-link">{tt.diceMore}</Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                className="tk-pop pn r1 tk-tray-pop"
                sideOffset={8}
                collisionPadding={12}
                align="end"
              >
                <DiceTraySlot />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        }
      >
        {tt.roll}
      </SectionHead>
      <div className="tk-mode" role="radiogroup" aria-label={dt.modeLabel}>
        {(["normal", "advantage", "disadvantage"] as RollMode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={dice?.mode === m}
            className="b"
            onClick={() => dice?.setMode(m)}
          >
            {dt.modes[m]}
          </button>
        ))}
      </div>
      <div className="tk-roll-body">
        <div className="tk-board">
          <DiceBoard
            dice={boardDice}
            seed={last?.seq ?? 0}
            start={start}
            now={now}
            pending={pending || rolling3d}
            pack={pack}
          />
          {!still && shown && r.kind === "d20" && nat !== null && (
            <span key={last.seq} className="tk-sum-fly" aria-hidden="true">
              {r.modifier !== 0 ? `${nat} ${signed(r.modifier)} = ${r.total}` : `${r.total}`}
            </span>
          )}
        </div>
        <div className="tk-result" role="status" aria-live="polite" aria-atomic="true">
          {r ? (
            <>
              <div className="tk-medal" style={{ opacity: shown ? 1 : 0.35 }}>
                <svg aria-hidden="true" width="66" height="66" viewBox="0 0 116 116">
                  <path
                    d="M58 4 C84 3 110 24 112 54 C114 86 92 112 58 112 C26 112 4 90 4 58 C4 28 30 5 58 4 Z"
                    fill="var(--tk-ring-bg, #3b2a1c)"
                    stroke={color}
                    strokeWidth="5"
                  />
                  <path
                    d="M58 22 C78 22 94 36 94 56 C94 78 78 94 58 94 C38 94 22 78 22 58 C22 38 38 22 58 22 Z"
                    fill="none"
                    stroke="var(--tk-ring-line, #5a4029)"
                    strokeWidth="2"
                  />
                </svg>
                <span className="num" style={{ color }}>
                  {shown ? r.total : "…"}
                </span>
              </div>
              <div className="tk-result-text">
                <div className="tk-result-title">
                  <strong>{r.label.pt}</strong>
                  <span className="soft">{sub}</span>
                </div>
                <div className="tk-result-chips" style={{ opacity: shown ? 1 : 0.35 }}>
                  {(shown ? chips : chips.slice(0, 0)).map((c, i) => (
                    <span key={i} className={`chip ${c.cls}`}>
                      {c.text}
                    </span>
                  ))}
                </div>
                {r.kind === "d20" && r.autoFail && r.autoFail.length > 0 && (
                  <span className="tk-result-note bad">
                    {dt.autoFail(r.autoFail.map((n) => n.pt).join(", "))}
                  </span>
                )}
                {r.kind === "d20" &&
                  r.reminders?.map((m, i) => (
                    <span key={i} className="tk-result-note">
                      {dt.reminder(m.name.pt, m.mode, m.when)}
                    </span>
                  ))}
              </div>
            </>
          ) : (
            <p className="soft">{tt.rollNone}</p>
          )}
        </div>
      </div>
      {!props.strip && (
        <div className="tk-history">
          <h3 className="tk-subhead">{tt.recentRolls}</h3>
          {(dice?.history.length ?? 0) <= (dice?.last ? 1 : 0) ? (
            <p className="soft tk-small">{tt.recentNone}</p>
          ) : (
            <ol className="tk-history-list">
              {dice!.history.slice(dice?.last ? 1 : 0, 9).map((h) => {
                const r = h.data as unknown as SheetRollResult;
                const natural = r.kind === "d20" ? r.natural : null;
                return (
                  <li key={h.id} data-crit={natural === 20} data-fumble={natural === 1}>
                    <span className="num tk-history-total">{r.total}</span>
                    <span className="tk-history-label">{r.kind === "d20" ? r.label.pt : r.expression}</span>
                    <span className="soft tk-history-time">
                      {new Date(h.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </Panel>
  );
}
