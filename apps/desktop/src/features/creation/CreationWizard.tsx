import type { ContentPack, Edition } from "@dnd/content-schema";
import {
  choiceOptions,
  collect,
  deriveSheet,
  feetToMeters,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { SpellPicker } from "../spells/SpellPicker";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { RuleViolationError } from "../../application/characters";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { PortraitPicker } from "../../components/PortraitPicker";
import { Portrait } from "../../components/Portrait";
import { Seal } from "../../components/Seal";
import type { Profile } from "../../data/storage";
import { common, meters, signed } from "../../i18n/pt-BR/common";
import { creationText as t } from "../../i18n/pt-BR/creation";
import { raceLabel, weaponLabel } from "../library/catalog";
import { AbilitiesStep } from "./AbilitiesStep";
import { alreadyHave, ChoiceField } from "./ChoiceField";
import {
  ABILITY_LABELS,
  newDraft,
  pruneChoices,
  STEPS,
  stepForIssue,
  stepForSource,
  type StepId,
  withBookMark,
} from "./draft";
import {
  applyKitValue,
  initialKitValue,
  kitValueProblem,
  StartingKitPicker,
  type KitValue,
} from "../inventory/StartingKit";
import { kitText as kt } from "../../i18n/pt-BR/inventory";

/** Passo do equipamento inicial (classe e antecedente). */
function EquipmentStep(props: {
  draft: CharacterState;
  pack: ContentPack;
  value: KitValue | null;
  skip: boolean;
  onChange: (v: KitValue) => void;
  onSkip: (skip: boolean) => void;
}) {
  if (!props.draft.classes[0]?.classId || !props.draft.backgroundId || !props.value)
    return <p className="note">{t.equipmentFirst}</p>;
  const problem = kitValueProblem(props.draft, props.pack, props.value);
  return (
    <>
      <label className="choice-option">
        <input type="checkbox" checked={props.skip} onChange={(e) => props.onSkip(e.target.checked)} />
        {kt.skip}
      </label>
      {!props.skip && (
        <>
          <StartingKitPicker
            state={props.draft}
            pack={props.pack}
            value={props.value}
            onChange={props.onChange}
          />
          {problem && (
            <p className="note" role="status">
              {t.equipmentPending(problem)}
            </p>
          )}
        </>
      )}
    </>
  );
}

/** Assistente de criação (nível 1). Cada mudança passa pelo motor; criar só é possível sem erros. */
export function CreationWizard(props: {
  profile: Profile;
  /** `levelUp`: criação acima do nível 1 — a aplicação segue para as subidas de nível. */
  onDone: (message: string | null, levelUp?: { characterId: string; targetLevel: number } | null) => void;
}) {
  const { characters, content } = useServices();
  const [draft, setDraft] = useState<CharacterState | null>(null);
  const [step, setStep] = useState<StepId>("edition");
  const [visited, setVisited] = useState<ReadonlySet<StepId>>(() => new Set(["edition"]));
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [startLevel, setStartLevel] = useState(1);
  // Equipamento inicial: guardado aqui e colocado na ficha ao criar. Recomeça quando a classe, o
  // antecedente ou a edição mudam (as opções são outras).
  const kitKey = draft ? `${draft.edition}|${draft.classes[0]?.classId}|${draft.backgroundId}` : "";
  const [kit, setKit] = useState<{ key: string; value: KitValue | null; skip: boolean }>({
    key: "",
    value: null,
    skip: false,
  });
  if (draft && kit.key !== kitKey) {
    const p = content.packs[draft.edition];
    setKit({ key: kitKey, value: initialKitValue(draft, p), skip: false });
  }
  const headingRef = useRef<HTMLHeadingElement>(null);

  const pack: ContentPack | null = draft ? content.packs[draft.edition] : null;
  const derived = useMemo(() => {
    if (!draft || !pack) return null;
    const collected = collect(draft, pack);
    return { collected, sheet: deriveSheet(draft, pack) };
  }, [draft, pack]);

  const update = (next: CharacterState) => setDraft(pack ? pruneChoices(next, pack) : next);

  // Ao trocar de passo, leva o foco ao título (leitores de tela anunciam a mudança).
  // Feito logo após a renderização — sem atraso, para não roubar o foco de quem já começou a digitar.
  const focusOnStep = useRef(false);
  useEffect(() => {
    if (focusOnStep.current) headingRef.current?.focus();
    focusOnStep.current = false;
  }, [step]);
  const goTo = (s: StepId) => {
    focusOnStep.current = true;
    setVisited((v) => new Set([...v, step, s]));
    setStep(s);
  };

  const errors = derived?.sheet.issues.filter((i) => i.severity === "error") ?? [];
  const nameMissing = !draft?.name.trim();
  const issuesByStep = new Map<StepId, number>();
  for (const issue of errors) {
    const s = stepForIssue(issue, derived!.collected.choices);
    issuesByStep.set(s, (issuesByStep.get(s) ?? 0) + 1);
  }
  if (draft && nameMissing) issuesByStep.set("details", (issuesByStep.get("details") ?? 0) + 1);
  // Equipamento com escolha faltando: pendência (antes era descartado em silêncio ao criar).
  const kitPending = draft && pack && kit.value && !kit.skip ? kitValueProblem(draft, pack, kit.value) : null;
  if (kitPending) issuesByStep.set("equipment", (issuesByStep.get("equipment") ?? 0) + 1);

  const index = STEPS.indexOf(step);
  const canCreate = draft !== null && errors.length === 0 && !nameMissing && !kitPending && !busy;

  async function create() {
    if (!draft) return;
    setBusy(true);
    setSaveError(null);
    try {
      const named = { ...draft, name: draft.name.trim() };
      // Só o que está todo escolhido entra; com "pular", nada.
      const withKit = pack && kit.value && !kit.skip ? applyKitValue(named, pack, kit.value) : named;
      const { state } = await characters.create(props.profile.id, withKit);
      props.onDone(
        t.created(state.name),
        startLevel > 1 ? { characterId: state.id, targetLevel: startLevel } : null,
      );
    } catch (e) {
      setSaveError(
        e instanceof RuleViolationError ? e.issues.map((i) => i.message).join(" ") : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }

  const choicesFor = (s: StepId) =>
    derived?.collected.choices.filter((c) => stepForSource(c.source, c.choice) === s) ?? [];

  const renderChoices = (s: StepId) => {
    if (!draft || !pack || !derived) return null;
    return choicesFor(s).map((active) => (
      <ChoiceField
        key={active.choice.id}
        active={active}
        pack={pack}
        options={choiceOptions(active.choice, pack, derived.collected, draft)}
        value={draft.choices[active.choice.id] ?? []}
        alreadyHave={alreadyHave(active, derived.collected.choices, draft, pack)}
        onChange={(value) => update({ ...draft, choices: { ...draft.choices, [active.choice.id]: value } })}
      />
    ));
  };

  return (
    <main className="page creation" aria-labelledby="creation-title">
      <div className="page-head">
        <h1 id="creation-title">{t.title}</h1>
        <button className="btn" onClick={() => (draft ? setConfirmCancel(true) : props.onDone(null))}>
          {t.cancel}
        </button>
      </div>

      <div className="creation-layout">
        <nav aria-label={t.stepsNav}>
          <ol className="steps">
            {STEPS.map((s, i) => {
              const n = issuesByStep.get(s) ?? 0;
              const reachable = s === "edition" || draft !== null;
              return (
                <li key={s}>
                  <button
                    className="step-link"
                    aria-current={s === step ? "step" : undefined}
                    disabled={!reachable}
                    onClick={() => goTo(s)}
                  >
                    <span className="step-num">{i + 1}</span>
                    <span>
                      {t.steps[s]}
                      {draft && s !== "review" && (n > 0 || visited.has(s)) && (
                        <span className="step-status">{n > 0 ? t.stepIssues(n) : t.stepDone}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section className="step-panel" aria-labelledby="step-title">
          <h2 id="step-title" ref={headingRef} tabIndex={-1}>
            {t.steps[step]}
          </h2>

          {step === "edition" && (
            <EditionStep
              value={draft?.edition ?? null}
              onChange={(e) => {
                setDraft(newDraft(e));
              }}
            />
          )}

          {step === "race" && draft && pack && (
            <div className="step-body">
              <Select
                label={t.race.label}
                value={draft.race.raceId}
                options={pack.races.map((r) => [r.id, withBookMark(r.id, r.name.pt)])}
                onChange={(raceId) => {
                  const race = pack.races.find((r) => r.id === raceId);
                  update({
                    ...draft,
                    race: {
                      raceId,
                      subraceId: null,
                      size: race?.sizeOptions.includes("medium")
                        ? "medium"
                        : (race?.sizeOptions[0] ?? "medium"),
                    },
                  });
                }}
              />
              {(() => {
                const race = pack.races.find((r) => r.id === draft.race.raceId);
                if (!race) return null;
                return (
                  <>
                    {race.subraces.length > 0 && (
                      <Select
                        label={race.subraceLabel?.pt ?? ""}
                        value={draft.race.subraceId ?? ""}
                        options={race.subraces.map((s) => [s.id, withBookMark(s.id, s.name.pt)])}
                        onChange={(id) =>
                          update({ ...draft, race: { ...draft.race, subraceId: id || null } })
                        }
                      />
                    )}
                    {race.sizeOptions.length > 1 && (
                      <Select
                        label={t.race.size}
                        value={draft.race.size}
                        options={race.sizeOptions.map((s) => [s, t.race.sizes[s]!])}
                        onChange={(size) =>
                          update({
                            ...draft,
                            race: { ...draft.race, size: size as CharacterState["race"]["size"] },
                          })
                        }
                      />
                    )}
                    <p className="note">
                      {t.race.sizes[draft.race.size]}. {t.race.speed(meters(feetToMeters(race.speedFt)))}.
                    </p>
                    <TraitList
                      title={t.race.traits}
                      traits={[
                        ...race.traits,
                        ...(race.subraces.find((s) => s.id === draft.race.subraceId)?.traits ?? []),
                      ]}
                    />
                  </>
                );
              })()}
              {renderChoices("race")}
            </div>
          )}

          {step === "background" && draft && pack && (
            <div className="step-body">
              <Select
                label={t.background.label}
                value={draft.backgroundId}
                options={pack.backgrounds.map((b) => [b.id, withBookMark(b.id, b.name.pt)])}
                onChange={(backgroundId) =>
                  update({
                    ...draft,
                    backgroundId,
                    backgroundAbilityBonuses: draft.edition === "2024" ? {} : null,
                  })
                }
              />
              {(() => {
                const bg = pack.backgrounds.find((b) => b.id === draft.backgroundId);
                if (!bg) return null;
                const skill = (id: string) => pack.skills.find((s) => s.id === id)?.name.pt ?? id;
                const tool = (id: string) => pack.proficiencies.find((p) => p.id === id)?.name.pt ?? id;
                const feat = bg.originFeat && pack.feats.find((f) => f.id === bg.originFeat!.id);
                const variant = feat?.variants.find((v) => v.id === bg.originFeat?.variant);
                return (
                  <dl className="facts">
                    <dt>{t.background.skills}</dt>
                    <dd>{bg.skills.map(skill).join(", ")}</dd>
                    {bg.tools.length > 0 && (
                      <>
                        <dt>{t.background.tools}</dt>
                        <dd>{bg.tools.map(tool).join(", ")}</dd>
                      </>
                    )}
                    {feat && (
                      <>
                        <dt>{t.background.feat}</dt>
                        <dd>
                          {withBookMark(feat.id, feat.name.pt)}
                          {variant && ` (${variant.name.pt})`}{" "}
                          <span className="owned">({t.race.pending})</span>
                        </dd>
                      </>
                    )}
                    {bg.abilityOptions && (
                      <>
                        <dt>{t.background.abilityOptions}</dt>
                        <dd>{bg.abilityOptions.map((a) => ABILITY_LABELS[a].long).join(", ")}</dd>
                      </>
                    )}
                  </dl>
                );
              })()}
              {renderChoices("background")}
            </div>
          )}

          {step === "class" && draft && pack && (
            <div className="step-body">
              <Select
                label={t.cls.label}
                value={draft.classes[0]!.classId}
                options={pack.classes.map((c) => [c.id, c.name.pt])}
                onChange={(classId) =>
                  update({ ...draft, classes: [{ classId, level: 1, subclassId: null, hitPointRolls: [] }] })
                }
              />
              {(() => {
                const cls = pack.classes.find((c) => c.id === draft.classes[0]!.classId);
                if (!cls) return null;
                return (
                  <>
                    <p className="note">
                      {t.cls.hitDie(cls.hitDie)}. {t.cls.saves}:{" "}
                      {cls.savingThrows.map((a) => ABILITY_LABELS[a].long).join(" e ")}.
                    </p>
                    {cls.subclassLevel === 1 && (
                      <Select
                        label={cls.subclassLabel.pt}
                        value={draft.classes[0]!.subclassId ?? ""}
                        options={cls.subclasses.map((s) => [s.id, withBookMark(s.id, s.name.pt)])}
                        onChange={(id) =>
                          update({ ...draft, classes: [{ ...draft.classes[0]!, subclassId: id || null }] })
                        }
                      />
                    )}
                    <TraitList
                      title={t.cls.features}
                      traits={[
                        ...cls.features,
                        ...(cls.subclasses.find((s) => s.id === draft.classes[0]!.subclassId)?.features ??
                          []),
                      ].filter((f) => f.level === 1)}
                    />
                    <Select
                      label={t.cls.startLevel}
                      value={String(startLevel)}
                      options={Array.from({ length: 20 }, (_, i) => [String(i + 1), String(i + 1)])}
                      onChange={(v) => setStartLevel(Number(v) || 1)}
                    />
                    <p className="note">{t.cls.startLevelHelp(startLevel)}</p>
                  </>
                );
              })()}
              {renderChoices("class")}
            </div>
          )}

          {step === "abilities" && draft && pack && derived && (
            <AbilitiesStep
              draft={draft}
              sheet={derived.sheet}
              background={pack.backgrounds.find((b) => b.id === draft.backgroundId)}
              onChange={update}
            />
          )}

          {step === "spells" && draft && pack && <SpellPicker state={draft} pack={pack} onChange={update} />}
          {step === "equipment" && draft && pack && (
            <EquipmentStep
              draft={draft}
              pack={pack}
              value={kit.value}
              skip={kit.skip}
              onChange={(value) => setKit({ ...kit, value })}
              onSkip={(skip) => setKit({ ...kit, skip })}
            />
          )}
          {step === "details" && draft && (
            <DetailsStep draft={draft} profileId={props.profile.id} onChange={setDraft} />
          )}

          {step === "review" && draft && pack && derived && (
            <ReviewStep
              draft={draft}
              pack={pack}
              sheet={derived.sheet}
              nameMissing={nameMissing}
              kitPending={kitPending}
              goTo={goTo}
              stepOf={(issue) => stepForIssue(issue, derived.collected.choices)}
            />
          )}

          {saveError && (
            <p role="alert" className="alert">
              {saveError}
            </p>
          )}

          <div className="step-actions">
            {index > 0 && (
              <button className="btn" onClick={() => goTo(STEPS[index - 1]!)}>
                {t.back}
              </button>
            )}
            {step !== "review" && (
              <button className="btn btn-primary" disabled={!draft} onClick={() => goTo(STEPS[index + 1]!)}>
                {t.next}
              </button>
            )}
            {step === "review" && (
              <button className="btn btn-primary" disabled={!canCreate} onClick={() => void create()}>
                {t.create}
              </button>
            )}
          </div>
        </section>

        {draft && pack && derived && (
          <LivePanel draft={draft} pack={pack} sheet={derived.sheet} profileId={props.profile.id} />
        )}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={t.discardTitle}
        description={t.discardText}
        confirmLabel={t.discard}
        onConfirm={() => props.onDone(null)}
      />
    </main>
  );
}

function Select(props: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <select id={id} className="select" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">—</option>
        {props.options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TraitList(props: {
  title: string;
  traits: Array<{ id: string; name: { pt: string }; mechanics: string }>;
}) {
  if (props.traits.length === 0) return null;
  return (
    <div>
      <h3 className="mini-title">{props.title}</h3>
      <ul className="trait-list">
        {props.traits.map((tr) => (
          <li key={tr.id}>
            {tr.name.pt}
            {(tr.mechanics === "pending" || tr.mechanics === "partial") && (
              <span className="owned"> ({t.race.pending})</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function EditionStep(props: { value: Edition | null; onChange: (e: Edition) => void }) {
  return (
    <div className="step-body">
      <fieldset className="choice">
        <legend>{t.edition.prompt}</legend>
        <div className="choice-options">
          {(["2014", "2024"] as const).map((e) => (
            <label key={e} className="choice-option edition-option">
              <input
                type="radio"
                name="edition"
                checked={props.value === e}
                onChange={() => props.onChange(e)}
              />
              <Seal name={e === "2014" ? "1" : "2"} edition={e} small />
              <span>
                <strong>{common.edition(e)}</strong>
                <span className="owned"> {t.edition[e]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="note">{t.edition.help}</p>
      {props.value && <p className="note">{t.edition.changeWarning}</p>}
    </div>
  );
}

function DetailsStep(props: {
  draft: CharacterState;
  profileId: string;
  onChange: (d: CharacterState) => void;
}) {
  const { draft } = props;
  const ids = { name: useId(), help: useId() };
  const detail = (key: keyof CharacterState["details"], multiline: boolean) => (
    <TextField
      key={key}
      label={t.details[key as keyof typeof t.details] as string}
      value={draft.details[key]}
      multiline={multiline}
      onChange={(v) => props.onChange({ ...draft, details: { ...draft.details, [key]: v } })}
    />
  );
  return (
    <div className="step-body">
      <div className="field">
        <label htmlFor={ids.name}>{t.details.name}</label>
        <input
          id={ids.name}
          className="input"
          value={draft.name}
          maxLength={120}
          aria-invalid={!draft.name.trim() || undefined}
          aria-describedby={!draft.name.trim() ? ids.help : undefined}
          onChange={(e) => props.onChange({ ...draft, name: e.target.value })}
        />
        {!draft.name.trim() && (
          <p id={ids.help} className="note">
            {t.details.nameRequired}
          </p>
        )}
      </div>
      <div className="portrait-row">
        <Portrait
          profileId={props.profileId}
          portrait={draft.portrait}
          name={draft.name || "?"}
          edition={draft.edition}
        />
        <PortraitPicker
          profileId={props.profileId}
          value={draft.portrait}
          onChange={(portrait) => props.onChange({ ...draft, portrait })}
        />
      </div>
      {detail("alignment", false)}
      {detail("appearance", true)}
      {detail("personality", true)}
      {detail("ideals", true)}
      {detail("bonds", true)}
      {detail("flaws", true)}
      {detail("backstory", true)}
    </div>
  );
}

function TextField(props: {
  label: string;
  value: string;
  multiline: boolean;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      {props.multiline ? (
        <textarea
          id={id}
          className="input textarea"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className="input"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function ReviewStep(props: {
  draft: CharacterState;
  pack: ContentPack;
  sheet: DerivedSheet;
  nameMissing: boolean;
  kitPending: string | null;
  goTo: (s: StepId) => void;
  stepOf: (issue: DerivedSheet["issues"][number]) => StepId;
}) {
  const { sheet, pack } = props;
  const errors = sheet.issues.filter((i) => i.severity === "error");
  const warnings = sheet.issues.filter((i) => i.severity === "warning");
  const nameOf = (list: Array<{ id: string; name: { pt: string } }>) => (id: string) =>
    list.find((x) => x.id === id)?.name.pt ?? id;
  const row = (label: string, value: ReactNode) => (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );

  return (
    <div className="step-body">
      {errors.length === 0 && !props.nameMissing && !props.kitPending ? (
        <p className="ok-banner">{t.review.ready}</p>
      ) : (
        <div className="alert" role="alert">
          <p>{t.review.errors}</p>
          <ul>
            {props.nameMissing && (
              <li>
                {t.details.nameRequired}{" "}
                <button className="btn btn-quiet" onClick={() => props.goTo("details")}>
                  {t.review.goTo(t.steps.details)}
                </button>
              </li>
            )}
            {props.kitPending && (
              <li>
                {t.equipmentMissing(props.kitPending)}{" "}
                <button className="btn btn-quiet" onClick={() => props.goTo("equipment")}>
                  {t.review.goTo(t.steps.equipment)}
                </button>
              </li>
            )}
            {errors.map((i) => (
              <li key={`${i.code}-${i.path}`}>
                {i.message}{" "}
                <button className="btn btn-quiet" onClick={() => props.goTo(props.stepOf(i))}>
                  {t.review.goTo(t.steps[props.stepOf(i)])}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {warnings.length > 0 && (
        <div>
          <h3 className="mini-title">{t.review.warnings}</h3>
          <ul>
            {warnings.map((w) => (
              <li key={`${w.code}-${w.path}`}>{w.message}</li>
            ))}
          </ul>
        </div>
      )}
      <dl className="facts">
        {row(
          t.review.skills,
          Object.entries(sheet.skills)
            .filter(([, s]) => s.proficient)
            .map(
              ([id, s]) =>
                `${nameOf(pack.skills)(id)} ${signed(s.total)}${s.expertise ? " (especialização)" : ""}`,
            )
            .join(", ") || "—",
        )}
        {row(
          t.review.armor,
          sheet.proficiencies.armor.map((a) => nameOf(pack.proficiencies)(a.id)).join(", ") || "—",
        )}
        {row(
          t.review.weapons,
          sheet.proficiencies.weapons.map((w) => weaponLabel(w.weapon, pack)).join(", ") || "—",
        )}
        {row(
          t.review.tools,
          sheet.proficiencies.tools.map((x) => nameOf(pack.proficiencies)(x.id)).join(", ") || "—",
        )}
        {row(
          t.review.languages,
          sheet.proficiencies.languages.map((x) => nameOf(pack.languages)(x.id)).join(", ") || "—",
        )}
        {sheet.feats.length > 0 &&
          row(
            t.review.feats,
            sheet.feats
              .map((f) => {
                const v = pack.feats.find((x) => x.id === f.id)?.variants.find((x) => x.id === f.variant);
                const name = withBookMark(f.id, f.name.pt);
                return v ? `${name} (${v.name.pt})` : name;
              })
              .join(", "),
          )}
      </dl>
      {sheet.pending.length > 0 && (
        <div>
          <h3 className="mini-title">{t.review.pending}</h3>
          <ul className="trait-list">
            {[...new Set(sheet.pending.map((p) => p.source.name.pt))].map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Painel lateral: a ficha calculada pelo motor a cada mudança. */
function LivePanel(props: {
  draft: CharacterState;
  pack: ContentPack;
  sheet: DerivedSheet;
  profileId: string;
}) {
  const { draft, sheet, pack } = props;
  const ready = Boolean(draft.race.raceId && draft.classes[0]!.classId);
  const cls = pack.classes.find((c) => c.id === draft.classes[0]!.classId);
  const stat = (label: string, value: string) => (
    <div>
      <dt>{label}</dt>
      <dd>{ready ? value : "—"}</dd>
    </div>
  );
  const proficientSkills = Object.entries(sheet.skills)
    .filter(([, s]) => s.proficient)
    .map(([id]) => pack.skills.find((s) => s.id === id)?.name.pt ?? id);

  return (
    <aside className="live-panel" aria-label={t.panel.title}>
      <div className="live-head">
        <Portrait
          profileId={props.profileId}
          portrait={draft.portrait}
          name={draft.name || "?"}
          edition={draft.edition}
        />
        <div>
          <p className="live-name">{draft.name.trim() || "—"}</p>
          <p className="note">
            {draft.race.raceId ? raceLabel(draft.edition, draft.race.raceId, draft.race.subraceId) : "—"}
            {cls ? `, ${cls.name.pt} 1` : ""}
          </p>
          <span className="edition" data-edition={draft.edition}>
            {common.edition(draft.edition)}
          </span>
        </div>
      </div>
      <dl className="stats compact">
        {stat(t.panel.ac, String(sheet.armorClass.total))}
        {stat(t.panel.hp, String(sheet.hitPointsMax.total))}
        {stat(t.panel.initiative, signed(sheet.initiative.total))}
        {stat(t.panel.speed, meters(feetToMeters(sheet.speedFt.total)))}
        {stat(t.panel.proficiency, signed(sheet.proficiencyBonus.total))}
        {stat(t.panel.perception, String(sheet.passive.perception.total))}
      </dl>
      <ul className="ability-strip" aria-label="Atributos">
        {Object.entries(sheet.abilities).map(([a, s]) => (
          <li key={a}>
            <span className="note">{ABILITY_LABELS[a as keyof typeof ABILITY_LABELS].short}</span>
            <strong>{draft.abilityScores.base[a as keyof typeof ABILITY_LABELS] ? s.total : "—"}</strong>
            <span className="note">
              {draft.abilityScores.base[a as keyof typeof ABILITY_LABELS] ? signed(s.modifier) : ""}
            </span>
          </li>
        ))}
      </ul>
      {sheet.darkvisionFt && (
        <p className="note">
          {t.panel.darkvision}: {meters(feetToMeters(sheet.darkvisionFt))}
        </p>
      )}
      <p className="note">
        {t.panel.skills}: {proficientSkills.join(", ") || t.panel.none}
      </p>
    </aside>
  );
}
