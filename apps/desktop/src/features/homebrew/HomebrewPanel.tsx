import type { ContentPack } from "@dnd/content-schema";
import {
  addAdjustment,
  addHomebrewFeature,
  feetToMeters,
  HomebrewError,
  OVERRIDE_KEYS,
  OVERRIDE_LABELS,
  removeAdjustment,
  removeHomebrewFeature,
  setOverride,
  type CharacterState,
  type DerivedSheet,
  type HomebrewEffect,
  type HomebrewTarget,
  type OverrideKey,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { homebrewText as t } from "../../i18n/pt-BR/homebrew";
import type { Save } from "../combat/CombatPanel";
import { effectText, targetLabel, targetOptions } from "./targets";

type Props = { state: CharacterState; sheet: DerivedSheet; pack: ContentPack; save: Save };
const newId = () => crypto.randomUUID().slice(0, 12);

export interface EffectDraft {
  target: HomebrewTarget | "";
  value: string;
}

/** Converte os rascunhos da tela em efeitos do motor; `null` se algum é inválido. */
export function parseEffects(rows: EffectDraft[]): HomebrewEffect[] | null {
  const out: HomebrewEffect[] = [];
  for (const r of rows) {
    if (!r.target && !r.value.trim()) continue;
    const n = Number(r.value.replace(",", "."));
    if (!r.target || !Number.isFinite(n) || n === 0) return null;
    // Deslocamento: o jogador digita metros; o motor guarda pés (1,5 m = 5 pés).
    const value = r.target === "speed" ? (n / 1.5) * 5 : n;
    if (!Number.isInteger(value) || Math.abs(value) > 99) return null;
    out.push({ target: r.target, value });
  }
  return out;
}

/** Linhas de efeito (valor afetado + bônus), usadas em itens e características Homebrew. */
export function EffectsEditor(props: {
  pack: ContentPack;
  rows: EffectDraft[];
  onChange: (r: EffectDraft[]) => void;
}) {
  const id = useId();
  const options = targetOptions(props.pack);
  const set = (i: number, patch: Partial<EffectDraft>) =>
    props.onChange(props.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="effects-editor">
      <legend>{t.effects}</legend>
      {props.rows.map((r, i) => (
        <div key={i} className="effect-row">
          <label htmlFor={`${id}-t${i}`}>{t.effectTarget}</label>
          <select
            id={`${id}-t${i}`}
            className="input"
            value={r.target}
            onChange={(e) => set(i, { target: e.target.value as HomebrewTarget })}
          >
            <option value="">—</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-v${i}`}>{t.effectValue}</label>
          <input
            id={`${id}-v${i}`}
            className="input num"
            inputMode="decimal"
            value={r.value}
            onChange={(e) => set(i, { value: e.target.value })}
          />
          <button
            type="button"
            className="btn btn-quiet btn-small"
            aria-label={t.removeEffect(i + 1)}
            onClick={() => props.onChange(props.rows.filter((_, j) => j !== i))}
          >
            ✕
          </button>
        </div>
      ))}
      {props.rows.some((r) => r.target === "speed") && <p className="note">{t.speedHint}</p>}
      <button
        type="button"
        className="btn btn-small"
        onClick={() => props.onChange([...props.rows, { target: "", value: "" }])}
      >
        {t.addEffect}
      </button>
    </fieldset>
  );
}

/** Painel Homebrew e ajustes manuais (prompt mestre §16, marco M21), na aba Características. */
export function HomebrewPanel(props: Props) {
  const titleId = useId();
  const warnings = props.sheet.issues.filter(
    (i) => i.code === "manual-override" || i.code === "homebrew-in-use",
  );
  return (
    <section className="homebrew panel" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-title">
        {t.title}
      </h2>
      <p className="note">{t.intro}</p>
      {warnings.length > 0 && (
        <ul className="homebrew-warnings" aria-label={t.warnings}>
          {warnings.map((w) => (
            <li key={`${w.code}-${w.path}`}>{w.message}</li>
          ))}
        </ul>
      )}
      <Features {...props} />
      <Adjustments {...props} />
      <Overrides {...props} />
    </section>
  );
}

function useGuard() {
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof HomebrewError) setError(e.message);
      else throw e;
    }
  };
  return { error, setError, run };
}

function Features(props: Props) {
  const { state, pack } = props;
  const empty = { name: "", description: "", uses: "", recovery: "long" as "short" | "long" };
  const [f, setF] = useState(empty);
  const [rows, setRows] = useState<EffectDraft[]>([]);
  const { error, setError, run } = useGuard();
  const id = useId();
  return (
    <div className="homebrew-block">
      <h3 className="mini-title">{t.featuresTitle}</h3>
      {state.homebrew.features.length === 0 ? (
        <p className="note">{t.featuresEmpty}</p>
      ) : (
        <ul className="homebrew-list">
          {state.homebrew.features.map((feat) => (
            <li key={feat.id}>
              <strong>{feat.name}</strong> <span className="badge origin">Homebrew</span>
              {feat.uses && <span className="note"> · {t.usesLine(feat.uses.max, feat.uses.recovery)}</span>}
              {feat.effects.length > 0 && (
                <span className="note"> · {feat.effects.map((e) => effectText(e, pack)).join(", ")}</span>
              )}
              {feat.description && <p className="note">{feat.description}</p>}
              <button
                type="button"
                className="btn btn-quiet btn-small"
                aria-label={t.removeFeature(feat.name)}
                onClick={() =>
                  void props.save(
                    removeHomebrewFeature(state, feat.id),
                    "homebrew-removed",
                    t.featureRemoved(feat.name),
                    {
                      id: feat.id,
                    },
                  )
                }
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <details className="catalog">
        <summary>{t.addFeature}</summary>
        <form
          className="attack-form"
          aria-label={t.addFeature}
          onSubmit={(e) => {
            e.preventDefault();
            const effects = parseEffects(rows);
            if (!effects) return setError(t.invalidEffect);
            const uses = f.uses.trim() ? Number(f.uses) : null;
            if (!f.name.trim() || (uses !== null && (!Number.isInteger(uses) || uses < 1 || uses > 99))) {
              return setError(t.invalidFeature);
            }
            run(() => {
              const next = addHomebrewFeature(state, {
                id: newId(),
                name: f.name.trim(),
                description: f.description.trim(),
                uses: uses === null ? null : { max: uses, recovery: f.recovery },
                effects,
              });
              void props
                .save(next, "homebrew-added", t.featureAdded(f.name.trim()), { name: f.name.trim() })
                .then((ok) => {
                  if (ok) {
                    setF(empty);
                    setRows([]);
                  }
                });
            });
          }}
        >
          <div className="form-grid">
            <label htmlFor={`${id}-n`}>{t.featureName}</label>
            <input
              id={`${id}-n`}
              className="input"
              maxLength={80}
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <label htmlFor={`${id}-u`}>{t.featureUses}</label>
            <input
              id={`${id}-u`}
              className="input num"
              inputMode="numeric"
              value={f.uses}
              onChange={(e) => setF({ ...f, uses: e.target.value })}
            />
            <label htmlFor={`${id}-r`}>{t.featureRecovery}</label>
            <select
              id={`${id}-r`}
              className="input"
              value={f.recovery}
              onChange={(e) => setF({ ...f, recovery: e.target.value as "short" | "long" })}
            >
              <option value="long">{t.recovery.long}</option>
              <option value="short">{t.recovery.short}</option>
            </select>
            <label htmlFor={`${id}-d`}>{t.featureDescription}</label>
            <textarea
              id={`${id}-d`}
              className="input textarea"
              maxLength={4000}
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
            />
          </div>
          <EffectsEditor pack={pack} rows={rows} onChange={setRows} />
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary">
            {t.addFeature}
          </button>
        </form>
      </details>
    </div>
  );
}

function Adjustments(props: Props) {
  const { state, pack } = props;
  const [row, setRow] = useState<EffectDraft>({ target: "", value: "" });
  const [note, setNote] = useState("");
  const { error, setError, run } = useGuard();
  const id = useId();
  return (
    <div className="homebrew-block">
      <h3 className="mini-title">{t.adjustmentsTitle}</h3>
      {state.homebrew.adjustments.length === 0 ? (
        <p className="note">{t.adjustmentsEmpty}</p>
      ) : (
        <ul className="homebrew-list">
          {state.homebrew.adjustments.map((a) => (
            <li key={a.id}>
              {effectText(a, pack)} <span className="badge origin">Ajuste manual</span>
              {a.note && <span className="note"> · {a.note}</span>}
              <button
                type="button"
                className="btn btn-quiet btn-small"
                aria-label={t.removeAdjustment(targetLabel(a.target, pack))}
                onClick={() =>
                  void props.save(removeAdjustment(state, a.id), "adjustment-removed", t.adjustmentRemoved, {
                    id: a.id,
                  })
                }
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="attack-form"
        aria-label={t.addAdjustment}
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = parseEffects([row]);
          if (!parsed || parsed.length !== 1) return setError(t.invalidEffect);
          run(() => {
            const next = addAdjustment(state, { id: newId(), ...parsed[0]!, note: note.trim() });
            void props.save(next, "adjustment-added", t.adjustmentAdded, { ...parsed[0]! }).then((ok) => {
              if (ok) {
                setRow({ target: "", value: "" });
                setNote("");
              }
            });
          });
        }}
      >
        <div className="effect-row">
          <label htmlFor={`${id}-t`}>{t.effectTarget}</label>
          <select
            id={`${id}-t`}
            className="input"
            value={row.target}
            onChange={(e) => setRow({ ...row, target: e.target.value as HomebrewTarget })}
          >
            <option value="">—</option>
            {targetOptions(pack).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-v`}>{t.effectValue}</label>
          <input
            id={`${id}-v`}
            className="input num"
            inputMode="decimal"
            value={row.value}
            onChange={(e) => setRow({ ...row, value: e.target.value })}
          />
          <label htmlFor={`${id}-n`}>{t.adjustmentNote}</label>
          <input
            id={`${id}-n`}
            className="input"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit" className="btn">
            {t.addAdjustment}
          </button>
        </div>
        {row.target === "speed" && <p className="note">{t.speedHint}</p>}
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

const SHEET_FIELD: Record<OverrideKey, keyof DerivedSheet> = {
  hitPointsMax: "hitPointsMax",
  armorClass: "armorClass",
  initiative: "initiative",
  speedFt: "speedFt",
};

function Overrides(props: Props) {
  const { state, sheet } = props;
  const id = useId();
  const [values, setValues] = useState<Partial<Record<OverrideKey, string>>>({});
  const { error, setError } = useGuard();
  const show = (key: OverrideKey, ft: number) =>
    key === "speedFt" ? `${feetToMeters(ft).toLocaleString("pt-BR")} m` : String(ft);
  return (
    <div className="homebrew-block">
      <h3 className="mini-title">{t.overridesTitle}</h3>
      <p className="note">{t.overridesHint}</p>
      <ul className="homebrew-list overrides">
        {OVERRIDE_KEYS.map((key) => {
          const label = OVERRIDE_LABELS[key].pt;
          const v = sheet[SHEET_FIELD[key]] as { total: number; official?: { total: number } };
          const input = values[key] ?? "";
          const apply = () => {
            const n = Number(input.replace(",", "."));
            const raw = key === "speedFt" ? (n / 1.5) * 5 : n;
            if (!input.trim() || !Number.isInteger(raw) || raw < 0 || raw > 999)
              return setError(t.invalidOverride);
            setError(null);
            void props
              .save(setOverride(state, key, raw), "override-set", t.overrideSet(label, show(key, raw)), {
                key,
                value: raw,
              })
              .then((ok) => ok && setValues({ ...values, [key]: "" }));
          };
          return (
            <li key={key} className="override-row">
              <span className="override-label">{label}</span>
              <span>
                {v.official
                  ? t.overridden(show(key, v.total), show(key, v.official.total))
                  : show(key, v.total)}
              </span>
              <label htmlFor={`${id}-${key}`} className="visually-hidden">
                {t.overrideInput(label)}
              </label>
              <input
                id={`${id}-${key}`}
                className="input num"
                inputMode="decimal"
                value={input}
                placeholder={show(key, v.official?.total ?? v.total)}
                onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              />
              <button type="button" className="btn btn-small" onClick={apply}>
                {t.overrideApply(label)}
              </button>
              {v.official && (
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() =>
                    void props.save(
                      setOverride(state, key, null),
                      "override-cleared",
                      t.overrideCleared(label),
                      { key },
                    )
                  }
                >
                  {t.overrideUndo(label)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </div>
  );
}
