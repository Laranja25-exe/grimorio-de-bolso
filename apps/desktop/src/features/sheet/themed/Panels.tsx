import type { ContentPack } from "@dnd/content-schema";
import { ABILITIES, adjustSlot, SpellError, type CharacterState, type DerivedSheet } from "@dnd/rules-engine";
import { Fragment, useState } from "react";
import { signed } from "../../../i18n/pt-BR/common";
import { sheetText as t } from "../../../i18n/pt-BR/sheet";
import { spellsText as st } from "../../../i18n/pt-BR/spells";
import { ABILITY_LABELS } from "../../creation/draft";
import { useRoll } from "../../dice/DiceTray";
import { HealthPanel } from "../../health/HealthPanel";
import { ResourcesPanel } from "../../resources/ResourcesPanel";
import { sharedSlotShape, ThemedSpellList } from "../../spells/SpellsTab";
import { Explain } from "../Explain";
import { SlotRows } from "./pieces";
import { ThemedAbilities } from "./Abilities";
import { AttacksPanel } from "../../combat/AttacksPanel";
import { CaRing, LevelIcon, Panel, SectionHead, Trunk } from "./kit";
import { Flask } from "./flasks";
import { useShowSection } from "../../../app/sheetPrefs";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

const tt = t.themed;

// ───────────────────────────── Pontos de vida ─────────────────────────────

/** CA com a conta à mostra (armadura, Destreza, escudo…), no espaço livre do painel de PV. */
function ArmorBlock(props: { sheet: DerivedSheet }) {
  const ac = props.sheet.armorClass;
  return (
    <section className="tk-armor" aria-labelledby="tk-armor">
      <h3 id="tk-armor" className="tk-subhead">
        {tt.defense}
      </h3>
      <div className="tk-armor-body">
        <div className="tk-ca tk-ca-big">
          <CaRing />
          <span className="tk-ca-label">{t.acShort}</span>
          <span className="num tk-ca-num">
            <Explain
              label={t.ac}
              total={ac.total}
              contributions={ac.contributions}
              formula={ac.formula.pt}
              official={ac.official}
              absolute
            >
              {ac.total}
            </Explain>
          </span>
        </div>
        <ul className="tk-armor-parts" aria-label={tt.acParts}>
          {ac.contributions.map((c, i) => (
            <li key={`${c.source.kind}-${c.source.id}-${i}`} data-kind={c.source.kind}>
              <span>{c.source.name.pt}</span>
              <strong className="num">{i === 0 ? c.value : signed(c.value)}</strong>
            </li>
          ))}
        </ul>
      </div>
      <p className="soft tk-armor-formula">{ac.formula.pt}</p>
    </section>
  );
}

/** Formato de cada dado de vida (contorno do dado visto de cima). */
const DIE_SHAPES: Record<number, string> = {
  6: "M-9 -9 H9 V9 H-9 Z",
  8: "M0 -12 L11 0 L0 12 L-11 0 Z",
  10: "M0 -12 L11 -2 L0 12 L-11 -2 Z",
  12: "M0 -12 L11 -4 L7 10 L-7 10 L-11 -4 Z",
};

export function HpPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  /** "Editar PV à mão" (o formulário da ficha em blocos). */
  editor: React.ReactNode;
}) {
  const { state, sheet } = props;
  const max = sheet.hitPointsMax.total;
  const hp = state.hitPoints.current ?? max;
  const low = hp > 0 && hp <= max / 4;
  const hd = sheet.hitDice.map((h) => `${h.available} de ${h.count} d${h.die}`).join(" + ");
  return (
    <Panel shape="r2" className="tk-hp" labelledBy="tk-hp" corners={["tr", "bl"]}>
      <SectionHead id="tk-hp">{t.hp}</SectionHead>
      <Flask
        current={hp}
        max={max}
        temporary={state.hitPoints.temporary}
        poisoned={state.conditions.some((c) => c.id === "poisoned")}
        label={tt.hpLabel(hp, max, state.hitPoints.temporary)}
        status={sheet.health.status}
        successes={sheet.health.successes}
        failures={sheet.health.failures}
      />
      <p className="num tk-hp-num" data-state={hp === 0 ? "zero" : low ? "low" : "ok"}>
        {hp}
        <span className="tk-hp-max">
          {" "}
          /{" "}
          <Explain
            label={t.hp}
            total={max}
            contributions={sheet.hitPointsMax.contributions}
            official={sheet.hitPointsMax.official}
            absolute
          >
            {max}
          </Explain>
        </span>
      </p>
      <p className="soft tk-hp-line">{tt.hpLine(state.hitPoints.temporary, hd)}</p>
      <HealthPanel state={state} sheet={sheet} pack={props.pack} save={props.save} variant="themed" />
      <details className="tk-details">
        <summary>{tt.editHp}</summary>
        {props.editor}
      </details>
      <ArmorBlock sheet={sheet} />
      <div className="tk-hp-foot">
        <div className="tk-hd" role="group" aria-label={tt.hitDiceLabel(hd)}>
          <span className="tk-subhead">{tt.hitDice}</span>
          <span className="tk-hd-dice" aria-hidden="true">
            {sheet.hitDice.flatMap((h) =>
              Array.from({ length: h.count }, (_, i) => (
                <svg
                  key={`${h.die}-${i}`}
                  width="26"
                  height="28"
                  viewBox="-13 -14 26 28"
                  data-on={i < h.available}
                >
                  <path d={DIE_SHAPES[h.die] ?? DIE_SHAPES[8]!} />
                  <text y="4" textAnchor="middle">
                    {h.die}
                  </text>
                </svg>
              )),
            )}
          </span>
        </div>
        {!["dying", "stable", "dead"].includes(sheet.health.status) && (
          <div className="tk-death-idle" aria-hidden="true">
            <span className="tk-subhead">{tt.deathSaves}</span>
            <span className="tk-death-leaves">
              {[0, 1, 2].map((i) => (
                <svg key={`s${i}`} width="14" height="18" viewBox="0 0 26 30">
                  <path
                    d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                    fill="none"
                    stroke="var(--tk-accent-dim, #6f9a52)"
                    strokeWidth="2"
                  />
                </svg>
              ))}
              <span className="tk-death-gap" />
              {[0, 1, 2].map((i) => (
                <svg key={`f${i}`} width="14" height="18" viewBox="0 0 26 30">
                  <path
                    d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                    fill="none"
                    stroke="#a8604a"
                    strokeWidth="2"
                  />
                  <path d="M6 9 L20 23 M20 9 L6 23" stroke="#a8604a" strokeWidth="2" />
                </svg>
              ))}
            </span>
          </div>
        )}
      </div>
    </Panel>
  );
}

// ───────────────────────────── Atributos ─────────────────────────────

export function AttributesPanel(props: { sheet: DerivedSheet }) {
  const { sheet } = props;
  const roll = useRoll();
  return (
    <Panel shape="r1" className="tk-attrs" labelledBy="tk-attrs" corners={["tl", "br"]}>
      <SectionHead id="tk-attrs">{tt.abilities}</SectionHead>
      <div className="tk-attr-row">
        {ABILITIES.map((a, i) => {
          const score = sheet.abilities[a];
          const save = sheet.savingThrows[a];
          const label = ABILITY_LABELS[a].long;
          return (
            <div key={a} className="tk-attr">
              <div className="tk-log">
                <button
                  type="button"
                  className="b logbtn"
                  aria-label={tt.checkAria(ABILITY_LABELS[a].short, label, signed(score.modifier))}
                  onClick={() => roll?.({ kind: "ability", ability: a })}
                >
                  <span className="logwrap">
                    <Trunk rot={(i * 67) % 360} />
                    <span className="tk-plaque" aria-hidden="true">
                      {ABILITY_LABELS[a].short}
                    </span>
                    <span className="num tk-mod" aria-hidden="true">
                      {signed(score.modifier)}
                    </span>
                  </span>
                </button>
                <span className="tk-score">
                  <Explain label={label} total={score.total} contributions={score.contributions} absolute>
                    {score.total}
                  </Explain>
                </span>
              </div>
              <span className="leaftag tk-save" data-prof={save.proficient}>
                <svg aria-hidden="true" width="11" height="13" viewBox="0 0 26 30" className="tk-save-leaf">
                  <path d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z" fill="var(--tk-accent, #8fbf6a)" />
                </svg>
                <button
                  type="button"
                  className="b tk-save-roll"
                  aria-label={tt.saveAria(label, signed(save.total), save.proficient)}
                  onClick={() => roll?.({ kind: "save", ability: a })}
                >
                  {tt.saveShort}
                </button>
                <Explain
                  label={`${t.save}: ${label}`}
                  spokenLabel={label}
                  total={save.total}
                  contributions={save.contributions}
                >
                  <strong className="num">{signed(save.total)}</strong>
                </Explain>
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ─────────────────────── Testes de resistência ───────────────────────

/** Os seis testes de resistência, cada um com o botão de rolar (aba Combate). */
export function SavesList(props: { sheet: DerivedSheet }) {
  const roll = useRoll();
  return (
    <ul className="tk-saves">
      {ABILITIES.map((a) => {
        const save = props.sheet.savingThrows[a];
        const label = ABILITY_LABELS[a].long;
        return (
          <li key={a} data-prof={save.proficient}>
            <button
              type="button"
              className="b tk-save-row"
              onClick={() => roll?.({ kind: "save", ability: a })}
            >
              <svg aria-hidden="true" width="11" height="13" viewBox="0 0 26 30" className="tk-save-mark">
                <path
                  d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                  fill={save.proficient ? "var(--tk-accent, #8fbf6a)" : "none"}
                  stroke="var(--tk-accent, #8fbf6a)"
                  strokeWidth="2"
                />
              </svg>
              <span className="tk-save-name">{label}</span>
              <strong className="num">{signed(save.total)}</strong>
              {save.proficient && <span className="visually-hidden"> (proficiente)</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function SavesPanel(props: { sheet: DerivedSheet }) {
  return (
    <Panel shape="r2" className="tk-wrap" labelledBy="tk-saves">
      <SectionHead id="tk-saves">{t.saves}</SectionHead>
      <SavesList sheet={props.sheet} />
    </Panel>
  );
}

// ───────────────────────────── Perícias ─────────────────────────────

export function SkillsPanel(props: { sheet: DerivedSheet; pack: ContentPack }) {
  const { sheet, pack } = props;
  const roll = useRoll();
  const ordered = [...pack.skills].sort((x, y) => {
    const a = sheet.skills[x.id]!,
      b = sheet.skills[y.id]!;
    return Number(b.proficient) - Number(a.proficient) || x.name.pt.localeCompare(y.name.pt, "pt-BR");
  });
  const profCount = ordered.filter((k) => sheet.skills[k.id]!.proficient).length;
  return (
    <Panel shape="r2" className="tk-skills" labelledBy="tk-skills" corners={["tr", "bl"]}>
      <SectionHead id="tk-skills">{tt.skills}</SectionHead>
      <ul className="tk-skill-list" id="tk-skill-list">
        {ordered.map((skill, i) => {
          const v = sheet.skills[skill.id]!;
          return (
            <Fragment key={skill.id}>
              {i === profCount && profCount > 0 && (
                <li className="tk-skill-divider" aria-hidden="true">
                  {tt.otherSkills}
                </li>
              )}
              <li className="leaftag tk-skill" data-prof={v.proficient}>
                <svg aria-hidden="true" width="14" height="16" viewBox="0 0 26 30" className="tk-skill-leaf">
                  <path
                    d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                    fill={v.expertise ? "#f0d27a" : "var(--tk-accent, #8fbf6a)"}
                    stroke={v.expertise ? "#fff3c4" : "none"}
                  />
                </svg>
                <button
                  type="button"
                  className="b tk-skill-roll"
                  aria-label={tt.skillAria(skill.name.pt, signed(v.total), v.proficient, v.expertise)}
                  onClick={() => roll?.({ kind: "skill", id: skill.id })}
                >
                  {skill.name.pt}
                </button>
                <Explain label={skill.name.pt} total={v.total} contributions={v.contributions}>
                  <strong className="num tk-skill-val">{signed(v.total)}</strong>
                </Explain>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </Panel>
  );
}

// ───────────────────────────── Magia e recursos ─────────────────────────────

export function MagicPanel(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  onLevelUp: () => void;
}) {
  const { state, sheet, pack } = props;
  const sc = sheet.spellcasting;
  const caster = sc.classes.length > 0;
  const showAbilities = useShowSection("abilities");
  const [error, setError] = useState<string | null>(null);
  const rows = [
    ...sc.slots.map((r) => ({
      ...r,
      kind: "shared" as const,
      label: st.circle(r.level),
      shape: sharedSlotShape(sc.classes.filter((c) => !c.feat).map((c) => c.classId)),
    })),
    ...(sc.pact ? [{ ...sc.pact, kind: "pact" as const, label: st.pact(sc.pact.level), shape: "eye" }] : []),
  ];
  const toggle = (kind: "shared" | "pact", level: number, label: string, spend: boolean) => {
    setError(null);
    try {
      const next = adjustSlot(state, pack, kind, level, spend ? 1 : -1);
      void props.save(
        next,
        spend ? "spell-slot-spent" : "spell-slot-restored",
        spend ? st.slotSpent(label) : st.slotRestored(label),
        {
          kind,
          level,
        },
      );
    } catch (e) {
      if (e instanceof SpellError) setError(e.message);
      else throw e;
    }
  };
  return (
    <Panel shape="r2" className="tk-magic" labelledBy="tk-magic" corners={["tl", "br"]}>
      <SectionHead id="tk-magic">{caster ? tt.magicAndResources : tt.combatAndAbilities}</SectionHead>
      {!caster && (
        <AttacksPanel
          state={state}
          sheet={sheet}
          pack={pack}
          save={props.save}
          variant="themed"
          bare
          compact
        />
      )}
      <SlotRows rows={rows} onToggle={(r, spend) => toggle(r.kind, r.level, r.label, spend)} />
      {sc.pact && <p className="soft tk-small">{st.pactNote}</p>}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {caster && (
        <div className="tk-sep">
          <ThemedSpellList state={state} sheet={sheet} pack={pack} save={props.save} />
        </div>
      )}
      {showAbilities && <ThemedAbilities state={state} sheet={sheet} pack={pack} />}
      <div className="tk-sep tk-grow">
        <ResourcesPanel
          state={state}
          sheet={sheet}
          pack={pack}
          save={props.save}
          variant="themed"
          after={
            <button
              type="button"
              className="rest lvl tk-lvl"
              onClick={props.onLevelUp}
              disabled={sheet.level >= 20}
            >
              <span className="ic">
                <LevelIcon />
              </span>
              <span>
                <b>{t.levelUpShort}</b>
                <small>{tt.levelSub(sheet.level + 1)}</small>
              </span>
            </button>
          }
        />
      </div>
    </Panel>
  );
}
