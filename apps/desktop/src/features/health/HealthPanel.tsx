import { DAMAGE_TYPES, type ContentPack, type DamageType } from "@dnd/content-schema";
import {
  adjustDamage,
  applyDamage,
  damageTypeName,
  applyDeathSave,
  applyHealing,
  checkContext,
  gainTemporaryHitPoints,
  HealthError,
  resolveConcentrationSave,
  resolveRelentless,
  rollCheck,
  stabilize,
  undoDeath,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { usePack } from "../../app/layout";
import { useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { healthText as t } from "../../i18n/pt-BR/health";
import { defensesText as dt } from "../../i18n/pt-BR/defenses";
import { barbarianText as bt } from "../../i18n/pt-BR/barbarian";
import { defenseLabel } from "../combat/DefensesPanel";
import { useRollRecorder, useTakeMode } from "../dice/DiceTray";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

/**
 * Dano, cura, PV temporários e testes contra a morte (prompt mestre §15, marco M16).
 * Todas as transições (0 PV, morte instantânea, acordar) são do motor.
 */
export function HealthPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  /** Ficha temática: tábuas no lugar dos botões e folhas nos testes contra a morte. */
  variant?: "classic" | "themed";
}) {
  const { state, sheet, pack } = props;
  const themed = props.variant === "themed";
  const { rng } = useServices();
  const record = useRollRecorder();
  const takeMode = useTakeMode();
  const [amount, setAmount] = useState("");
  const [critical, setCritical] = useState(false);
  /** Tipo do dano: resistências, imunidades e vulnerabilidades da ficha entram no total. */
  const [dtype, setDtype] = useState<DamageType | "">("");
  /** Defesas que dependem da situação (ex.: "em Fúria") marcadas para este dano. */
  const [active, setActive] = useState<string[]>([]);
  /** Resistência de Destreza para metade (com Evasão: nenhum / metade). */
  const [dexSave, setDexSave] = useState<"" | "passed" | "failed">("");
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmUndo, setConfirmUndo] = useState(false);
  /** Teste de Concentração pendente depois de sofrer dano (M19). */
  const [concCheck, setConcCheck] = useState<{ dc: number; spell: string } | null>(null);
  /** Fúria Implacável pendente: caiu a 0 PV em Fúria. */
  const [relentless, setRelentless] = useState<number | null>(null);
  const ids = { title: useId(), amount: useId(), manual: useId(), dtype: useId() };
  const status = sheet.health.status;
  // "Acerto crítico" só muda algo a 0 PV: o crítico conta 2 falhas nos testes contra a morte. Acima
  // de 0 PV o dano digitado já é o total (o crítico dobra os dados de quem ataca), então não aparece.
  const atZero = status === "dying" || status === "stable";
  const typed = Number(amount);
  const valid = amount.trim() !== "" && Number.isInteger(typed) && typed > 0;
  // Resistência de Destreza para metade: com Evasão, passar zera e falhar corta pela metade.
  const evasion = sheet.evasion;
  const n =
    dexSave === "passed"
      ? evasion
        ? 0
        : Math.floor(typed / 2)
      : dexSave === "failed" && evasion
        ? Math.floor(typed / 2)
        : typed;
  const type = dtype === "" ? null : dtype;
  const situational = type
    ? sheet.damageDefenses.filter((d) => d.when !== null && (d.types === "all" || d.types.includes(type)))
    : [];
  const preview = valid && type && n > 0 ? adjustDamage(sheet.damageDefenses, n, type, active) : null;
  const why = (applied: NonNullable<typeof preview>["applied"]) =>
    applied.map((a) => `${dt.kind[a.defense].toLowerCase()}: ${a.source.name.pt}`).join("; ");

  const guard = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof HealthError) setError(e.message);
      else throw e;
    }
  };
  const done = () => {
    setAmount("");
    setCritical(false);
    setActive([]);
    setDexSave("");
  };

  const damage = () =>
    guard(() => {
      if (n === 0) {
        void props.save(state, "damage-taken", dt.evadedAll(evasion?.name.pt ?? "", typed), {
          evaded: typed,
        });
        done();
        return;
      }
      const { next, report } = applyDamage(state, pack, n, critical, { type, active });
      const parts = [
        t.damaged(report.amount, report.temporaryAbsorbed, report.hitPoints.before - report.hitPoints.after),
      ];
      if (type)
        parts.unshift(
          dt.damagedTyped(n, report.amount, damageTypeName(state.edition, type), why(report.applied)),
        );
      if (report.died === "instant") parts.push(t.instantDeath);
      else if (report.died === "failures") parts.push(t.diedFailures);
      else if (report.droppedToZero) parts.push(t.droppedToZero);
      else if (report.failuresAdded) parts.push(t.failuresAdded(report.failuresAdded));
      const concName = sheet.spellcasting.concentration?.name.pt ?? "";
      if (report.concentrationEnded) parts.push(t.concentrationLost(concName));
      else if (report.concentrationDc !== null) parts.push(t.concentrationCheck(report.concentrationDc));
      setConcCheck(report.concentrationDc !== null ? { dc: report.concentrationDc, spell: concName } : null);
      if (report.relentlessDc !== undefined) parts.push(bt.relentlessPrompt(report.relentlessDc));
      if (report.wildShape)
        parts.unshift(
          report.wildShape.reverted
            ? t.formReverted(report.wildShape.before, report.amount - report.wildShape.before)
            : t.formDamaged(report.wildShape.before, report.wildShape.after),
        );
      else if (report.wildShapeEnded) parts.push(t.formEnded);
      setRelentless(report.relentlessDc ?? null);
      void props.save(next, "damage-taken", parts.join(" "), { ...report });
      done();
    });
  const heal = () =>
    guard(() => {
      const r = applyHealing(state, pack, typed);
      void props.save(
        r.next,
        "healed",
        t.healed(r.before, r.after, r.max) + (r.before === 0 && r.after > 0 ? t.woke : ""),
        {
          amount: typed,
          before: r.before,
          after: r.after,
        },
      );
      done();
    });
  const temp = () =>
    guard(() => {
      const next = gainTemporaryHitPoints(state, typed);
      void props.save(next, "temporary-hp", t.tempGained(next.hitPoints.temporary, typed), {
        offered: typed,
        kept: next.hitPoints.temporary,
      });
      done();
    });
  const deathSave = (natural: number, total: number) =>
    guard(() => {
      const { next, outcome } = applyDeathSave(state, natural, total);
      void props.save(next, "death-save", t.outcome[outcome], { natural, total, outcome });
    });

  const concentrationSave = (total: number | "fail") => {
    if (!concCheck || !state.concentration) return setConcCheck(null);
    const { next, kept } = resolveConcentrationSave(state, concCheck.dc, total === "fail" ? -1 : total);
    setConcCheck(null);
    void props.save(
      next,
      kept ? "concentration-kept" : "concentration-lost",
      kept ? t.concentrationKept(concCheck.spell) : t.concentrationLost(concCheck.spell),
      { dc: concCheck.dc, total: total === "fail" ? null : total },
    );
  };
  const relentlessSave = (success: boolean) => {
    setRelentless(null);
    const out = resolveRelentless(state, sheet, success);
    void props.save(
      out.next,
      success ? "relentless-rage-passed" : "relentless-rage-failed",
      success ? bt.relentlessBack(out.hp!) : bt.relentlessDown,
      { success, hp: out.hp },
    );
  };
  const rollRelentless = () => {
    if (relentless === null) return;
    const r = rollCheck(checkContext(state, pack, sheet, { kind: "save", ability: "con" }), takeMode(), rng);
    record?.(r);
    relentlessSave(!r.autoFail?.length && r.total >= relentless);
  };
  const rollConcentration = () => {
    const r = rollCheck(checkContext(state, pack, sheet, { kind: "save", ability: "con" }), takeMode(), rng);
    record?.(r);
    concentrationSave(r.autoFail?.length ? "fail" : r.total);
  };

  return (
    <section className="health" data-variant={props.variant ?? "classic"} aria-labelledby={ids.title}>
      <h3 id={ids.title} className={themed ? "visually-hidden" : "mini-title"}>
        {t.title}
      </h3>
      {relentless !== null && sheet.rage?.relentless && (
        <div className="concentration-check" role="group" aria-label={sheet.rage.relentless.source.name.pt}>
          <p>{bt.relentlessPrompt(relentless)}</p>
          <button type="button" className="btn btn-primary" onClick={rollRelentless}>
            {bt.rollRelentless(relentless)}
          </button>
          <button type="button" className="btn" onClick={() => relentlessSave(true)}>
            {bt.relentlessPassed}
          </button>
          <button type="button" className="btn" onClick={() => relentlessSave(false)}>
            {bt.relentlessFailed}
          </button>
        </div>
      )}
      {concCheck && state.concentration && (
        <div className="concentration-check" role="group" aria-label={t.concentrationTitle}>
          <p>{t.concentrationPrompt(concCheck.spell, concCheck.dc)}</p>
          <button type="button" className="btn btn-primary" onClick={rollConcentration}>
            {t.rollConcentration(concCheck.dc)}
          </button>
          <button type="button" className="btn" onClick={() => concentrationSave(concCheck.dc)}>
            {t.concentrationPassed}
          </button>
          <button type="button" className="btn" onClick={() => concentrationSave("fail")}>
            {t.concentrationFailed}
          </button>
        </div>
      )}
      {status !== "dead" && themed && (
        <div className="tk-hp-actions">
          <label htmlFor={ids.amount} className="visually-hidden">
            {t.amount}
          </label>
          <input
            id={ids.amount}
            className={atZero ? "tk-stone num" : "tk-stone tk-stone-wide num"}
            inputMode="numeric"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {atZero && (
            <label className="chip tk-crit" title={t.criticalHint}>
              <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
              <span>{t.critical}</span>
            </label>
          )}
          <button type="button" className="plank thorn" disabled={!valid} onClick={damage} title={t.damage}>
            <HpIcon kind="damage" />
            {t.damageShort}
          </button>
          <button type="button" className="plank sprout" disabled={!valid} onClick={heal}>
            <HpIcon kind="heal" />
            {t.heal}
          </button>
          <button type="button" className="plank tk-temp" disabled={!valid} onClick={temp} title={t.temp}>
            <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
              <path
                d="M0 -8 L7 -4 V2 C7 6 3 8 0 9 C-3 8 -7 6 -7 2 V-4 Z"
                fill="none"
                stroke="#f0d27a"
                strokeWidth="1.8"
              />
            </svg>
            {t.tempShort}
          </button>
        </div>
      )}
      {status !== "dead" && !themed && (
        <div className="dice-row">
          <label htmlFor={ids.amount}>{t.amount}</label>
          <input
            id={ids.amount}
            className="input num"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {atZero && (
            <label className="choice-option" title={t.criticalHint}>
              <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
              <span>{t.critical}</span>
            </label>
          )}
          <button type="button" className="btn btn-danger" disabled={!valid} onClick={damage}>
            {t.damage}
          </button>
          <button type="button" className="btn" disabled={!valid} onClick={heal}>
            {t.heal}
          </button>
          <button type="button" className="btn" disabled={!valid} onClick={temp}>
            {t.temp}
          </button>
        </div>
      )}

      {status !== "dead" && (
        <div className={themed ? "tk-dtype" : "dice-row"}>
          <label htmlFor={ids.dtype}>{dt.damageType}</label>
          <select
            id={ids.dtype}
            className={themed ? "tk-stone" : "input"}
            value={dtype}
            onChange={(e) => {
              setDtype(e.target.value as DamageType | "");
              setActive([]);
            }}
          >
            <option value="">{dt.noType}</option>
            {DAMAGE_TYPES.map((x) => (
              <option key={x} value={x}>
                {damageTypeName(state.edition, x)}
              </option>
            ))}
          </select>
          {situational.map((d) => (
            <label key={d.key} className={themed ? "chip" : "choice-option"}>
              <input
                type="checkbox"
                checked={active.includes(d.key)}
                onChange={(e) =>
                  setActive((a) => (e.target.checked ? [...a, d.key] : a.filter((k) => k !== d.key)))
                }
              />
              <span>{dt.situational(d.when!, defenseLabel(state.edition, d.defense, d.types))}</span>
            </label>
          ))}
          <div className="dex-save" role="radiogroup" aria-label={dt.dexSave}>
            <span className="soft">{dt.dexSaveShort}</span>
            <div className="segmented">
              {(
                [
                  ["", dt.dexSaveNone],
                  ["passed", dt.dexSavePassed],
                  ["failed", dt.dexSaveFailed],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={dexSave === v}
                  className="segment"
                  data-checked={dexSave === v}
                  onClick={() => setDexSave(v)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {dexSave && evasion && <span className="soft">{dt.dexSaveEvasion(evasion.name.pt)}</span>}
          {dexSave && valid && n !== typed && (
            <output className="soft" aria-live="polite">
              {dt.dexSaveAmount(typed, n)}
            </output>
          )}
          {preview && preview.applied.length > 0 && (
            <output className="soft" aria-live="polite">
              {dt.preview(n, preview.amount, why(preview.applied))}
            </output>
          )}
        </div>
      )}

      {status === "dead" && (
        <div role="alert" className="alert health-dead">
          <span>{t.dead(sheet.dead?.pt ?? "")}</span>
          {state.death.dead && (
            <button type="button" className="btn btn-small" onClick={() => setConfirmUndo(true)}>
              {t.undo}
            </button>
          )}
        </div>
      )}

      {(status === "dying" || status === "stable") && (
        <div className="death-saves" role="group" aria-label={t.deathSaves}>
          <p className="note">{status === "dying" ? t.dying : t.stable}</p>
          <dl className="facts">
            <div className="fact-row">
              <dt>{t.successes}</dt>
              <dd>
                {themed ? (
                  <DeathLeaves n={sheet.health.successes} bad={false} />
                ) : (
                  <span aria-hidden="true" className="pips">
                    {"●".repeat(sheet.health.successes)}
                    {"○".repeat(3 - sheet.health.successes)}
                  </span>
                )}{" "}
                {t.ofThree(sheet.health.successes)}
              </dd>
            </div>
            <div className="fact-row">
              <dt>{t.failures}</dt>
              <dd>
                {themed ? (
                  <DeathLeaves n={sheet.health.failures} bad />
                ) : (
                  <span aria-hidden="true" className="pips pips-bad">
                    {"✖".repeat(sheet.health.failures)}
                    {"○".repeat(3 - sheet.health.failures)}
                  </span>
                )}{" "}
                {t.ofThree(sheet.health.failures)}
              </dd>
            </div>
          </dl>
          {status === "dying" && (
            <div className="dice-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const ctx = checkContext(state, pack, sheet, { kind: "death-save" });
                  const r = rollCheck(ctx, takeMode(), rng);
                  record?.(r);
                  deathSave(r.dice[r.keptIndex]!, r.total);
                }}
              >
                {t.roll}
              </button>
              <label htmlFor={ids.manual}>{t.manual}</label>
              <input
                id={ids.manual}
                className="input num"
                inputMode="numeric"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-small"
                disabled={!manual.trim()}
                onClick={() => {
                  const v = Number(manual);
                  if (!Number.isInteger(v) || v < 1 || v > 20) {
                    setError(t.manualInvalid);
                    return;
                  }
                  setManual("");
                  const mod = checkContext(state, pack, sheet, { kind: "death-save" }).modifier;
                  deathSave(v, v + mod);
                }}
              >
                {t.useManual}
              </button>
              <button
                type="button"
                className="btn"
                title={t.stabilizeHint}
                onClick={() => guard(() => void props.save(stabilize(state), "stabilized", t.stabilized))}
              >
                {t.stabilize}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirmUndo}
        onOpenChange={setConfirmUndo}
        title={t.undoTitle}
        description={t.undoBody}
        confirmLabel={t.undo}
        onConfirm={() => guard(() => void props.save(undoDeath(state), "death-undone", t.undone))}
      />
    </section>
  );
}

/** Testes contra a morte em folhas (ficha temática): cheias = marcadas; falhas com um X. */
function DeathLeaves(props: { n: number; bad: boolean }) {
  const stroke = props.bad ? "#c46a5a" : "var(--tk-accent, #8fbf6a)";
  return (
    <span aria-hidden="true" className="tk-death">
      {[0, 1, 2].map((i) => {
        const on = i < props.n;
        return (
          <svg key={i} width="20" height="24" viewBox="0 0 18 22">
            <path
              d="M9 2 C14 6 16 11 9 20 C2 11 4 6 9 2 Z"
              fill={on ? (props.bad ? "#8a2a20" : "var(--tk-accent-dim, #4f7a3c)") : "none"}
              stroke={stroke}
              strokeWidth="1.4"
            />
            {props.bad && (
              <path d="M5 8 L13 15 M13 8 L5 15" stroke={on ? "#ffd0c4" : stroke} strokeWidth="1.4" />
            )}
          </svg>
        );
      })}
    </span>
  );
}

/**
 * Ícones dos botões Dano e Curar na ficha temática. O Bosque usa espinho e broto; os outros
 * pacotes usam um coração rachado (dano) e um coração com cruz (cura), na cor do pacote, porque o
 * espinho e o broto não têm nada a ver com ferro, estrelas ou ossos.
 */
function HpIcon(props: { kind: "damage" | "heal" }) {
  const pack = usePack();
  if (pack === "bosque")
    return props.kind === "damage" ? (
      <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
        <path
          d="M-8 6 C-3 2 3 -2 8 -7 M-2 2 L-5 -4 M3 -2 L6 3"
          stroke="#ff9a8a"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    ) : (
      <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
        <path d="M0 8 V-2" stroke="var(--tk-accent-hi, #c8f5a0)" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M0 1 C-5 0 -7 -4 -6 -7 C-2 -6 0 -3 0 1 Z M0 -1 C5 -2 7 -6 6 -8 C2 -7 0 -5 0 -1 Z"
          fill="var(--tk-accent, #8fbf6a)"
        />
      </svg>
    );
  const heart =
    "M0 8 C-6 3 -9 0 -9 -3.5 C-9 -6.5 -6.8 -8.5 -4.4 -8.5 C-2.4 -8.5 -0.9 -7.2 0 -5.6 C0.9 -7.2 2.4 -8.5 4.4 -8.5 C6.8 -8.5 9 -6.5 9 -3.5 C9 0 6 3 0 8 Z";
  return props.kind === "damage" ? (
    <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
      <path d={heart} fill="#c4463c" stroke="#ff9a8a" strokeWidth="1.2" strokeLinejoin="round" />
      <path
        d="M0 -5.6 L-1.8 -2 L1.6 0.6 L-1 4"
        fill="none"
        stroke="#1a0e0c"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
      <path
        d={heart}
        fill="var(--tk-accent, #8fbf6a)"
        stroke="var(--tk-accent-hi, #c8f5a0)"
        strokeWidth="1.2"
      />
      <path d="M0 -4.5 V2.5 M-3.5 -1 H3.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
