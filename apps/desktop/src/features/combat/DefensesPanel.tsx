import { DAMAGE_TYPES, type DamageType } from "@dnd/content-schema";
import {
  addDamageDefense,
  CombatError,
  damageTypeName,
  removeDamageDefense,
  setCover,
  type CharacterState,
  type DamageDefense,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { defensesText as t } from "../../i18n/pt-BR/defenses";
import type { Save } from "./CombatPanel";

type Cover = CharacterState["cover"];
type Kind = DamageDefense["defense"];
const COVERS: Cover[] = ["none", "half", "three-quarters", "total"];
const KINDS: Kind[] = ["resistance", "immunity", "vulnerability"];

/** "Resistência: fogo", "Imunidade: todos os tipos" (2024 usa adjetivos: "Resistência: Venenoso"). */
export function defenseLabel(
  edition: CharacterState["edition"],
  kind: Kind,
  types: readonly string[] | "all",
): string {
  const what = types === "all" ? t.all : types.map((x) => damageTypeName(edition, x)).join(", ");
  return `${t.kind[kind]}: ${what}`;
}

/**
 * Cobertura e defesas contra tipos de dano (resistência, imunidade, vulnerabilidade).
 * As que vêm de regras (espécie, Fúria, Petrificado) aparecem com a origem; o jogador anota as
 * de magias e itens, que entram no cálculo do dano do mesmo jeito.
 */
export function DefensesPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  save: Save;
  variant?: "classic" | "themed";
}) {
  const { state, sheet } = props;
  const themed = props.variant === "themed";
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<Kind>("resistance");
  const [type, setType] = useState<DamageType | "all">("fire");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ids = { title: useId(), cover: useId(), kind: useId(), type: useId(), note: useId() };

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof CombatError) setError(e.message);
      else throw e;
    }
  };
  const changeCover = (cover: Cover) =>
    void props.save(setCover(state, cover), "cover-set", t.coverSet(t.coverOptions[cover]), { cover });
  const add = () =>
    run(() => {
      const label = defenseLabel(state.edition, kind, type === "all" ? "all" : [type]);
      const next = addDamageDefense(
        state,
        { defense: kind, type, note },
        `def-${crypto.randomUUID().slice(0, 8)}`,
      );
      void props.save(next, "damage-defense-added", t.added(label), { defense: kind, type });
      setAdding(false);
      setNote("");
    });
  const remove = (d: DamageDefense, label: string) =>
    run(() => {
      const id = d.key.replace(/^manual\//, "");
      void props.save(removeDamageDefense(state, id), "damage-defense-removed", t.removed(label), { id });
    });

  const button = themed ? "plank tk-plank-m" : "btn";
  const input = themed ? "tk-stone" : "input";

  return (
    <section className="defenses" aria-labelledby={ids.title}>
      <h3 id={ids.title} className={themed ? "tk-subhead" : "mini-title"}>
        {t.title}
      </h3>
      <div className="dice-row">
        <label htmlFor={ids.cover} title={t.coverHint}>
          {t.cover}
        </label>
        <select
          id={ids.cover}
          className={input}
          value={state.cover}
          onChange={(e) => changeCover(e.target.value as Cover)}
        >
          {COVERS.map((c) => (
            <option key={c} value={c}>
              {t.coverOptions[c]}
            </option>
          ))}
        </select>
      </div>
      {state.cover !== "none" && <p className="soft tk-small">{t.coverEndsWithCombat}</p>}

      <h4 className="visually-hidden">{t.defenses}</h4>
      {sheet.damageDefenses.length === 0 ? (
        <p className="soft tk-small">{t.none}</p>
      ) : (
        <ul className="defense-list" aria-label={t.defenses}>
          {sheet.damageDefenses.map((d) => {
            const label = defenseLabel(state.edition, d.defense, d.types);
            const manual = d.key.startsWith("manual/");
            return (
              <li key={d.key} data-defense={d.defense}>
                <span>
                  <strong>{label}</strong> <span className="soft">({t.kindShort[d.defense]})</span>
                  {d.when && <span className="chip">{t.only(d.when)}</span>}
                  <span className="soft"> · {d.source.name.pt}</span>
                </span>
                {manual && (
                  <button
                    type="button"
                    className={themed ? "b tk-x" : "btn btn-small"}
                    aria-label={t.remove(label)}
                    onClick={() => remove(d, label)}
                  >
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!adding ? (
        <button type="button" className={button} onClick={() => setAdding(true)}>
          {t.add}
        </button>
      ) : (
        <fieldset className="defense-add">
          <legend>{t.addTitle}</legend>
          <div className="dice-row">
            <label htmlFor={ids.kind} className="visually-hidden">
              {t.title}
            </label>
            <select
              id={ids.kind}
              className={input}
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.kind[k]}
                </option>
              ))}
            </select>
            <label htmlFor={ids.type} className="visually-hidden">
              {t.type}
            </label>
            <select
              id={ids.type}
              className={input}
              value={type}
              onChange={(e) => setType(e.target.value as DamageType | "all")}
            >
              {DAMAGE_TYPES.map((x) => (
                <option key={x} value={x}>
                  {damageTypeName(state.edition, x)}
                </option>
              ))}
              <option value="all">{t.all}</option>
            </select>
          </div>
          <div className="dice-row">
            <label htmlFor={ids.note}>{t.note}</label>
            <input
              id={ids.note}
              className={input}
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              type="button"
              className={themed ? "plank sprout tk-plank-m" : "btn btn-primary"}
              onClick={add}
            >
              {t.save}
            </button>
            <button type="button" className={button} onClick={() => setAdding(false)}>
              {t.cancel}
            </button>
          </div>
        </fieldset>
      )}
      {error && (
        <p role="alert" className={themed ? "tk-alert" : "alert"}>
          {error}
        </p>
      )}
    </section>
  );
}
