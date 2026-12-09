import type { ContentPack } from "@dnd/content-schema";
import {
  checkContext,
  rollCheck,
  rollFree,
  type CharacterState,
  type CheckTarget,
  type DerivedSheet,
  type RollMode,
  type SheetRollResult,
} from "@dnd/rules-engine";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import type { Profile, RollEntry } from "../../data/storage";
import { diceText as t } from "../../i18n/pt-BR/dice";
import { signed } from "../../i18n/pt-BR/common";

type RollFn = (target: CheckTarget) => void;
export type DiceAnim = "3d" | "board" | "off";
const ANIM_PREF = "dice-animation";
const DiceContext = createContext<RollFn | null>(null);
/** Grava e mostra no painel uma rolagem feita fora dele (ex.: teste contra a morte). */
const RecordContext = createContext<((result: SheetRollResult) => void) | null>(null);
export const useRollRecorder = () => useContext(RecordContext);
/** Estado da bandeja para painéis de rolagem próprios (ficha temática): última rolagem e modo. */
export interface DiceState {
  last: { result: SheetRollResult; seq: number } | null;
  mode: RollMode;
  setMode: (m: RollMode) => void;
  /** Modo escolhido para a próxima rolagem; volta a "normal" depois de usado. */
  takeMode: () => RollMode;
  animate: boolean;
  /** Onde o dado anima: em 3D por cima da ficha, no quadrinho de rolagem ou em lugar nenhum. */
  anim: DiceAnim;
  /** Rolagem (seq) cujos dados 3D ainda estão rolando: o resultado só aparece quando param. */
  settling: number | null;
  setSettling: (seq: number | null) => void;
  /** Grava e mostra uma rolagem feita fora da bandeja. */
  record: (result: SheetRollResult) => void;
  /** Últimas rolagens gravadas deste personagem (as mesmas do histórico da bandeja). */
  history: RollEntry[];
}
const StateContext = createContext<DiceState | null>(null);
export const useDiceState = () => useContext(StateContext);
/** Modo (vantagem/desvantagem) para rolagens feitas fora da bandeja; "normal" sem bandeja. */
export function useTakeMode(): () => RollMode {
  const dice = useContext(StateContext);
  return dice ? dice.takeMode : () => "normal";
}
/** Rola um teste da ficha pelo motor (o mesmo do botão 🎲). */
export const useRoll = () => useContext(DiceContext);

/** Lugar alternativo da bandeja (ficha temática: dentro da coluna do meio). */
const SlotContext = createContext<((el: HTMLElement | null) => void) | null>(null);

/**
 * Onde a bandeja de dados aparece quando existe: enquanto este componente estiver montado, a
 * bandeja sai do topo da ficha e é desenhada aqui (o estado e o histórico continuam os mesmos).
 */
export function DiceTraySlot(props: { className?: string }) {
  const register = useContext(SlotContext);
  return <div className={props.className} ref={register ?? undefined} />;
}

/** Botão 🎲 ao lado de um valor da ficha: rola o teste pelo motor (com vantagem/desvantagem). */
export function RollButton(props: { target: CheckTarget; label: string }) {
  const roll = useContext(DiceContext);
  if (!roll) return null;
  return (
    <button
      type="button"
      className="roll-btn"
      aria-label={t.rollButton(props.label)}
      title={t.rollButton(props.label)}
      onClick={() => roll(props.target)}
    >
      🎲
    </button>
  );
}

const DICE = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"] as const;

/**
 * Bandeja de dados da ficha (prompt mestre §14). O resultado vem do motor e é gravado no histórico
 * ANTES de qualquer animação; a animação (opcional, desligada com "reduzir movimento") só enfeita.
 */
export function DiceProvider(props: {
  profile: Profile;
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  children: ReactNode;
  /** Ficha temática na aba Principal: o painel de rolagem próprio mostra o resultado; a bandeja
   *  completa só aparece onde houver um `DiceTraySlot` montado (ex.: "Dados e histórico"). */
  hideTray?: boolean;
}) {
  const { storage, rng } = useServices();
  const { profile, state, sheet, pack } = props;
  const [mode, setMode] = useState<RollMode>("normal");
  const [last, setLast] = useState<{ result: SheetRollResult; seq: number } | null>(null);
  const [isPrivate, setPrivate] = useState(false);
  const [anim, setAnimState] = useState<DiceAnim>("3d");
  const animate = anim !== "off";
  const [settling, setSettling] = useState<number | null>(null);
  useEffect(() => {
    storage
      .getPreference(profile.id, ANIM_PREF)
      .then((v) => (v === "3d" || v === "board" || v === "off") && setAnimState(v))
      .catch(() => undefined);
  }, [storage, profile.id]);
  const setAnim = (v: DiceAnim) => {
    setAnimState(v);
    void storage.setPreference(profile.id, ANIM_PREF, v).catch(() => undefined);
  };
  const [shared, setShared] = useState(false);
  const [history, setHistory] = useState<RollEntry[]>([]);
  const [expression, setExpression] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [version, setVersion] = useState(0);
  const titleId = useId();
  const exprId = useId();
  const exprHelp = useId();

  useEffect(() => {
    let current = true;
    storage
      .listRolls(profile.id, shared ? null : state.id, 20)
      .then((list) => current && setHistory(list))
      .catch(() => current && setHistory([]));
    return () => {
      current = false;
    };
  }, [storage, profile.id, state.id, shared, version]);

  const record = useCallback(
    (result: SheetRollResult) => {
      setLast((prev) => ({ result, seq: (prev?.seq ?? 0) + 1 }));
      setMessage(null);
      storage
        .addRoll(profile.id, state.id, isPrivate, { ...result, character: state.name })
        .then(() => setVersion((v) => v + 1))
        .catch((e: unknown) => setMessage(t.saveError(errorMessage(e))));
    },
    [storage, profile.id, state.id, state.name, isPrivate],
  );

  const roll = useCallback<RollFn>(
    (target) => {
      record(rollCheck(checkContext(state, pack, sheet, target), mode, rng));
      setMode("normal");
    },
    [record, state, pack, sheet, mode, rng],
  );

  const rollExpr = (expr: string) => {
    try {
      record(rollFree(expr.trim(), rng));
    } catch (e) {
      setMessage(t.expressionInvalid(errorMessage(e)));
    }
  };

  const value = useMemo(() => roll, [roll]);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const takeMode = useCallback(() => {
    const m = mode;
    if (m !== "normal") setMode("normal");
    return m;
  }, [mode]);
  const diceState = useMemo<DiceState>(
    () => ({
      last,
      mode,
      setMode,
      takeMode,
      animate,
      anim,
      settling,
      setSettling,
      record,
      history: shared ? [] : history,
    }),
    [last, mode, takeMode, animate, anim, settling, record, history, shared],
  );
  const tray = (
    <section className="dice-tray" aria-labelledby={titleId}>
      <h2 id={titleId} className="mini-title">
        {t.title}
      </h2>
      <div className="dice-row">
        <div role="radiogroup" aria-label={t.modeLabel} className="segmented">
          {(["normal", "advantage", "disadvantage"] as const).map((m) => (
            <label key={m} className="segment" data-checked={mode === m}>
              <input
                type="radio"
                name={`roll-mode-${state.id}`}
                checked={mode === m}
                onChange={() => setMode(m)}
              />
              {t.modes[m]}
            </label>
          ))}
        </div>
        <span className="note">{t.modeNote}</span>
      </div>

      <div className="dice-last" aria-live="polite" aria-atomic="true">
        {last ? (
          <RollView key={last.seq} result={last.result} animate={animate} />
        ) : (
          <p className="note">{t.none}</p>
        )}
        {message && (
          <p role="alert" className="alert">
            {message}
          </p>
        )}
      </div>

      <details className="dice-more">
        <summary>{t.more}</summary>
        <div className="dice-row">
          <span className="note">{t.quick}:</span>
          {DICE.map((d) => (
            <button
              key={d}
              type="button"
              className="btn btn-small"
              aria-label={t.quickButton(d)}
              onClick={() => rollExpr(`1${d}`)}
            >
              {d}
            </button>
          ))}
        </div>
        <form
          className="dice-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (expression.trim()) rollExpr(expression);
          }}
        >
          <label htmlFor={exprId}>{t.expression}</label>
          <input
            id={exprId}
            className="input dice-expr"
            value={expression}
            aria-describedby={exprHelp}
            onChange={(e) => setExpression(e.target.value)}
          />
          <button type="submit" className="btn" disabled={!expression.trim()}>
            {t.expressionButton}
          </button>
          <span id={exprHelp} className="note">
            {t.expressionHelp}
          </span>
        </form>
        <div className="dice-row">
          <label className="choice-option">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} />
            <span>{t.private}</span>
          </label>
          <label className="choice-option">
            <span>{t.animate}</span>
            <select className="input" value={anim} onChange={(e) => setAnim(e.target.value as DiceAnim)}>
              <option value="3d">{t.anims["3d"]}</option>
              <option value="board">{t.anims.board}</option>
              <option value="off">{t.anims.off}</option>
            </select>
          </label>
        </div>

        <details className="dice-history">
          <summary>{t.history}</summary>
          <div role="radiogroup" aria-label={t.history} className="segmented">
            <label className="segment" data-checked={!shared}>
              <input
                type="radio"
                name={`history-${state.id}`}
                checked={!shared}
                onChange={() => setShared(false)}
              />
              {t.historyPersonal}
            </label>
            <label className="segment" data-checked={shared}>
              <input
                type="radio"
                name={`history-${state.id}`}
                checked={shared}
                onChange={() => setShared(true)}
              />
              {t.historyShared}
            </label>
          </div>
          {history.length === 0 ? (
            <p className="note">{t.historyEmpty}</p>
          ) : (
            <ol className="history-list">
              {history.map((h) => (
                <li key={h.id}>
                  <span className="note">
                    {new Date(h.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>{" "}
                  {shared && typeof h.data.character === "string" && <strong>{h.data.character}: </strong>}
                  {summary(h.data as unknown as SheetRollResult)}
                  {h.private && <span className="tag"> {t.privateTag}</span>}
                </li>
              ))}
            </ol>
          )}
          <button
            type="button"
            className="btn btn-danger-quiet"
            onClick={() => setConfirmClear(true)}
            disabled={history.length === 0}
          >
            {t.clear}
          </button>
        </details>
      </details>
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t.clearTitle(shared ? profile.name : state.name)}
        description={t.clearBody}
        confirmLabel={t.clear}
        onConfirm={() => {
          storage
            .clearRolls(profile.id, shared ? null : state.id)
            .then((n) => {
              setMessage(t.cleared(n));
              setVersion((v) => v + 1);
            })
            .catch((e: unknown) => setMessage(errorMessage(e)));
        }}
      />
    </section>
  );
  return (
    <DiceContext.Provider value={value}>
      <RecordContext.Provider value={record}>
        <SlotContext.Provider value={setSlot}>
          <StateContext.Provider value={diceState}>
            {slot ? createPortal(tray, slot) : props.hideTray ? null : tray}
            {props.children}
          </StateContext.Provider>
        </SlotContext.Provider>
      </RecordContext.Provider>
    </DiceContext.Provider>
  );
}

export function rollSummary(r: SheetRollResult): string {
  return summary(r);
}

function summary(r: SheetRollResult): string {
  if (r.kind === "d20") {
    const mode = t.withMode[r.mode];
    const fail = r.autoFail && r.autoFail.length > 0 ? ` — ${t.autoFailShort}` : "";
    return `${r.label.pt}${mode ? ` (${mode})` : ""}: ${r.total}${fail}`;
  }
  return `${r.expression}: ${r.total}`;
}

function RollView({ result: r, animate }: { result: SheetRollResult; animate: boolean }) {
  return (
    <div className="roll-view" data-animate={animate}>
      <p className="roll-label">{r.label.pt}</p>
      <p className="roll-total" data-natural={r.kind === "d20" ? (r.natural ?? "") : ""}>
        {r.total}
      </p>
      {r.kind === "d20" ? (
        <p className="roll-detail">
          d20:{" "}
          {r.dice.map((d, i) => (
            <span key={i}>
              {i > 0 && ", "}
              {i === r.keptIndex ? <strong>{d}</strong> : <del aria-label={`descartado ${d}`}>{d}</del>}
            </span>
          ))}{" "}
          {r.modifier !== 0 && signed(r.modifier)} {t.withMode[r.mode] && `· ${t.withMode[r.mode]}`}
          {r.natural && <strong className="roll-natural"> · {t.natural[r.natural]}</strong>}
        </p>
      ) : (
        <p className="roll-detail">
          {r.terms.map((term, i) => (
            <span key={i}>
              {i > 0 && " "}
              {term.rolls.length
                ? `${term.text} [${term.rolls.map((v, j) => (term.kept.includes(j) ? v : `~${v}~`)).join(", ")}]`
                : term.text}
            </span>
          ))}
        </p>
      )}
      {r.kind === "d20" && r.autoFail && r.autoFail.length > 0 && (
        <p className="alert">{t.autoFail(r.autoFail.map((n) => n.pt).join(", "))}</p>
      )}
      {r.kind === "d20" && r.advantage.length > 0 && r.disadvantage.length > 0 && (
        <p className="note">{t.cancelled}</p>
      )}
      {r.kind === "d20" && r.advantage.length > 0 && (
        <p className="note">{t.advantageFrom(r.advantage.map((n) => n.pt).join(", "))}</p>
      )}
      {r.kind === "d20" &&
        r.reminders?.map((m, i) => (
          <p key={i} className="note roll-reminder">
            {t.reminder(m.name.pt, m.mode, m.when)}
          </p>
        ))}
      {r.kind === "d20" && r.disadvantage.length > 0 && (
        <p className="note">{t.disadvantageFrom(r.disadvantage.map((n) => n.pt).join(", "))}</p>
      )}
    </div>
  );
}
