import type { Background } from "@dnd/content-schema";
import {
  ABILITIES,
  CryptoRng,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  rollAbilityScore,
  STANDARD_ARRAY,
  type Ability,
  type AbilityMethod,
  type CharacterState,
  type DerivedSheet,
  type RollResult,
} from "@dnd/rules-engine";
import { useState } from "react";
import { signed } from "../../i18n/pt-BR/common";
import { creationText as t } from "../../i18n/pt-BR/creation";
import { ABILITY_LABELS } from "./draft";

const rng = new CryptoRng();
type Bonuses = NonNullable<CharacterState["backgroundAbilityBonuses"]>;

/**
 * Distribuição de atributos. As regras (custos, array, faixas) vêm do motor; a validação final
 * também é do motor — esta tela só facilita a entrada.
 */
export function AbilitiesStep(props: {
  draft: CharacterState;
  sheet: DerivedSheet;
  background: Background | undefined;
  onChange: (draft: CharacterState) => void;
}) {
  const { draft, sheet } = props;
  const { method, base } = draft.abilityScores;
  const [rolls, setRolls] = useState<RollResult[]>([]);

  const setMethod = (m: AbilityMethod) => {
    const fill = m === "point-buy" ? 8 : m === "manual" ? 10 : 0; // 0 = ainda não atribuído
    setRolls([]);
    props.onChange({
      ...draft,
      abilityScores: {
        method: m,
        base: Object.fromEntries(ABILITIES.map((a) => [a, fill])) as Record<Ability, number>,
      },
    });
  };
  const setScore = (a: Ability, v: number) =>
    props.onChange({ ...draft, abilityScores: { method, base: { ...base, [a]: v } } });

  const spent = ABILITIES.reduce((acc, a) => acc + (POINT_BUY_COSTS[base[a]] ?? 0), 0);

  /** Valores disponíveis para atribuir (array padrão ou rolagens): cada valor só pode ser usado uma vez. */
  const pool = method === "standard-array" ? [...STANDARD_ARRAY] : rolls.map((r) => r.total);
  const poolOptions = (a: Ability) => {
    const used = [...pool];
    for (const other of ABILITIES) {
      if (other === a || base[other] === 0) continue;
      const i = used.indexOf(base[other]);
      if (i >= 0) used.splice(i, 1);
    }
    return used;
  };

  return (
    <div className="step-body">
      <fieldset className="choice">
        <legend>{t.abilities.method}</legend>
        <div className="choice-options">
          {(["point-buy", "standard-array", "rolled", "manual"] as const).map((m) => (
            <label key={m} className="choice-option">
              <input
                type="radio"
                name="ability-method"
                checked={method === m}
                onChange={() => setMethod(m)}
              />
              <span>
                {t.abilities.methods[m]}
                <span className="owned"> {t.abilities.methodHelp[m]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {method === "point-buy" && (
        <p className="note" role="status">
          {t.abilities.points(POINT_BUY_BUDGET - spent, POINT_BUY_BUDGET)}
        </p>
      )}
      {method === "rolled" && (
        <div className="roll-row">
          <button
            className="btn"
            onClick={() => {
              setRolls(ABILITIES.map(() => rollAbilityScore(rng)));
              props.onChange({
                ...draft,
                abilityScores: {
                  method,
                  base: Object.fromEntries(ABILITIES.map((a) => [a, 0])) as Record<Ability, number>,
                },
              });
            }}
          >
            {rolls.length ? t.abilities.reroll : t.abilities.roll}
          </button>
          {rolls.length > 0 && (
            <p className="note" aria-live="polite">
              {rolls
                .map((r) => {
                  const term = r.terms[0]!;
                  const dice = term.rolls
                    .map((v, i) => (term.kept.includes(i) ? String(v) : `(${v})`))
                    .join(" ");
                  return `${r.total} [${dice}]`;
                })
                .join(" · ")}
            </p>
          )}
        </div>
      )}

      <table className="table ability-table">
        <thead>
          <tr>
            <th scope="col">{t.abilities.ability}</th>
            <th scope="col">{t.abilities.base}</th>
            <th scope="col">{t.abilities.bonus}</th>
            <th scope="col">{t.abilities.final}</th>
            <th scope="col">{t.abilities.modifier}</th>
          </tr>
        </thead>
        <tbody>
          {ABILITIES.map((a) => {
            const score = sheet.abilities[a];
            const bonus = score.total - base[a];
            const label = ABILITY_LABELS[a].long;
            return (
              <tr key={a}>
                <th scope="row">{label}</th>
                <td>
                  {method === "point-buy" && (
                    <span className="stepper">
                      <button
                        className="btn"
                        aria-label={t.abilities.decrease(label)}
                        disabled={base[a] <= 8}
                        onClick={() => setScore(a, base[a] - 1)}
                      >
                        −
                      </button>
                      <output aria-label={label}>{base[a]}</output>
                      <button
                        className="btn"
                        aria-label={t.abilities.increase(label)}
                        disabled={
                          base[a] >= 15 ||
                          spent - POINT_BUY_COSTS[base[a]]! + POINT_BUY_COSTS[base[a] + 1]! > POINT_BUY_BUDGET
                        }
                        onClick={() => setScore(a, base[a] + 1)}
                      >
                        +
                      </button>
                    </span>
                  )}
                  {(method === "standard-array" || method === "rolled") && (
                    <select
                      className="select"
                      aria-label={label}
                      value={base[a] || ""}
                      onChange={(e) => setScore(a, Number(e.target.value) || 0)}
                    >
                      <option value="">—</option>
                      {[...new Set(poolOptions(a))]
                        .sort((x, y) => y - x)
                        .map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                    </select>
                  )}
                  {method === "manual" && (
                    <input
                      className="input num"
                      type="number"
                      min={1}
                      max={30}
                      aria-label={label}
                      value={base[a]}
                      onChange={(e) => setScore(a, Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    />
                  )}
                </td>
                <td>{bonus ? signed(bonus) : "—"}</td>
                <td className="strong">{base[a] ? score.total : "—"}</td>
                <td>{base[a] ? signed(score.modifier) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {draft.edition === "2024" && (
        <BackgroundBonuses
          background={props.background}
          value={draft.backgroundAbilityBonuses ?? {}}
          onChange={(b) => props.onChange({ ...draft, backgroundAbilityBonuses: b })}
        />
      )}
    </div>
  );
}

/** 2024: +2/+1 ou +1/+1/+1 entre os três atributos do antecedente. */
function BackgroundBonuses(props: {
  background: Background | undefined;
  value: Bonuses;
  onChange: (b: Bonuses) => void;
}) {
  const options = props.background?.abilityOptions;
  if (!props.background || !options) return <p className="note">{t.abilities.chooseBackgroundFirst}</p>;

  const values = Object.values(props.value);
  const mode: "2-1" | "1-1-1" = values.length === 3 ? "1-1-1" : "2-1";
  const plus2 = (Object.entries(props.value).find(([, v]) => v === 2)?.[0] ?? "") as Ability | "";
  const plus1 = (mode === "2-1" ? (Object.entries(props.value).find(([, v]) => v === 1)?.[0] ?? "") : "") as
    Ability | "";
  const set2_1 = (two: Ability | "", one: Ability | "") =>
    props.onChange({ ...(two ? { [two]: 2 } : {}), ...(one && one !== two ? { [one]: 1 } : {}) });

  return (
    <fieldset className="choice">
      <legend>{t.abilities.backgroundBonus(props.background.name.pt)}</legend>
      <div className="choice-options">
        <label className="choice-option">
          <input type="radio" name="bg-mode" checked={mode === "2-1"} onChange={() => props.onChange({})} />
          <span>{t.abilities.mode21}</span>
        </label>
        <label className="choice-option">
          <input
            type="radio"
            name="bg-mode"
            checked={mode === "1-1-1"}
            onChange={() => props.onChange(Object.fromEntries(options.map((a) => [a, 1])))}
          />
          <span>{t.abilities.mode111(options.map((a) => ABILITY_LABELS[a].long).join(", "))}</span>
        </label>
      </div>
      {mode === "2-1" && (
        <div className="inline-fields">
          <label className="field">
            <span>+2</span>
            <select
              className="select"
              value={plus2}
              onChange={(e) => set2_1(e.target.value as Ability, plus1)}
            >
              <option value="">—</option>
              {options.map((a) => (
                <option key={a} value={a}>
                  {ABILITY_LABELS[a].long}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>+1</span>
            <select
              className="select"
              value={plus1}
              onChange={(e) => set2_1(plus2, e.target.value as Ability)}
            >
              <option value="">—</option>
              {options
                .filter((a) => a !== plus2)
                .map((a) => (
                  <option key={a} value={a}>
                    {ABILITY_LABELS[a].long}
                  </option>
                ))}
            </select>
          </label>
        </div>
      )}
    </fieldset>
  );
}
