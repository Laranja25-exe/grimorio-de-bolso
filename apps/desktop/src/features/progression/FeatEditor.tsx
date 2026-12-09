import type { ContentPack } from "@dnd/content-schema";
import { choiceOptions, collect, deriveSheet, type CharacterState } from "@dnd/rules-engine";
import { useId, useState } from "react";
import { progressionText as t } from "../../i18n/pt-BR/progression";
import { alreadyHave, ChoiceField } from "../creation/ChoiceField";
import { AbilityIncreaseField } from "./AbilityIncreaseField";

/**
 * Talentos dos níveis já alcançados (regra opcional do LdJ 2014, B-11). Ao ligar a regra, cada
 * Incremento vira o "talento" Incremento; aqui o jogador troca por outro talento. Nada é gravado
 * até "Salvar talentos", e só se o motor não apontar erro nessas escolhas.
 */
export function FeatEditor(props: {
  state: CharacterState;
  pack: ContentPack;
  onSave: (next: CharacterState, eventType: string, okText: string) => Promise<boolean>;
}) {
  const { pack } = props;
  const [draft, setDraft] = useState(props.state);
  const titleId = useId();
  const featChoiceIds = new Set(
    props.state.classes.map((c) => `${c.classId}-feat-`), // prefixos dos níveis de aumento
  );
  const isFeatChoice = (id: string) => [...featChoiceIds].some((p) => id.startsWith(p));
  const collected = collect(draft, pack);
  const active = collected.choices.filter((c) => isFeatChoice(c.choice.id));
  if (!active.length) return null;
  const before = deriveSheet(props.state, pack);
  const issues = deriveSheet(draft, pack).issues.filter(
    (i) => i.severity === "error" && isFeatChoice(i.path.replace(/^choices\./, "")),
  );
  const changed = JSON.stringify(draft.choices) !== JSON.stringify(props.state.choices);
  const setChoice = (id: string, value: string[]) => {
    const choices = { ...draft.choices, [id]: value };
    // Trocar o talento descarta as respostas do talento anterior (escolhas "<id>-…").
    if (active.some((a) => a.choice.id === id && a.choice.type === "feat")) {
      for (const k of Object.keys(choices)) if (k.startsWith(`${id}-`)) delete choices[k];
    }
    setDraft({ ...draft, choices });
  };

  const picked = active
    .filter((a) => a.choice.type === "feat")
    .map((a) => {
      const id = (draft.choices[a.choice.id] ?? [])[0];
      return id ? (pack.feats.find((f) => f.id === id)?.name.pt ?? id) : t.featNone;
    });

  return (
    <section className="panel feat-editor" aria-labelledby={titleId}>
      <details className="feat-details">
        <summary>
          <span id={titleId} className="section-title">
            {t.featsTitle}
          </span>
          <span className="note feat-picked">{picked.join(" · ")}</span>
        </summary>
        <p className="note">{t.featsHint}</p>
        {active.map((a) =>
          a.choice.type === "ability_increase" ? (
            <AbilityIncreaseField
              key={a.choice.id}
              active={a}
              before={before}
              value={draft.choices[a.choice.id] ?? []}
              onChange={(v) => setChoice(a.choice.id, v)}
            />
          ) : a.choice.type === "feat" ? (
            <FeatSelect
              key={a.choice.id}
              label={a.source.name.pt}
              pack={pack}
              options={choiceOptions(a.choice, pack, collected, draft)}
              value={(draft.choices[a.choice.id] ?? [])[0] ?? ""}
              onChange={(v) => setChoice(a.choice.id, v ? [v] : [])}
            />
          ) : (
            <ChoiceField
              key={a.choice.id}
              active={a}
              pack={pack}
              options={choiceOptions(a.choice, pack, collected, draft)}
              value={draft.choices[a.choice.id] ?? []}
              alreadyHave={alreadyHave(a, collected.choices, draft, pack)}
              onChange={(v) => setChoice(a.choice.id, v)}
            />
          ),
        )}
        {issues.length > 0 && (
          <ul className="missing">
            {issues.map((i) => (
              <li key={`${i.code}-${i.path}`}>{i.message}</li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={!changed || issues.length > 0}
          onClick={() => void props.onSave(draft, "feats-changed", t.featsSaved)}
        >
          {t.featsSave}
        </button>
      </details>
    </section>
  );
}

/** Um nível de Incremento: lista suspensa de talentos e, logo abaixo, o resumo do escolhido. */
function FeatSelect(props: {
  label: string;
  pack: ContentPack;
  options: string[];
  value: string;
  onChange: (id: string) => void;
}) {
  const id = useId();
  const feat = props.pack.feats.find((f) => f.id === props.value);
  const sorted = [...props.options].sort((a, b) => {
    const na = props.pack.feats.find((f) => f.id === a)?.name.pt ?? a;
    const nb = props.pack.feats.find((f) => f.id === b)?.name.pt ?? b;
    return na.localeCompare(nb, "pt-BR");
  });
  return (
    <div className="feat-select">
      <label htmlFor={id} className="feat-select-label">
        {props.label}
      </label>
      <select id={id} className="input" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{t.featNone}</option>
        {sorted.map((o) => (
          <option key={o} value={o}>
            {props.pack.feats.find((f) => f.id === o)?.name.pt ?? o}
          </option>
        ))}
      </select>
      {feat && (
        <p className="feat-summary">
          {feat.summary || t.featNoSummary}
          {feat.mechanics !== "complete" && <span className="note"> {t.featPartial}</span>}
        </p>
      )}
    </div>
  );
}
