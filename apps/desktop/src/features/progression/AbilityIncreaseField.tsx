import type { Ability } from "@dnd/content-schema";
import type { ActiveChoice, DerivedSheet } from "@dnd/rules-engine";
import { useId } from "react";
import { progressionText as t } from "../../i18n/pt-BR/progression";
import { ABILITY_LABELS, choicePrompt } from "../creation/draft";

/**
 * Aumento de atributo (+2 em um ou +1 em dois; +1 nas Dádivas): um contador por atributo.
 * A resposta repete o atributo por ponto ("str","str" = +2 FOR), como o motor espera.
 * Os limites mostrados (por atributo, total) são os da escolha; o teto (20/30) é conferido pelo motor.
 */
export function AbilityIncreaseField(props: {
  active: ActiveChoice;
  value: string[];
  /** Ficha antes do aumento, para mostrar "16 → 18". */
  before: DerivedSheet;
  onChange: (value: string[]) => void;
}) {
  const choice = props.active.choice;
  const promptId = useId();
  if (choice.type !== "ability_increase") return null;
  const used = props.value.length;
  const count = (a: Ability) => props.value.filter((x) => x === a).length;
  const add = (a: Ability) => props.onChange([...props.value, a]);
  const remove = (a: Ability) => {
    const i = props.value.lastIndexOf(a);
    props.onChange(props.value.filter((_, j) => j !== i));
  };

  return (
    <fieldset className="choice" aria-describedby={promptId}>
      <legend>{props.active.source.name.pt}</legend>
      <p id={promptId} className="choice-prompt">
        {choicePrompt(choice)} <span className="choice-count">({t.increasePoints(used, choice.points)})</span>
      </p>
      <div className="increase-grid">
        {choice.from.map((a) => {
          const c = count(a);
          const label = ABILITY_LABELS[a].long;
          const current = props.before.abilities[a].total;
          return (
            <div key={a} className="increase-row">
              <span className="increase-name">{label}</span>
              <button
                type="button"
                className="btn btn-icon"
                aria-label={t.decreaseLabel(label)}
                disabled={c === 0}
                onClick={() => remove(a)}
              >
                −
              </button>
              <output aria-live="polite" className="increase-value">
                {c > 0 ? `${current} → ${current + c}` : current}
              </output>
              <button
                type="button"
                className="btn btn-icon"
                aria-label={t.increaseLabel(label)}
                disabled={used >= choice.points || c >= choice.maxPerAbility}
                onClick={() => add(a)}
              >
                +
              </button>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
