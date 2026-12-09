import { SRD } from "@dnd/content-srd";
import {
  ABILITIES,
  applyAddClass,
  applyLevelUp,
  choiceOptions,
  collect,
  deriveSheet,
  feetToMeters,
  levelUpNeedsAuthorization,
  newChoices,
  planAddClass,
  planLevelUp,
  ProgressionError,
  setOptionalFeats,
  rollExpression,
  xpStatus,
  type AddClassPlan,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { LoadedCharacter } from "../../application/characters";
import { errorMessage, useServices } from "../../app/services";
import { StorageError, type Profile } from "../../data/storage";
import { common, meters, signed } from "../../i18n/pt-BR/common";
import { progressionText as t } from "../../i18n/pt-BR/progression";
import { sheetText } from "../../i18n/pt-BR/sheet";
import { alreadyHave, ChoiceField } from "../creation/ChoiceField";
import { SpellPicker } from "../spells/SpellPicker";
import { ABILITY_LABELS, withBookMark } from "../creation/draft";
import { AbilityIncreaseField } from "./AbilityIncreaseField";

type HpMode = "fixed" | "roll" | "manual";
/** Qual classe sobe: uma que o personagem já tem (índice) ou uma nova (multiclasse, M20). */
type Target = { kind: "existing"; index: number } | { kind: "new"; classId: string };

/** Plano comum aos dois casos: subir numa classe atual ou entrar numa nova. */
function makePlan(state: CharacterState, pack: (typeof SRD)["2014"], target: Target) {
  if (target.kind === "existing") {
    const p = planLevelUp(state, pack, target.index);
    return { ...p, index: target.index, isNew: false as const, multiclass: null };
  }
  const p = planAddClass(state, pack, target.classId);
  return {
    index: state.classes.length,
    isNew: true as const,
    cls: p.cls,
    from: 0,
    to: 1,
    characterLevel: p.characterLevel,
    hitDie: p.hitDie,
    fixedHitPoints: p.fixedHitPoints,
    gained: p.gained.map((feature) => ({ feature, subclass: null })),
    choosesSubclass: p.choosesSubclass,
    improvement: false,
    proficiencyBonus: p.proficiencyBonus,
    multiclass: p,
  };
}

/**
 * Subir de nível (prompt mestre §10): 1) mostra o que o nível concede, 2) pede as escolhas,
 * 3) o motor valida, 4) mostra a prévia dos valores, 5) só grava depois da confirmação,
 * 6) registra no histórico ("level-up", de/para). Nada é salvo antes do botão Confirmar.
 */
export function LevelUpScreen(props: {
  profile: Profile;
  characterId: string;
  /** Criação em nível alto: continua subindo até este nível. */
  targetLevel: number | null;
  onCancel: () => void;
  onDone: (flash: string, next: { characterId: string; targetLevel: number } | null) => void;
}) {
  const { characters, rng, content } = useServices();
  // Conteúdo atual (SRD + livros) sem refazer a carga da ficha quando os livros recarregam.
  const packsRef = useRef(content.packs);
  useEffect(() => {
    packsRef.current = content.packs;
  });
  const [loaded, setLoaded] = useState<LoadedCharacter | null>(null);
  const [draft, setDraft] = useState<CharacterState | null>(null);
  const [hpMode, setHpMode] = useState<HpMode>("fixed");
  const [rolled, setRolled] = useState<number | null>(null);
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [featsError, setFeatsError] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [target, setTarget] = useState<Target>({ kind: "existing", index: 0 });
  const hpGroup = useId();
  const manualId = useId();
  const subclassId = useId();

  useEffect(() => {
    let current = true;
    characters
      .load(props.profile.id, props.characterId)
      .then((c) => {
        if (!current) return;
        setLoaded(c);
        try {
          // Multiclasse: por padrão sobe a última classe em que o personagem entrou.
          const index = c.state.classes.length - 1;
          setTarget({ kind: "existing", index });
          setDraft(applyLevelUp(c.state, packsRef.current[c.state.edition], index));
        } catch (e) {
          setError(errorMessage(e));
        }
      })
      .catch((e: unknown) => current && setError(common.unexpectedError(errorMessage(e))));
    return () => {
      current = false;
    };
  }, [characters, props.profile.id, props.characterId]);

  const pack = loaded ? content.packs[loaded.state.edition] : null;
  const plan = useMemo(() => {
    if (!loaded || !pack) return null;
    try {
      return makePlan(loaded.state, pack, target);
    } catch {
      return null;
    }
  }, [loaded, pack, target]);

  /** Troca a classe que sobe: o rascunho recomeça (as escolhas de outra classe não valem aqui). */
  function chooseTarget(next: Target) {
    if (!loaded || !pack) return;
    setError(null);
    try {
      setDraft(
        next.kind === "existing"
          ? applyLevelUp(loaded.state, pack, next.index)
          : applyAddClass(loaded.state, pack, next.classId),
      );
      setTarget(next);
      setRolled(null);
    } catch (e) {
      setError(e instanceof ProgressionError ? e.message : errorMessage(e));
    }
  }

  // PV do novo nível no rascunho: null = fixo; número = rolagem (app ou dado físico).
  const hpValue: number | null =
    hpMode === "roll" ? rolled : hpMode === "manual" && /^\d+$/.test(manual) ? Number(manual) : null;
  const withHp = useMemo(() => {
    if (!draft || !plan) return null;
    return {
      ...draft,
      classes: draft.classes.map((c, i) =>
        i === plan.index
          ? { ...c, hitPointRolls: [...c.hitPointRolls.slice(0, -1), hpMode === "fixed" ? null : hpValue] }
          : c,
      ),
    } as CharacterState;
  }, [draft, plan, hpMode, hpValue]);

  if (!loaded || !draft || !plan || !pack || !withHp) {
    return (
      <main className="page">
        <button className="btn" onClick={props.onCancel}>
          {t.cancel}
        </button>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
      </main>
    );
  }

  const before = loaded.sheet;
  const after = deriveSheet(withHp, pack);
  const fresh = newChoices(loaded.state, withHp, pack);
  const collected = collect(withHp, pack);
  const hpMissing = hpMode !== "fixed" && hpValue === null;
  const manualInvalid =
    hpMode === "manual" && manual !== "" && (hpValue === null || hpValue < 1 || hpValue > plan.hitDie);
  const blocking = after.issues.filter((i) => i.severity === "error");
  const needsAuthorization = levelUpNeedsAuthorization(loaded.state);
  const canConfirm =
    blocking.length === 0 && !hpMissing && !manualInvalid && !busy && (!needsAuthorization || authorized);
  const setChoice = (id: string, value: string[]) =>
    setDraft({ ...draft, choices: { ...draft.choices, [id]: value } });

  async function confirm() {
    if (!loaded || !withHp || !plan) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await characters.update(props.profile.id, withHp, loaded.record.revision, "level-up", {
        classId: plan.cls.id,
        from: plan.from,
        to: plan.to,
        newClass: plan.isNew,
        hitPoints: hpMode === "fixed" ? "fixed" : hpValue,
        mode: loaded.state.progression.mode,
        manual: needsAuthorization,
      });
      const level = after.level;
      const next =
        props.targetLevel !== null && level < props.targetLevel
          ? { characterId: saved.state.id, targetLevel: props.targetLevel }
          : null;
      props.onDone(t.done(saved.state.name, level), next);
    } catch (e) {
      setError(
        e instanceof StorageError && e.code === "revision-conflict"
          ? sheetText.conflict
          : common.unexpectedError(errorMessage(e)),
      );
      setBusy(false);
    }
  }

  const rows: Array<[string, string, string]> = [
    [t.rows.level, String(before.level), String(after.level)],
    [t.rows.hp, String(before.hitPointsMax.total), String(after.hitPointsMax.total)],
    [t.rows.pb, signed(before.proficiencyBonus.total), signed(after.proficiencyBonus.total)],
    [t.rows.ac, String(before.armorClass.total), String(after.armorClass.total)],
    [t.rows.initiative, signed(before.initiative.total), signed(after.initiative.total)],
    [t.rows.speed, meters(feetToMeters(before.speedFt.total)), meters(feetToMeters(after.speedFt.total))],
    ...ABILITIES.filter((a) => before.abilities[a].total !== after.abilities[a].total).map(
      (a): [string, string, string] => [
        ABILITY_LABELS[a].long,
        String(before.abilities[a].total),
        String(after.abilities[a].total),
      ],
    ),
    ...ABILITIES.filter((a) => before.savingThrows[a].total !== after.savingThrows[a].total).map(
      (a): [string, string, string] => [
        t.save(ABILITY_LABELS[a].long),
        signed(before.savingThrows[a].total),
        signed(after.savingThrows[a].total),
      ],
    ),
    ...changedSkills(before, after, pack.skills),
  ];

  const conMod = after.abilities.con.modifier;
  return (
    <main className="page levelup" aria-labelledby="levelup-title">
      <div className="page-head">
        <h1 id="levelup-title">{t.title(loaded.state.name, before.level, before.level + 1)}</h1>
        <button className="btn" onClick={props.onCancel} disabled={busy}>
          {t.cancel}
        </button>
      </div>
      {props.targetLevel !== null && <p className="note">{t.stepOf(before.level, props.targetLevel)}</p>}
      <ClassPicker state={loaded.state} sheet={before} pack={pack} target={target} onChange={chooseTarget} />

      <div className="levelup-grid">
        <div className="levelup-main">
          <section aria-labelledby="gains-title" className="panel">
            <h2 id="gains-title">{t.gainsTitleClass(plan.cls.name.pt, plan.from, plan.to)}</h2>
            {plan.multiclass && <MulticlassGains plan={plan.multiclass} edition={loaded.state.edition} />}
            <ul className="gains">
              {plan.gained.length === 0 && <li className="note">{t.noFeatures}</li>}
              {plan.gained.map(({ feature, subclass }) => (
                <li key={feature.id}>
                  <strong>{feature.name.pt}</strong>
                  {subclass && <span className="note"> {t.subclassFeature(subclass.pt)}</span>}
                  {feature.mechanics !== "complete" && feature.mechanics !== "none" && (
                    <span className="note"> ({t.pendingNote})</span>
                  )}
                </li>
              ))}
              {plan.improvement && (
                <li>
                  {loaded.state.edition === "2024"
                    ? t.improvement2024
                    : draft.optionalRules.feats
                      ? t.improvement2014Feats
                      : t.improvement2014}
                </li>
              )}
              {plan.proficiencyBonus.after !== plan.proficiencyBonus.before && (
                <li>{t.proficiency(plan.proficiencyBonus.before, plan.proficiencyBonus.after)}</li>
              )}
            </ul>
          </section>

          <section aria-labelledby={hpGroup} className="panel">
            <h2 id={hpGroup}>{t.hpTitle}</h2>
            <div role="radiogroup" aria-labelledby={hpGroup} className="hp-modes">
              <label className="choice-option">
                <input
                  type="radio"
                  name="hp-mode"
                  checked={hpMode === "fixed"}
                  onChange={() => setHpMode("fixed")}
                />
                <span>{t.hpFixed(plan.fixedHitPoints)}</span>
              </label>
              <label className="choice-option">
                <input
                  type="radio"
                  name="hp-mode"
                  checked={hpMode === "roll"}
                  onChange={() => setHpMode("roll")}
                />
                <span>{t.hpRoll(plan.hitDie)}</span>
              </label>
              {hpMode === "roll" && (
                <div className="hp-roll">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setRolled(rollExpression(`1d${plan.hitDie}`, rng).total)}
                  >
                    {t.hpRollButton}
                  </button>
                  {rolled !== null && <output aria-live="polite">{t.hpRolled(rolled)}</output>}
                </div>
              )}
              <label className="choice-option">
                <input
                  type="radio"
                  name="hp-mode"
                  checked={hpMode === "manual"}
                  onChange={() => setHpMode("manual")}
                />
                <span>{t.hpManual(plan.hitDie)}</span>
              </label>
              {hpMode === "manual" && (
                <div className="field hp-manual">
                  <label htmlFor={manualId}>{t.hpManualLabel}</label>
                  <input
                    id={manualId}
                    className="input"
                    inputMode="numeric"
                    value={manual}
                    aria-invalid={manualInvalid}
                    onChange={(e) => setManual(e.target.value.trim())}
                  />
                </div>
              )}
            </div>
            {(hpMode === "fixed" || hpValue !== null) && (
              <p className="note">{t.hpSum(hpMode === "fixed" ? plan.fixedHitPoints : hpValue!, conMod)}</p>
            )}
          </section>

          {plan.choosesSubclass && (
            <section className="panel" aria-labelledby={subclassId}>
              <h2 id={subclassId}>{t.subclassTitle(plan.cls.subclassLabel.pt)}</h2>
              <div className="choice-options">
                {plan.cls.subclasses.map((s) => (
                  <label key={s.id} className="choice-option">
                    <input
                      type="radio"
                      name="subclass"
                      checked={draft.classes[plan.index]?.subclassId === s.id}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          classes: draft.classes.map((c, i) =>
                            i === plan.index ? { ...c, subclassId: s.id } : c,
                          ),
                        })
                      }
                    />
                    <span>{withBookMark(s.id, s.name.pt)}</span>
                  </label>
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="choices-title" className="panel">
            <h2 id="choices-title">{t.choicesTitle}</h2>
            {/* 2014: talento no lugar do Incremento é regra opcional; dá para ligar aqui mesmo. */}
            {plan.improvement && draft.edition === "2014" && (
              <div className="optional-feats-inline">
                <label className="choice-option">
                  <input
                    type="checkbox"
                    checked={draft.optionalRules.feats}
                    onChange={(e) => {
                      setFeatsError(null);
                      try {
                        setDraft(setOptionalFeats(draft, pack, e.target.checked).next);
                      } catch (err) {
                        if (err instanceof ProgressionError) setFeatsError(err.message);
                        else throw err;
                      }
                    }}
                  />
                  <span>{t.featsRule}</span>
                </label>
                {!draft.optionalRules.feats && <p className="note">{t.featsOffHint}</p>}
                {featsError && (
                  <p role="alert" className="alert">
                    {featsError}
                  </p>
                )}
              </div>
            )}
            {fresh.length === 0 && <p className="note">{t.noChoices}</p>}
            {fresh.map((active) =>
              active.choice.type === "ability_increase" ? (
                <AbilityIncreaseField
                  key={active.choice.id}
                  active={active}
                  before={before}
                  value={draft.choices[active.choice.id] ?? []}
                  onChange={(v) => setChoice(active.choice.id, v)}
                />
              ) : (
                <ChoiceField
                  key={active.choice.id}
                  active={active}
                  pack={pack}
                  options={choiceOptions(active.choice, pack, collected, withHp)}
                  value={draft.choices[active.choice.id] ?? []}
                  alreadyHave={alreadyHave(active, collected.choices, withHp, pack)}
                  onChange={(v) => setChoice(active.choice.id, v)}
                />
              ),
            )}
          </section>
          <section aria-labelledby="spells-title" className="panel">
            <h2 id="spells-title">{t.spellsTitle}</h2>
            <SpellPicker state={draft} pack={pack} onChange={setDraft} before={loaded.sheet} />
          </section>
        </div>

        <aside className="levelup-side panel" aria-labelledby="preview-title">
          <h2 id="preview-title">{t.previewTitle}</h2>
          <table className="preview">
            <thead>
              <tr>
                {t.previewHead.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, a, b]) => (
                <tr key={label} data-changed={a !== b}>
                  <th scope="row">{label}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {needsAuthorization && (
            <div className="manual">
              <h3>{t.manualTitle}</h3>
              <p className="note">
                {t.manualBody(
                  (xpStatus(loaded.state).nextLevelXp ?? 0).toLocaleString("pt-BR"),
                  loaded.state.progression.xp.toLocaleString("pt-BR"),
                )}
              </p>
              <label className="choice-option">
                <input
                  type="checkbox"
                  checked={authorized}
                  onChange={(e) => setAuthorized(e.target.checked)}
                />
                <span>{t.manualConfirm}</span>
              </label>
            </div>
          )}
          {(blocking.length > 0 || hpMissing) && (
            <div className="missing">
              <h3>{t.missingTitle}</h3>
              <ul>
                {hpMissing && <li>{t.hpTitle}</li>}
                {blocking.map((i) => (
                  <li key={`${i.code}-${i.path}`}>{i.message}</li>
                ))}
              </ul>
            </div>
          )}
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary" disabled={!canConfirm} onClick={() => void confirm()}>
            {t.confirm(before.level + 1)}
          </button>
        </aside>
      </div>
    </main>
  );
}

function changedSkills(
  before: DerivedSheet,
  after: DerivedSheet,
  skills: Array<{ id: string; name: { pt: string } }>,
): Array<[string, string, string]> {
  return skills
    .filter((s) => before.skills[s.id]?.total !== after.skills[s.id]?.total)
    .map((s) => [s.name.pt, signed(before.skills[s.id]!.total), signed(after.skills[s.id]!.total)]);
}

/** Escolha da classe que sobe: as atuais ou uma nova, com o pré-requisito de cada uma. */
function ClassPicker(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: (typeof SRD)["2014"];
  target: Target;
  onChange: (t: Target) => void;
}) {
  const { state, pack, target } = props;
  const legend = useId();
  const others = pack.classes.filter((c) => !state.classes.some((x) => x.classId === c.id));
  const status = (classId: string) => {
    try {
      planAddClass(state, pack, classId);
      return null;
    } catch (e) {
      return e instanceof ProgressionError ? e.message : errorMessage(e);
    }
  };
  const [pick, setPick] = useState(() => others.find((c) => !status(c.id))?.id ?? others[0]?.id ?? "");
  const newId = target.kind === "new" ? target.classId : pick;
  const reason = newId ? status(newId) : null;
  return (
    <fieldset className="panel class-picker" aria-labelledby={legend}>
      <legend id={legend}>{t.whichClass}</legend>
      <div className="choice-options">
        {state.classes.map((c, i) => {
          const cls = pack.classes.find((x) => x.id === c.classId)!;
          return (
            <label key={c.classId} className="choice-option">
              <input
                type="radio"
                name="levelup-class"
                checked={target.kind === "existing" && target.index === i}
                onChange={() => props.onChange({ kind: "existing", index: i })}
              />
              <span>{t.classStep(cls.name.pt, c.level, c.level + 1)}</span>
            </label>
          );
        })}
        {others.length > 0 && (
          <label className="choice-option">
            <input
              type="radio"
              name="levelup-class"
              checked={target.kind === "new"}
              disabled={!newId || !!reason}
              onChange={() => newId && props.onChange({ kind: "new", classId: newId })}
            />
            <span>{t.newClass}</span>
          </label>
        )}
      </div>
      {others.length > 0 && (
        <div className="field">
          <label htmlFor={`${legend}-new`}>{t.newClassLabel}</label>
          <select
            id={`${legend}-new`}
            className="input"
            value={newId}
            onChange={(e) => {
              const id = e.target.value;
              setPick(id);
              if (!status(id)) props.onChange({ kind: "new", classId: id });
              else if (target.kind === "new")
                props.onChange({ kind: "existing", index: state.classes.length - 1 });
            }}
          >
            {others.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.pt}
                {status(c.id) ? ` — ${t.notAllowed}` : ""}
              </option>
            ))}
          </select>
          {reason && <p className="note">{reason}</p>}
          <p className="note">{t.multiclassRule}</p>
        </div>
      )}
    </fieldset>
  );
}

/** O que a nova classe dá ao entrar por multiclasse: pré-requisitos e proficiências parciais. */
function MulticlassGains(props: { plan: AddClassPlan; edition: "2014" | "2024" }) {
  const { plan } = props;
  const pack = SRD[props.edition];
  const armor = plan.proficiencies.armor.map((id) => t.armorNames[id as keyof typeof t.armorNames] ?? id);
  const weapons = plan.proficiencies.weapons.map((w) =>
    w.type === "category"
      ? t.weaponCategories[w.category as keyof typeof t.weaponCategories]
      : w.type === "weapon"
        ? (pack.items.find((i) => i.id === w.id)?.name.pt ?? w.id)
        : "",
  );
  const tools = plan.proficiencies.tools.map(
    (id) => pack.proficiencies.find((x) => x.id === id)?.name.pt ?? id,
  );
  const gains = [...armor, ...weapons, ...tools];
  return (
    <div className="multiclass-gains">
      <p>{t.prerequisitesOk(plan.checks.map((c) => `${c.name.pt}: ${c.text}`).join("; "))}</p>
      <p>{gains.length ? t.multiclassProfs(gains.join(", ")) : t.multiclassNoProfs}</p>
      {plan.proficiencies.choices.length > 0 && <p className="note">{t.multiclassChoices}</p>}
      <p className="note">{t.noSaves}</p>
    </div>
  );
}
