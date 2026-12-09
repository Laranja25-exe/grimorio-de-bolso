import type { ContentPack } from "@dnd/content-schema";
import {
  ClassActionError,
  CombatError,
  applyHealing,
  gainTemporaryHitPoints,
  performClassAction,
  slotDiceExpr,
  ResourceError,
  rollFree,
  slotToResource,
  slotToPoints,
  pointsToSlot,
  slotCost,
  spendResource,
  type CharacterState,
  type DerivedSheet,
  type SheetClassAction,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { classActionsText as t } from "../../i18n/pt-BR/class-actions";
import { useRollRecorder } from "../dice/DiceTray";
import type { Save } from "./CombatPanel";

/**
 * Ações de classe que gastam um recurso (Inspiração de Bardo, Palavras de Interrupção, Perícia
 * Inigualável…): o botão gasta o uso, ocupa a ação/ação bônus/reação em combate e rola o dado.
 * Também a Fonte de Inspiração 2024: um espaço de magia vira um uso.
 */
export function ClassActionsPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  variant?: "classic" | "themed";
}) {
  const { state, sheet, pack } = props;
  const { rng } = useServices();
  const record = useRollRecorder();
  const titleId = useId();
  const slotId = useId();
  const [error, setError] = useState<string | null>(null);
  /** Perícia Inigualável 2024: dado rolado, esperando o jogador dizer se deu certo. */
  const [pending, setPending] = useState<{ action: SheetClassAction; roll: number } | null>(null);
  const [slotLevel, setSlotLevel] = useState("");
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  /** Destruição Divina: círculo do espaço e o dado a mais (corruptor/morto-vivo). */
  const [smite, setSmite] = useState<{ level: number | null; bonus: boolean }>({ level: null, bonus: false });
  /** Cura pelas Mãos: os PV vão para você? */
  const [onSelf, setOnSelf] = useState(false);
  /** Fonte de Magia: espaço a converter e círculo a criar. */
  const [fontFrom, setFontFrom] = useState<number | null>(null);
  const [fontTo, setFontTo] = useState(1);
  const sharedFree = sheet.spellcasting.slots.filter((x) => x.spent < x.max).map((x) => x.level);
  const themed = props.variant === "themed";
  const actions = sheet.classActions;
  const recovery = sheet.slotRecovery
    .map((r) => ({ ...r, resource: sheet.resources.find((x) => x.id === r.resourceId) }))
    .filter((r) => r.resource && r.resource.used > 0);
  const freeSlots = [
    ...sheet.spellcasting.slots.filter((s) => s.spent < s.max).map((s) => s.level),
    ...(sheet.spellcasting.pact && sheet.spellcasting.pact.spent < sheet.spellcasting.pact.max
      ? [sheet.spellcasting.pact.level]
      : []),
  ].filter((v, i, a) => a.indexOf(v) === i);
  const font = sheet.fontOfMagic;
  const fontPoints = font ? sheet.resources.find((x) => x.id === font.resourceId) : undefined;
  if (!actions.length && !recovery.length && !font) return null;

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof ClassActionError || e instanceof CombatError || e instanceof ResourceError)
        setError(e.message);
      else throw e;
    }
  };
  const exprOf = (a: SheetClassAction) => a.expr ?? `1d${a.die}`;
  const rolls = (a: SheetClassAction) => a.roll && (a.expr !== null || a.die !== null);
  const roll = (a: SheetClassAction) => {
    const r = rollFree(exprOf(a), rng, { pt: t.rollLabel(a.name.pt), en: a.name.en });
    record?.(r);
    return r.total;
  };
  const rolledText = (a: SheetClassAction, total: number) =>
    t.usedExpr(a.name.pt, exprOf(a), total) +
    (a.successAtMost !== null ? (total <= a.successAtMost ? t.success : t.failure(a.successAtMost)) : "");
  const use = (a: SheetClassAction) =>
    run(() => {
      if (a.spend === "on-success" && rolls(a)) {
        // Rola primeiro; só gasta se der certo.
        const { next } = performClassAction(state, sheet, a.id, { spent: false });
        const total = roll(a);
        setPending({ action: a, roll: total });
        if (next !== state) void props.save(next, "class-action-turn", rolledText(a, total));
        return;
      }
      if (a.spendSlot) {
        const level = smite.level !== null && sharedFree.includes(smite.level) ? smite.level : sharedFree[0];
        if (level === undefined) throw new ClassActionError("no-slot", t.noSlot);
        const { next } = performClassAction(state, sheet, a.id, { slotLevel: level, pack });
        if (!a.slotDice) {
          void props.save(next, "class-action", t.usedSlot(a.name.pt, level), { id: a.id, slot: level });
          return;
        }
        const expr = slotDiceExpr(a.slotDice, level, smite.bonus);
        const r = rollFree(expr, rng, { pt: t.rollLabel(a.name.pt), en: a.name.en });
        record?.(r);
        void props.save(next, "class-action", t.smite(a.name.pt, level, expr, r.total), {
          id: a.id,
          slot: level,
          roll: r.total,
        });
        return;
      }
      if (a.choosePoints) {
        const res = sheet.resources.find((x) => x.id === a.resourceId);
        const n = Math.max(1, Math.min(amounts[a.id] ?? 1, res?.available ?? 1));
        const done = performClassAction(state, sheet, a.id, { amount: n });
        void props.save(done.next, "class-action", t.spent(a.name.pt, n), { id: a.id, amount: n });
        return;
      }
      if (a.spendPoints) {
        const res = sheet.resources.find((x) => x.id === a.resourceId);
        const n = Math.max(1, Math.min(amounts[a.id] ?? 1, res?.available ?? 1));
        const done = performClassAction(state, sheet, a.id, { amount: n });
        const next = onSelf ? applyHealing(done.next, pack, n).next : done.next;
        void props.save(next, "class-action", t.points(a.name.pt, n, onSelf), { id: a.id, amount: n });
        return;
      }
      if (a.variable) {
        const count = Math.min(a.variable.max, Math.max(1, amounts[a.id] ?? 1));
        const { next } = performClassAction(state, sheet, a.id, { amount: count });
        const expr = `${count}d${a.variable.sides}`;
        const r = rollFree(expr, rng, { pt: t.rollLabel(a.name.pt), en: a.name.en });
        record?.(r);
        const temp = a.variable.tempPerDie ? count : null;
        void props.save(next, "class-action", t.usedVariable(a.name.pt, expr, r.total, temp), {
          id: a.id,
          dice: count,
          roll: r.total,
        });
        return;
      }
      const done = performClassAction(state, sheet, a.id);
      let next = done.next;
      let extra = "";
      // PV temporários ou cura para você (Entidade Simbiótica, Integridade Corporal): a ficha aplica.
      const self = (kind: "heal" | "temp-hp", n: number) => {
        if (kind === "heal") {
          next = applyHealing(next, pack, Math.max(1, n)).next;
          extra += t.selfHealed(Math.max(1, n));
        } else {
          next = gainTemporaryHitPoints(next, n);
          extra += t.selfTemp(n);
        }
      };
      if (a.pool !== null && a.poolKind === "self-temp-hp") self("temp-hp", a.pool);
      if (a.pool !== null && a.poolKind === "self-heal") self("heal", a.pool);
      if (a.restores) {
        const restored = sheet.resources.find((x) => x.id === a.restores);
        if (restored) extra += t.restored(restored.name.pt);
      }
      if (rolls(a)) {
        const total = roll(a);
        if (a.selfRoll) self(a.selfRoll, total);
        void props.save(next, "class-action", rolledText(a, total) + extra, { id: a.id, roll: total });
      } else void props.save(next, "class-action", t.used(a.name.pt) + extra, { id: a.id });
    });
  const settle = (ok: boolean) =>
    run(() => {
      const p = pending;
      setPending(null);
      if (!p) return;
      if (!ok) {
        void props.save(state, "class-action-not-spent", t.notSpent(p.action.name.pt), { id: p.action.id });
        return;
      }
      void props.save(
        spendResource(state, sheet, p.action.resourceId),
        "class-action",
        t.used(p.action.name.pt),
        {
          id: p.action.id,
          roll: p.roll,
        },
      );
    });
  const recover = (resourceId: string, name: string) =>
    run(() => {
      const level = Number(slotLevel || freeSlots[0]);
      void props.save(
        slotToResource(state, pack, sheet, resourceId, level),
        "slot-to-resource",
        t.slotRecovered(name, level),
        { resourceId, level },
      );
    });

  const btn = themed ? "plank tk-mini-plank" : "btn btn-small";
  return (
    <section className="class-actions" aria-labelledby={titleId}>
      <h3 id={titleId} className={themed ? "tk-subhead" : "mini-title"}>
        {t.title}
      </h3>
      <ul className="class-action-list">
        {actions.map((a) => {
          const r = sheet.resources.find((x) => x.id === a.resourceId);
          const empty =
            (r !== undefined && r.max !== null && (r.available ?? 0) < a.cost) ||
            (a.spendSlot && sharedFree.length === 0);
          const slotUsed = state.combat && a.slot !== "none" ? state.combat.used[a.slot] : false;
          return (
            <li key={a.id} className="class-action">
              <div>
                <strong>{a.name.pt}</strong>{" "}
                <span className="soft">
                  {t.slot[a.slot]} · {r ? t.uses(r.available ?? 0, r.max) : ""}
                  {!a.expr && (a.die ?? r?.die) ? ` · ${t.die((a.die ?? r?.die)!)}` : ""}
                  {a.expr ? ` · ${a.expr}` : ""}
                  {a.dc !== null ? ` · ${t.dc(a.dc)}` : ""}
                  {a.pool !== null ? ` · ${t.pool(a.pool, a.poolKind)}` : ""}
                  {a.variable ? ` · ${t.diceHint(a.variable.max, a.variable.sides)}` : ""}
                  {a.cost > 1 ? ` · ${t.cost(a.cost)}` : ""}
                </span>
                <p className="soft tk-small">{a.summary}</p>
              </div>
              {a.spendSlot && (
                <div className="dice-row">
                  <label>
                    {t.slotLevel}{" "}
                    <select
                      className={themed ? "tk-stone" : "input"}
                      value={smite.level ?? sharedFree[0] ?? ""}
                      onChange={(e) => setSmite((m) => ({ ...m, level: Number(e.target.value) }))}
                    >
                      {sharedFree.map((l) => (
                        <option key={l} value={l}>
                          {a.slotDice
                            ? t.smiteOption(l, slotDiceExpr(a.slotDice, l, smite.bonus))
                            : t.slotOnly(l)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {a.slotDice?.bonus && (
                    <label>
                      <input
                        type="checkbox"
                        checked={smite.bonus}
                        onChange={(e) => setSmite((m) => ({ ...m, bonus: e.target.checked }))}
                      />{" "}
                      {a.slotDice.bonus}
                    </label>
                  )}
                </div>
              )}
              {a.choosePoints && (
                <label className="dice-row">
                  {t.pointsLabel}{" "}
                  <input
                    type="number"
                    className={themed ? "tk-stone" : "input"}
                    min={1}
                    max={r?.available ?? 1}
                    value={amounts[a.id] ?? 1}
                    onChange={(e) => setAmounts((m) => ({ ...m, [a.id]: Number(e.target.value) }))}
                  />
                </label>
              )}
              {a.spendPoints && (
                <div className="dice-row">
                  <label>
                    {t.pointsLabel}{" "}
                    <input
                      type="number"
                      className={themed ? "tk-stone" : "input"}
                      min={1}
                      max={r?.available ?? 1}
                      value={amounts[a.id] ?? 1}
                      onChange={(e) => setAmounts((m) => ({ ...m, [a.id]: Number(e.target.value) }))}
                    />
                  </label>
                  <label>
                    <input type="checkbox" checked={onSelf} onChange={(e) => setOnSelf(e.target.checked)} />{" "}
                    {t.onSelf}
                  </label>
                </div>
              )}
              {a.variable && (
                <label className="dice-row">
                  {t.dice}
                  <input
                    type="number"
                    className={themed ? "tk-stone" : "input"}
                    min={1}
                    max={Math.min(a.variable.max, r?.available ?? a.variable.max)}
                    value={amounts[a.id] ?? 1}
                    onChange={(e) => setAmounts((m) => ({ ...m, [a.id]: Number(e.target.value) }))}
                  />
                </label>
              )}
              <button
                type="button"
                className={btn}
                aria-label={t.use(a.name.pt)}
                disabled={empty || slotUsed || pending !== null}
                onClick={() => use(a)}
              >
                {t.useShort}
              </button>
            </li>
          );
        })}
      </ul>
      {pending && (
        <div className="concentration-check" role="group" aria-label={pending.action.name.pt}>
          <p>{t.onSuccessAsk(pending.action.name.pt, pending.roll)}</p>
          <button type="button" className="btn btn-primary" onClick={() => settle(true)}>
            {t.onSuccessYes}
          </button>
          <button type="button" className="btn" onClick={() => settle(false)}>
            {t.onSuccessNo}
          </button>
        </div>
      )}
      {recovery.map((r) =>
        freeSlots.length ? (
          <div key={r.resourceId} className="dice-row">
            <label htmlFor={slotId}>{t.slotLevel}</label>
            <select
              id={slotId}
              className={themed ? "tk-stone" : "input"}
              value={slotLevel || String(freeSlots[0])}
              onChange={(e) => setSlotLevel(e.target.value)}
            >
              {freeSlots.map((l) => (
                <option key={l} value={l}>
                  {l}º
                </option>
              ))}
            </select>
            <button type="button" className={btn} onClick={() => recover(r.resourceId, r.resource!.name.pt)}>
              {t.slotRecovery(r.resource!.name.pt)}
            </button>
          </div>
        ) : null,
      )}
      {font && fontPoints && (
        <div className="font-of-magic" role="group" aria-label={t.font.title}>
          <p className={themed ? "tk-subhead" : "mini-title"}>
            {t.font.title} · {t.font.points(fontPoints.available ?? 0, fontPoints.max ?? 0)}
          </p>
          <div className="dice-row">
            <label>
              {t.font.toPoints}{" "}
              <select
                className={themed ? "tk-stone" : "input"}
                value={fontFrom ?? freeSlots[0] ?? ""}
                onChange={(e) => setFontFrom(Number(e.target.value))}
              >
                {freeSlots.map((l) => (
                  <option key={l} value={l}>
                    {t.font.slotGives(l)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className={btn}
              disabled={!freeSlots.length || fontPoints.used === 0}
              onClick={() =>
                run(() => {
                  const level = fontFrom !== null && freeSlots.includes(fontFrom) ? fontFrom : freeSlots[0]!;
                  const { next, gained } = slotToPoints(state, pack, sheet, level);
                  void props.save(next, "font-of-magic", t.font.converted(level, gained), { level, gained });
                })
              }
            >
              {t.font.convert}
            </button>
          </div>
          <div className="dice-row">
            <label>
              {t.font.toSlot}{" "}
              <select
                className={themed ? "tk-stone" : "input"}
                value={fontTo}
                onChange={(e) => setFontTo(Number(e.target.value))}
              >
                {font.costs.map((cost, i) => {
                  const c = slotCost(sheet, i + 1);
                  return (
                    <option key={i} value={i + 1} disabled={"reason" in c}>
                      {t.font.slotCosts(i + 1, cost)}
                    </option>
                  );
                })}
              </select>
            </label>
            <button
              type="button"
              className={btn}
              onClick={() =>
                run(() => {
                  const { next, cost } = pointsToSlot(state, pack, sheet, fontTo);
                  void props.save(next, "font-of-magic", t.font.created(fontTo, cost), {
                    level: fontTo,
                    cost,
                  });
                })
              }
            >
              {t.font.create}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className={themed ? "tk-alert" : "alert"}>
          {error}
        </p>
      )}
    </section>
  );
}
