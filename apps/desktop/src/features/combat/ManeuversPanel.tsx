import {
  ResourceError,
  rollFree,
  spendResource,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { maneuverText as t } from "../../i18n/pt-BR/combat";
import { useRollRecorder } from "../dice/DiceTray";
import { Explain } from "../sheet/Explain";
import { featureIcon, GameIcon } from "../sheet/themed/gameicons/GameIcon";
import { Panel, SectionHead } from "../sheet/themed/kit";
import type { Save } from "./CombatPanel";

const DICE = "superiority-dice";

/**
 * Manobras do Mestre da Batalha: cada uma gasta um Dado de Superioridade e rola o dado. O que a
 * manobra faz (somar ao dano, ao ataque, o teste do alvo contra a CD) está no texto do livro; aqui
 * ficam o gasto, o dado e a CD.
 */
export function ManeuversPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  save: Save;
  variant?: "classic" | "themed";
  compact?: boolean;
}) {
  const { state, sheet } = props;
  const { rng } = useServices();
  const record = useRollRecorder();
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const dice = sheet.resources.find((r) => r.id === DICE);
  const dc = sheet.featureDcs.find((d) => d.id === "maneuver-dc");
  if (!sheet.maneuvers.length || !dice?.die) return null;
  const die = dice.die;

  const use = (name: string) => {
    setError(null);
    try {
      const next = spendResource(state, sheet, DICE);
      const roll = rollFree(`1d${die}`, rng, { pt: t.rollLabel(name), en: name });
      record?.(roll);
      void props.save(next, "maneuver-used", t.used(name, die, roll.total), {
        maneuver: name,
        die,
        rolled: roll.total,
      });
    } catch (e) {
      if (e instanceof ResourceError) setError(t.noDice);
      else throw e;
    }
  };

  const summary = (
    <p className="note maneuver-summary">
      {t.dice(dice.available ?? 0, dice.max ?? 0, die)}
      {dc && (
        <>
          {" · CD "}
          <Explain label={dc.name.pt} total={dc.value.total} contributions={dc.value.contributions}>
            {dc.value.total}
          </Explain>
        </>
      )}
    </p>
  );
  const slug = (name: string) =>
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  const themed = props.variant === "themed";
  const list = (
    <ul className={themed ? "maneuver-list tk-maneuver-list" : "maneuver-list"}>
      {sheet.maneuvers.map((m) => (
        <li key={m.id} className="maneuver">
          {themed && <GameIcon icon={featureIcon("fighter", slug(m.name.pt))} size={36} />}
          <span className="maneuver-name">{m.name.pt}</span>
          <button
            type="button"
            className={themed ? "plank tk-mini-plank" : "btn btn-small"}
            disabled={!dice.available}
            aria-label={t.useNamed(m.name.pt, die)}
            onClick={() => use(m.name.pt)}
          >
            {t.use(die)}
          </button>
        </li>
      ))}
    </ul>
  );
  const body = (
    <>
      {summary}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {list}
      {!props.compact && <p className="note">{t.help}</p>}
    </>
  );
  if (props.variant === "themed")
    return (
      <Panel as="section" shape="r1" className="tk-maneuvers" labelledBy={titleId} corners={["tl", "br"]}>
        <SectionHead id={titleId}>{t.title}</SectionHead>
        {body}
      </Panel>
    );
  return (
    <section className="maneuvers" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-title">
        {t.title}
      </h2>
      {body}
    </section>
  );
}
