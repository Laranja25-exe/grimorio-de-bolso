import * as Popover from "@radix-ui/react-popover";
import type { ContentPack } from "@dnd/content-schema";
import {
  addCondition,
  CONDITION_IDS,
  CONDITIONS,
  ConditionError,
  endConcentration,
  feetToMeters,
  removeCondition,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useState, type ReactNode } from "react";
import { Portrait } from "../../../components/Portrait";
import { vitalOf } from "../../../components/portraitMotion";
import { conditionsText as ct } from "../../../i18n/pt-BR/conditions";
import { meters, signed } from "../../../i18n/pt-BR/common";
import { sheetText as t } from "../../../i18n/pt-BR/sheet";
import { spellsText as st } from "../../../i18n/pt-BR/spells";
import { ConditionsPanel } from "../../conditions/ConditionsPanel";
import { RollButton } from "../../dice/DiceTray";
import { Explain } from "../Explain";
import { CONDITION_ICONS } from "./icons";
import { CaRing, ConcentrationRing, Panel, PortraitRing } from "./kit";
import { Crest } from "./crest";
import { GameIcon, type IconSpec } from "./gameicons/GameIcon";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

const tt = t.themed;

function CondIcon(props: { id: keyof typeof CONDITION_ICONS; size?: number }) {
  const ic = CONDITION_ICONS[props.id];
  const s = props.size ?? 18;
  return (
    <svg aria-hidden="true" width={s} height={s} viewBox="-10 -10 20 20" style={{ flex: "none" }}>
      <path
        d={ic.d}
        fill="none"
        stroke={ic.color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {ic.dots && <path d={ic.dots} fill={ic.color} />}
    </svg>
  );
}

/**
 * Cabeçalho da ficha temática (protótipo "BosqueDefinitivo"): retrato com galhos, brasão, nome,
 * selos de estado e condições; CA no anel e os quatro números ao lado.
 */
/** Selos dos números do cabeçalho (quadro "Aba Combate unificada"): um ícone de cor própria. */
const STAT_ICONS: Record<"initiative" | "speed" | "proficiency" | "perception", IconSpec> = {
  initiative: { glyph: "rolling-dices", shape: "ci", color: "#a8802a", light: "#fff0c8" },
  speed: { glyph: "running-shoe", shape: "ci", color: "#4f8a3a", light: "#e6ffc8" },
  proficiency: { glyph: "star-medal", shape: "ci", color: "#7a52c8", light: "#e8dcff" },
  perception: { glyph: "semi-closed-eye", shape: "ci", color: "#3a64c0", light: "#d8ecff" },
};

export function ThemedHeader(props: {
  profileId: string;
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
  identity: string;
  /** Retrato, voltar nível, PDF e progressão. */
  more: ReactNode;
}) {
  const { state, sheet } = props;
  const conc = sheet.spellcasting.concentration;
  const max = sheet.hitPointsMax.total;
  const hp = state.hitPoints.current ?? max;
  const low = hp > 0 && hp <= max / 4;
  const down = sheet.health.status === "dying" || sheet.health.status === "stable";

  return (
    <Panel as="header" shape="r1" className="tk-head" corners={["tl", "br"]} ornament>
      <div className="tk-portrait">
        {conc && <ConcentrationRing />}
        <svg aria-hidden="true" width="124" height="124" viewBox="0 0 124 124" className="tk-portrait-bg">
          <circle cx="62" cy="62" r="60" fill="var(--tk-ring-bg, #3b2a1c)" />
        </svg>
        <div className="tk-portrait-img">
          <Portrait
            profileId={props.profileId}
            portrait={state.portrait}
            name={state.name}
            edition={state.edition}
            size="l"
            rig={state.portraitRig}
            frame={state.portraitFrame}
            vital={vitalOf(state, max, sheet.health.status)}
          />
        </div>
        <PortraitRing />
      </div>

      <div className="tk-id">
        <div className="tk-name">
          <Crest label={tt.crest(state.name)} classes={state.classes} size={58} />
          <h1 id="sheet-name" className="ttl">
            {state.name}
          </h1>
        </div>
        <p className="tk-line">
          {props.identity} · D&amp;D {state.edition} · {t.level(sheet.level)}
        </p>
        <div className="tk-chips">
          {conc && (
            <span className="chip tk-chip-conc">
              <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
                <circle r="8.5" fill="none" stroke="#f0d27a" strokeWidth="1" strokeDasharray="2 2" />
                <path
                  d="M-6 0 C-3 -4 3 -4 6 0 C3 4 -3 4 -6 0 Z"
                  fill="none"
                  stroke="#f0d27a"
                  strokeWidth="1.5"
                />
                <circle r="1.8" fill="#f0d27a" />
              </svg>
              {tt.concentrating(conc.name.pt)}
              <button
                type="button"
                className="b tk-x"
                aria-label={st.endConcentration}
                title={st.endConcentration}
                onClick={() =>
                  void props.save(
                    endConcentration(state),
                    "concentration-ended",
                    st.concentrationEnded(conc.name.pt),
                    { spellId: conc.spellId },
                  )
                }
              >
                <svg aria-hidden="true" width="10" height="10" viewBox="-5 -5 10 10">
                  <path
                    d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5"
                    stroke="#fff3c4"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </span>
          )}
          {low && (
            <span className="chip tk-chip-bad">
              <svg aria-hidden="true" width="18" height="18" viewBox="-10 -10 20 20">
                <path
                  d="M0 8 C-8 2 -9 -3 -6 -6 C-4 -8 -1 -7 0 -5 C1 -7 4 -8 6 -6 C9 -3 8 2 0 8 Z M1 -5 L-1 -1 L1 1 L-1 5"
                  fill="none"
                  stroke="#ff8a96"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              {tt.lowHp}
            </span>
          )}
          {sheet.conditions.map((c) => (
            <span
              key={c.rule.id}
              className="chip tk-chip-cond"
              style={{ borderColor: CONDITION_ICONS[c.rule.id].color }}
              title={c.rule.summary.map((s) => s.pt).join(" ")}
            >
              <CondIcon id={c.rule.id} />
              {c.rule.name.pt}
              {c.rounds !== null && <small> · {ct.roundsLeft(c.rounds)}</small>}
            </span>
          ))}
          {state.exhaustion > 0 && (
            <span className="chip tk-chip-cond" style={{ borderColor: CONDITION_ICONS.exhaustion.color }}>
              <CondIcon id="exhaustion" />
              {ct.exhaustion} {state.exhaustion}
            </span>
          )}
          {down && !state.conditions.some((c) => c.id === "unconscious") && (
            <span className="chip tk-chip-bad">{CONDITIONS[state.edition].unconscious.name.pt}</span>
          )}
          <ConditionsPopover {...props} />
        </div>
      </div>

      <div className="tk-stats">
        <div className="tk-ca">
          <CaRing />
          <span className="tk-ca-label">{t.acShort}</span>
          <span className="num tk-ca-num">
            <Explain
              label={t.ac}
              total={sheet.armorClass.total}
              contributions={sheet.armorClass.contributions}
              formula={sheet.armorClass.formula.pt}
              official={sheet.armorClass.official}
              absolute
            >
              {sheet.armorClass.total}
            </Explain>
          </span>
        </div>
        <div className="tk-grid4">
          <div className="tk-stat">
            <GameIcon icon={STAT_ICONS.initiative} size={40} />
            <span className="tk-stat-txt">
              <strong className="num">
                <Explain
                  label={t.initiative}
                  total={sheet.initiative.total}
                  contributions={sheet.initiative.contributions}
                  official={sheet.initiative.official}
                >
                  {signed(sheet.initiative.total)}
                </Explain>
                <RollButton target={{ kind: "initiative" }} label={t.initiative} />
              </strong>
              <span className="soft">{t.initiative}</span>
            </span>
          </div>
          <div className="tk-stat">
            <GameIcon icon={STAT_ICONS.speed} size={40} />
            <span className="tk-stat-txt">
              <strong className="num">
                <Explain
                  label={t.speed}
                  total={feetToMeters(sheet.speedFt.total)}
                  contributions={sheet.speedFt.contributions.map((c) => ({
                    ...c,
                    value: feetToMeters(c.value),
                  }))}
                  official={
                    sheet.speedFt.official && {
                      total: feetToMeters(sheet.speedFt.official.total),
                      contributions: [],
                    }
                  }
                  absolute
                >
                  {meters(feetToMeters(sheet.speedFt.total))}
                </Explain>
              </strong>
              <span className="soft">{t.speedShort}</span>
            </span>
          </div>
          <div className="tk-stat">
            <GameIcon icon={STAT_ICONS.proficiency} size={40} />
            <span className="tk-stat-txt">
              <strong className="num">
                <Explain
                  label={t.proficiency}
                  total={sheet.proficiencyBonus.total}
                  contributions={sheet.proficiencyBonus.contributions}
                >
                  {signed(sheet.proficiencyBonus.total)}
                </Explain>
              </strong>
              <span className="soft">{t.proficiencyShort}</span>
            </span>
          </div>
          <div className="tk-stat">
            <GameIcon icon={STAT_ICONS.perception} size={40} />
            <span className="tk-stat-txt">
              <strong className="num">
                <Explain
                  label={t.passive.perception}
                  total={sheet.passive.perception.total}
                  contributions={sheet.passive.perception.contributions}
                  absolute
                >
                  {sheet.passive.perception.total}
                </Explain>
              </strong>
              <span className="soft">{t.passive.perceptionShort}</span>
            </span>
          </div>
        </div>
        <Popover.Root>
          <Popover.Trigger className="plank tk-more" aria-label={tt.moreLabel}>
            ⋯
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className="tk-pop pn r1" sideOffset={8} collisionPadding={12} align="end">
              {props.more}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </Panel>
  );
}

/** "+ Condições": liga e desliga com um clique; duração, rodadas e Exaustão no painel completo. */
function ConditionsPopover(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
}) {
  const { state, sheet } = props;
  const [error, setError] = useState<string | null>(null);
  const rules = CONDITIONS[state.edition];
  const toggle = (id: (typeof CONDITION_IDS)[number]) => {
    setError(null);
    const on = state.conditions.some((c) => c.id === id);
    try {
      const next = on ? removeCondition(state, id) : addCondition(state, id);
      void props.save(
        next,
        on ? "condition-removed" : "condition-added",
        on ? ct.removed(rules[id].name.pt) : ct.added(rules[id].name.pt),
        { condition: id },
      );
    } catch (e) {
      if (e instanceof ConditionError) setError(e.message);
      else throw e;
    }
  };
  return (
    <Popover.Root>
      <Popover.Trigger className="b chip tk-chip-add">
        <svg aria-hidden="true" width="12" height="12" viewBox="-6 -6 12 12">
          <path
            d="M0 -5 V5 M-5 0 H5"
            stroke="var(--tk-accent-hi, #c8f5a0)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        {ct.title}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="tk-pop pn r1 tk-cond-pop"
          sideOffset={8}
          collisionPadding={12}
          align="start"
        >
          <div className="tk-cond-grid" role="group" aria-label={ct.title}>
            {CONDITION_IDS.map((id) => {
              const active = sheet.conditions.find((c) => c.rule.id === id);
              const on = Boolean(active);
              const implied = active && !active.explicit;
              return (
                <button
                  key={id}
                  type="button"
                  className="b tk-cond"
                  aria-pressed={on}
                  disabled={implied}
                  title={
                    implied
                      ? ct.impliedBy(active.impliedBy.map((n) => n.pt).join(", "))
                      : rules[id].summary.map((s) => s.pt).join(" ")
                  }
                  onClick={() => toggle(id)}
                  style={{ borderColor: on ? CONDITION_ICONS[id].color : undefined }}
                >
                  <CondIcon id={id} size={22} />
                  {rules[id].name.pt}
                </button>
              );
            })}
          </div>
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <details className="tk-details">
            <summary>{tt.conditionsMore}</summary>
            <ConditionsPanel {...props} />
          </details>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
