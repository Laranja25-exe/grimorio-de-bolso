import type { ContentPack } from "@dnd/content-schema";
import {
  addCondition,
  CONDITION_IDS,
  ConditionError,
  CONDITIONS,
  removeCondition,
  setExhaustion,
  type CharacterState,
  type ConditionId,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { conditionsText as t } from "../../i18n/pt-BR/conditions";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

/**
 * Condições e Exaustão (prompt mestre §9, marco M15). Cada condição mostra o resumo do efeito,
 * e as que vêm de outra dizem de onde vêm. Os efeitos nas rolagens e nos valores são do motor.
 */
export function ConditionsPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
}) {
  const { state, sheet, pack } = props;
  const rules = CONDITIONS[state.edition];
  const [pick, setPick] = useState<ConditionId | "">("");
  const [note, setNote] = useState("");
  const [rounds, setRounds] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDeath, setConfirmDeath] = useState(false);
  const ids = { title: useId(), pick: useId(), note: useId(), rounds: useId(), ex: useId() };
  const roundsValue = rounds.trim() === "" ? null : Number(rounds);
  const available = CONDITION_IDS.filter((id) => !state.conditions.some((c) => c.id === id));

  const run = (fn: () => CharacterState, eventType: string, ok: string, payload: Record<string, unknown>) => {
    setError(null);
    try {
      void props.save(fn(), eventType, ok, payload);
      return true;
    } catch (e) {
      if (e instanceof ConditionError) setError(e.message);
      else throw e;
      return false;
    }
  };
  const changeExhaustion = (level: number) =>
    run(() => setExhaustion(state, pack, level), "exhaustion-changed", t.exhaustionChanged(level), {
      from: state.exhaustion,
      to: level,
    });

  return (
    <section className="conditions" aria-labelledby={ids.title}>
      <h2 id={ids.title} className="section-title">
        {t.title}
      </h2>
      {sheet.dead && (
        <p role="alert" className="alert">
          {t.dead(sheet.dead.pt)}
        </p>
      )}
      {sheet.conditions.length === 0 ? (
        <p className="note">{t.none}</p>
      ) : (
        <ul className="condition-list">
          {sheet.conditions.map((c) => (
            <li key={c.rule.id} className="condition" data-explicit={c.explicit}>
              <div className="condition-head">
                <strong>{c.rule.name.pt}</strong>
                {!c.explicit && (
                  <span className="tag">{t.impliedBy(c.impliedBy.map((n) => n.pt).join(", "))}</span>
                )}
                {c.note && <span className="note">{c.note}</span>}
                {c.rounds !== null && <span className="tag">{t.roundsLeft(c.rounds)}</span>}
                {c.explicit && (
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={t.remove(c.rule.name.pt)}
                    onClick={() =>
                      run(
                        () => removeCondition(state, c.rule.id),
                        "condition-removed",
                        t.removed(c.rule.name.pt),
                        {
                          condition: c.rule.id,
                        },
                      )
                    }
                  >
                    ✕
                  </button>
                )}
              </div>
              <ul className="condition-summary">
                {c.rule.summary.map((s, i) => (
                  <li key={i}>{s.pt}</li>
                ))}
                {c.rule.id === "unconscious" && c.explicit && <li>{t.wakesProne}</li>}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <form
        className="dice-row"
        aria-label={t.add}
        onSubmit={(e) => {
          e.preventDefault();
          if (!pick) return;
          const name = rules[pick].name.pt;
          if (
            run(() => addCondition(state, pick, note, roundsValue), "condition-added", t.added(name), {
              condition: pick,
              note,
              rounds: roundsValue,
            })
          ) {
            setPick("");
            setNote("");
            setRounds("");
          }
        }}
      >
        <label htmlFor={ids.pick}>{t.pick}</label>
        <select
          id={ids.pick}
          className="input"
          value={pick}
          onChange={(e) => setPick(e.target.value as ConditionId | "")}
        >
          <option value="">{t.pickPlaceholder}</option>
          {available
            .map((id) => rules[id])
            .sort((a, b) => a.name.pt.localeCompare(b.name.pt, "pt-BR"))
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name.pt}
              </option>
            ))}
        </select>
        <label htmlFor={ids.note}>{t.note}</label>
        <input
          id={ids.note}
          className="input condition-note"
          value={note}
          maxLength={200}
          placeholder={t.notePlaceholder}
          onChange={(e) => setNote(e.target.value)}
        />
        <label htmlFor={ids.rounds}>{t.rounds}</label>
        <input
          id={ids.rounds}
          className="input num"
          inputMode="numeric"
          value={rounds}
          onChange={(e) => setRounds(e.target.value)}
        />
        <button type="submit" className="btn" disabled={!pick}>
          {t.addButton}
        </button>
      </form>

      <div className="exhaustion" role="group" aria-labelledby={ids.ex}>
        <span id={ids.ex} className="exhaustion-title">
          {t.exhaustion}
        </span>
        <button
          type="button"
          className="btn btn-small"
          aria-label={t.exhaustionDown}
          disabled={state.exhaustion === 0}
          onClick={() => changeExhaustion(state.exhaustion - 1)}
        >
          −
        </button>
        <span className="exhaustion-level" aria-live="polite">
          {t.exhaustionLevel(state.exhaustion)}
        </span>
        <button
          type="button"
          className="btn btn-small"
          aria-label={t.exhaustionUp}
          disabled={state.exhaustion === 6}
          onClick={() =>
            state.exhaustion === 5 ? setConfirmDeath(true) : changeExhaustion(state.exhaustion + 1)
          }
        >
          +
        </button>
        {sheet.exhaustion.summary.length === 0 ? (
          <span className="note">{t.exhaustionNone}</span>
        ) : (
          <ul className="condition-summary">
            {sheet.exhaustion.summary.map((s, i) => (
              <li key={i}>{s.pt}</li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirmDeath}
        onOpenChange={setConfirmDeath}
        title={t.confirmDeathTitle}
        description={t.confirmDeathBody}
        confirmLabel={t.confirmDeath}
        onConfirm={() => changeExhaustion(6)}
      />
    </section>
  );
}
