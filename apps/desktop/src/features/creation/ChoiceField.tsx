import type { ContentPack } from "@dnd/content-schema";
import {
  collect,
  fixedProficiencies,
  proficiencyKindOf,
  type ActiveChoice,
  type CharacterState,
} from "@dnd/rules-engine";
import { useId } from "react";
import { choiceCount, choicePrompt, optionLabel } from "./draft";

/**
 * Renderiza qualquer escolha do conteúdo (perícias, idiomas, ferramentas, opções, talentos…).
 * As opções vêm do motor (`choiceOptions`) — a tela não reimplementa regras.
 * Opções que o personagem já tem por outra fonte aparecem desativadas, com o motivo.
 */
export function ChoiceField(props: {
  active: ActiveChoice;
  options: string[];
  value: string[];
  /** "tipo:id" → origem que já concede a opção (ex.: "skill:insight" → "Acólito"). */
  alreadyHave: Map<string, string>;
  pack: ContentPack;
  onChange: (value: string[]) => void;
}) {
  const { choice, source } = props.active;
  const legendId = useId();
  const max = choiceCount(choice);
  const single = max === 1;
  const kind = choice.type === "proficiency" ? choice.kind : choice.type === "language" ? "language" : null;

  const toggle = (id: string, checked: boolean) => {
    if (single) return props.onChange(checked ? [id] : []);
    props.onChange(checked ? [...props.value, id] : props.value.filter((v) => v !== id));
  };

  return (
    <fieldset className="choice" aria-describedby={legendId}>
      <legend>{source.name.pt}</legend>
      <p id={legendId} className="choice-prompt">
        {choicePrompt(choice)}
        {!single && (
          <span className="choice-count">
            {" "}
            ({props.value.length} de {max})
          </span>
        )}
      </p>
      <div className="choice-options">
        {props.options.map((id) => {
          const checked = props.value.includes(id);
          const owned = kind
            ? props.alreadyHave.get(`${proficiencyKindOf(kind, id, props.pack)}:${id}`)
            : undefined;
          const full = !single && !checked && props.value.length >= max;
          return (
            <label key={id} className="choice-option" data-disabled={Boolean(owned) || full}>
              <input
                type={single ? "radio" : "checkbox"}
                name={choice.id}
                checked={checked}
                disabled={Boolean(owned) || full}
                onChange={(e) => toggle(id, e.target.checked)}
              />
              <span>
                {optionLabel(choice, id, props.pack)}
                {owned && <span className="owned"> (já tem: {owned})</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Opções que o personagem já tem (fontes fixas ou outras escolhas) — desativadas na escolha atual. */
export function alreadyHave(
  current: ActiveChoice,
  all: ActiveChoice[],
  draft: CharacterState,
  pack: ContentPack,
): Map<string, string> {
  const map = fixedProficiencies(collect(draft, pack));
  for (const other of all) {
    if (other.choice.id === current.choice.id) continue;
    const kind =
      other.choice.type === "proficiency"
        ? other.choice.kind
        : other.choice.type === "language"
          ? "language"
          : null;
    if (!kind) continue;
    for (const id of draft.choices[other.choice.id] ?? [])
      map.set(`${proficiencyKindOf(kind, id, pack)}:${id}`, other.source.name.pt);
  }
  return map;
}
