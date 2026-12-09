import { ProgressionError, setOptionalFeats, xpStatus, type CharacterState } from "@dnd/rules-engine";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { progressionText as t } from "../../i18n/pt-BR/progression";

const fmt = (n: number) => n.toLocaleString("pt-BR");

/**
 * Progressão por marco ou por XP (prompt mestre §10). A escolha e o XP ficam no estado do
 * personagem; o nível que o XP permite vem do motor (tabela Avanço de Personagem da edição).
 */
export function ProgressionPanel(props: {
  state: CharacterState;
  onSave: (next: CharacterState, eventType: string, okText: string) => Promise<boolean>;
}) {
  const { state } = props;
  const { content } = useServices();
  const status = xpStatus(state);
  const [add, setAdd] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [featsError, setFeatsError] = useState<string | null>(null);
  const toggleFeats = (on: boolean) => {
    setFeatsError(null);
    try {
      const r = setOptionalFeats(state, content.packs["2014"], on);
      void props.onSave(r.next, "optional-rule", on ? t.featsOn : t.featsOff);
    } catch (e) {
      if (e instanceof ProgressionError) setFeatsError(e.message);
      else throw e;
    }
  };
  const titleId = useId();
  const addId = useId();
  const helpId = useId();

  const setMode = (mode: "milestone" | "xp") =>
    void props.onSave(
      { ...state, progression: { ...state.progression, mode } },
      "progression-mode",
      t.modeSaved(mode),
    );

  async function addXp() {
    if (!/^-?\d+$/.test(add.trim())) return setInvalid(true);
    setInvalid(false);
    const xp = Math.max(0, state.progression.xp + Number(add.trim()));
    const ok = await props.onSave(
      { ...state, progression: { ...state.progression, xp } },
      "xp-changed",
      t.xpSaved(fmt(xp)),
    );
    if (ok) setAdd("");
  }

  return (
    <section className="progression" aria-labelledby={titleId}>
      <h2 id={titleId} className="mini-title">
        {t.progressionTitle}
      </h2>
      <div role="radiogroup" aria-labelledby={titleId} className="progression-modes">
        <label className="choice-option">
          <input
            type="radio"
            name="progression-mode"
            checked={status.mode === "milestone"}
            onChange={() => setMode("milestone")}
          />
          <span>{t.modeMilestone}</span>
        </label>
        <label className="choice-option">
          <input
            type="radio"
            name="progression-mode"
            checked={status.mode === "xp"}
            onChange={() => setMode("xp")}
          />
          <span>{t.modeXp}</span>
        </label>
      </div>
      {state.edition === "2014" && (
        <label className="choice-option optional-feats">
          <input
            type="checkbox"
            checked={state.optionalRules.feats}
            onChange={(e) => toggleFeats(e.target.checked)}
          />
          <span>{t.featsRule}</span>
        </label>
      )}
      {featsError && (
        <p role="alert" className="alert">
          {featsError}
        </p>
      )}
      {status.mode === "xp" && (
        <div className="xp">
          <p>
            <strong>{t.xpCurrent(fmt(status.xp))}</strong>
            {" · "}
            {status.nextLevelXp === null
              ? t.xpMax
              : t.xpNext(
                  state.classes.reduce((a, c) => a + c.level, 0) + 1,
                  fmt(status.nextLevelXp),
                  fmt(Math.max(0, status.nextLevelXp - status.xp)),
                )}
          </p>
          {status.canLevelUp && (
            <p className="note xp-ready" role="status">
              ▲ {t.xpCanLevel(status.levelByXp)}
            </p>
          )}
          {status.aboveXp && (
            <p className="alert">
              {t.xpAbove(
                state.classes.reduce((a, c) => a + c.level, 0),
                fmt(status.currentLevelXp),
              )}
            </p>
          )}
          <div className="xp-add">
            <label htmlFor={addId}>{t.xpAdd}</label>
            <input
              id={addId}
              className="input"
              inputMode="numeric"
              value={add}
              aria-invalid={invalid}
              aria-describedby={helpId}
              onChange={(e) => setAdd(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void addXp()}
            />
            <button className="btn" onClick={() => void addXp()} disabled={add.trim() === ""}>
              {t.xpAddButton}
            </button>
          </div>
          <p id={helpId} className="note">
            {invalid ? t.xpInvalid : t.xpAddHelp}
          </p>
        </div>
      )}
    </section>
  );
}
