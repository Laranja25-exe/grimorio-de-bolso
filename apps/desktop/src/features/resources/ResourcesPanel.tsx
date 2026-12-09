import type { ContentPack } from "@dnd/content-schema";
import {
  healWithResource,
  HealthError,
  ResourceError,
  resourceHealing,
  restoreResource,
  rollFree,
  spendResource,
  type CharacterState,
  type DerivedSheet,
  type SheetResource,
} from "@dnd/rules-engine";
import { useId, useState, type ReactNode } from "react";
import { LongRestIcon, ShortRestIcon } from "../sheet/themed/kit";
import { useServices } from "../../app/services";
import { useRollRecorder } from "../dice/DiceTray";
import { Explain } from "../sheet/Explain";
import { resourcesText as t } from "../../i18n/pt-BR/resources";
import { RestDialog } from "./RestDialog";
import { GameIcon, resourceIcon, type IconSpec } from "../sheet/themed/gameicons/GameIcon";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

/**
 * Recursos de classe e dados de vida (marco M14). Cada uso/recuperação passa pelo motor
 * (`spendResource`/`restoreResource`) e é gravado com evento no histórico do personagem.
 */
export function ResourcesPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  /** Ficha temática: fichas de uso clicáveis e cartões de descanso (o resto é igual). */
  variant?: "classic" | "themed";
  /** Ficha temática: o botão de subir de nível, abaixo dos descansos. */
  after?: ReactNode;
}) {
  const { state, sheet } = props;
  const themed = props.variant === "themed";
  const [rest, setRest] = useState<"short" | "long" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const { rng } = useServices();
  const record = useRollRecorder();

  /** Usa um recurso que cura (Retomar o Fôlego, Integridade Corporal): rola, gasta e cura de uma vez. */
  const heal = (r: SheetResource) => {
    setError(null);
    const h = resourceHealing(state, props.pack, r.id);
    if (!h) return;
    try {
      let rolled: number | null = null;
      if (h.dice) {
        const roll = rollFree(h.dice, rng, { pt: `${r.name.pt}: ${h.text}`, en: r.name.en });
        rolled = roll.total;
        record?.(roll);
      }
      const out = healWithResource(state, props.pack, r.id, rolled);
      void props.save(out.next, "resource-heal", t.healed(r.name.pt, out.healed, out.after, out.max), {
        resource: r.id,
        rolled,
        healed: out.healed,
      });
    } catch (e) {
      if (e instanceof ResourceError || e instanceof HealthError) setError(e.message);
      else throw e;
    }
  };

  const act = (kind: "spend" | "restore", r: SheetResource, amount: number) => {
    setError(null);
    try {
      const next =
        kind === "spend"
          ? spendResource(state, sheet, r.id, amount)
          : restoreResource(state, sheet, r.id, amount);
      void props.save(
        next,
        kind === "spend" ? "resource-spent" : "resource-restored",
        kind === "spend" ? t.spent(r.name.pt) : t.restored(r.name.pt),
        { resource: r.id, amount },
      );
    } catch (e) {
      if (e instanceof ResourceError) setError(e.message);
      else throw e;
    }
  };

  const restDialog = rest && (
    <RestDialog
      kind={rest}
      state={state}
      pack={props.pack}
      onClose={() => setRest(null)}
      onConfirm={async (next, payload) => {
        const ok = await props.save(
          next,
          rest === "short" ? "rest-short" : "rest-long",
          rest === "short" ? t.doneShort : t.doneLong,
          payload,
        );
        if (ok) setRest(null);
      }}
    />
  );

  if (themed)
    return (
      <section className="resources tk-resources" aria-labelledby={titleId}>
        <h3 id={titleId} className="visually-hidden">
          {t.title}
        </h3>
        {sheet.resources.length > 0 && (
          <ul className="tk-res-list">
            {sheet.resources.map((r) => (
              <ThemedResource
                key={r.id}
                r={r}
                icon={resourceIcon(
                  state.classes.map((c) => c.classId),
                  r,
                )}
                onAct={act}
                heal={resourceHealing(state, props.pack, r.id)?.text ?? null}
                onHeal={() => heal(r)}
              />
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <div className="tk-rests">
          <button
            type="button"
            className="rest"
            style={{ ["--rc" as string]: "#6a9ac0", ["--rg" as string]: "rgba(154,208,255,.35)" }}
            onClick={() => setRest("short")}
          >
            <span className="ic">
              <ShortRestIcon />
            </span>
            <span>
              <b>{t.shortRest}</b>
              <small>
                {t.hitDiceShort(
                  sheet.hitDice.map((h) => t.hitDiceValue(h.available, h.count, h.die)).join(" + "),
                )}
              </small>
            </span>
          </button>
          <button
            type="button"
            className="rest"
            style={{ ["--rc" as string]: "#c98a3a", ["--rg" as string]: "rgba(255,154,74,.4)" }}
            onClick={() => setRest("long")}
          >
            <span className="ic">
              <LongRestIcon />
            </span>
            <span>
              <b>{t.longRest}</b>
              <small>{t.longSub}</small>
            </span>
          </button>
          {props.after}
        </div>
        {restDialog}
      </section>
    );

  return (
    <section className="resources" aria-labelledby={titleId}>
      <div className="resources-head">
        <h2 id={titleId} className="section-title">
          {t.title}
        </h2>
        <div className="resources-rest">
          <button type="button" className="btn" onClick={() => setRest("short")}>
            {t.shortRest}
          </button>
          <button type="button" className="btn" onClick={() => setRest("long")}>
            {t.longRest}
          </button>
        </div>
      </div>
      <dl className="facts">
        <div className="fact-row">
          <dt>{t.hitDice}</dt>
          <dd>{sheet.hitDice.map((h) => t.hitDiceValue(h.available, h.count, h.die)).join(" + ")}</dd>
        </div>
      </dl>
      {sheet.resources.length === 0 ? (
        <p className="note">{t.none}</p>
      ) : (
        <ul className="resource-list">
          {sheet.resources.map((r) => (
            <ResourceRow
              key={r.id}
              r={r}
              onAct={act}
              heal={resourceHealing(state, props.pack, r.id)?.text ?? null}
              onHeal={() => heal(r)}
            />
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {restDialog}
    </section>
  );
}

function ResourceRow(props: {
  r: SheetResource;
  onAct: (k: "spend" | "restore", r: SheetResource, n: number) => void;
  /** Texto da cura ("1d10 + 5") quando o recurso cura quem usa. */
  heal: string | null;
  onHeal: () => void;
}) {
  const { r } = props;
  const [amount, setAmount] = useState("1");
  const inputId = useId();
  const n = Number(amount);
  const validAmount = Number.isInteger(n) && n >= 1;
  const label = resourceLabel(r);
  const pips = r.unit === "uses" && r.max !== null && r.max <= 10;

  return (
    <li className="resource">
      <span className="resource-name">{label}</span>
      <span className="resource-value">
        {r.max === null ? (
          t.unlimited
        ) : (
          <Explain label={label} total={r.max} contributions={r.maxContributions} absolute>
            <span className="visually-hidden">{t.of(r.available!, r.max)}</span>
            <span aria-hidden="true">
              {pips ? (
                <span className="pips">
                  {"●".repeat(r.available!)}
                  {"○".repeat(r.used)}
                </span>
              ) : null}{" "}
              {r.available}/{r.max}
            </span>
          </Explain>
        )}
      </span>
      {r.max !== null && (
        <span className="resource-actions">
          {r.unit === "points" && (
            <>
              <label htmlFor={inputId} className="visually-hidden">
                {t.pointsLabel(label)}
              </label>
              <input
                id={inputId}
                className="input resource-amount"
                type="number"
                min={1}
                max={r.max}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </>
          )}
          {props.heal && (
            <button
              type="button"
              className="btn btn-small btn-primary"
              disabled={r.available === 0}
              onClick={props.onHeal}
            >
              {t.healUse(label, props.heal)}
            </button>
          )}
          <button
            type="button"
            className="btn btn-small"
            aria-label={r.unit === "points" ? t.spendPoints(label) : t.spendNamed(label)}
            disabled={r.available === 0 || (r.unit === "points" && (!validAmount || n > r.available!))}
            onClick={() => props.onAct("spend", r, r.unit === "points" ? n : 1)}
          >
            {t.spend}
          </button>
          <button
            type="button"
            className="btn btn-small"
            aria-label={r.unit === "points" ? t.restorePoints(label) : t.restoreNamed(label)}
            disabled={r.used === 0 || (r.unit === "points" && !validAmount)}
            onClick={() => props.onAct("restore", r, r.unit === "points" ? n : 1)}
          >
            {t.restore}
          </button>
        </span>
      )}
      <span className="note resource-recovery">{t.recovery(r.shortRest)}</span>
    </li>
  );
}

/** Recurso na ficha temática: fichas de uso (clique gasta, clique na vazia devolve) ou contador. */
function ThemedResource(props: {
  r: SheetResource;
  icon: IconSpec | null;
  onAct: (k: "spend" | "restore", r: SheetResource, n: number) => void;
  heal: string | null;
  onHeal: () => void;
}) {
  const { r } = props;
  const [amount, setAmount] = useState("1");
  const inputId = useId();
  const n = Number(amount);
  const validAmount = Number.isInteger(n) && n >= 1;
  const tokens = r.unit === "uses" && r.max !== null && r.max <= 10;
  const paw = r.id === "wild-shape";
  return (
    <li className="tk-res">
      {props.icon && <GameIcon icon={props.icon} size={38} />}
      <span className="tk-res-name">
        <strong>{resourceLabel(r)}</strong>
        <span className="soft">{t.recovery(r.shortRest)}</span>
      </span>
      {r.max === null ? (
        <span className="soft">{t.unlimited}</span>
      ) : tokens ? (
        <span className="tk-tokens" role="group" aria-label={`${r.name.pt}: ${t.of(r.available!, r.max)}`}>
          {Array.from({ length: r.max }, (_, i) => {
            const on = i < r.available!;
            return (
              <button
                key={i}
                type="button"
                className="b tk-token"
                data-on={on}
                aria-label={on ? t.spendNamed(r.name.pt) : t.restoreNamed(r.name.pt)}
                onClick={() => props.onAct(on ? "spend" : "restore", r, 1)}
              >
                <svg aria-hidden="true" width="34" height="34" viewBox="-20 -20 40 40">
                  <circle
                    r="18"
                    fill={on ? "var(--tk-ring-bg, #3b2a1c)" : "transparent"}
                    stroke={on ? "var(--tk-gold-dim, #d8b56a)" : "var(--tk-off, #8a6a4a)"}
                    strokeWidth="1.5"
                    strokeDasharray={on ? "none" : "3 2"}
                  />
                  {paw ? (
                    <path
                      d="M0 1 C7 1 10 7 8 10 C6 12 3 10 0 10 C-3 10 -6 12 -8 10 C-10 7 -7 1 0 1 Z M-12 -5 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0 Z M-6.5 -11 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0 Z M0.5 -11 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0 Z M6 -5 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0 Z"
                      fill={on ? "var(--tk-gold-dim, #d8b56a)" : "none"}
                      stroke={on ? "none" : "var(--tk-off, #a88a6a)"}
                      strokeWidth="1.2"
                    />
                  ) : (
                    <path
                      d="M0 -10 L2.6 -3.2 L10 -3.1 L4.2 1.4 L6.2 8.6 L0 4.4 L-6.2 8.6 L-4.2 1.4 L-10 -3.1 L-2.6 -3.2 Z"
                      fill={on ? "var(--tk-gold-dim, #d8b56a)" : "none"}
                      stroke={on ? "none" : "var(--tk-off, #a88a6a)"}
                      strokeWidth="1.2"
                    />
                  )}
                </svg>
              </button>
            );
          })}
        </span>
      ) : (
        <span className="tk-res-count">
          <span className="num">
            {r.available}/{r.max}
          </span>
          {r.unit === "points" && (
            <>
              <label htmlFor={inputId} className="visually-hidden">
                {t.pointsLabel(r.name.pt)}
              </label>
              <input
                id={inputId}
                className="tk-stone tk-stone-s num"
                type="number"
                min={1}
                max={r.max}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </>
          )}
          <button
            type="button"
            className="plank tk-plank-s"
            aria-label={r.unit === "points" ? t.spendPoints(r.name.pt) : t.spendNamed(r.name.pt)}
            disabled={r.available === 0 || (r.unit === "points" && (!validAmount || n > r.available!))}
            onClick={() => props.onAct("spend", r, r.unit === "points" ? n : 1)}
          >
            −
          </button>
          <button
            type="button"
            className="plank tk-plank-s"
            aria-label={r.unit === "points" ? t.restorePoints(r.name.pt) : t.restoreNamed(r.name.pt)}
            disabled={r.used === 0 || (r.unit === "points" && !validAmount)}
            onClick={() => props.onAct("restore", r, r.unit === "points" ? n : 1)}
          >
            +
          </button>
        </span>
      )}
      {props.heal && (
        <button
          type="button"
          className="plank sprout tk-res-heal"
          disabled={r.available === 0}
          onClick={props.onHeal}
        >
          {t.healUse(r.name.pt, props.heal)}
        </button>
      )}
    </li>
  );
}

/** Nome do recurso, com o dado quando ele é um dado (Dados de Superioridade: "… (d8)"). */
export const resourceLabel = (r: SheetResource) => (r.die ? `${r.name.pt} (d${r.die})` : r.name.pt);
