import {
  ABILITIES,
  attackOutcome,
  checkContext,
  checkDamageDice,
  incapacitatedBy,
  DiceExpressionError,
  rollCheck,
  rollDamage,
  damageExpression,
  spendTurnSlot,
  withPowerAttack,
  withBrutalStrike,
  withFeatureExtra,
  withFrenzy,
  type Ability,
  type AttackLine,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import type { ContentPack } from "@dnd/content-schema";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { signed } from "../../i18n/pt-BR/common";
import { combatText as t } from "../../i18n/pt-BR/combat";
import { defensesText as dt } from "../../i18n/pt-BR/defenses";
import { barbarianText as bt } from "../../i18n/pt-BR/barbarian";
import { ABILITY_LABELS } from "../creation/draft";
import { useRollRecorder, useTakeMode } from "../dice/DiceTray";
import { Explain } from "../sheet/Explain";
import type { Save } from "./CombatPanel";
import { Panel, SectionHead } from "../sheet/themed/kit";
import { attackIcon, GameIcon } from "../sheet/themed/gameicons/GameIcon";

type Custom = CharacterState["attacks"][number];
const EMPTY: Omit<Custom, "id"> = {
  name: "",
  kind: "weapon",
  ability: "str",
  proficient: true,
  bonus: 0,
  damage: "",
  damageAbility: true,
  damageType: "",
  note: "",
};

/** Ataques: desarmado (regras) e personalizados (ajuste manual), com rolagem de ataque e de dano. */
export function AttacksPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  compact?: boolean;
  /** "themed": tábuas de arma do visual temático (mesmas ações). */
  variant?: "classic" | "themed";
  /** Só as tábuas, sem painel nem formulário (aba Principal de quem não conjura). */
  bare?: boolean;
}) {
  const { state, sheet, pack } = props;
  const { rng } = useServices();
  const record = useRollRecorder();
  const takeMode = useTakeMode();
  const [last, setLast] = useState<{ id: string; critical: boolean; fumble: boolean } | null>(null);
  const [editing, setEditing] = useState<Custom | null>(null);
  // Golpe poderoso ligado (Mestre de Armas Grandes): por ataque, só nesta tela.
  const [powered, setPowered] = useState<ReadonlySet<string>>(new Set());
  const titleId = useId();
  const blocked = incapacitatedBy(sheet);
  // Golpe Brutal e Frenesi (Bárbaro 2024): ligados por ataque, só nesta tela.
  const [brutalOn, setBrutalOn] = useState<ReadonlySet<string>>(new Set());
  const [frenzyOn, setFrenzyOn] = useState<ReadonlySet<string>>(new Set());
  // Dano extra de características (Golpe Divino): chave "ataque|extra".
  const [extrasOn, setExtrasOn] = useState<ReadonlySet<string>>(new Set());
  const eff = (a: AttackLine) => {
    let out = powered.has(a.id) ? withPowerAttack(a) : a;
    if (a.brutal && brutalOn.has(a.id)) out = withBrutalStrike(out);
    if (a.frenzy && frenzyOn.has(a.id)) out = withFrenzy(out);
    for (const x of a.extras ?? []) if (extrasOn.has(`${a.id}|${x.id}`)) out = withFeatureExtra(out, x.id);
    return out;
  };
  const flip = (set: typeof setPowered) => (a: AttackLine) =>
    set((p) => {
      const next = new Set(p);
      if (!next.delete(a.id)) next.add(a.id);
      return next;
    });
  const togglePower = flip(setPowered);
  const toggleBrutal = flip(setBrutalOn);
  const toggleFrenzy = flip(setFrenzyOn);
  const toggleExtra = (a: AttackLine, id: string) =>
    setExtrasOn((p) => {
      const next = new Set(p);
      const key = `${a.id}|${id}`;
      if (!next.delete(key)) next.add(key);
      return next;
    });

  // Sempre a partir da linha da ficha: a linha da tela já vem com as opções ligadas (não aplicar duas vezes).
  const base = (line: AttackLine) => sheet.attacks.find((x) => x.id === line.id) ?? line;
  const attack = (line: AttackLine) => {
    const raw = base(line);
    const a = eff(raw);
    const s = a === raw ? sheet : { ...sheet, attacks: sheet.attacks.map((x) => (x.id === a.id ? a : x)) };
    const r = rollCheck(checkContext(state, pack, s, { kind: "attack", id: a.id }), takeMode(), rng);
    record?.(r);
    setLast({ id: a.id, ...attackOutcome(r, a) });
  };
  // Ataque de oportunidade: gasta a reação do turno e rola o ataque corpo a corpo.
  const reactionUsed = state.combat?.used.reaction ?? true;
  const canOpportunity = (a: AttackLine) => state.combat !== null && a.melee === true && !a.bonusAction;
  const opportunity = (a: AttackLine) => {
    const next = spendTurnSlot(state, sheet, "reaction");
    void props.save(next, "opportunity-attack", dt.opportunityUsed(a.name.pt), { id: a.id });
    attack(a);
  };
  const damage = (line: AttackLine, critical: boolean) => {
    const r = rollDamage(eff(base(line)), critical, rng);
    if (r) record?.(r);
    setLast(null);
  };

  const remove = (a: AttackLine) =>
    void props.save(
      { ...state, attacks: state.attacks.filter((x) => x.id !== a.id) },
      "attack-removed",
      t.removed(a.name.pt),
      { id: a.id },
    );
  const form =
    !props.compact &&
    (editing ? (
      <AttackForm
        initial={editing}
        onCancel={() => setEditing(null)}
        onSave={async (atk) => {
          const exists = state.attacks.some((x) => x.id === atk.id);
          const attacks = exists
            ? state.attacks.map((x) => (x.id === atk.id ? atk : x))
            : [...state.attacks, atk];
          if (
            await props.save(
              { ...state, attacks },
              exists ? "attack-edited" : "attack-added",
              t.saved(atk.name),
              { id: atk.id },
            )
          )
            setEditing(null);
        }}
      />
    ) : (
      state.attacks.length < 30 && (
        <button
          type="button"
          className={props.variant === "themed" ? "plank tk-add" : "btn"}
          onClick={() => setEditing({ id: `atk-${crypto.randomUUID().slice(0, 8)}`, ...EMPTY })}
        >
          {t.add}
        </button>
      )
    ));

  if (props.variant === "themed") {
    const planks = (
      <ul className="tk-weapons">
        {sheet.attacks.map((raw) => {
          const a = eff(raw);
          const expr = damageExpression(a, false);
          const outcome = last?.id === a.id ? last : null;
          const custom = state.attacks.find((x) => x.id === a.id);
          const line = [
            expr ? `${expr}${a.damage?.type ? ` ${a.damage.type}` : ""}` : t.noDamage,
            a.critMin < 20 ? t.crit(a.critMin) : "",
            a.damage?.lowDice ? t.lowDice(a.damage.lowDice.mode) : "",
            a.note,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li
              key={a.id}
              className="tk-weapon"
              data-outcome={outcome?.critical ? "crit" : outcome?.fumble ? "fumble" : undefined}
            >
              <GameIcon icon={attackIcon(a, state, pack)} size={46} className="gi tk-weapon-ic" />
              <div className="tk-weapon-text">
                <span className="tk-weapon-name">
                  <strong>{a.name.pt}</strong>
                  {a.mastery && (
                    <span className="tk-mastery" title={a.mastery.summary}>
                      {a.mastery.name.pt}
                    </span>
                  )}
                  {a.origin === "custom" && <span className="tk-mastery tk-manual">{t.manualTag}</span>}
                  {a.bonusAction && <span className="tk-mastery">{t.bonusActionTag}</span>}
                </span>
                <span className="tk-weapon-line">{line}</span>
                {raw.power && <PowerToggle a={raw} on={powered.has(raw.id)} toggle={togglePower} />}
                <BarbarianToggles
                  a={raw}
                  brutal={brutalOn.has(raw.id)}
                  frenzy={frenzyOn.has(raw.id)}
                  toggleBrutal={toggleBrutal}
                  toggleFrenzy={toggleFrenzy}
                />
                <ExtraToggles a={raw} on={extrasOn} toggle={toggleExtra} />
                {outcome?.critical && <span className="tk-weapon-note crit">{t.critical}</span>}
                {outcome?.fumble && <span className="tk-weapon-note bad">{t.fumble}</span>}
                {a.mastery && outcome && !outcome.fumble && (
                  <span className="tk-weapon-note">
                    {a.mastery.name.pt}: {a.mastery.summary}
                  </span>
                )}
              </div>
              <div className="tk-weapon-roll">
                <span className="tk-weapon-bonus num">
                  <Explain
                    label={`${t.toHit}: ${a.name.pt}`}
                    total={a.toHit.total}
                    contributions={a.toHit.contributions}
                  >
                    {signed(a.toHit.total)}
                  </Explain>
                </span>
                <span className="tk-weapon-btns">
                  <button
                    type="button"
                    className="b tk-hit"
                    aria-label={t.rollAttack(a.name.pt)}
                    disabled={blocked !== null}
                    onClick={() => attack(a)}
                  >
                    {t.attackShort}
                  </button>
                  {canOpportunity(a) && (
                    <button
                      type="button"
                      className="b tk-hit tk-oa"
                      title={dt.opportunityHint}
                      aria-label={`${dt.opportunity}: ${a.name.pt}`}
                      disabled={blocked !== null || reactionUsed}
                      onClick={() => opportunity(a)}
                    >
                      {t.opportunityShort}
                    </button>
                  )}
                  {a.damage && (
                    <button
                      type="button"
                      className="b tk-dmg"
                      data-crit={outcome?.critical ?? false}
                      aria-label={outcome?.critical ? t.rollCrit(a.name.pt) : t.rollDamage(a.name.pt)}
                      onClick={() => damage(a, outcome?.critical ?? false)}
                    >
                      {outcome?.critical ? `${t.damage} ×2` : t.damage}
                    </button>
                  )}
                </span>
              </div>
              {custom && !props.compact && (
                <span className="tk-weapon-edit">
                  <button
                    type="button"
                    className="b tk-mini"
                    aria-label={t.edit(a.name.pt)}
                    onClick={() => setEditing(custom)}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="b tk-mini"
                    aria-label={t.remove(a.name.pt)}
                    onClick={() => remove(a)}
                  >
                    ✕
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
    if (props.bare)
      return (
        <div className="tk-weapons-bare">
          <AttacksPerAction sheet={sheet} />
          {blocked && <p className="tk-alert">{t.incapacitated(blocked.pt)}</p>}
          {planks}
        </div>
      );
    return (
      <Panel as="section" shape="r1" className="tk-attacks" labelledBy={titleId} corners={["tl", "br"]}>
        <SectionHead id={titleId}>{t.attacks}</SectionHead>
        <AttacksPerAction sheet={sheet} />
        {blocked && <p className="tk-alert">{t.incapacitated(blocked.pt)}</p>}
        {planks}
        {form}
      </Panel>
    );
  }

  return (
    <section className="attacks" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-title">
        {t.attacks}
      </h2>
      <AttacksPerAction sheet={sheet} />
      {blocked && <p className="alert">{t.incapacitated(blocked.pt)}</p>}
      <ul className="attack-list">
        {sheet.attacks.map((raw) => {
          const a = eff(raw);
          const expr = damageExpression(a, false);
          const outcome = last?.id === a.id ? last : null;
          const custom = state.attacks.find((x) => x.id === a.id);
          return (
            <li key={a.id} className="attack">
              <div className="attack-head">
                <strong>{a.name.pt}</strong>
                {a.origin === "custom" && <span className="tag">{t.manualTag}</span>}
                {a.bonusAction && <span className="tag">{t.bonusActionTag}</span>}
                {a.critMin < 20 && <span className="note">{t.crit(a.critMin)}</span>}
                {a.mastery && (
                  <span className="tag" title={a.mastery.summary}>
                    {t.masteryTag(a.mastery.name.pt)}
                  </span>
                )}
              </div>
              <div className="attack-values">
                <span>
                  {t.toHit}{" "}
                  <Explain
                    label={`${t.toHit}: ${a.name.pt}`}
                    total={a.toHit.total}
                    contributions={a.toHit.contributions}
                  >
                    {signed(a.toHit.total)}
                  </Explain>
                </span>
                <span>
                  {t.damage} {expr ?? t.noDamage}
                  {a.damage?.type ? ` ${a.damage.type}` : ""}
                </span>
              </div>
              <div className="dice-row">
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t.rollAttack(a.name.pt)}
                  disabled={blocked !== null}
                  onClick={() => attack(a)}
                >
                  🎲 {t.toHit}
                </button>
                {canOpportunity(a) && (
                  <button
                    type="button"
                    className="btn btn-small"
                    title={dt.opportunityHint}
                    aria-label={`${dt.opportunity}: ${a.name.pt}`}
                    disabled={blocked !== null || reactionUsed}
                    onClick={() => opportunity(a)}
                  >
                    {dt.opportunity}
                  </button>
                )}
                {a.damage && (
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={outcome?.critical ? t.rollCrit(a.name.pt) : t.rollDamage(a.name.pt)}
                    onClick={() => damage(a, outcome?.critical ?? false)}
                  >
                    🎲 {outcome?.critical ? `${t.damage} ×2` : t.damage}
                  </button>
                )}
                {custom && !props.compact && (
                  <>
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={t.edit(a.name.pt)}
                      onClick={() => setEditing(custom)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={t.remove(a.name.pt)}
                      onClick={() => remove(a)}
                    >
                      ✕
                    </button>
                  </>
                )}
              </div>
              {outcome?.critical && <p className="roll-natural">{t.critical}</p>}
              {outcome?.fumble && <p className="alert">{t.fumble}</p>}
              {a.note && <p className="note">{a.note}</p>}
              {a.damage?.lowDice && <p className="note">{t.lowDice(a.damage.lowDice.mode)}</p>}
              {raw.power && <PowerToggle a={raw} on={powered.has(raw.id)} toggle={togglePower} />}
              <BarbarianToggles
                a={raw}
                brutal={brutalOn.has(raw.id)}
                frenzy={frenzyOn.has(raw.id)}
                toggleBrutal={toggleBrutal}
                toggleFrenzy={toggleFrenzy}
              />
              <ExtraToggles a={raw} on={extrasOn} toggle={toggleExtra} />
              {a.mastery && (outcome || !props.compact) && (
                <p className="note">
                  <strong>{a.mastery.name.pt}:</strong> {a.mastery.summary}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {form}
    </section>
  );
}

/** "Ação de Ataque: 2 ataques" (Ataque Extra). */
function AttacksPerAction(props: { sheet: DerivedSheet }) {
  const { count, source } = props.sheet.attacksPerAction;
  if (count < 2 || !source) return null;
  return <p className="note attacks-per-action">{t.attacksPerAction(count, source.name.pt)}</p>;
}

/** Golpe poderoso (Mestre de Armas Grandes 2014): −5 no ataque, +10 no dano, se o jogador ligar. */
function PowerToggle(props: { a: AttackLine; on: boolean; toggle: (a: AttackLine) => void }) {
  const p = props.a.power!;
  return (
    <label className="power-toggle">
      <input type="checkbox" checked={props.on} onChange={() => props.toggle(props.a)} />
      {t.power(p.source.name.pt, p.toHit, p.damage)}
    </label>
  );
}

/** Golpe Brutal (abre mão da vantagem, soma d10s e um efeito) e Frenesi (d6s), do Bárbaro 2024. */
function BarbarianToggles(props: {
  a: AttackLine;
  brutal: boolean;
  frenzy: boolean;
  toggleBrutal: (a: AttackLine) => void;
  toggleFrenzy: (a: AttackLine) => void;
}) {
  const { a } = props;
  if (!a.brutal && !a.frenzy) return null;
  return (
    <>
      {a.brutal && (
        <label className="power-toggle">
          <input type="checkbox" checked={props.brutal} onChange={() => props.toggleBrutal(a)} />
          {bt.brutal(a.brutal.dice)}
        </label>
      )}
      {a.brutal && props.brutal && (
        <div className="note brutal-effects">
          {bt.brutalEffects(a.brutal.two)}
          <ul>
            {a.brutal.effects.map((e) => (
              <li key={e.name.en}>
                <strong>{e.name.pt}:</strong> {e.summary}
              </li>
            ))}
          </ul>
        </div>
      )}
      {a.frenzy && (
        <label className="power-toggle">
          <input type="checkbox" checked={props.frenzy} onChange={() => props.toggleFrenzy(a)} />
          {bt.frenzy(a.frenzy.dice)}
        </label>
      )}
    </>
  );
}

/** Dano extra de características (Golpe Divino), uma vez por turno: o jogador liga no acerto. */
function ExtraToggles(props: {
  a: AttackLine;
  on: ReadonlySet<string>;
  toggle: (a: AttackLine, id: string) => void;
}) {
  return (
    <>
      {(props.a.extras ?? []).map((x) => (
        <label key={x.id} className="power-toggle">
          <input
            type="checkbox"
            checked={props.on.has(`${props.a.id}|${x.id}`)}
            onChange={() => props.toggle(props.a, x.id)}
          />
          {t.featureExtra(x.name.pt, x.dice, x.damageType)}
        </label>
      ))}
    </>
  );
}

function AttackForm(props: { initial: Custom; onSave: (a: Custom) => void; onCancel: () => void }) {
  const [a, setA] = useState(props.initial);
  const [bonus, setBonus] = useState(String(props.initial.bonus));
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const f = t.form;
  const set = <K extends keyof Custom>(k: K, v: Custom[K]) => setA((x) => ({ ...x, [k]: v }));

  return (
    <form
      className="attack-form"
      aria-label={f.title}
      onSubmit={(e) => {
        e.preventDefault();
        const b = Number(bonus);
        if (!a.name.trim()) return setError(f.invalidName);
        if (!Number.isInteger(b) || b < -20 || b > 20) return setError(f.invalidBonus);
        try {
          checkDamageDice(a.damage);
        } catch (err) {
          if (err instanceof DiceExpressionError) return setError(f.invalidDamage(err.message));
          throw err;
        }
        setError(null);
        props.onSave({ ...a, name: a.name.trim(), bonus: b, damage: a.damage.trim() });
      }}
    >
      <h3 className="mini-title">{f.title}</h3>
      <p className="note">{f.hint}</p>
      <div className="form-grid">
        <label htmlFor={`${id}-name`}>{f.name}</label>
        <input
          id={`${id}-name`}
          className="input"
          maxLength={60}
          value={a.name}
          onChange={(e) => set("name", e.target.value)}
        />
        <label htmlFor={`${id}-kind`}>{f.kind}</label>
        <select
          id={`${id}-kind`}
          className="input"
          value={a.kind}
          onChange={(e) => set("kind", e.target.value as Custom["kind"])}
        >
          {(["weapon", "spell", "other"] as const).map((k) => (
            <option key={k} value={k}>
              {f.kinds[k]}
            </option>
          ))}
        </select>
        <label htmlFor={`${id}-ability`}>{f.ability}</label>
        <select
          id={`${id}-ability`}
          className="input"
          value={a.ability ?? ""}
          onChange={(e) => set("ability", (e.target.value || null) as Ability | null)}
        >
          <option value="">{f.noAbility}</option>
          {ABILITIES.map((ab) => (
            <option key={ab} value={ab}>
              {ABILITY_LABELS[ab].long}
            </option>
          ))}
        </select>
        <label htmlFor={`${id}-bonus`}>{f.bonus}</label>
        <input
          id={`${id}-bonus`}
          className="input num"
          inputMode="numeric"
          value={bonus}
          onChange={(e) => setBonus(e.target.value)}
        />
        <label htmlFor={`${id}-damage`}>{f.damage}</label>
        <input
          id={`${id}-damage`}
          className="input"
          maxLength={40}
          value={a.damage}
          aria-describedby={`${id}-damage-hint`}
          onChange={(e) => set("damage", e.target.value)}
        />
        <span id={`${id}-damage-hint`} className="note form-grid-wide">
          {f.damageHint}
        </span>
        <label htmlFor={`${id}-type`}>{f.damageType}</label>
        <input
          id={`${id}-type`}
          className="input"
          maxLength={30}
          value={a.damageType}
          onChange={(e) => set("damageType", e.target.value)}
        />
        <label htmlFor={`${id}-note`}>{f.note}</label>
        <input
          id={`${id}-note`}
          className="input"
          maxLength={200}
          value={a.note}
          onChange={(e) => set("note", e.target.value)}
        />
      </div>
      <label className="choice-option">
        <input type="checkbox" checked={a.proficient} onChange={(e) => set("proficient", e.target.checked)} />
        <span>{f.proficient}</span>
      </label>
      <label className="choice-option">
        <input
          type="checkbox"
          checked={a.damageAbility}
          onChange={(e) => set("damageAbility", e.target.checked)}
        />
        <span>{f.damageAbility}</span>
      </label>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={props.onCancel}>
          {f.cancel}
        </button>
        <button type="submit" className="btn btn-primary">
          {f.save}
        </button>
      </div>
    </form>
  );
}
