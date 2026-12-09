import type { ContentPack } from "@dnd/content-schema";
import { ABILITIES, type DerivedSheet } from "@dnd/rules-engine";
import { signed } from "../../i18n/pt-BR/common";
import { sheetText as t } from "../../i18n/pt-BR/sheet";
import { ABILITY_LABELS, withBookMark } from "../creation/draft";
import { weaponLabel } from "../library/catalog";
import { RollButton } from "../dice/DiceTray";
import { Explain } from "./Explain";

/*
 * Seções da aba Principal usadas pelos dois formatos de ficha (em blocos e temática). Os números
 * vêm do motor; aqui só a apresentação.
 */

const nameOf = (list: Array<{ id: string; name: { pt: string } }>, id: string) =>
  list.find((x) => x.id === id)?.name.pt ?? id;

export function AbilitiesSection(props: { sheet: DerivedSheet }) {
  const { sheet } = props;
  return (
    <section aria-labelledby="abilities-title">
      <h2 id="abilities-title" className="section-title">
        {t.abilities}
      </h2>
      <ul className="abilities">
        {ABILITIES.map((a) => {
          const score = sheet.abilities[a];
          const save = sheet.savingThrows[a];
          const label = ABILITY_LABELS[a].long;
          return (
            <li key={a} className="ability">
              <span className="ability-name">{label}</span>
              <Explain label={label} total={score.total} contributions={score.contributions} absolute>
                <span className="ability-mod">{signed(score.modifier)}</span>{" "}
                <span className="ability-score">{score.total}</span>
              </Explain>
              <RollButton target={{ kind: "ability", ability: a }} label={`teste de ${label}`} />
              <span className="ability-save">
                <Explain
                  label={`${t.save}: ${label}`}
                  spokenLabel={label}
                  total={save.total}
                  contributions={save.contributions}
                >
                  {t.save} {signed(save.total)}
                </Explain>
                <RollButton target={{ kind: "save", ability: a }} label={`resistência de ${label}`} />
                {save.proficient && (
                  <span className="marker" aria-label={t.proficient} title={t.proficient}>
                    ●
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SkillsSection(props: { sheet: DerivedSheet; pack: ContentPack }) {
  const { sheet, pack } = props;
  return (
    <section aria-labelledby="skills-title">
      <h2 id="skills-title" className="section-title">
        {t.skills}
      </h2>
      <ul className="skills">
        {pack.skills.map((skill) => {
          const v = sheet.skills[skill.id]!;
          return (
            <li key={skill.id} data-proficient={v.proficient}>
              <span className="marker" aria-hidden="true">
                {v.expertise ? "◆" : v.proficient ? "●" : "○"}
              </span>
              <span className="skill-name">
                {skill.name.pt}
                <span className="note"> {ABILITY_LABELS[skill.ability].short}</span>
                {v.proficient && (
                  <span className="visually-hidden">, {v.expertise ? t.expert : t.proficient}</span>
                )}
              </span>
              <Explain label={skill.name.pt} total={v.total} contributions={v.contributions}>
                {signed(v.total)}
              </Explain>
              <RollButton target={{ kind: "skill", id: skill.id }} label={skill.name.pt} />
            </li>
          );
        })}
      </ul>
      <p className="note legend">
        <span>● {t.proficient}</span> <span>◆ {t.expert}</span>
      </p>
    </section>
  );
}

export function PassivesSection(props: { sheet: DerivedSheet; pack: ContentPack }) {
  const { sheet, pack } = props;
  return (
    <section aria-labelledby="passives-title">
      <h2 id="passives-title" className="section-title">
        {t.passives}
      </h2>
      <dl className="facts">
        {(["perception", "investigation", "insight"] as const).map((k) => (
          <div key={k} className="fact-row">
            <dt>{t.passive[k]}</dt>
            <dd>
              <Explain
                label={t.passive[k]}
                total={sheet.passive[k].total}
                contributions={sheet.passive[k].contributions}
                absolute
              >
                {sheet.passive[k].total}
              </Explain>
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="section-title">{t.proficiencies}</h2>
      <dl className="facts">
        <div className="fact-row">
          <dt>{t.armor}</dt>
          <dd>
            {sheet.proficiencies.armor.map((x) => nameOf(pack.proficiencies, x.id)).join(", ") || t.none}
          </dd>
        </div>
        <div className="fact-row">
          <dt>{t.weapons}</dt>
          <dd>{sheet.proficiencies.weapons.map((w) => weaponLabel(w.weapon, pack)).join(", ") || t.none}</dd>
        </div>
        <div className="fact-row">
          <dt>{t.tools}</dt>
          <dd>
            {sheet.proficiencies.tools.map((x) => nameOf(pack.proficiencies, x.id)).join(", ") || t.none}
          </dd>
        </div>
        <div className="fact-row">
          <dt>{t.languages}</dt>
          <dd>
            {sheet.proficiencies.languages.map((x) => nameOf(pack.languages, x.id)).join(", ") || t.none}
          </dd>
        </div>
        {sheet.feats.length > 0 && (
          <div className="fact-row">
            <dt>{t.feats}</dt>
            <dd>
              {sheet.feats
                .map((f) => {
                  const v = pack.feats.find((x) => x.id === f.id)?.variants.find((x) => x.id === f.variant);
                  const name = withBookMark(f.id, f.name.pt);
                  return v ? `${name} (${v.name.pt})` : name;
                })
                .join(", ")}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function PendingSection(props: { sheet: DerivedSheet }) {
  const { sheet } = props;
  const pending = [...new Set(sheet.pending.map((p) => p.source.name.pt))];
  const manual = [...new Set(sheet.manual.map((m) => m.name.pt))].filter((n) => !pending.includes(n));
  if (pending.length === 0 && manual.length === 0) return null;
  return (
    <>
      {pending.length > 0 && (
        <section className="sheet-wide pending" aria-labelledby="pending-title">
          <h2 id="pending-title" className="section-title">
            {t.pendingTitle}
          </h2>
          <p className="note">{t.pendingText}</p>
          <ul className="trait-list">
            {pending.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}
      {manual.length > 0 && (
        <section className="sheet-wide pending manual" aria-labelledby="manual-title">
          <h2 id="manual-title" className="section-title">
            {t.manualTitle}
          </h2>
          <p className="note">{t.manualText}</p>
          <ul className="trait-list">
            {manual.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
