import * as Tabs from "@radix-ui/react-tabs";
import type { ContentPack } from "@dnd/content-schema";
import { applyLevelDown, feetToMeters, setHitPoints, type CharacterState } from "@dnd/rules-engine";
import { useContext, useEffect, useId, useReducer, useState } from "react";
import type { LoadedCharacter } from "../../application/characters";
import { errorMessage, useServices } from "../../app/services";
import { MainScreenActive, useShortcut, useShortcutCombo } from "../../app/accessibility";
import { ariaKeys, type ShortcutAction } from "../../app/accessibility-model";
import { Portrait } from "../../components/Portrait";
import { PortraitPicker } from "../../components/PortraitPicker";
import { vitalOf } from "../../components/portraitMotion";
import { PortraitFrameDialog } from "./PortraitFrameDialog";
import { PortraitRigDialog } from "./PortraitRigDialog";
import { StorageError, type Profile } from "../../data/storage";
import { common, frameText, livingText, meters, signed } from "../../i18n/pt-BR/common";
import { creationText } from "../../i18n/pt-BR/creation";
import { sheetText as t } from "../../i18n/pt-BR/sheet";
import { className, raceLabel } from "../library/catalog";
import { EditionContext, Explain } from "./Explain";
import { HomebrewPanel } from "../homebrew/HomebrewPanel";
import { FeatEditor } from "../progression/FeatEditor";
import { FeaturesTab } from "./FeaturesTab";
import { ThemedMain } from "./ThemedSheet";
import { SavesList, SavesPanel } from "./themed/Panels";
import { ThemedHeader } from "./themed/Header";
import { Panel, SectionHead } from "./themed/kit";
import { useSheetLayout } from "../../app/layout";
import { useSheetPrefs, useShowSection, visibleTabs, type SheetTab } from "../../app/sheetPrefs";
import { AbilitiesSection, PassivesSection, PendingSection, SkillsSection } from "./MainSections";
import { HpVessel } from "../../components/HpVessel";
import { PdfActions } from "../pdf/PdfActions";
import { DiceProvider, RollButton } from "../dice/DiceTray";
import { Moments } from "./themed/moments/Moments";
import { RollPanel } from "./themed/RollPanel";
import { FrameDefs } from "./themed/frame";
import { ThreeDiceOverlay } from "../dice/ThreeDiceOverlay";
import { GameIconDefs } from "./themed/gameicons/GameIcon";
import { ProgressionPanel } from "../progression/ProgressionPanel";
import { ResourcesPanel } from "../resources/ResourcesPanel";
import { ConditionsPanel } from "../conditions/ConditionsPanel";
import { HealthPanel } from "../health/HealthPanel";
import { CombatPanel } from "../combat/CombatPanel";
import { AttacksPanel } from "../combat/AttacksPanel";
import { ManeuversPanel } from "../combat/ManeuversPanel";
import { InventoryTab } from "../inventory/InventoryTab";
import { FavoriteSpells, SpellSlotsPanel, SpellsTab } from "../spells/SpellsTab";

import { ConfirmDialog } from "../../components/ConfirmDialog";
import { progressionText as pt } from "../../i18n/pt-BR/progression";

type Message = { kind: "ok" | "error" | "conflict"; text: string } | null;

/** Ficha do personagem (prompt mestre §6). Todos os números vêm do motor e explicam a própria origem. */
export function SheetScreen(props: {
  profile: Profile;
  characterId: string;
  /** Mensagem vinda de outra tela (ex.: "Aldric subiu para o nível 5."). */
  flash?: string | null;
  onBack: () => void;
  onLevelUp: () => void;
}) {
  const { characters, content } = useServices();
  const themed = useSheetLayout() === "themed";
  const [loaded, setLoaded] = useState<LoadedCharacter | null>(null);
  // Abas controladas para os atalhos de teclado (M29): Alt+1…6 abrem a aba (e saem do modo de jogo).
  const [tab, setTab] = useState<SheetTab>("main");
  const active = useContext(MainScreenActive);
  // Organização do perfil (B-23): ordem e abas escondidas; a aba aberta, se escondida, volta à Principal.
  const prefs = useSheetPrefs();
  const tabs = visibleTabs(prefs);
  const showRoll = useShowSection("roll");
  const shownTab: SheetTab = tabs.includes(tab) ? tab : "main";
  const goTab = (k: SheetTab) => {
    if (!tabs.includes(k)) return;
    setTab(k);
  };
  useShortcut("tab.main", () => goTab("main"), active);
  useShortcut("tab.combat", () => goTab("combat"), active);
  useShortcut("tab.spells", () => goTab("spells"), active);
  useShortcut("tab.inventory", () => goTab("inventory"), active);
  useShortcut("tab.features", () => goTab("features"), active);
  useShortcut("tab.story", () => goTab("story"), active);
  // O antigo "modo de jogo" agora é a aba Combate: o atalho leva até ela.
  useShortcut("sheet.gameMode", () => goTab("combat"), active);
  const [message, setMessage] = useState<Message>(props.flash ? { kind: "ok", text: props.flash } : null);
  const [downIndex, setDownIndex] = useState<number | null>(null);
  const [rigOpen, setRigOpen] = useState(false);
  const [frameOpen, setFrameOpen] = useState(false);
  const [version, reload] = useReducer((v: number) => v + 1, 0);

  useEffect(() => {
    let current = true;
    characters
      .load(props.profile.id, props.characterId)
      .then((c) => current && setLoaded(c))
      .catch(
        (e: unknown) =>
          current && setMessage({ kind: "error", text: common.unexpectedError(errorMessage(e)) }),
      );
    return () => {
      current = false;
    };
  }, [characters, props.profile.id, props.characterId, version]);

  /** Grava uma alteração (sempre validada pelo motor; conflito de revisão nunca sobrescreve). */
  async function save(
    next: CharacterState,
    eventType: string,
    okText: string,
    payload: Record<string, unknown> = {},
  ): Promise<boolean> {
    if (!loaded) return false;
    try {
      setLoaded(await characters.update(props.profile.id, next, loaded.record.revision, eventType, payload));
      setMessage({ kind: "ok", text: okText });
      return true;
    } catch (e) {
      if (e instanceof StorageError && e.code === "revision-conflict") {
        setMessage({ kind: "conflict", text: t.conflict });
      } else {
        setMessage({ kind: "error", text: common.unexpectedError(errorMessage(e)) });
      }
      return false;
    }
  }

  if (!loaded) {
    return (
      <main className="page">
        <button className="btn" onClick={props.onBack}>
          {t.back}
        </button>
        {/* Durante o carregamento só erros aparecem; a mensagem de sucesso aparece uma vez, na ficha. */}
        {message && message.kind !== "ok" && (
          <p role="alert" className="alert">
            {message.text}
          </p>
        )}
      </main>
    );
  }

  const { state, sheet } = loaded;
  // SRD + o que veio dos livros do jogador (M33).
  const pack = content.packs[state.edition];
  const classLabel = (c: CharacterState["classes"][number]) => {
    const sub = pack.classes.find((x) => x.id === c.classId)?.subclasses.find((x) => x.id === c.subclassId);
    return `${className(state.edition, c.classId)} ${c.level}${sub ? ` (${sub.name.pt})` : ""}`;
  };
  const multi = state.classes.length > 1;
  const downClass = downIndex === null ? null : state.classes[downIndex];
  const picker = (
    <div className="portrait-picker">
      <PortraitPicker
        profileId={props.profile.id}
        value={state.portrait}
        // Imagem nova: as marcações do retrato vivo eram da outra, então saem junto.
        onChange={(portrait) =>
          void save(
            { ...state, portrait, portraitRig: null, portraitFrame: null },
            "portrait-changed",
            t.portraitSaved,
          )
        }
      />
      {state.portrait && (
        <>
          <button type="button" className="btn" onClick={() => setFrameOpen(true)}>
            {frameText.open}
          </button>
          <button type="button" className="btn" onClick={() => setRigOpen(true)}>
            {livingText.open}
          </button>
        </>
      )}
    </div>
  );
  const rigDialog = state.portrait ? (
    <PortraitRigDialog
      open={rigOpen}
      onOpenChange={setRigOpen}
      profileId={props.profile.id}
      portrait={state.portrait}
      rig={state.portraitRig}
      frame={state.portraitFrame}
      onFrame={() => {
        setRigOpen(false);
        setFrameOpen(true);
      }}
      onSave={async (portraitRig) => {
        await save(
          { ...state, portraitRig },
          "portrait-rig-changed",
          portraitRig ? livingText.saved : livingText.removed,
        );
      }}
    />
  ) : null;
  const frameDialog = state.portrait ? (
    <PortraitFrameDialog
      open={frameOpen}
      onOpenChange={setFrameOpen}
      profileId={props.profile.id}
      portrait={state.portrait}
      frame={state.portraitFrame}
      rig={state.portraitRig}
      onSave={async (portraitFrame, portraitRig) => {
        await save(
          { ...state, portraitFrame, portraitRig },
          "portrait-frame-changed",
          portraitRig ? `${frameText.saved} ${frameText.rigMoved}` : frameText.saved,
        );
      }}
    />
  ) : null;
  const vital = vitalOf(state, sheet.hitPointsMax.total, sheet.health.status);
  const levelUpButton = (
    <button className="btn btn-primary" onClick={props.onLevelUp} disabled={sheet.level >= 20}>
      {pt.levelUp}
    </button>
  );
  const levelDown = (
    <>
      {state.classes.map(
        (c, i) =>
          (c.level > 1 || i > 0) && (
            <button key={c.classId} className="btn" onClick={() => setDownIndex(i)}>
              {multi ? pt.levelDownClass(className(state.edition, c.classId)) : pt.levelDown}
            </button>
          ),
      )}
      {sheet.level >= 20 && <span className="note">{pt.maxLevel}</span>}
    </>
  );
  const pdf = <PdfActions profileId={props.profile.id} state={state} sheet={sheet} pack={pack} />;
  const progression = <ProgressionPanel key={loaded.record.revision} state={state} onSave={save} />;
  const identity = `${raceLabel(state.edition, state.race.raceId, state.race.subraceId)}, ${state.classes
    .map(classLabel)
    .join(" / ")}`;

  const otherTabs = (
    <>
      <Tabs.Content value="combat" className="tab-panel tab-other">
        {themed ? (
          <ThemedCombat loaded={loaded} pack={pack} save={save} />
        ) : (
          <GameMode loaded={loaded} pack={pack} save={save} />
        )}
      </Tabs.Content>
      <Tabs.Content value="inventory" className="tab-panel tab-other">
        <InventoryTab key={loaded.record.revision} state={state} sheet={sheet} pack={pack} save={save} />
      </Tabs.Content>
      <Tabs.Content value="spells" className="tab-panel tab-other">
        <SpellsTab state={state} sheet={sheet} pack={pack} save={save} />
      </Tabs.Content>
      <Tabs.Content value="features" className="tab-panel tab-other">
        <FeaturesTab state={state} pack={pack} save={save} />
        {themed ? (
          <>
            {state.edition === "2014" && state.optionalRules.feats && (
              <Panel as="div" shape="r1" className="tk-wrap">
                <FeatEditor key={loaded.record.revision} state={state} pack={pack} onSave={save} />
              </Panel>
            )}
            <Panel as="div" shape="r2" className="tk-wrap">
              <HomebrewPanel state={state} sheet={sheet} pack={pack} save={save} />
            </Panel>
          </>
        ) : (
          <>
            {state.edition === "2014" && state.optionalRules.feats && (
              <FeatEditor key={loaded.record.revision} state={state} pack={pack} onSave={save} />
            )}
            <HomebrewPanel state={state} sheet={sheet} pack={pack} save={save} />
          </>
        )}
      </Tabs.Content>
      <Tabs.Content value="story" className="tab-panel tab-other">
        {themed ? (
          <Panel as="section" shape="r1" className="tk-wrap tk-story" labelledBy="tk-story">
            <SectionHead id="tk-story">{t.tabs.story}</SectionHead>
            <StoryTab
              key={loaded.record.revision}
              state={state}
              onSave={(next) => save(next, "details-edited", t.story.saved)}
            />
          </Panel>
        ) : (
          <StoryTab
            key={loaded.record.revision}
            state={state}
            onSave={(next) => save(next, "details-edited", t.story.saved)}
          />
        )}
      </Tabs.Content>
    </>
  );
  const status = (
    <div role="status" aria-live="polite">
      {message && (
        <p className={message.kind === "ok" ? "note" : "alert"}>
          {message.text}{" "}
          {message.kind === "conflict" && (
            <button className="btn" onClick={reload}>
              {t.reload}
            </button>
          )}
        </p>
      )}
    </div>
  );
  const downDialog = (
    <ConfirmDialog
      open={downIndex !== null}
      onOpenChange={(open) => !open && setDownIndex(null)}
      title={pt.downTitle(state.name, sheet.level)}
      description={
        downClass && multi
          ? pt.downBodyClass(className(state.edition, downClass.classId), downClass.level)
          : pt.downBody(sheet.level)
      }
      confirmLabel={pt.levelDown}
      onConfirm={() => {
        if (downIndex === null) return;
        const lower = applyLevelDown(state, pack, downIndex);
        setDownIndex(null);
        void save(lower, "level-down", pt.downDone(state.name, sheet.level - 1));
      }}
    />
  );

  if (themed)
    return (
      <EditionContext.Provider value={state.edition}>
        {rigDialog}
        {frameDialog}
        <main className="page sheet tk-page" aria-labelledby="sheet-name" data-vital={sheet.health.status}>
          <GameIconDefs />
          <FrameDefs />
          <DiceProvider profile={props.profile} state={state} sheet={sheet} pack={pack} hideTray>
            <ThreeDiceOverlay />
            <Moments state={state} sheet={sheet} />
            <Tabs.Root value={shownTab} onValueChange={(v) => setTab(v as SheetTab)} className="tk">
              <div className="tk-top">
                <button
                  type="button"
                  className="b tk-back"
                  onClick={props.onBack}
                  aria-label={t.back}
                  title={t.back}
                >
                  ←
                </button>
                <Tabs.List className="tk-tabs" aria-label={t.tabsLabel}>
                  {tabs.map((k) => (
                    <TabTrigger key={k} value={k} label={t.tabs[k]} />
                  ))}
                </Tabs.List>
              </div>
              <ThemedHeader
                profileId={props.profile.id}
                state={state}
                sheet={sheet}
                pack={pack}
                save={save}
                identity={identity}
                more={
                  <>
                    {picker}
                    <div className="sheet-actions">
                      {levelDown}
                      {pdf}
                    </div>
                    {progression}
                  </>
                }
              />
              {status}
              {showRoll && shownTab !== "main" && <RollPanel strip />}
              <Tabs.Content value="main" className="tab-panel">
                <ThemedMain loaded={loaded} pack={pack} save={save} onLevelUp={props.onLevelUp} />
              </Tabs.Content>
              {otherTabs}
            </Tabs.Root>
          </DiceProvider>
          {downDialog}
        </main>
      </EditionContext.Provider>
    );

  return (
    <EditionContext.Provider value={state.edition}>
      {rigDialog}
      {frameDialog}
      <main className="page sheet" aria-labelledby="sheet-name">
        <button className="btn btn-quiet back-link" onClick={props.onBack}>
          {t.back}
        </button>

        <header className="sheet-head">
          <Portrait
            profileId={props.profile.id}
            portrait={state.portrait}
            name={state.name}
            edition={state.edition}
            size="l"
            rig={state.portraitRig}
            frame={state.portraitFrame}
            vital={vital}
          />
          <div className="sheet-identity">
            <h1 id="sheet-name">{state.name}</h1>
            <p>{identity}</p>
            <p>
              <span className="edition" data-edition={state.edition}>
                {common.edition(state.edition)}
              </span>
              <span className="note"> {t.level(sheet.level)}</span>
            </p>
            {picker}
            <div className="sheet-actions">
              {levelUpButton}
              {levelDown}
              {pdf}
            </div>
            {progression}
          </div>
        </header>
        {downDialog}

        {status}

        <DiceProvider profile={props.profile} state={state} sheet={sheet} pack={pack}>
          <ThreeDiceOverlay />
          <Tabs.Root value={shownTab} onValueChange={(v) => setTab(v as SheetTab)} className="sheet-tabs">
            <Tabs.List className="tab-list" aria-label={t.tabsLabel}>
              {tabs.map((k) => (
                <TabTrigger key={k} value={k} label={t.tabs[k]} />
              ))}
            </Tabs.List>

            <Tabs.Content value="main" className="tab-panel">
              <MainTab loaded={loaded} pack={pack} save={save} />
            </Tabs.Content>
            {otherTabs}
          </Tabs.Root>
        </DiceProvider>
      </main>
    </EditionContext.Provider>
  );
}

function MainTab(props: {
  loaded: LoadedCharacter;
  pack: ContentPack;
  save: (
    next: CharacterState,
    eventType: string,
    okText: string,
    payload?: Record<string, unknown>,
  ) => Promise<boolean>;
}) {
  const showPassives = useShowSection("passives");
  const showPending = useShowSection("pending");
  const { state, sheet } = props.loaded;
  const { pack } = props;
  const errors = sheet.issues.filter((i) => i.severity === "error");

  return (
    <div className="sheet-grid">
      {errors.length > 0 && (
        <section className="alert sheet-wide" aria-labelledby="issues-title">
          <h2 id="issues-title" className="mini-title">
            {t.issuesTitle}
          </h2>
          <ul>
            {errors.map((i) => (
              <li key={`${i.code}-${i.path}`}>{i.message}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="sheet-wide" aria-labelledby="vitals-title">
        <h2 id="vitals-title" className="visually-hidden">
          {t.vitals}
        </h2>
        <dl className="vitals">
          <div>
            <dt>{t.acShort}</dt>
            <dd>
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
            </dd>
          </div>
          <div>
            <dt>{t.initiative}</dt>
            <dd>
              <Explain
                label={t.initiative}
                total={sheet.initiative.total}
                contributions={sheet.initiative.contributions}
                official={sheet.initiative.official}
              >
                {signed(sheet.initiative.total)}
              </Explain>
              <RollButton target={{ kind: "initiative" }} label={t.initiative} />
            </dd>
          </div>
          <div>
            <dt>{t.speed}</dt>
            <dd>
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
            </dd>
          </div>
          <div>
            <dt>{t.proficiency}</dt>
            <dd>
              <Explain
                label={t.proficiency}
                total={sheet.proficiencyBonus.total}
                contributions={sheet.proficiencyBonus.contributions}
              >
                {signed(sheet.proficiencyBonus.total)}
              </Explain>
            </dd>
          </div>
          <div>
            <dt>{t.hitDice}</dt>
            <dd className="plain">{sheet.hitDice.map((h) => `${h.count}d${h.die}`).join(" + ")}</dd>
          </div>
          {sheet.darkvisionFt && (
            <div>
              <dt>{t.darkvision}</dt>
              <dd className="plain">{meters(feetToMeters(sheet.darkvisionFt))}</dd>
            </div>
          )}
        </dl>
        <HitPoints
          key={props.loaded.record.revision}
          state={state}
          max={sheet.hitPointsMax}
          pack={pack}
          dead={sheet.health.status === "dead"}
          save={props.save}
        />
        <HealthPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      </section>

      <ConditionsPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <ResourcesPanel state={state} sheet={sheet} pack={pack} save={props.save} />

      <AbilitiesSection sheet={sheet} />

      <SkillsSection sheet={sheet} pack={pack} />

      {showPassives && <PassivesSection sheet={sheet} pack={pack} />}

      {showPending && <PendingSection sheet={sheet} />}
    </div>
  );
}

export function HitPoints(props: {
  /** Ficha temática: o frasco grande já está na coluna de PV. */
  vessel?: boolean;
  state: CharacterState;
  max: LoadedCharacter["sheet"]["hitPointsMax"];
  pack: ContentPack;
  dead: boolean;
  save: (next: CharacterState, eventType: string, okText: string) => Promise<boolean>;
}) {
  const { state, max } = props;
  const [current, setCurrent] = useState(String(state.hitPoints.current ?? max.total));
  const [temp, setTemp] = useState(String(state.hitPoints.temporary));
  const ids = { current: useId(), temp: useId() };
  const parsedCurrent = Number(current);
  const parsedTemp = Number(temp);
  const valid =
    Number.isInteger(parsedCurrent) &&
    parsedCurrent >= 0 &&
    parsedCurrent <= max.total &&
    Number.isInteger(parsedTemp) &&
    parsedTemp >= 0;
  const changed =
    parsedCurrent !== (state.hitPoints.current ?? max.total) || parsedTemp !== state.hitPoints.temporary;

  return (
    <form
      className="hp"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        void props.save(setHitPoints(state, props.pack, parsedCurrent, parsedTemp), "hp-changed", t.hpSaved);
      }}
    >
      {props.vessel !== false && (
        <HpVessel
          current={state.hitPoints.current ?? max.total}
          max={max.total}
          temporary={state.hitPoints.temporary}
          poisoned={state.conditions.some((c) => c.id === "poisoned")}
        />
      )}
      <span className="hp-title">{t.hp}</span>
      <div className="field">
        <label htmlFor={ids.current}>{t.hpCurrent}</label>
        <span className="hp-current">
          <input
            id={ids.current}
            className="input num"
            type="number"
            min={0}
            max={max.total}
            value={current}
            aria-invalid={!valid || undefined}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <span>
            /{" "}
            <Explain
              label={t.hp}
              total={max.total}
              contributions={max.contributions}
              official={max.official}
              absolute
            >
              {max.total}
            </Explain>{" "}
            <span className="note">{t.hpMax}</span>
          </span>
        </span>
      </div>
      <div className="field">
        <label htmlFor={ids.temp}>{t.hpTemp}</label>
        <input
          id={ids.temp}
          className="input num"
          type="number"
          min={0}
          value={temp}
          onChange={(e) => setTemp(e.target.value)}
        />
      </div>
      <button className="btn btn-primary" type="submit" disabled={!valid || !changed || props.dead}>
        {t.hpSave}
      </button>
    </form>
  );
}

/**
 * Aba Combate (era o "modo de jogo", prompt mestre §6): a MESMA ficha numa vista compacta para a
 * mesa — PV, CA, ataques, condições, recursos, descansos e combate. Grava pelo mesmo `save`.
 */
function GameMode(props: {
  loaded: LoadedCharacter;
  pack: ContentPack;
  save: (
    next: CharacterState,
    eventType: string,
    okText: string,
    payload?: Record<string, unknown>,
  ) => Promise<boolean>;
}) {
  const { state, sheet } = props.loaded;
  const { pack } = props;
  return (
    <div className="game-mode" aria-label={t.gameModeTitle} role="region">
      <section className="game-vitals" aria-label={t.vitals}>
        <dl className="vitals">
          <div>
            <dt>{t.acShort}</dt>
            <dd>
              <Explain
                label={t.ac}
                total={sheet.armorClass.total}
                contributions={sheet.armorClass.contributions}
                absolute
              >
                {sheet.armorClass.total}
              </Explain>
            </dd>
          </div>
          <div>
            <dt>{t.initiative}</dt>
            <dd>
              <Explain
                label={t.initiative}
                total={sheet.initiative.total}
                contributions={sheet.initiative.contributions}
                official={sheet.initiative.official}
              >
                {signed(sheet.initiative.total)}
              </Explain>
              <RollButton target={{ kind: "initiative" }} label={t.initiative} />
            </dd>
          </div>
          <div>
            <dt>{t.speed}</dt>
            <dd className="plain">{meters(feetToMeters(sheet.speedFt.total))}</dd>
          </div>
          <div>
            <dt>{t.passive.perception}</dt>
            <dd className="plain">{sheet.passive.perception.total}</dd>
          </div>
        </dl>
        <HitPoints
          key={props.loaded.record.revision}
          state={state}
          max={sheet.hitPointsMax}
          pack={pack}
          dead={sheet.health.status === "dead"}
          save={props.save}
        />
        <HealthPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      </section>
      <section className="panel game-saves" aria-labelledby="game-saves">
        <h2 id="game-saves" className="section-title">
          {t.saves}
        </h2>
        <SavesList sheet={sheet} />
      </section>
      <CombatPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <AttacksPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <ManeuversPanel state={state} sheet={sheet} save={props.save} />
      {sheet.spellcasting.classes.length > 0 && (
        <div className="game-spells">
          <SpellSlotsPanel state={state} sheet={sheet} pack={pack} save={props.save} compact />
          <FavoriteSpells state={state} sheet={sheet} pack={pack} save={props.save} />
        </div>
      )}
      <ConditionsPanel state={state} sheet={sheet} pack={pack} save={props.save} />
      <ResourcesPanel state={state} sheet={sheet} pack={pack} save={props.save} />
    </div>
  );
}

/**
 * Aba Combate na ficha temática: tudo o que se usa na mesa num lugar só (quadro "Aba Combate
 * unificada"). À esquerda o que se faz no turno (ataques, dano e cura, condições, magias); à
 * direita o combate em si, os recursos e as manobras.
 */
function ThemedCombat(props: {
  loaded: LoadedCharacter;
  pack: ContentPack;
  save: (
    next: CharacterState,
    eventType: string,
    okText: string,
    payload?: Record<string, unknown>,
  ) => Promise<boolean>;
}) {
  const { state, sheet } = props.loaded;
  const { pack, save } = props;
  const max = sheet.hitPointsMax.total;
  const hp = state.hitPoints.current ?? max;
  return (
    <div className="tk-combat-tab">
      <div className="tk-col">
        <AttacksPanel state={state} sheet={sheet} pack={pack} save={save} variant="themed" />
        <Panel shape="r2" className="tk-wrap tk-cb-hp" labelledBy="tk-cb-hp">
          <SectionHead
            id="tk-cb-hp"
            extra={
              <span className="num tk-cb-hp-num">
                {hp}
                <span className="soft"> / {max}</span>
              </span>
            }
          >
            {t.themed.damageAndHeal}
          </SectionHead>
          <HealthPanel state={state} sheet={sheet} pack={pack} save={save} variant="themed" />
        </Panel>
        <Panel as="div" shape="r1" className="tk-wrap">
          <ConditionsPanel state={state} sheet={sheet} pack={pack} save={save} />
        </Panel>
        {sheet.spellcasting.classes.length > 0 && (
          <Panel as="div" shape="r2" className="tk-wrap">
            <SpellSlotsPanel state={state} sheet={sheet} pack={pack} save={save} compact />
            <FavoriteSpells state={state} sheet={sheet} pack={pack} save={save} />
          </Panel>
        )}
      </div>
      <div className="tk-col">
        <SavesPanel sheet={sheet} />
        <CombatPanel state={state} sheet={sheet} pack={pack} save={save} variant="themed" />
        <Panel as="div" shape="r1" className="tk-wrap">
          <ResourcesPanel state={state} sheet={sheet} pack={pack} save={save} />
        </Panel>
        <ManeuversPanel state={state} sheet={sheet} save={save} variant="themed" />
      </div>
    </div>
  );
}

function StoryTab(props: { state: CharacterState; onSave: (next: CharacterState) => Promise<boolean> }) {
  const [draft, setDraft] = useState(props.state);
  const dirty = JSON.stringify(draft) !== JSON.stringify(props.state);
  const nameId = useId();
  const field = (key: keyof CharacterState["details"], multiline: boolean) => {
    const id = `${nameId}-${key}`;
    const label = creationText.details[key as keyof typeof creationText.details] as string;
    return (
      <div className="field" key={key}>
        <label htmlFor={id}>{label}</label>
        {multiline ? (
          <textarea
            id={id}
            className="input textarea"
            value={draft.details[key]}
            onChange={(e) => setDraft({ ...draft, details: { ...draft.details, [key]: e.target.value } })}
          />
        ) : (
          <input
            id={id}
            className="input"
            value={draft.details[key]}
            onChange={(e) => setDraft({ ...draft, details: { ...draft.details, [key]: e.target.value } })}
          />
        )}
      </div>
    );
  };
  return (
    <form
      className="step-body"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.name.trim()) void props.onSave({ ...draft, name: draft.name.trim() });
      }}
    >
      <div className="field">
        <label htmlFor={nameId}>{t.story.name}</label>
        <input
          id={nameId}
          className="input"
          maxLength={120}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </div>
      {field("alignment", false)}
      {field("appearance", true)}
      {field("personality", true)}
      {field("ideals", true)}
      {field("bonds", true)}
      {field("flaws", true)}
      {field("backstory", true)}
      {field("notes", true)}
      <div className="step-actions">
        {dirty && <span className="note">{t.story.unsaved}</span>}
        <button className="btn btn-primary" type="submit" disabled={!dirty || !draft.name.trim()}>
          {t.story.saveAll}
        </button>
      </div>
    </form>
  );
}

/** Aba com o atalho na dica e para o leitor de tela (M29). */
function TabTrigger(props: { value: SheetTab; label: string }) {
  const combo = useShortcutCombo(`tab.${props.value}` as ShortcutAction);
  return (
    <Tabs.Trigger
      value={props.value}
      className="tab"
      aria-keyshortcuts={ariaKeys(combo)}
      title={combo ? `${props.label} (${combo})` : undefined}
    >
      {props.label}
    </Tabs.Trigger>
  );
}
