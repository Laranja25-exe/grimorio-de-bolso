import {
  endRage,
  persistentRestore,
  RageError,
  startRage,
  attackRecklessly,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { barbarianText as t } from "../../i18n/pt-BR/barbarian";
import type { Save } from "./CombatPanel";

/**
 * Fúria do Bárbaro (0.5.8): entrar e sair, frenesi, Ataque Descuidado/Imprudente e Fúria Persistente.
 * Todas as contas (dano, resistências, vantagem) são do motor; aqui só as ações e o estado.
 */
export function RagePanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  save: Save;
  variant?: "classic" | "themed";
}) {
  const { state, sheet } = props;
  const rage = sheet.rage;
  const themed = props.variant === "themed";
  const [frenzy, setFrenzy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  if (!rage) return null;

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof RageError) setError(e.message);
      else throw e;
    }
  };
  const begin = () =>
    run(() => {
      const out = startRage(state, sheet, { frenzy });
      const msg =
        (out.next.rage?.frenzy ? t.startedFrenzy : t.started) +
        (out.concentrationEnded ? t.concentrationEnded : "") +
        (out.conditionsEnded.length
          ? t.conditionsEnded(out.conditionsEnded.map((n) => n.pt).join(", "))
          : "");
      void props.save(out.next, "rage-started", msg, { frenzy: out.next.rage?.frenzy ?? false });
      setFrenzy(false);
    });
  const finish = () =>
    run(() => {
      const out = endRage(state);
      void props.save(out.next, "rage-ended", out.exhaustion ? t.endedExhaustion : t.ended, {
        exhaustion: out.exhaustion,
      });
    });
  const reckless = rage.reckless;
  const recklessName = reckless?.source.name.pt ?? "";
  const goReckless = () =>
    run(
      () => void props.save(attackRecklessly(state, sheet), "reckless-attack", t.recklessUsed(recklessName)),
    );
  const persistent = rage.persistent
    ? sheet.resources.find((r) => r.id === rage.persistent!.resourceId)
    : undefined;
  const rageUses = sheet.resources.find((r) => r.id === "rage");
  const restore = () =>
    run(() => void props.save(persistentRestore(state, sheet), "persistent-rage", t.persistentDone));

  const btn = themed ? "plank tk-plank-m" : "btn";
  const primary = themed ? "plank thorn tk-plank-m" : "btn btn-primary";
  return (
    <section className="rage" aria-labelledby={titleId} data-active={rage.active}>
      <h3 id={titleId} className={themed ? "tk-subhead" : "mini-title"}>
        {rage.source.name.pt}
      </h3>
      {rage.active ? (
        <>
          <p className="rage-status">
            <strong>{t.active(rage.rounds ?? 0)}</strong>
          </p>
          <p className="soft tk-small">
            {t.benefits(rage.damage, rage.attacks === "str" ? t.strikeStr : t.strikeMelee)}
          </p>
          {rage.endsEarlyNote && <p className="soft tk-small">{t.endsEarly2014}</p>}
          {state.edition === "2024" && !rage.persistent && <p className="soft tk-small">{t.extend2024}</p>}
          {rage.suspended.length > 0 && (
            <p className="soft tk-small">{t.suspended(rage.suspended.map((n) => n.pt).join(", "))}</p>
          )}
          <button type="button" className={btn} onClick={finish}>
            {t.end}
          </button>
        </>
      ) : (
        <>
          <p className="soft tk-small">{t.inactive}</p>
          {rage.canFrenzy && (
            <label className={themed ? "chip" : "choice-option"}>
              <input type="checkbox" checked={frenzy} onChange={(e) => setFrenzy(e.target.checked)} />
              <span>{t.startFrenzy}</span>
            </label>
          )}
          <button
            type="button"
            className={primary}
            disabled={rageUses?.max !== null && (rageUses?.available ?? 0) < 1}
            onClick={begin}
          >
            {t.start}
          </button>
        </>
      )}
      {reckless && state.combat && (
        <div className="rage-reckless">
          {reckless.active ? (
            <p className="tk-small">{t.recklessOn(recklessName)}</p>
          ) : (
            <button type="button" className={btn} title={t.recklessHint} onClick={goReckless}>
              {t.reckless(recklessName)}
            </button>
          )}
        </div>
      )}
      {persistent && (persistent.available ?? 0) > 0 && (rageUses?.used ?? 0) > 0 && (
        <button type="button" className={btn} title={t.persistentHint} onClick={restore}>
          {t.persistent}
        </button>
      )}
      {rage.relentless && <p className="soft tk-small">{t.relentless(rage.relentless.dc)}</p>}
      {error && (
        <p role="alert" className={themed ? "tk-alert" : "alert"}>
          {error}
        </p>
      )}
    </section>
  );
}
