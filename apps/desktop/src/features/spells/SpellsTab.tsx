import type { ContentPack, Spell } from "@dnd/content-schema";
import {
  adjustSlot,
  recoverSlots,
  SLOT_RECOVERY,
  castSpell,
  endConcentration,
  forgetSpell,
  isArcanum,
  isReady,
  learnSpell,
  markOf,
  rollFree,
  setFavorite,
  setPrepared,
  setSpellMark,
  setSpellNote,
  setSubclassSpellChoice,
  subclassSpellChoices,
  SpellError,
  type CastingClass,
  type CastReport,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useMemo, useState } from "react";
import { bookKeyOf, useServices } from "../../app/services";
import { signed } from "../../i18n/pt-BR/common";
import { SCHOOL_NAMES, spellsText as t } from "../../i18n/pt-BR/spells";
import { SchoolSeal, SlotRows } from "../sheet/themed/pieces";
import { Panel, SectionHead } from "../sheet/themed/kit";
import { useSheetLayout } from "../../app/layout";
import type { Save } from "../combat/CombatPanel";
import { ABILITY_LABELS } from "../creation/draft";
import { RollButton, useRollRecorder } from "../dice/DiceTray";
import { className } from "../library/catalog";
import { BookText } from "../books/BookText";
import { spellDivergences } from "../books/link";
import { FeatSpellSetup } from "./FeatSpellSetup";
import { Explain } from "../sheet/Explain";

type Props = { state: CharacterState; sheet: DerivedSheet; pack: ContentPack; save: Save };
type Entry = CharacterState["spells"][number];

/** Executa uma ação do motor e mostra o erro dela (SpellError) em vez de quebrar a tela. */
function useGuard() {
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof SpellError) setError(e.message);
      else throw e;
    }
  };
  return { error, run };
}

/** "Druida 5"; talentos de magias (B-21) não têm nível próprio: "Iniciado em Magia (Mago)". */
export const casterTitle = (c: CastingClass) => (c.feat ? c.name.pt : `${c.name.pt} ${c.classLevel}`);

const circleName = (n: number) => (n === 0 ? t.cantripLevel : t.circle(n));

/** Aba Magias (prompt mestre §11, marco M19). Toda regra vem do motor; a tela só mostra e grava. */
export function SpellsTab(props: Props) {
  const { sheet } = props;
  const sc = sheet.spellcasting;
  const themed = useSheetLayout() === "themed";
  if (!sc.classes.length && !sc.featSetup.length) return <p className="empty">{t.notCaster}</p>;
  const featSetup = (
    <FeatSpellSetup
      state={props.state}
      pack={props.pack}
      sheet={props.sheet}
      apply={(next, message) => void props.save(next, "feat-spells", message)}
    />
  );
  // Só o talento, ainda sem lista/atributo (ex.: Guerreiro com Iniciado em Magia): primeiro a escolha.
  if (!sc.classes.length)
    return themed ? (
      <Panel as="section" shape="r2" className="tk-casting" labelledBy="tk-casting" corners={["tl", "br"]}>
        <SectionHead id="tk-casting">{t.castingTitle}</SectionHead>
        {featSetup}
      </Panel>
    ) : (
      <div className="spells">{featSetup}</div>
    );
  if (themed)
    return (
      <div className="tk-cols tk-cols-spells">
        <div className="tk-col">
          <Panel
            as="section"
            shape="r2"
            className="tk-casting"
            labelledBy="tk-casting"
            corners={["tl", "br"]}
          >
            <SectionHead id="tk-casting">{t.castingTitle}</SectionHead>
            {sc.blockedBy && (
              <p role="alert" className="tk-alert">
                {t.blocked(sc.blockedBy.name.pt)}
              </p>
            )}
            <CastingSummary {...props} />
            {featSetup}
            <ConcentrationBanner {...props} />
            <SubclassSpellChoices {...props} />
            <SpellMarks {...props} />
          </Panel>
          <SpellSlotsPanel {...props}>
            {props.sheet.resources
              .filter((r) => r.id in SLOT_RECOVERY)
              .map((r) => (
                <SlotRecovery key={r.id} {...props} resourceId={r.id} />
              ))}
          </SpellSlotsPanel>
        </div>
        <MySpells {...props} />
        <SpellCatalog {...props} />
      </div>
    );
  return (
    <div className="spells">
      {sc.blockedBy && (
        <p role="alert" className="alert">
          {t.blocked(sc.blockedBy.name.pt)}
        </p>
      )}
      <CastingSummary {...props} />
      {featSetup}
      <SubclassSpellChoices {...props} />
      <SpellMarks {...props} />
      <ConcentrationBanner {...props} />
      <SpellSlotsPanel {...props} />
      {props.sheet.resources
        .filter((r) => r.id in SLOT_RECOVERY)
        .map((r) => (
          <SlotRecovery key={r.id} {...props} resourceId={r.id} />
        ))}
      <MySpells {...props} />
      <SpellCatalog {...props} />
    </div>
  );
}

/** Terreno do Círculo da Terra e afins: define quais magias ficam sempre preparadas (B-19). */
function SubclassSpellChoices(props: Props) {
  const { state, pack } = props;
  const baseId = useId();
  const { error, run } = useGuard();
  const choices = subclassSpellChoices(state, pack);
  if (!choices.length) return null;
  return (
    <div className="subclass-spell-choices">
      {choices.map(({ choice, source, current }) => {
        const id = `${baseId}-${choice.id}`;
        return (
          <div key={choice.id} className="field">
            <label htmlFor={id}>
              {t.terrain} ({source.name.pt})
            </label>{" "}
            <select
              id={id}
              className="input"
              value={current ?? ""}
              onChange={(e) => {
                const option = choice.options.find((o) => o.id === e.target.value);
                if (!option) return;
                run(
                  () =>
                    void props.save(
                      setSubclassSpellChoice(state, pack, choice.id, option.id),
                      "subclass-spell-choice",
                      t.terrainDone(option.name.pt),
                      { choiceId: choice.id, optionId: option.id },
                    ),
                );
              }}
            >
              {!current && <option value="">{t.terrainNone}</option>}
              {choice.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name.pt}
                </option>
              ))}
            </select>
            <p className="note">{state.edition === "2024" ? t.terrainHint2024 : t.terrainHint2014}</p>
          </div>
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

/** Mago: Maestria de Magias e Assinatura Mágica — escolher as magias do grimório para cada vaga. */
function SpellMarks(props: Props) {
  const { state, pack, sheet } = props;
  const baseId = useId();
  const { error, run } = useGuard();
  const casters = sheet.spellcasting.classes.filter((c) => c.marks.length > 0);
  if (!casters.length) return null;
  return (
    <div className="spell-marks">
      {casters.flatMap((caster) =>
        caster.marks.map((m) => (
          <fieldset key={`${caster.classId}-${m.mark}`} className="picker-group">
            <legend>{m.source.pt}</legend>
            <p className="note">{t.marks.help[m.mark](m.alwaysPrepared, m.actionOnly)}</p>
            {m.slots.map((slot, i) => {
              const id = `${baseId}-${m.mark}-${i}`;
              const circle = t.circle(slot.level);
              // Magias do grimório desse círculo, livres (ou a desta vaga).
              const options = state.spells
                .filter((e) => e.classId === caster.classId)
                .map((e) => pack.spells.find((x) => x.id === e.spellId))
                .filter((x): x is Spell => !!x && x.level === slot.level)
                .filter((x) => !m.actionOnly || x.castingTime.kind === "action")
                .filter((x) => x.id === slot.spellId || !markOf(caster, x.id))
                .sort((a, b) => a.name.pt.localeCompare(b.name.pt, "pt-BR"));
              const res = slot.resource ? sheet.resources.find((r) => r.id === slot.resource) : null;
              return (
                <div key={i} className="field">
                  <label htmlFor={id}>{t.marks.slot(circle)}</label>{" "}
                  {options.length === 0 && !slot.spellId ? (
                    <span className="note">{t.marks.emptyBook(circle)}</span>
                  ) : (
                    <select
                      id={id}
                      className="input"
                      value={slot.spellId ?? ""}
                      onChange={(e) =>
                        run(() => {
                          let next = state;
                          if (slot.spellId)
                            next = setSpellMark(next, pack, caster.classId, slot.spellId, null);
                          const picked = options.find((x) => x.id === e.target.value);
                          if (picked) next = setSpellMark(next, pack, caster.classId, picked.id, m.mark);
                          void props.save(
                            next,
                            "spell-mark",
                            picked
                              ? t.marks.done(m.source.pt, picked.name.pt)
                              : t.marks.cleared(m.source.pt, circle),
                            { mark: m.mark, spellId: picked?.id ?? null, level: slot.level },
                          );
                        })
                      }
                    >
                      <option value="">{t.marks.none}</option>
                      {options.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name.pt}
                        </option>
                      ))}
                    </select>
                  )}
                  {res && slot.spellId && (
                    <span className="note"> {(res.available ?? 1) > 0 ? t.marks.ready : t.marks.used}</span>
                  )}
                </div>
              );
            })}
          </fieldset>
        )),
      )}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function CastingSummary(props: Props) {
  if (useSheetLayout() === "themed")
    return (
      <div className="tk-cast-classes">
        {props.sheet.spellcasting.classes.map((c) => (
          <div key={c.classId} className="tk-cast-class">
            <p className="tk-cast-name">
              <strong>{casterTitle(c)}</strong>
              <span className="soft">{ABILITY_LABELS[c.ability].long}</span>
            </p>
            <div className="tk-cast-stats">
              <div className="tk-stat">
                <span className="soft">{t.dc}</span>
                <strong className="num">
                  <Explain
                    label={`${t.dc} (${c.name.pt})`}
                    total={c.saveDc.total}
                    contributions={c.saveDc.contributions}
                    absolute
                  >
                    {c.saveDc.total}
                  </Explain>
                </strong>
              </div>
              <div className="tk-stat">
                <span className="soft">{t.attack}</span>
                <strong className="num">
                  <Explain
                    label={`${t.attack} (${c.name.pt})`}
                    total={c.attack.total}
                    contributions={c.attack.contributions}
                  >
                    {signed(c.attack.total)}
                  </Explain>
                  <RollButton
                    target={{ kind: "spell-attack", classId: c.classId }}
                    label={t.rollAttack(c.name.pt)}
                  />
                </strong>
              </div>
            </div>
            <ul className="tk-cast-counts">
              <li>{t.cantrips(c.cantrips.chosen, c.cantrips.max)}</li>
              <li>
                {c.mode === "known"
                  ? t.known(c.spells.chosen, c.spells.max)
                  : t.prepared(c.spells.chosen, c.spells.max)}
              </li>
              <li>{t.maxCircle(c.maxSpellLevel)}</li>
            </ul>
          </div>
        ))}
      </div>
    );
  return (
    <dl className="facts casting-summary">
      {props.sheet.spellcasting.classes.map((c) => (
        <div key={c.classId} className="fact-row">
          <dt>
            {casterTitle(c)} ({ABILITY_LABELS[c.ability].short})
          </dt>
          <dd>
            {t.dc}{" "}
            <Explain
              label={`${t.dc} (${c.name.pt})`}
              total={c.saveDc.total}
              contributions={c.saveDc.contributions}
              absolute
            >
              {c.saveDc.total}
            </Explain>{" "}
            · {t.attack}{" "}
            <Explain
              label={`${t.attack} (${c.name.pt})`}
              total={c.attack.total}
              contributions={c.attack.contributions}
            >
              {signed(c.attack.total)}
            </Explain>
            <RollButton
              target={{ kind: "spell-attack", classId: c.classId }}
              label={t.rollAttack(c.name.pt)}
            />
            <br />
            <span className="note">
              {t.cantrips(c.cantrips.chosen, c.cantrips.max)} ·{" "}
              {c.mode === "known"
                ? t.known(c.spells.chosen, c.spells.max)
                : t.prepared(c.spells.chosen, c.spells.max)}{" "}
              · {t.maxCircle(c.maxSpellLevel)}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ConcentrationBanner(props: Props) {
  const conc = props.sheet.spellcasting.concentration;
  const themed = useSheetLayout() === "themed";
  if (!conc) return null;
  if (themed)
    return (
      <p className="tk-conc" role="status">
        <span>
          <strong>{t.concentration}:</strong> {t.concentratingOn(conc.name.pt, circleName(conc.slotLevel))}
        </span>
        <button
          type="button"
          className="plank thorn tk-plank-m"
          onClick={() =>
            void props.save(
              endConcentration(props.state),
              "concentration-ended",
              t.concentrationEnded(conc.name.pt),
              {
                spellId: conc.spellId,
              },
            )
          }
        >
          {t.endConcentration}
        </button>
      </p>
    );
  return (
    <p className="concentration-banner" role="status">
      <strong>{t.concentration}:</strong> {t.concentratingOn(conc.name.pt, circleName(conc.slotLevel))}{" "}
      <button
        type="button"
        className="btn"
        onClick={() =>
          void props.save(
            endConcentration(props.state),
            "concentration-ended",
            t.concentrationEnded(conc.name.pt),
            {
              spellId: conc.spellId,
            },
          )
        }
      >
        {t.endConcentration}
      </button>
    </p>
  );
}

/** Classe → desenho do espaço de magia (Cavaleiro Arcano e Trapaceiro Arcano usam o do Mago). */
const SLOT_SHAPE: Record<string, string> = {
  bard: "note",
  cleric: "sun",
  druid: "leaf",
  sorcerer: "flame",
  wizard: "crystal",
  paladin: "shield",
  ranger: "arrow",
  fighter: "crystal",
  rogue: "crystal",
};

/** Desenho dos espaços da Conjuração: o da única classe que os dá, ou neutro na multiclasse. */
export function sharedSlotShape(classIds: string[]): string {
  const casters = classIds.filter((id) => id !== "warlock");
  return casters.length === 1 ? (SLOT_SHAPE[casters[0]!] ?? "seed") : "seed";
}

/** Espaços de magia com gastar/devolver à mão (correções). Também aparece no modo de jogo. */
export function SpellSlotsPanel(props: Props & { compact?: boolean; children?: React.ReactNode }) {
  const { state, pack } = props;
  const sc = props.sheet.spellcasting;
  const { error, run } = useGuard();
  const titleId = useId();
  const themed = useSheetLayout() === "themed";
  // Desenho do espaço pela classe que deu a magia (guia de design §1.11); só os pacotes temáticos
  // o usam. Tabela combinada da multiclasse: desenho neutro. Pacto do Bruxo: olho.
  const shared = sharedSlotShape(sc.classes.filter((c) => !c.feat).map((c) => c.classId));
  const rows = [
    ...sc.slots.map((r) => ({ ...r, kind: "shared" as const, label: t.circle(r.level), shape: shared })),
    ...(sc.pact ? [{ ...sc.pact, kind: "pact" as const, label: t.pact(sc.pact.level), shape: "eye" }] : []),
  ];
  const change = (kind: "shared" | "pact", level: number, label: string, delta: 1 | -1) =>
    run(() => {
      const next = adjustSlot(state, pack, kind, level, delta);
      void props.save(
        next,
        delta > 0 ? "spell-slot-spent" : "spell-slot-restored",
        delta > 0 ? t.slotSpent(label) : t.slotRestored(label),
        {
          kind,
          level,
        },
      );
    });
  if (themed && !props.compact)
    return (
      <Panel as="section" shape="r1" className="tk-slots-panel" labelledBy={titleId} corners={["tr", "bl"]}>
        <SectionHead id={titleId}>{t.slots}</SectionHead>
        {sc.slotsFrom && <p className="soft tk-small">{t.slotsFrom(sc.slotsFrom.pt)}</p>}
        {rows.length === 0 ? (
          <p className="soft tk-small">{t.noSlots}</p>
        ) : (
          <SlotRows rows={rows} onToggle={(r, spend) => change(r.kind, r.level, r.label, spend ? 1 : -1)} />
        )}
        {sc.pact && <p className="soft tk-small">{t.pactNote}</p>}
        {error && (
          <p role="alert" className="tk-alert">
            {error}
          </p>
        )}
        {props.children}
      </Panel>
    );
  return (
    <section className="spell-slots" aria-labelledby={titleId}>
      <h3 id={titleId} className="mini-title">
        {t.slots}
      </h3>
      {!props.compact && sc.slotsFrom && <p className="note">{t.slotsFrom(sc.slotsFrom.pt)}</p>}
      {rows.length === 0 ? (
        <p className="note">{t.noSlots}</p>
      ) : (
        <ul className="slot-list">
          {rows.map((r) => (
            <li key={`${r.kind}-${r.level}`} className="slot-row">
              <span className="slot-label">{r.label}</span>
              <span className="pips" aria-hidden="true">
                {Array.from({ length: r.max }, (_, i) => (
                  <span key={i} className="pip" data-shape={r.shape} data-used={i >= r.available} />
                ))}
              </span>
              <span className="slot-count">{t.slotCount(r.available, r.max)}</span>
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.spendSlot(r.label)}
                disabled={r.available === 0}
                onClick={() => change(r.kind, r.level, r.label, 1)}
              >
                −
              </button>
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.restoreSlot(r.label)}
                disabled={r.spent === 0}
                onClick={() => change(r.kind, r.level, r.label, -1)}
              >
                +
              </button>
            </li>
          ))}
        </ul>
      )}
      {sc.pact && !props.compact && <p className="note">{t.pactNote}</p>}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </section>
  );
}

/** Recuperação Arcana (Mago) e Recuperação Natural (Círculo da Terra): mesma regra, botão próprio. */
function SlotRecovery(props: Props & { resourceId: string }) {
  const { state, pack, sheet } = props;
  const caster = sheet.spellcasting.classes.find((c) => c.classId === SLOT_RECOVERY[props.resourceId]);
  const res = sheet.resources.find((r) => r.id === props.resourceId);
  const budget = Math.ceil((caster?.classLevel ?? 0) / 2);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const { error, run } = useGuard();
  const titleId = useId();
  const themed = useSheetLayout() === "themed";
  if (!res || !caster) return null;
  const spent = sheet.spellcasting.slots.filter((r) => r.level <= 5 && r.spent > 0);
  const levels = Object.entries(counts).flatMap(([l, n]) => Array.from({ length: n }, () => Number(l)));
  return (
    <section className={themed ? "tk-recovery tk-sep" : "arcane-recovery"} aria-labelledby={titleId}>
      <h3 id={titleId} className={themed ? "tk-subhead" : "mini-title"}>
        {res.name.pt}
      </h3>
      <p className="note">{t.arcaneHelp(budget)}</p>
      {res.available === 0 ? (
        <p className="note">{t.arcaneUsed}</p>
      ) : (
        <div className="dice-row">
          {spent.map((r) => (
            <label key={r.level} className="field-inline">
              {t.arcaneCount(t.circle(r.level))}{" "}
              <input
                className={themed ? "tk-stone num tk-stone-s" : "input num"}
                type="number"
                min={0}
                max={r.spent}
                value={counts[r.level] ?? 0}
                onChange={(e) =>
                  setCounts({
                    ...counts,
                    [r.level]: Math.max(0, Math.min(r.spent, Number(e.target.value) || 0)),
                  })
                }
              />
            </label>
          ))}
          <button
            type="button"
            className={themed ? "plank tk-plank-m" : "btn"}
            disabled={!levels.length}
            onClick={() =>
              run(() => {
                const next = recoverSlots(state, pack, props.resourceId, levels);
                setCounts({});
                void props.save(next, "slot-recovery", t.arcaneDone(res.name.pt, levels.length), {
                  resource: props.resourceId,
                  levels,
                });
              })
            }
          >
            {t.arcaneDo}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </section>
  );
}

// ───────────────────────────── Minhas magias ─────────────────────────────

function MySpells(props: Props) {
  const { state, pack, sheet } = props;
  const titleId = useId();
  const [casting, setCasting] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [result, setResult] = useState<CastReport | null>(null);
  const { error, run } = useGuard();
  const always = sheet.spellcasting.alwaysPrepared;
  const alwaysOf = (e: Entry) => always.find((a) => a.classId === e.classId && a.spellId === e.spellId);
  // Magias sempre preparadas pela subclasse aparecem mesmo sem entrada na ficha (B-19).
  const synthetic: Entry[] = always
    .filter((a) => !state.spells.some((e) => e.classId === a.classId && e.spellId === a.spellId))
    .map((a) => ({ spellId: a.spellId, classId: a.classId, prepared: false, favorite: false, note: "" }));
  const rows = [...state.spells, ...synthetic]
    .map((entry) => ({
      entry,
      spell: pack.spells.find((s) => s.id === entry.spellId),
      caster: sheet.spellcasting.classes.find((c) => c.classId === entry.classId),
      by: alwaysOf(entry),
    }))
    .filter(
      (
        r,
      ): r is {
        entry: Entry;
        spell: Spell;
        caster: CastingClass | undefined;
        by: (typeof always)[number] | undefined;
      } => !!r.spell,
    )
    .sort((a, b) => a.spell.level - b.spell.level || a.spell.name.pt.localeCompare(b.spell.name.pt, "pt-BR"));
  const byLevel = new Map<number, typeof rows>();
  for (const r of rows) byLevel.set(r.spell.level, [...(byLevel.get(r.spell.level) ?? []), r]);
  const key = (e: Entry) => `${e.classId}:${e.spellId}`;

  const themed = useSheetLayout() === "themed";
  if (themed) {
    const slotOf = (level: number) => sheet.spellcasting.slots.find((r) => r.level === level);
    return (
      <Panel as="section" shape="r1" className="tk-my-spells" labelledBy={titleId} corners={["tl", "br"]}>
        <SectionHead id={titleId}>{t.mine}</SectionHead>
        {error && (
          <p role="alert" className="tk-alert">
            {error}
          </p>
        )}
        {result && <CastResult report={result} onClose={() => setResult(null)} />}
        {rows.length === 0 && <p className="soft tk-small">{t.mineEmpty}</p>}
        {[...byLevel.entries()].map(([level, list]) => {
          const slot = level > 0 ? slotOf(level) : undefined;
          return (
            <div key={level} className="tk-circle">
              <h3 className="tk-circle-head">
                <svg aria-hidden="true" width="10" height="13" viewBox="0 0 26 30">
                  <path d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z" fill="var(--tk-accent, #8fbf6a)" />
                </svg>
                <span>{t.level(level)}</span>
                {slot && <span className="soft">{t.slotCount(slot.available, slot.max)}</span>}
                <span className="ln" aria-hidden="true" />
              </h3>
              <ul className="tk-spell-rows">
                {list.map(({ entry, spell, caster, by }) => {
                  const name = spell.name.pt;
                  const k = key(entry);
                  const ready = caster ? isReady(caster, spell, entry, !!by) : false;
                  const marked = caster && spell.level > 0 ? markOf(caster, spell.id) : null;
                  const status = by
                    ? t.alwaysPrepared(by.source.pt)
                    : marked?.alwaysPrepared
                      ? t.alwaysPrepared(marked.source.pt)
                      : spell.level === 0 || caster?.mode === "known"
                        ? null
                        : entry.prepared
                          ? t.badges.prepared
                          : caster?.ritual === "book"
                            ? t.inBook
                            : t.notPrepared;
                  const canPrepare =
                    !by && !marked?.alwaysPrepared && spell.level > 0 && caster && caster.mode !== "known";
                  return (
                    <li key={k} className="tk-spell-row" data-ready={ready}>
                      <div className="tk-spell">
                        <SchoolSeal school={spell.school} />
                        <span className="tk-spell-text">
                          <strong>{name}</strong>
                          <span className="soft">
                            {SCHOOL_NAMES[state.edition][spell.school]} · {spell.castingTime.pt} ·{" "}
                            {spell.range}
                            {sheet.spellcasting.classes.length > 1 &&
                              ` · ${sheet.spellcasting.classes.find((c) => c.classId === entry.classId)?.name.pt ?? className(state.edition, entry.classId)}`}
                          </span>
                          <span className="tk-tags">
                            {spell.concentration && <span className="tk-tag">{t.badges.concentration}</span>}
                            {spell.ritual && <span className="tk-tag">{t.badges.ritual}</span>}
                            {status && (
                              <span className="tk-tag" data-kind={ready ? "ready" : "idle"}>
                                {status}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="tk-spell-acts">
                          <button
                            type="button"
                            className="plank sprout tk-cast"
                            aria-label={t.cast(name)}
                            aria-expanded={casting === k}
                            onClick={() => setCasting(casting === k ? null : k)}
                          >
                            {t.castShort}
                          </button>
                          {canPrepare && (
                            <button
                              type="button"
                              className="b tk-round"
                              aria-pressed={entry.prepared}
                              aria-label={entry.prepared ? t.unprepare(name) : t.prepare(name)}
                              title={entry.prepared ? t.unprepare(name) : t.prepare(name)}
                              onClick={() =>
                                run(
                                  () =>
                                    void props.save(
                                      setPrepared(state, pack, entry.classId, spell.id, !entry.prepared),
                                      entry.prepared ? "spell-unprepared" : "spell-prepared",
                                      entry.prepared ? t.unpreparedDone(name) : t.preparedDone(name),
                                      { spellId: spell.id, classId: entry.classId },
                                    ),
                                )
                              }
                            >
                              <svg aria-hidden="true" width="14" height="16" viewBox="0 0 26 30">
                                <path
                                  d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                                  fill={entry.prepared ? "var(--tk-accent, #8fbf6a)" : "none"}
                                  stroke="var(--tk-accent, #8fbf6a)"
                                  strokeWidth="2"
                                />
                              </svg>
                            </button>
                          )}
                          <button
                            type="button"
                            className="b tk-round"
                            aria-pressed={entry.favorite}
                            aria-label={entry.favorite ? t.unfavorite(name) : t.favorite(name)}
                            title={entry.favorite ? t.unfavorite(name) : t.favorite(name)}
                            onClick={() =>
                              void props.save(
                                setFavorite(state, entry.classId, spell.id, !entry.favorite, pack),
                                "spell-favorite",
                                t.favoriteDone(name, !entry.favorite),
                                { spellId: spell.id, favorite: !entry.favorite },
                              )
                            }
                          >
                            <span aria-hidden="true" data-on={entry.favorite}>
                              {entry.favorite ? "★" : "☆"}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="b tk-round"
                            aria-expanded={open === k}
                            aria-label={t.details(name)}
                            title={t.details(name)}
                            onClick={() => setOpen(open === k ? null : k)}
                          >
                            <span aria-hidden="true">i</span>
                          </button>
                          {!by && (
                            <button
                              type="button"
                              className="b tk-round tk-round-bad"
                              aria-label={t.remove(name)}
                              title={t.remove(name)}
                              onClick={() =>
                                void props.save(
                                  forgetSpell(state, entry.classId, spell.id),
                                  "spell-removed",
                                  t.removed(name),
                                  {
                                    spellId: spell.id,
                                    classId: entry.classId,
                                  },
                                )
                              }
                            >
                              <span aria-hidden="true">✕</span>
                            </button>
                          )}
                        </span>
                      </div>
                      {casting === k && caster && (
                        <CastForm
                          {...props}
                          entry={entry}
                          spell={spell}
                          caster={caster}
                          onCancel={() => setCasting(null)}
                          onCast={(report, next, how) => {
                            setCasting(null);
                            setResult(report);
                            const ended = report.endedConcentration
                              ? t.endedBy(report.endedConcentration.pt)
                              : "";
                            void props.save(next, "spell-cast", t.cast_done(name, how) + ended, {
                              spellId: spell.id,
                              classId: entry.classId,
                              slotLevel: report.slotLevel,
                              slot: report.slot,
                              ritual: report.ritual,
                            });
                          }}
                          run={run}
                        />
                      )}
                      {open === k && (
                        <SpellDetails spell={spell} edition={state.edition} entry={entry} {...props} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </Panel>
    );
  }

  return (
    <section className="my-spells" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-title">
        {t.mine}
      </h2>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {result && <CastResult report={result} onClose={() => setResult(null)} />}
      {rows.length === 0 && <p className="note">{t.mineEmpty}</p>}
      {[...byLevel.entries()].map(([level, list]) => (
        <div key={level} className="spell-group">
          <h3 className="mini-title">{t.level(level)}</h3>
          <ul className="spell-list">
            {list.map(({ entry, spell, caster, by }) => {
              const name = spell.name.pt;
              const ready = caster ? isReady(caster, spell, entry, !!by) : false;
              const marked = caster && spell.level > 0 ? markOf(caster, spell.id) : null;
              const status = by
                ? t.alwaysPrepared(by.source.pt)
                : marked?.alwaysPrepared
                  ? t.alwaysPrepared(marked.source.pt)
                  : spell.level === 0 || caster?.mode === "known"
                    ? t.alwaysReady
                    : entry.prepared
                      ? t.badges.prepared
                      : caster?.ritual === "book"
                        ? t.inBook
                        : t.notPrepared;
              return (
                <li key={key(entry)} className="spell" data-ready={ready}>
                  <div className="spell-head">
                    <strong>{name}</strong>
                    <span className="note">
                      {" "}
                      {SCHOOL_NAMES[state.edition][spell.school]} · {spell.castingTime.pt} · {spell.range}
                      {sheet.spellcasting.classes.length > 1 &&
                        ` · ${sheet.spellcasting.classes.find((c) => c.classId === entry.classId)?.name.pt ?? className(state.edition, entry.classId)}`}
                    </span>{" "}
                    <SpellBadges spell={spell} />
                    <span className="badge" data-kind={ready ? "ready" : "idle"}>
                      {status}
                    </span>
                    {entry.favorite && <span className="badge">★ {t.badges.favorite}</span>}
                  </div>
                  <div className="spell-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-small"
                      aria-label={t.cast(name)}
                      onClick={() => setCasting(casting === key(entry) ? null : key(entry))}
                    >
                      {t.castShort}
                    </button>
                    {!by &&
                      !marked?.alwaysPrepared &&
                      spell.level > 0 &&
                      caster &&
                      caster.mode !== "known" && (
                        <button
                          type="button"
                          className="btn btn-small"
                          aria-label={entry.prepared ? t.unprepare(name) : t.prepare(name)}
                          onClick={() =>
                            run(
                              () =>
                                void props.save(
                                  setPrepared(state, pack, entry.classId, spell.id, !entry.prepared),
                                  entry.prepared ? "spell-unprepared" : "spell-prepared",
                                  entry.prepared ? t.unpreparedDone(name) : t.preparedDone(name),
                                  { spellId: spell.id, classId: entry.classId },
                                ),
                            )
                          }
                        >
                          {entry.prepared ? t.unprepareShort : t.prepareShort}
                        </button>
                      )}
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-pressed={entry.favorite}
                      aria-label={entry.favorite ? t.unfavorite(name) : t.favorite(name)}
                      onClick={() =>
                        void props.save(
                          setFavorite(state, entry.classId, spell.id, !entry.favorite, pack),
                          "spell-favorite",
                          t.favoriteDone(name, !entry.favorite),
                          { spellId: spell.id, favorite: !entry.favorite },
                        )
                      }
                    >
                      {entry.favorite ? "★" : "☆"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-expanded={open === key(entry)}
                      aria-label={t.details(name)}
                      onClick={() => setOpen(open === key(entry) ? null : key(entry))}
                    >
                      ⓘ
                    </button>
                    {!by && (
                      <button
                        type="button"
                        className="btn btn-quiet btn-small"
                        aria-label={t.remove(name)}
                        onClick={() =>
                          void props.save(
                            forgetSpell(state, entry.classId, spell.id),
                            "spell-removed",
                            t.removed(name),
                            {
                              spellId: spell.id,
                              classId: entry.classId,
                            },
                          )
                        }
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  {casting === key(entry) && caster && (
                    <CastForm
                      {...props}
                      entry={entry}
                      spell={spell}
                      caster={caster}
                      onCancel={() => setCasting(null)}
                      onCast={(report, next, how) => {
                        setCasting(null);
                        setResult(report);
                        const ended = report.endedConcentration
                          ? t.endedBy(report.endedConcentration.pt)
                          : "";
                        void props.save(next, "spell-cast", t.cast_done(name, how) + ended, {
                          spellId: spell.id,
                          classId: entry.classId,
                          slotLevel: report.slotLevel,
                          slot: report.slot,
                          ritual: report.ritual,
                        });
                      }}
                      run={run}
                    />
                  )}
                  {open === key(entry) && (
                    <SpellDetails spell={spell} edition={state.edition} entry={entry} {...props} />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function SpellBadges({ spell }: { spell: Spell }) {
  return (
    <>
      {spell.id.startsWith("livro-") && (
        <span className="badge origin" data-origin="book" title={t.fromBook.title}>
          {t.fromBook.badge}
        </span>
      )}
      {spell.concentration && (
        <span className="badge" title={t.badges.concentration}>
          C · {t.badges.concentration}
        </span>
      )}
      {spell.ritual && (
        <span className="badge" title={t.badges.ritual}>
          R · {t.badges.ritual}
        </span>
      )}
    </>
  );
}

function CastForm(
  props: Props & {
    entry: Entry;
    spell: Spell;
    caster: CastingClass;
    onCancel: () => void;
    onCast: (report: CastReport, next: CharacterState, how: string) => void;
    run: (fn: () => void) => void;
  },
) {
  const { state, pack, sheet, spell, caster } = props;
  const sc = sheet.spellcasting;
  const feat = spell.level > 0 ? caster.feat : null;
  // Talento (B-21): sem espaço uma vez por descanso longo; com espaço só em 2024 (e se tiver espaços).
  const featSlots = !!feat?.slotCasting && (sc.slots.length > 0 || sc.pact !== null);
  // Mago: Maestria de Magias (à vontade) e Assinatura Mágica (uma vez por descanso), sem espaço.
  const marked = spell.level > 0 && !feat ? markOf(caster, spell.id) : null;
  const markRes = marked?.slot.resource ? sheet.resources.find((r) => r.id === marked.slot.resource) : null;
  const markUsed = !!markRes && markRes.available === 0;
  const [useFree, setUseFree] = useState(
    (!!feat && (!feat.freeUsed || !featSlots)) || (!!marked && !markUsed),
  );
  const isPact = feat ? sc.slots.length === 0 && sc.pact !== null : caster.slotKind === "pact";
  const arcanum = isArcanum(caster.classId, spell.level);
  const options =
    spell.level === 0 || isPact || (feat && (useFree || !featSlots)) || (marked && useFree)
      ? []
      : sc.slots.filter((r) => r.level >= spell.level);
  // Sobrecarga (Mago Evocador): magia de dano com espaço, até o círculo limite.
  const oc = sheet.resources.find((r) => r.id === "overchannel");
  const [overchannel, setOverchannel] = useState(false);
  const firstFree = options.find((r) => r.available > 0)?.level ?? options[0]?.level ?? spell.level;
  const [slotLevel, setSlotLevel] = useState(firstFree);
  const [ritual, setRitual] = useState(false);
  const howName = useId();
  const canRitual = spell.ritual && caster.ritual !== null;
  const conc = sc.concentration;
  const selectId = useId();
  return (
    <div className="cast-form" role="group" aria-label={t.cast(spell.name.pt)}>
      {feat && !ritual && (
        <fieldset className="cast-how">
          <legend>{t.castHow}</legend>
          <label className="choice-option">
            <input
              type="radio"
              name={howName}
              checked={useFree}
              disabled={feat.freeUsed}
              onChange={() => setUseFree(true)}
            />
            <span>{feat.freeUsed ? t.castFreeUsed : t.castFree}</span>
          </label>
          {featSlots && (
            <label className="choice-option">
              <input
                type="radio"
                name={howName}
                checked={!useFree}
                onChange={() => {
                  setUseFree(false);
                  setSlotLevel(
                    sc.slots.filter((r) => r.level >= spell.level).find((r) => r.available > 0)?.level ??
                      spell.level,
                  );
                }}
              />
              <span>{t.castSlot}</span>
            </label>
          )}
        </fieldset>
      )}
      {marked && !ritual && (
        <fieldset className="cast-how">
          <legend>{t.castHow}</legend>
          <label className="choice-option">
            <input
              type="radio"
              name={howName}
              checked={useFree}
              disabled={markUsed}
              onChange={() => {
                setUseFree(true);
                setOverchannel(false);
              }}
            />
            <span>
              {markUsed ? t.marks.castFreeUsed(marked.source.pt) : t.marks.castFree(marked.source.pt)}
            </span>
          </label>
          <label className="choice-option">
            <input
              type="radio"
              name={howName}
              checked={!useFree}
              onChange={() => {
                setUseFree(false);
                setSlotLevel(
                  sc.slots.filter((r) => r.level >= spell.level).find((r) => r.available > 0)?.level ??
                    spell.level,
                );
              }}
            />
            <span>{t.castSlot}</span>
          </label>
        </fieldset>
      )}
      {options.length > 0 && !ritual && (
        <label htmlFor={selectId}>
          {t.castWith}{" "}
          <select
            id={selectId}
            className="input"
            value={slotLevel}
            onChange={(e) => setSlotLevel(Number(e.target.value))}
          >
            {options.map((r) => (
              <option key={r.level} value={r.level} disabled={r.available === 0}>
                {t.circle(r.level)} ({t.slotCount(r.available, r.max)})
              </option>
            ))}
          </select>
        </label>
      )}
      {arcanum && <span className="note">{t.arcanumNote}</span>}
      {isPact && spell.level > 0 && !arcanum && !ritual && sc.pact && !(feat && useFree) && (
        <span className="note">
          {t.pact(sc.pact.level)}: {t.slotCount(sc.pact.available, sc.pact.max)}
        </span>
      )}
      {canRitual && (
        <label className="choice-option">
          <input type="checkbox" checked={ritual} onChange={(e) => setRitual(e.target.checked)} />
          <span>{t.castAsRitual}</span>
        </label>
      )}
      {oc && spell.damage && spell.level > 0 && options.length > 0 && !ritual && (
        <div>
          <label className="choice-option">
            <input
              type="checkbox"
              checked={overchannel}
              disabled={slotLevel > 5}
              onChange={(e) => setOverchannel(e.target.checked)}
            />
            <span>{t.overchannel.label}</span>
          </label>
          <p className="note">
            {slotLevel > 5
              ? t.overchannel.onlySlot(5)
              : oc.used === 0
                ? t.overchannel.free
                : t.overchannel.cost(`${(1 + oc.used) * slotLevel}d12`)}
          </p>
        </div>
      )}
      {spell.concentration && conc && <p className="alert-inline">{t.willEnd(conc.name.pt)}</p>}
      <button
        type="button"
        className="btn btn-primary"
        onClick={() =>
          props.run(() => {
            const { next, report } = castSpell(state, pack, {
              classId: caster.classId,
              spellId: spell.id,
              ...(options.length ? { slotLevel } : {}),
              ...(feat && !ritual ? { free: useFree, ...(isPact ? { slot: "pact" as const } : {}) } : {}),
              ...(marked && !ritual ? { free: useFree } : {}),
              ...(overchannel && !useFree && !ritual && slotLevel <= 5 ? { overchannel: true } : {}),
              ritual,
            });
            const how = report.ritual
              ? t.howRitual
              : feat && report.free
                ? t.howFree
                : marked && report.free
                  ? t.marks.how(marked.source.pt)
                  : arcanum
                    ? t.arcanumNote
                    : report.slot === "pact"
                      ? t.howPact(t.circle(report.slotLevel))
                      : report.slot === "shared"
                        ? t.howSlot(t.circle(report.slotLevel))
                        : "";
            props.onCast(report, next, how);
          })
        }
      >
        {t.confirmCast}
      </button>
      <button type="button" className="btn btn-quiet" onClick={props.onCancel}>
        {t.cancel}
      </button>
    </div>
  );
}

/** Depois de conjurar: CD da resistência, rolagem de ataque e de dano/cura no círculo usado. */
function CastResult({ report, onClose }: { report: CastReport; onClose: () => void }) {
  const { rng } = useServices();
  const record = useRollRecorder();
  const { spell, effect } = report;
  const expr = (dice: string, mod: number) => (mod ? `${dice}${mod > 0 ? "+" : ""}${mod}` : dice);
  return (
    <div className="cast-result" role="status">
      <strong>
        {t.result}: {spell.name.pt}
      </strong>
      {spell.save && <p>{t.resultSave(report.saveDc, ABILITY_LABELS[spell.save].long)}</p>}
      <div className="dice-row">
        {spell.attack && (
          <RollButtonText
            target={{ kind: "spell-attack", classId: report.classId }}
            label={t.rollSpellAttack}
          />
        )}
        {effect.damage && (
          <button
            type="button"
            className="btn"
            onClick={() =>
              record?.(
                rollFree(expr(effect.damage!.dice, effect.damage!.modifier), rng, {
                  pt: t.damageLabel(spell.name.pt, effect.damage!.typeName),
                  en: `Damage: ${spell.name.en}`,
                }),
              )
            }
          >
            {t.rollDamage(expr(effect.damage.dice, effect.damage.modifier), effect.damage.typeName)}
          </button>
        )}
        {effect.extraDamage.map((x) => (
          <button
            key={x.type}
            type="button"
            className="btn"
            onClick={() =>
              record?.(
                rollFree(x.dice, rng, {
                  pt: t.damageLabel(spell.name.pt, x.typeName),
                  en: `Damage: ${spell.name.en}`,
                }),
              )
            }
          >
            {t.rollDamage(x.dice, x.typeName)}
          </button>
        ))}
        {effect.heal && (
          <button
            type="button"
            className="btn"
            onClick={() =>
              record?.(
                rollFree(effect.heal!.expression ?? expr(effect.heal!.dice, effect.heal!.modifier), rng, {
                  pt: t.healLabel(spell.name.pt),
                  en: `Healing: ${spell.name.en}`,
                }),
              )
            }
          >
            {t.rollHeal(effect.heal.expression ?? expr(effect.heal.dice, effect.heal.modifier))}
          </button>
        )}
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          ✕
        </button>
      </div>
      {[...(effect.heal?.notes ?? []), ...(effect.damage?.notes ?? [])].length > 0 && (
        <p className="note">{[...(effect.heal?.notes ?? []), ...(effect.damage?.notes ?? [])].join(" · ")}</p>
      )}
      {report.selfHeal && (
        <p className="note">{t.selfHeal(report.selfHeal.source.pt, report.selfHeal.amount)}</p>
      )}
      {report.selfDamage && (
        <p className="alert-inline">
          {t.overchannel.self(report.selfDamage.expression)}{" "}
          <button
            type="button"
            className="btn btn-small"
            onClick={() =>
              record?.(
                rollFree(report.selfDamage!.expression, rng, {
                  pt: t.overchannel.selfLabel,
                  en: "Overchannel (self damage)",
                }),
              )
            }
          >
            {t.overchannel.rollSelf(report.selfDamage.expression)}
          </button>
        </p>
      )}
    </div>
  );
}

/** Botão com texto que rola um teste da ficha pela bandeja de dados (mesmo motor do 🎲). */
function RollButtonText(props: { target: { kind: "spell-attack"; classId: string }; label: string }) {
  return (
    <span className="roll-text">
      {props.label} <RollButton target={props.target} label={props.label} />
    </span>
  );
}

/**
 * Magia lida do livro do jogador (M33): de onde veio, a situação (não revisada / conferida) e o
 * botão para marcar como conferida depois de comparar com o livro.
 */
function FromBookNote(props: { edition: "2014" | "2024"; spell: Spell }) {
  const { storage, content } = useServices();
  const item = content.fromBooks.get(bookKeyOf(props.edition, "spell", props.spell.id));
  const [error, setError] = useState<string | null>(null);
  if (!item) return null;
  const where = t.fromBook.where(item.bookTitle, item.label ?? String(item.page));
  const mark = (status: "extracted" | "reviewed") =>
    storage
      .setBookContentStatus(item.bookId, "spell", item.entityId, status)
      .then(() => content.reload())
      .catch((e: unknown) => setError(String(e)));
  return (
    <div className="from-book" data-status={item.status}>
      <p className={item.status === "extracted" ? "note tag-warning" : "note"}>
        {item.status === "extracted" ? t.fromBook.unreviewed(where) : t.fromBook.reviewed(where)}
      </p>
      {item.status === "extracted" ? (
        <button
          type="button"
          className="btn btn-small"
          aria-label={t.fromBook.markLabel(props.spell.name.pt)}
          onClick={() => void mark("reviewed")}
        >
          {t.fromBook.mark}
        </button>
      ) : (
        <button type="button" className="btn btn-small btn-quiet" onClick={() => void mark("extracted")}>
          {t.fromBook.unmark}
        </button>
      )}
      {error && <p className="alert">{error}</p>}
    </div>
  );
}

function SpellDetails(props: Props & { spell: Spell; edition: "2014" | "2024"; entry?: Entry }) {
  const { spell, edition, entry } = props;
  const [srd, setSrd] = useState(false);
  const [note, setNote] = useState(entry?.note ?? "");
  const noteId = useId();
  const comps = [
    spell.components.verbal && "V",
    spell.components.somatic && "S",
    spell.components.material !== null && `M (${spell.components.material})`,
  ]
    .filter(Boolean)
    .join(", ");
  const dmg = spell.damage && (spell.damage.bySlot ?? spell.damage.byCharacterLevel);
  return (
    <div className="spell-details">
      <FromBookNote edition={edition} spell={spell} />
      <dl className="facts">
        <Fact label={t.facts.level}>{circleName(spell.level)}</Fact>
        <Fact label={t.facts.school}>{SCHOOL_NAMES[edition][spell.school]}</Fact>
        <Fact label={t.facts.time}>
          {spell.castingTime.pt}
          {spell.ritual ? ` (${t.badges.ritual})` : ""}
        </Fact>
        <Fact label={t.facts.range}>{spell.range}</Fact>
        <Fact label={t.facts.components}>{comps || "—"}</Fact>
        <Fact label={t.facts.duration}>{spell.duration}</Fact>
        {spell.save && <Fact label={t.facts.save}>{ABILITY_LABELS[spell.save].long}</Fact>}
        {spell.attack && <Fact label={t.facts.attack}>{t.attackKinds[spell.attack]}</Fact>}
        {spell.damage && dmg && (
          <Fact label={t.facts.damage}>
            {Object.entries(dmg)
              .map(([lv, d]) => `${spell.level === 0 ? `nív. ${lv}` : t.circle(Number(lv))}: ${d}`)
              .join(" · ")}
          </Fact>
        )}
        {spell.heal && (
          <Fact label={t.facts.heal}>
            {Object.entries(spell.heal.bySlot)
              .map(([lv, d]) => `${t.circle(Number(lv))}: ${d}${spell.heal!.addModifier ? " + mod." : ""}`)
              .join(" · ")}
          </Fact>
        )}
        <Fact label={t.facts.classes}>{spell.classes.map((c) => className(edition, c)).join(", ")}</Fact>
      </dl>
      {spell.description.en && (
        <button type="button" className="btn btn-small" aria-expanded={srd} onClick={() => setSrd(!srd)}>
          {srd ? t.hideSrd : t.showSrd}
        </button>
      )}
      {srd && (
        <div className="srd-text" lang="en">
          {spell.description.en.split(/\n+/).map((p, i) => (
            <p key={i}>{p.trim()}</p>
          ))}
          {spell.description.higherLevels && (
            <p>
              <em lang="pt-BR">{t.higherLevels}:</em> {spell.description.higherLevels}
            </p>
          )}
          <p className="note" lang="pt-BR">
            {t.srdNote}
          </p>
        </div>
      )}
      <BookText
        edition={edition}
        kind="spell"
        entityKey={spell.id}
        name={spell.name.pt}
        divergences={(text) => spellDivergences(spell, text)}
      />
      {entry && (
        <div className="field">
          <label htmlFor={noteId}>{t.note}</label>
          <textarea
            id={noteId}
            className="input textarea"
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-small"
            disabled={note === entry.note}
            onClick={() =>
              void props.save(
                setSpellNote(props.state, entry.classId, spell.id, note, props.pack),
                "spell-note",
                t.noteSaved(spell.name.pt),
                {
                  spellId: spell.id,
                },
              )
            }
          >
            {t.saveNote}
          </button>
        </div>
      )}
    </div>
  );
}

function Fact(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="fact-row">
      <dt>{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  );
}

// ───────────────────────────── Catálogo ─────────────────────────────

const LIMIT = 60;
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function SpellCatalog(props: Props) {
  const { state, pack, sheet } = props;
  const casters = sheet.spellcasting.classes;
  const [classId, setClassId] = useState(casters[0]!.classId);
  const caster = casters.find((c) => c.classId === classId) ?? casters[0]!;
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [school, setSchool] = useState<string>("all");
  const [onlyClass, setOnlyClass] = useState(true);
  const [onlyConc, setOnlyConc] = useState(false);
  const [onlyRitual, setOnlyRitual] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const { error, run } = useGuard();
  const ids = { title: useId(), search: useId(), level: useId(), school: useId(), cls: useId() };

  const matches = useMemo(() => {
    const q = fold(query.trim());
    return pack.spells
      .filter(
        (s) =>
          (!q || fold(s.name.pt).includes(q) || fold(s.name.en).includes(q)) &&
          (level === "all" || s.level === Number(level)) &&
          (school === "all" || s.school === school) &&
          (!onlyClass ||
            s.classes.includes(caster.spellList) ||
            caster.extraLists.some((l) => s.classes.includes(l)) ||
            caster.expanded.includes(s.id)) &&
          (!onlyConc || s.concentration) &&
          (!onlyRitual || s.ritual),
      )
      .sort((a, b) => a.level - b.level || a.name.pt.localeCompare(b.name.pt, "pt-BR"));
  }, [pack, query, level, school, onlyClass, onlyConc, onlyRitual, caster]);
  const shown = matches.slice(0, LIMIT);
  const book = caster.ritual === "book";

  const learn = (spell: Spell) =>
    run(() => {
      const toBook = book && spell.level > 0;
      const name = spell.name.pt;
      void props.save(
        learnSpell(state, pack, caster.classId, spell.id, !toBook),
        "spell-added",
        toBook ? t.addedToBook(name) : t.added(name),
        { spellId: spell.id, classId: caster.classId },
      );
    });
  if (useSheetLayout() === "themed")
    return (
      <Panel as="section" shape="r2" className="tk-catalog" labelledBy={ids.title} corners={["tr", "bl"]}>
        <SectionHead id={ids.title}>{t.catalog}</SectionHead>
        <div className="tk-filters">
          {casters.length > 1 && (
            <label htmlFor={ids.cls} className="tk-field">
              <span>{t.addFor}</span>
              <select
                id={ids.cls}
                className="tk-input"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                {casters.map((c) => (
                  <option key={c.classId} value={c.classId}>
                    {c.name.pt}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label htmlFor={ids.search} className="tk-field tk-field-grow">
            <span>{t.search}</span>
            <input
              id={ids.search}
              className="tk-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label htmlFor={ids.level} className="tk-field">
            <span>{t.filterLevel}</span>
            <select
              id={ids.level}
              className="tk-input"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="all">{t.filterAll}</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>
                  {t.level(n)}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={ids.school} className="tk-field">
            <span>{t.filterSchool}</span>
            <select
              id={ids.school}
              className="tk-input"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
            >
              <option value="all">{t.filterAllSchools}</option>
              {Object.entries(SCHOOL_NAMES[state.edition]).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <span className="tk-checks">
            <label className="chip tk-check">
              <input type="checkbox" checked={onlyClass} onChange={(e) => setOnlyClass(e.target.checked)} />
              <span>{t.onlyClass(caster.name.pt)}</span>
            </label>
            <label className="chip tk-check">
              <input type="checkbox" checked={onlyConc} onChange={(e) => setOnlyConc(e.target.checked)} />
              <span>{t.onlyConcentration}</span>
            </label>
            <label className="chip tk-check">
              <input type="checkbox" checked={onlyRitual} onChange={(e) => setOnlyRitual(e.target.checked)} />
              <span>{t.onlyRitual}</span>
            </label>
          </span>
        </div>
        <p className="soft tk-small" aria-live="polite">
          {t.results(shown.length, matches.length)}
        </p>
        {error && (
          <p role="alert" className="tk-alert">
            {error}
          </p>
        )}
        <ul className="tk-spell-rows tk-catalog-list">
          {shown.map((spell) => {
            const has = state.spells.some((x) => x.classId === caster.classId && x.spellId === spell.id);
            const alwaysBy = sheet.spellcasting.alwaysPrepared.find(
              (a) => a.classId === caster.classId && a.spellId === spell.id,
            );
            const name = spell.name.pt;
            const toBook = book && spell.level > 0;
            return (
              <li key={spell.id} className="tk-spell-row">
                <div className="tk-spell">
                  <SchoolSeal school={spell.school} size={34} />
                  <span className="tk-spell-text">
                    <strong>
                      {name}{" "}
                      <span className="soft tk-en" lang="en">
                        {spell.name.en}
                      </span>
                    </strong>
                    <span className="soft">
                      {t.level(spell.level)} · {SCHOOL_NAMES[state.edition][spell.school]} ·{" "}
                      {spell.castingTime.pt}
                    </span>
                    <span className="tk-tags">
                      {spell.concentration && <span className="tk-tag">{t.badges.concentration}</span>}
                      {spell.ritual && <span className="tk-tag">{t.badges.ritual}</span>}
                      {caster.expanded.includes(spell.id) && !spell.classes.includes(caster.spellList) && (
                        <span className="tk-tag">{t.expanded}</span>
                      )}
                    </span>
                  </span>
                  <span className="tk-spell-acts">
                    {alwaysBy ? (
                      <span className="tk-tag" data-kind="ready">
                        {t.alwaysPrepared(alwaysBy.source.pt)}
                      </span>
                    ) : has ? (
                      <span className="tk-tag" data-kind="ready">
                        {t.inListShort}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="plank tk-cast"
                        aria-label={toBook ? t.addToBook(name) : t.add(name)}
                        onClick={() => learn(spell)}
                      >
                        {toBook ? t.bookShort : t.learnShort}
                      </button>
                    )}
                    <button
                      type="button"
                      className="b tk-round"
                      aria-expanded={open === spell.id}
                      aria-label={t.details(name)}
                      title={t.details(name)}
                      onClick={() => setOpen(open === spell.id ? null : spell.id)}
                    >
                      <span aria-hidden="true">i</span>
                    </button>
                  </span>
                </div>
                {open === spell.id && <SpellDetails spell={spell} edition={state.edition} {...props} />}
              </li>
            );
          })}
        </ul>
      </Panel>
    );

  return (
    <section className="spell-catalog" aria-labelledby={ids.title}>
      <h2 id={ids.title} className="section-title">
        {t.catalog}
      </h2>
      <div className="catalog-filters">
        {casters.length > 1 && (
          <label htmlFor={ids.cls}>
            {t.addFor}{" "}
            <select
              id={ids.cls}
              className="input"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              {casters.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.name.pt}
                </option>
              ))}
            </select>
          </label>
        )}
        <label htmlFor={ids.search} className="visually-hidden">
          {t.search}
        </label>
        <input
          id={ids.search}
          className="input"
          type="search"
          placeholder={t.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label htmlFor={ids.level}>
          {t.filterLevel}{" "}
          <select id={ids.level} className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">{t.filterAll}</option>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <option key={n} value={n}>
                {t.level(n)}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.school}>
          {t.filterSchool}{" "}
          <select
            id={ids.school}
            className="input"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
          >
            <option value="all">{t.filterAllSchools}</option>
            {Object.entries(SCHOOL_NAMES[state.edition]).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="choice-option">
          <input type="checkbox" checked={onlyClass} onChange={(e) => setOnlyClass(e.target.checked)} />
          <span>{t.onlyClass(caster.name.pt)}</span>
        </label>
        <label className="choice-option">
          <input type="checkbox" checked={onlyConc} onChange={(e) => setOnlyConc(e.target.checked)} />
          <span>{t.onlyConcentration}</span>
        </label>
        <label className="choice-option">
          <input type="checkbox" checked={onlyRitual} onChange={(e) => setOnlyRitual(e.target.checked)} />
          <span>{t.onlyRitual}</span>
        </label>
      </div>
      <p className="note" aria-live="polite">
        {t.results(shown.length, matches.length)}
      </p>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <ul className="spell-list catalog-list">
        {shown.map((spell) => {
          const has = state.spells.some((s) => s.classId === caster.classId && s.spellId === spell.id);
          const alwaysBy = sheet.spellcasting.alwaysPrepared.find(
            (a) => a.classId === caster.classId && a.spellId === spell.id,
          );
          const name = spell.name.pt;
          return (
            <li key={spell.id} className="spell">
              <div className="spell-head">
                <strong>{name}</strong>
                <span className="note" lang="en">
                  {" "}
                  ({spell.name.en})
                </span>
                <span className="note">
                  {" "}
                  {t.level(spell.level)} · {SCHOOL_NAMES[state.edition][spell.school]} ·{" "}
                  {spell.castingTime.pt}
                </span>{" "}
                <SpellBadges spell={spell} />
                {caster.expanded.includes(spell.id) && !spell.classes.includes(caster.spellList) && (
                  <span className="badge">{t.expanded}</span>
                )}
              </div>
              <div className="spell-actions">
                {alwaysBy ? (
                  <span className="badge">{t.alwaysPrepared(alwaysBy.source.pt)}</span>
                ) : has ? (
                  <span className="badge">{t.inList}</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={book && spell.level > 0 ? t.addToBook(name) : t.add(name)}
                    onClick={() =>
                      run(() => {
                        const toBook = book && spell.level > 0;
                        void props.save(
                          learnSpell(state, pack, caster.classId, spell.id, !toBook),
                          "spell-added",
                          toBook ? t.addedToBook(name) : t.added(name),
                          { spellId: spell.id, classId: caster.classId },
                        );
                      })
                    }
                  >
                    {book && spell.level > 0 ? t.addToBook(name) : t.add(name)}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-small"
                  aria-expanded={open === spell.id}
                  aria-label={t.details(name)}
                  onClick={() => setOpen(open === spell.id ? null : spell.id)}
                >
                  ⓘ
                </button>
              </div>
              {open === spell.id && <SpellDetails spell={spell} edition={state.edition} {...props} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ───────────────────────────── Modo de jogo ─────────────────────────────

/** Favoritas no modo de jogo: conjurar direto, com os mesmos controles da aba Magias. */
export function FavoriteSpells(props: Props) {
  const { state, pack, sheet } = props;
  const titleId = useId();
  const [casting, setCasting] = useState<string | null>(null);
  const [result, setResult] = useState<CastReport | null>(null);
  const { error, run } = useGuard();
  if (!sheet.spellcasting.classes.length) return null;
  const favs = state.spells
    .filter((e) => e.favorite)
    .map((entry) => ({
      entry,
      spell: pack.spells.find((s) => s.id === entry.spellId)!,
      caster: sheet.spellcasting.classes.find((c) => c.classId === entry.classId),
    }))
    .filter((r) => r.spell && r.caster);
  return (
    <section className="favorite-spells" aria-labelledby={titleId}>
      <h2 id={titleId} className="section-title">
        {t.favorites}
      </h2>
      <ConcentrationBanner {...props} />
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {result && <CastResult report={result} onClose={() => setResult(null)} />}
      {favs.length === 0 ? (
        <p className="note">{t.favoritesEmpty}</p>
      ) : (
        <ul className="spell-list">
          {favs.map(({ entry, spell, caster }) => {
            const k = `${entry.classId}:${entry.spellId}`;
            return (
              <li key={k} className="spell">
                <div className="spell-head">
                  <strong>{spell.name.pt}</strong>
                  <span className="note">
                    {" "}
                    {t.level(spell.level)} · {spell.castingTime.pt} · {spell.range}
                  </span>{" "}
                  <SpellBadges spell={spell} />
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    aria-label={t.cast(spell.name.pt)}
                    onClick={() => setCasting(casting === k ? null : k)}
                  >
                    {t.castShort}
                  </button>
                </div>
                {casting === k && caster && (
                  <CastForm
                    {...props}
                    entry={entry}
                    spell={spell}
                    caster={caster}
                    run={run}
                    onCancel={() => setCasting(null)}
                    onCast={(report, next, how) => {
                      setCasting(null);
                      setResult(report);
                      const ended = report.endedConcentration ? t.endedBy(report.endedConcentration.pt) : "";
                      void props.save(next, "spell-cast", t.cast_done(spell.name.pt, how) + ended, {
                        spellId: spell.id,
                        classId: entry.classId,
                        slotLevel: report.slotLevel,
                        slot: report.slot,
                        ritual: report.ritual,
                      });
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * Magias favoritas na ficha temática: ícone da escola, nome, uma linha de informação e a tábua
 * "Conjurar" (abre o mesmo formulário de conjuração da ficha em blocos).
 */
export function ThemedSpellList(props: Props) {
  const { state, pack, sheet } = props;
  const [casting, setCasting] = useState<string | null>(null);
  const [result, setResult] = useState<CastReport | null>(null);
  const { error, run } = useGuard();
  const favs = state.spells
    .filter((e) => e.favorite)
    .map((entry) => ({
      entry,
      spell: pack.spells.find((s) => s.id === entry.spellId)!,
      caster: sheet.spellcasting.classes.find((c) => c.classId === entry.classId),
    }))
    .filter((r) => r.spell && r.caster);
  return (
    <div className="tk-spells">
      <h3 className="visually-hidden">{t.favorites}</h3>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {result && <CastResult report={result} onClose={() => setResult(null)} />}
      {favs.length === 0 ? (
        <p className="soft">{t.favoritesEmpty}</p>
      ) : (
        <ul className="tk-spell-list">
          {favs.map(({ entry, spell, caster }) => {
            const k = `${entry.classId}:${entry.spellId}`;
            return (
              <li key={k}>
                <div className="tk-spell">
                  <SchoolSeal school={spell.school} />
                  <span className="tk-spell-text">
                    <strong>{spell.name.pt}</strong>
                    <span className="soft">
                      {t.level(spell.level)} · {SCHOOL_NAMES[state.edition][spell.school]} ·{" "}
                      {spell.castingTime.pt}
                      {spell.concentration ? ` · ${t.concentration}` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="plank sprout tk-cast"
                    aria-label={t.cast(spell.name.pt)}
                    aria-expanded={casting === k}
                    onClick={() => setCasting(casting === k ? null : k)}
                  >
                    {t.castShort}
                  </button>
                </div>
                {casting === k && caster && (
                  <CastForm
                    {...props}
                    entry={entry}
                    spell={spell}
                    caster={caster}
                    run={run}
                    onCancel={() => setCasting(null)}
                    onCast={(report, next, how) => {
                      setCasting(null);
                      setResult(report);
                      const ended = report.endedConcentration ? t.endedBy(report.endedConcentration.pt) : "";
                      void props.save(next, "spell-cast", t.cast_done(spell.name.pt, how) + ended, {
                        spellId: spell.id,
                        classId: entry.classId,
                        slotLevel: report.slotLevel,
                        slot: report.slot,
                        ritual: report.ritual,
                      });
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
