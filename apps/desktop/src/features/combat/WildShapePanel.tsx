import type { Beast, ContentPack } from "@dnd/content-schema";
import {
  assumeWildShape,
  CombatError,
  crText,
  ResourceError,
  revertWildShape,
  setKnownForms,
  WildShapeError,
  applyHealing,
  rollFree,
  wildShapeSlotHeal,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useMemo, useState } from "react";
import { useServices } from "../../app/services";
import { useRollRecorder } from "../dice/DiceTray";
import { wildShapeText as t } from "../../i18n/pt-BR/wild-shape";
import type { Save } from "./CombatPanel";

const MAX_LIST = 12;
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Forma Selvagem (0.5.11): escolher e assumir uma fera, ver o bloco ativo e voltar. As contas
 * (atributos, CA, deslocamento, ataques, PV da forma) são do motor; aqui só as ações e a exibição.
 */
export function WildShapePanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  variant?: "classic" | "themed";
}) {
  const { state, sheet, pack } = props;
  const ws = sheet.wildShape;
  const themed = props.variant === "themed";
  const [query, setQuery] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [tab, setTab] = useState<"now" | "later">("now");
  const [moves, setMoves] = useState<ReadonlyArray<"swim" | "fly" | "climb" | "burrow">>([]);
  const [error, setError] = useState<string | null>(null);
  const { rng } = useServices();
  const record = useRollRecorder();
  const [healLevel, setHealLevel] = useState(1);
  const ids = { title: useId(), search: useId(), heal: useId() };
  // Todas as feras permitidas pelo limite (para escolher as conhecidas em 2024).
  const allowed = useMemo(
    () =>
      ws
        ? (pack.beasts ?? []).filter(
            (b) => b.cr <= ws.maxCr && (ws.fly || !b.speed.fly) && (ws.swim || !b.speed.swim),
          )
        : [],
    [ws, pack.beasts],
  );
  if (!ws) return null;

  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof WildShapeError || e instanceof CombatError || e instanceof ResourceError)
        setError(e.message);
      else throw e;
    }
  };
  const uses = sheet.resources.find((r) => r.id === "wild-shape");
  const assume = (b: Beast) =>
    run(() => {
      const { next, tempHp } = assumeWildShape(state, pack, sheet, b.id);
      void props.save(
        next,
        "wild-shape-assumed",
        tempHp !== null ? t.assumedTemp(b.name.pt, tempHp) : t.assumed(b.name.pt),
        { beast: b.id },
      );
    });
  const healSlots = sheet.spellcasting.slots.filter((x) => x.spent < x.max);
  const healWithSlot = () =>
    run(() => {
      const level = healSlots.some((x) => x.level === healLevel) ? healLevel : (healSlots[0]?.level ?? 1);
      const { next, dice } = wildShapeSlotHeal(state, pack, sheet, level);
      const r = rollFree(dice, rng, { pt: t.slotHealRoll(level), en: "Combat Wild Shape" });
      record?.(r);
      const h = applyHealing(next, pack, r.total);
      void props.save(h.next, "wild-shape-slot-heal", t.slotHealed(level, dice, r.total), {
        slot: level,
        amount: r.total,
      });
    });
  const revert = () => run(() => void props.save(revertWildShape(state), "wild-shape-reverted", t.reverted));
  const toggleKnown = (b: Beast) =>
    run(() => {
      const next = ws.known.includes(b.id) ? ws.known.filter((x) => x !== b.id) : [...ws.known, b.id];
      void props.save(
        setKnownForms(state, sheet, pack, next),
        "wild-shape-forms",
        t.formsSaved(next.length),
        {
          forms: next,
        },
      );
    });

  const btn = themed ? "plank tk-mini-plank" : "btn btn-small";
  const q = norm(query.trim());
  const match = (b: Beast) =>
    (!q || norm(b.name.pt).includes(q) || norm(b.name.en).includes(q)) &&
    moves.every((m) => (b.speed[m] ?? 0) > 0);
  const pool = ws.knownMax === null ? ws.eligible : choosing ? allowed : ws.eligible;
  // As mais fortes primeiro: é o que o jogador procura.
  const found = pool.filter(match).sort((a, b) => b.cr - a.cr || a.name.pt.localeCompare(b.name.pt));
  const shown = found.slice(0, MAX_LIST);
  const later = ws.later.filter((l) => match(l.beast));
  const myHp = sheet.hitPointsMax.total;
  const myAc = sheet.armorClass.total;
  const toggleMove = (m: "swim" | "fly" | "climb" | "burrow") =>
    setMoves((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));
  const details = (b: Beast) => (
    <details className="beast-more">
      <summary>{t.compare(b.ac, myAc, b.hp, myHp)}</summary>
      <p className="soft tk-small">
        {t.physical(b.abilities.str, b.abilities.dex, b.abilities.con)} · {t.senses(b.senses)}
      </p>
      <p className="soft tk-small">
        {b.attacks.map((a) => t.attackLine(a.name.pt, a.toHit, a.damage)).join(" · ")}
      </p>
    </details>
  );
  const usesEmpty = uses !== undefined && uses.max !== null && (uses.available ?? 0) < 1;

  const row = (b: Beast) => (
    <li key={b.id} className="beast-row">
      <div>
        <strong>{b.name.pt}</strong> {b.id.startsWith("livro-") && <span className="chip">{t.fromBook}</span>}{" "}
        {b.creatureType === "elemental" && ws.elementalUses !== null && (
          <span className="chip">{t.elementalCost(ws.elementalUses)}</span>
        )}{" "}
        <span className="soft">
          {t.cr(crText(b.cr))} · {t.speed(b.speed)}
        </span>
        {details(b)}
      </div>
      {choosing ? (
        <label className="choice-option">
          <input type="checkbox" checked={ws.known.includes(b.id)} onChange={() => toggleKnown(b)} />
          <span className="visually-hidden">{b.name.pt}</span>
        </label>
      ) : (
        <button
          type="button"
          className={btn}
          aria-label={t.assume(b.name.pt)}
          disabled={
            usesEmpty ||
            state.wildShape?.beastId === b.id ||
            (b.creatureType === "elemental" &&
              uses !== undefined &&
              uses.max !== null &&
              (uses.available ?? 0) < (ws.elementalUses ?? 2))
          }
          onClick={() => assume(b)}
        >
          {t.assumeShort}
        </button>
      )}
    </li>
  );

  const active = ws.active;
  return (
    <section className="wild-shape" aria-labelledby={ids.title} data-active={active !== null}>
      <h3 id={ids.title} className={themed ? "tk-subhead" : "mini-title"}>
        {ws.source.name.pt}
      </h3>
      <p className="soft tk-small">
        {t.limits(crText(ws.maxCr), ws.fly, ws.swim, ws.hours, ws.slot)} ·{" "}
        {t.uses(uses?.available ?? null, uses?.max ?? null)}
      </p>

      <ol className="wild-trail" aria-label={t.trail}>
        {ws.tiers.map((tier) => (
          <li
            key={tier.level}
            data-state={tier.current ? "now" : tier.level <= ws.level ? "done" : "next"}
            aria-current={tier.current ? "step" : undefined}
          >
            <strong>{t.tierLevel(tier.level)}</strong>
            <span>{t.tierText(crText(tier.maxCr), tier.fly, tier.swim, tier.known)}</span>
            {tier.current && <em>{t.tierNow}</em>}
          </li>
        ))}
      </ol>

      {active && (
        <div className="beast-card">
          <p>
            <strong>{t.active(active.beast.name.pt)}</strong>{" "}
            <span className="soft">
              {t.cr(crText(active.beast.cr))} · {t.ac(active.beast.ac)} · {t.speed(active.beast.speed)}
            </span>
          </p>
          {active.hp !== null ? (
            <p>
              <strong>{t.formHp(active.hp, active.beast.hp)}</strong>{" "}
              <span className="soft">{t.formHpNote}</span>
            </p>
          ) : (
            <p className="soft tk-small">{t.tempNote}</p>
          )}
          <p className="soft tk-small">
            {t.physical(active.beast.abilities.str, active.beast.abilities.dex, active.beast.abilities.con)} ·{" "}
            {t.senses(active.beast.senses)}
          </p>
          <p className="soft tk-small">
            {t.attacks} {ws.canCast ? t.canCast : t.noCast} {t.ownProfs}
          </p>
          {(active.beast.multiattack || active.beast.traits.length > 0) && (
            <details>
              <summary>{t.traits}</summary>
              <ul className="beast-traits" lang="en">
                {active.beast.multiattack && (
                  <li>
                    <strong lang="pt-BR">{t.multiattack}:</strong> {active.beast.multiattack}
                  </li>
                )}
                {active.beast.traits.map((tr) => (
                  <li key={tr.name.en}>
                    <strong lang="pt-BR">{tr.name.pt}:</strong> {tr.text}
                  </li>
                ))}
              </ul>
              <p className="soft tk-small">{t.srdNote}</p>
            </details>
          )}
          {ws.slotHeal && (
            <div className="dice-row">
              <label htmlFor={ids.heal}>{t.slotHealLabel}</label>
              <select id={ids.heal} value={healLevel} onChange={(e) => setHealLevel(Number(e.target.value))}>
                {healSlots.map((x) => (
                  <option key={x.level} value={x.level}>
                    {t.slotOption(x.level, x.max - x.spent)}
                  </option>
                ))}
              </select>
              <button type="button" className={btn} disabled={healSlots.length === 0} onClick={healWithSlot}>
                {t.slotHeal}
              </button>
            </div>
          )}
          <button type="button" className={themed ? "plank tk-plank-m" : "btn"} onClick={revert}>
            {t.revert}
          </button>
        </div>
      )}

      {ws.knownMax !== null && (
        <div className="wild-known">
          <p>
            <strong>{t.known(ws.known.length, ws.knownMax)}</strong>{" "}
            <span className="soft tk-small">{t.knownHint}</span>
          </p>
          <button type="button" className={btn} onClick={() => setChoosing((c) => !c)}>
            {choosing ? t.doneChoosing : t.chooseForms}
          </button>
        </div>
      )}

      <div className="dice-row">
        <label htmlFor={ids.search}>{t.search}</label>
        <input
          id={ids.search}
          type="search"
          className={themed ? "tk-stone" : "input"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="wild-tabs" role="group" aria-label={t.filters}>
        <button type="button" className={btn} aria-pressed={tab === "now"} onClick={() => setTab("now")}>
          {t.tabNow(ws.knownMax === null || choosing ? pool.length : ws.eligible.length)}
        </button>
        <button type="button" className={btn} aria-pressed={tab === "later"} onClick={() => setTab("later")}>
          {t.tabLater(ws.later.length)}
        </button>
        {(["swim", "fly", "climb", "burrow"] as const).map((m) => (
          <label key={m} className={themed ? "chip" : "choice-option"}>
            <input type="checkbox" checked={moves.includes(m)} onChange={() => toggleMove(m)} />
            <span>{t.filter[m]}</span>
          </label>
        ))}
      </div>

      {tab === "later" && (
        <ul className="beast-list beast-later">
          {later.slice(0, MAX_LIST * 2).map((l) => (
            <li key={l.beast.id} className="beast-row">
              <div>
                <strong>{l.beast.name.pt}</strong>{" "}
                <span className="soft">
                  {t.cr(crText(l.beast.cr))} · {l.unlockAt ? t.unlockAt(l.unlockAt) : t.neverUnlock}
                </span>
                <p className="soft tk-small">{l.reason}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "now" && (ws.knownMax === null || choosing || ws.eligible.length > 0) && (
        <>
          {shown.length === 0 ? (
            <p className="soft tk-small">{t.none}</p>
          ) : (
            <ul className="beast-list">{shown.map(row)}</ul>
          )}
          {found.length > MAX_LIST && <p className="soft tk-small">{t.more(found.length - MAX_LIST)}</p>}
        </>
      )}
      {tab === "now" && ws.knownMax !== null && !choosing && ws.eligible.length === 0 && (
        <p className="soft tk-small">{t.knownEmpty}</p>
      )}
      {error && (
        <p role="alert" className={themed ? "tk-alert" : "alert"}>
          {error}
        </p>
      )}
    </section>
  );
}
