import {
  checkContext,
  CombatError,
  endCombat,
  endTurn,
  feetToMeters,
  freeSlot,
  incapacitatedBy,
  initiativeRefresh,
  move,
  rollCheck,
  startCombat,
  TURN_SLOT_NAMES,
  spendTurnSlot,
  type CharacterState,
  type DerivedSheet,
  type TurnSlot,
} from "@dnd/rules-engine";
import type { ContentPack } from "@dnd/content-schema";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { meters } from "../../i18n/pt-BR/common";
import { combatText as t } from "../../i18n/pt-BR/combat";
import { useRollRecorder, useTakeMode } from "../dice/DiceTray";
import { Panel, SectionHead } from "../sheet/themed/kit";
import { DefensesPanel } from "./DefensesPanel";
import { RagePanel } from "./RagePanel";
import { WildShapePanel } from "./WildShapePanel";
import { ClassActionsPanel } from "./ClassActionsPanel";

export type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

const SLOTS: TurnSlot[] = ["action", "bonus", "reaction"];

/** Turno do personagem: iniciativa, rodada, ação/ação bônus/reação, movimento e fim do turno. */
export function CombatPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  /** "themed": fichas de turno e trilha de movimento do visual temático (mesmas ações). */
  variant?: "classic" | "themed";
}) {
  const { state, sheet, pack } = props;
  const { rng } = useServices();
  const record = useRollRecorder();
  const takeMode = useTakeMode();
  const [manual, setManual] = useState("");
  const [meter, setMeter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ids = { title: useId(), manual: useId(), move: useId() };
  const combat = state.combat;

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof CombatError) setError(e.message);
      else throw e;
    }
  };
  const begin = (initiative: number, payload: Record<string, unknown>) =>
    run(() => {
      // Inspiração Superior: ao rolar iniciativa, recursos voltam ao mínimo da característica.
      const { next, restored } = initiativeRefresh(startCombat(state, initiative), sheet);
      const extra = restored
        .map((r) => t.restoredOnInitiative(r.source.name.pt, r.amount, r.name.pt))
        .join("");
      void props.save(next, "combat-started", t.started(initiative) + extra, {
        ...payload,
        restored: restored.map((r) => ({ resource: r.name.en, amount: r.amount })),
      });
    });

  const by = incapacitatedBy(sheet);
  const speedFt = sheet.speedFt.total;

  const rollInit = () => {
    const r = rollCheck(checkContext(state, pack, sheet, { kind: "initiative" }), takeMode(), rng);
    record?.(r);
    begin(r.total, { rolled: true, dice: r.dice, total: r.total });
  };
  const toggleSlot = (slot: TurnSlot, used: boolean, name: string) =>
    run(
      () =>
        void props.save(
          used ? freeSlot(state, slot) : spendTurnSlot(state, sheet, slot),
          used ? "turn-slot-freed" : "turn-slot-used",
          used ? t.slotFree(name) : t.slotUse(name),
          { slot },
        ),
    );
  const walk = () =>
    run(() => {
      // 1,5 m = 5 pés (convenção dos livros em português)
      const m = Number(meter.replace(",", "."));
      const ft = Math.round((m / 1.5) * 5);
      void props.save(move(state, sheet, ft), "moved", `${t.moveButton}: ${meters(m)}`, { ft });
      setMeter("");
    });
  const finishTurn = () =>
    run(() => {
      const { next, expired } = endTurn(state);
      const msg =
        t.turnEnded(next.combat!.round) +
        (expired.length ? t.expired(expired.map((n) => n.pt).join(", ")) : "");
      void props.save(next, "turn-ended", msg, {
        round: next.combat!.round,
        expired: expired.map((n) => n.en),
      });
    });

  if (props.variant === "themed")
    return (
      <Panel as="section" shape="r2" className="tk-combat" labelledBy={ids.title} corners={["tr", "bl"]}>
        <SectionHead id={ids.title}>{t.title}</SectionHead>
        {!combat ? (
          <>
            <p className="soft tk-small">{t.outOfCombat}</p>
            <button type="button" className="plank sprout tk-init" onClick={rollInit}>
              <svg aria-hidden="true" width="20" height="20" viewBox="-10 -10 20 20">
                <path
                  d="M0 -9 L8 -4.5 V4.5 L0 9 L-8 4.5 V-4.5 Z M0 -9 V0 L8 4.5 M0 0 L-8 4.5"
                  fill="none"
                  stroke="var(--tk-accent-hi, #c8f5a0)"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              {t.rollInitiative}
            </button>
            <div className="tk-init-manual">
              <label htmlFor={ids.manual}>{t.initiativeManual}</label>
              <input
                id={ids.manual}
                className="tk-stone num tk-stone-s"
                inputMode="numeric"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
              />
              <button
                type="button"
                className="plank tk-plank-m"
                disabled={!/^-?\d+$/.test(manual.trim())}
                onClick={() => begin(Number(manual), { rolled: false })}
              >
                {t.startManual}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="tk-combat-round">
              <strong className="num">{t.round(combat.round)}</strong>
              <span className="chip tk-chip-init">{t.initiative(combat.initiative)}</span>
            </p>
            {sheet.health.status === "dying" && <p className="tk-alert">{t.dyingReminder}</p>}
            {by && <p className="tk-alert">{t.incapacitated(by.pt)}</p>}
            <ul className="tk-turn" aria-label={t.slots}>
              {SLOTS.map((slot) => {
                const name = TURN_SLOT_NAMES[slot].pt;
                const used = combat.used[slot];
                return (
                  <li key={slot}>
                    <button
                      type="button"
                      className="b tk-token-turn"
                      data-used={used}
                      aria-pressed={used}
                      aria-label={used ? t.slotFree(name) : t.slotUse(name)}
                      disabled={!used && by !== null}
                      onClick={() => toggleSlot(slot, used, name)}
                    >
                      <span>{name}</span>
                      <strong>{used ? t.slotUsedShort : t.slotFreeShort}</strong>
                    </button>
                  </li>
                );
              })}
              <li>
                <button type="button" className="b tk-token-turn tk-next" onClick={finishTurn}>
                  <span>{t.endTurn}</span>
                  <strong>→</strong>
                </button>
              </li>
            </ul>
            <div className="tk-move">
              <span className="tk-move-label">{t.movement}</span>
              <span
                className="tk-track"
                role="meter"
                aria-label={t.movement}
                aria-valuemin={0}
                aria-valuemax={speedFt}
                aria-valuenow={Math.max(0, speedFt - combat.movedFt)}
              >
                <span
                  style={{
                    width: `${speedFt ? (Math.max(0, speedFt - combat.movedFt) / speedFt) * 100 : 0}%`,
                  }}
                />
              </span>
              <span className="tk-move-left soft">
                {t.movementLeft(
                  meters(feetToMeters(Math.max(0, speedFt - combat.movedFt))),
                  meters(feetToMeters(speedFt)),
                )}
              </span>
            </div>
            <div className="tk-init-manual">
              <label htmlFor={ids.move}>{t.moveLabel}</label>
              <input
                id={ids.move}
                className="tk-stone num tk-stone-s"
                inputMode="decimal"
                value={meter}
                onChange={(e) => setMeter(e.target.value)}
              />
              <button type="button" className="plank tk-plank-m" disabled={!meter.trim()} onClick={walk}>
                {t.moveButton}
              </button>
            </div>
            <button
              type="button"
              className="plank thorn tk-end"
              onClick={() => run(() => void props.save(endCombat(state), "combat-ended", t.ended))}
            >
              {t.endCombat}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="tk-alert">
            {error}
          </p>
        )}
        <WildShapePanel state={state} sheet={sheet} pack={pack} save={props.save} variant="themed" />
        <RagePanel state={state} sheet={sheet} save={props.save} variant="themed" />
        <ClassActionsPanel state={state} sheet={sheet} pack={pack} save={props.save} variant="themed" />
        <DefensesPanel state={state} sheet={sheet} save={props.save} variant="themed" />
      </Panel>
    );

  return (
    <section className="combat" aria-labelledby={ids.title}>
      <h2 id={ids.title} className="section-title">
        {t.title}
      </h2>
      {!combat ? (
        <>
          <p className="note">{t.outOfCombat}</p>
          <div className="dice-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const r = rollCheck(
                  checkContext(state, pack, sheet, { kind: "initiative" }),
                  takeMode(),
                  rng,
                );
                record?.(r);
                begin(r.total, { rolled: true, dice: r.dice, total: r.total });
              }}
            >
              {t.rollInitiative}
            </button>
            <label htmlFor={ids.manual}>{t.initiativeManual}</label>
            <input
              id={ids.manual}
              className="input num"
              inputMode="numeric"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              disabled={!/^-?\d+$/.test(manual.trim())}
              onClick={() => begin(Number(manual), { rolled: false })}
            >
              {t.startManual}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="combat-status">
            <strong>{t.round(combat.round)}</strong> · {t.initiative(combat.initiative)}
          </p>
          {sheet.health.status === "dying" && <p className="alert">{t.dyingReminder}</p>}
          {by && <p className="alert">{t.incapacitated(by.pt)}</p>}
          <ul className="turn-slots" aria-label={t.slots}>
            {SLOTS.map((slot) => {
              const name = TURN_SLOT_NAMES[slot].pt;
              const used = combat.used[slot];
              return (
                <li key={slot} data-used={used}>
                  <span className="slot-mark" aria-hidden="true">
                    {used ? "○" : "●"}
                  </span>{" "}
                  {name}: <span>{used ? t.slotUsed : t.slotAvailable}</span>{" "}
                  <button
                    type="button"
                    className="btn btn-small"
                    disabled={!used && by !== null}
                    onClick={() =>
                      run(
                        () =>
                          void props.save(
                            used ? freeSlot(state, slot) : spendTurnSlot(state, sheet, slot),
                            used ? "turn-slot-freed" : "turn-slot-used",
                            used ? t.slotFree(name) : t.slotUse(name),
                            { slot },
                          ),
                      )
                    }
                  >
                    {used ? t.slotFree(name) : t.slotUse(name)}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="dice-row">
            <span>
              <strong>{t.movement}:</strong>{" "}
              {t.movementLeft(
                meters(feetToMeters(Math.max(0, speedFt - combat.movedFt))),
                meters(feetToMeters(speedFt)),
              )}
            </span>
            <label htmlFor={ids.move}>{t.moveLabel}</label>
            <input
              id={ids.move}
              className="input num"
              inputMode="decimal"
              value={meter}
              onChange={(e) => setMeter(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-small"
              disabled={!meter.trim()}
              onClick={() =>
                run(() => {
                  // 1,5 m = 5 pés (convenção dos livros em português)
                  const m = Number(meter.replace(",", "."));
                  const ft = Math.round((m / 1.5) * 5);
                  void props.save(move(state, sheet, ft), "moved", `${t.moveButton}: ${meters(m)}`, { ft });
                  setMeter("");
                })
              }
            >
              {t.moveButton}
            </button>
          </div>
          <div className="dice-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                run(() => {
                  const { next, expired } = endTurn(state);
                  const msg =
                    t.turnEnded(next.combat!.round) +
                    (expired.length ? t.expired(expired.map((n) => n.pt).join(", ")) : "");
                  void props.save(next, "turn-ended", msg, {
                    round: next.combat!.round,
                    expired: expired.map((n) => n.en),
                  });
                })
              }
            >
              {t.endTurn}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => run(() => void props.save(endCombat(state), "combat-ended", t.ended))}
            >
              {t.endCombat}
            </button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <WildShapePanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <RagePanel state={state} sheet={sheet} save={props.save} />
      <ClassActionsPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <DefensesPanel state={state} sheet={sheet} save={props.save} />
    </section>
  );
}
