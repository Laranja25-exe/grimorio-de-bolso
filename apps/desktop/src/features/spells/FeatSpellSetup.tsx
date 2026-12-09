import type { ContentPack } from "@dnd/content-schema";
import {
  setFeatSpells,
  SpellError,
  type Ability,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { spellsText } from "../../i18n/pt-BR/spells";
import { ABILITY_LABELS } from "../creation/draft";

const t = spellsText.featSetup;

/**
 * Talentos que dão magias (B-21, Iniciado em Magia): escolher a lista (quando o talento não veio com
 * ela) e o atributo de conjuração (2024). Usado na aba Magias e na escolha de magias (criação e
 * subir de nível). A regra e as contas são do motor (`setFeatSpells`).
 */
export function FeatSpellSetup(props: {
  state: CharacterState;
  pack: ContentPack;
  sheet: DerivedSheet;
  apply: (next: CharacterState, message: string) => void;
}) {
  const { state, pack, sheet } = props;
  const baseId = useId();
  const [error, setError] = useState<string | null>(null);
  const setups = sheet.spellcasting.featSetup;
  if (!setups.length) return null;

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof SpellError) setError(e.message);
      else throw e;
    }
  };

  return (
    <div className="feat-spell-setup">
      {setups.map((f) => {
        const listName = f.lists.find((l) => l.id === f.list)?.name.pt;
        const title = f.listFixed && listName ? `${f.name.pt} (${listName})` : f.name.pt;
        const listId = `${baseId}-${f.key}-list`;
        const abilityId = `${baseId}-${f.key}-ability`;
        return (
          <fieldset key={f.key} className="feat-spell-setup-item" data-ready={f.ready}>
            <legend>{title}</legend>
            <p className="note">{state.edition === "2024" ? t.rule2024 : t.rule2014}</p>
            {!f.listFixed && (
              <div className="field">
                <label htmlFor={listId}>{t.list}</label>
                <select
                  id={listId}
                  className="input"
                  value={f.list ?? ""}
                  onChange={(e) =>
                    run(() => {
                      const list = f.lists.find((l) => l.id === e.target.value);
                      if (!list) return;
                      props.apply(
                        setFeatSpells(state, pack, f.key, { list: list.id }),
                        t.listChanged(f.name.pt, list.name.pt),
                      );
                    })
                  }
                >
                  {!f.list && <option value="">{t.choose}</option>}
                  {f.lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name.pt}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {f.abilities ? (
              <div className="field">
                <label htmlFor={abilityId}>{t.ability}</label>
                <select
                  id={abilityId}
                  className="input"
                  value={f.ability ?? ""}
                  onChange={(e) =>
                    run(() => {
                      const ability = e.target.value as Ability;
                      if (!f.abilities?.includes(ability)) return;
                      props.apply(
                        setFeatSpells(state, pack, f.key, { ability }),
                        t.abilityChanged(f.name.pt, ABILITY_LABELS[ability].long),
                      );
                    })
                  }
                >
                  {!f.ability && <option value="">{t.choose}</option>}
                  {f.abilities.map((a) => (
                    <option key={a} value={a}>
                      {ABILITY_LABELS[a].long}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              f.ability && <p>{t.abilityByList(ABILITY_LABELS[f.ability].long)}</p>
            )}
            {!f.ready && <p className="alert-inline">{t.pending}</p>}
          </fieldset>
        );
      })}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </div>
  );
}
