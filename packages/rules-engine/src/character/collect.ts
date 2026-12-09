import { RAGE_WHENS } from "./barbarian";
import { homebrewResourceEffects } from "./homebrew";
import type {
  Background,
  Choice,
  Class,
  ContentPack,
  Effect,
  Feat,
  Feature,
  Name,
  Race,
  Subclass,
  Subrace,
  Trait,
} from "@dnd/content-schema";
import type { SourceKind, SourceRef } from "../core/contributions";
import { RULESETS, type Ruleset } from "../rulesets";
import type { CharacterState } from "./state";

/** Um efeito ativo, com a origem que o concedeu. */
export interface Granted {
  effect: Effect;
  source: SourceRef;
  /** Nível da classe dona da característica (recursos com escala por nível); `null` fora de classe. */
  classLevel: number | null;
}

/** Uma escolha que o personagem precisa responder, com a origem que a exige. */
export interface ActiveChoice {
  choice: Choice;
  source: SourceRef;
}

/** Algo que o personagem tem, mas cujo efeito mecânico ainda não está (todo) implementado. */
export interface PendingMechanic {
  source: SourceRef;
  mechanics: "partial" | "pending";
}

export interface ResolvedContent {
  ruleset: Ruleset;
  race: Race | undefined;
  subrace: Subrace | undefined;
  /** Classes na mesma ordem de `state.classes`. */
  classes: Array<{ cls: Class | undefined; level: number; subclass: Subclass | undefined }>;
  background: Background | undefined;
}

export interface Collected {
  resolved: ResolvedContent;
  granted: Granted[];
  choices: ActiveChoice[];
  pending: PendingMechanic[];
  /** Características que dependem do mestre ou da cena (`manual`): a ficha mostra, sem conta. */
  manual: SourceRef[];
  /** Talentos obtidos (por antecedente ou por escolha). */
  /** `viaChoice`: escolha que concedeu o talento (`null` = concedido diretamente, ex.: antecedente). */
  feats: Array<{ feat: Feat; variant: string | null; source: SourceRef; viaChoice: string | null }>;
  /**
   * Talentos que dão magias (B-21): `key` identifica cada vez que o talento foi obtido (o id da
   * escolha que o deu, ou o id do talento) e é o `classId` das magias dele em `state.spells`.
   */
  featSpells: Array<{ key: string; feat: Feat; variant: string | null; source: SourceRef }>;
}

/** Recurso da conjuração sem espaço de um talento de magias (B-21). */
export const featSpellResource = (key: string) => `${key}-free-cast`;

const ref = (kind: SourceKind, id: string, name: Name): SourceRef => ({ kind, id, name });

export function resolveContent(state: CharacterState, pack: ContentPack): ResolvedContent {
  const race = pack.races.find((r) => r.id === state.race.raceId);
  return {
    ruleset: RULESETS[pack.edition],
    race,
    subrace: race?.subraces.find((s) => s.id === state.race.subraceId),
    classes: state.classes.map((c) => {
      const cls = pack.classes.find((x) => x.id === c.classId);
      return { cls, level: c.level, subclass: cls?.subclasses.find((s) => s.id === c.subclassId) };
    }),
    background: pack.backgrounds.find((b) => b.id === state.backgroundId),
  };
}

/**
 * Percorre raça, sub-raça, classes (características até o nível atual), subclasse, antecedente,
 * talentos e regras de criação, coletando efeitos, escolhas e pendências — tudo com origem.
 * Respostas a escolhas do tipo "option" e "feat" ativam os efeitos da opção escolhida.
 */
export function collect(state: CharacterState, pack: ContentPack): Collected {
  const resolved = resolveContent(state, pack);
  const out: Collected = {
    resolved,
    granted: [],
    choices: [],
    pending: [],
    manual: [],
    feats: [],
    featSpells: [],
  };

  const grant = (effects: readonly Effect[], source: SourceRef, classLevel: number | null = null) =>
    effects.forEach((effect) => out.granted.push({ effect, source, classLevel }));

  const markPending = (mechanics: Trait["mechanics"], source: SourceRef) => {
    if (mechanics === "partial" || mechanics === "pending") out.pending.push({ source, mechanics });
    if (mechanics === "manual") out.manual.push(source);
  };

  const addChoices = (choices: readonly Choice[], source: SourceRef, classLevel: number | null = null) => {
    for (const choice of choices) {
      out.choices.push({ choice, source });
      const answer = state.choices[choice.id] ?? [];
      if (choice.type === "option") {
        for (const optionId of answer) {
          const option = choice.options.find((o) => o.id === optionId);
          if (!option) continue;
          const optSource = ref("choice", `${choice.id}:${option.id}`, option.name);
          grant(option.effects, optSource, classLevel);
          markPending(option.mechanics, optSource);
        }
      }
      if (choice.type === "feat") {
        for (const featId of answer) addFeat(featId, null, ref("choice", choice.id, source.name), choice.id);
      }
    }
  };

  /** `classLevel`: nível da classe dona da característica — resolve efeitos com escala por nível. */
  const addTrait = (
    trait: Trait | Feature,
    kind: SourceKind,
    prefix: string,
    classLevel: number | null = null,
  ) => {
    const source = ref(kind, `${prefix}/${trait.id}`, trait.name);
    const effects = trait.effects.flatMap((e): Effect[] => {
      if (e.type !== "speed_bonus" || classLevel === null) return [e];
      const reached = e.steps.filter(([l]) => l <= classLevel);
      return reached.length ? [{ ...e, steps: [[1, reached[reached.length - 1]![1]]] }] : [];
    });
    grant(effects, source, classLevel);
    // Escolhas com quantidade por nível (Maestria em Arma): vale o maior degrau alcançado.
    const choices = trait.choices.map((c): Choice => {
      if (c.type !== "weapon_mastery" || !c.chooseByLevel || classLevel === null) return c;
      const step = c.chooseByLevel.filter(([l]) => l <= classLevel).at(-1);
      return step ? { ...c, choose: step[1] } : c;
    });
    addChoices(choices, source, classLevel);
    markPending(trait.mechanics, source);
  };

  /** `viaChoice`: id da escolha que concedeu o talento — prefixa as escolhas do próprio talento. */
  const addFeat = (
    featId: string,
    variant: string | null,
    origin: SourceRef,
    viaChoice: string | null = null,
  ) => {
    const feat = pack.feats.find((f) => f.id === featId);
    if (!feat) return;
    const source = ref("feat", viaChoice ? `${viaChoice}:${feat.id}` : feat.id, feat.name);
    out.feats.push({ feat, variant, source: origin, viaChoice });
    grant(feat.effects, source);
    if (feat.spellGrant) {
      const key = viaChoice ?? feat.id;
      out.featSpells.push({ key, feat, variant, source });
      // A conjuração sem espaço (uma por descanso longo) aparece com os outros recursos.
      grant(
        [
          {
            type: "resource",
            id: featSpellResource(key),
            name: { pt: `${feat.name.pt}: magia sem espaço`, en: `${feat.name.en}: free casting` },
            unit: "uses",
            max: { kind: "table", steps: [[1, 1]] },
            shortRest: "none",
          },
        ],
        source,
      );
    }
    markPending(feat.mechanics, source);
    const prefix = viaChoice ?? feat.id;
    addChoices(
      feat.choices.map((c) => ({ ...c, id: `${prefix}-${c.id}` })),
      source,
    );
  };

  // Regra de criação da edição
  const creation = ref("rule", "creation", { pt: "Criação de personagem", en: "Character creation" });
  grant(resolved.ruleset.creationEffects, creation);
  addChoices(resolved.ruleset.creationChoices, creation);

  // Raça e sub-raça
  const { race, subrace } = resolved;
  if (race) {
    const source = ref("race", race.id, race.name);
    grant(race.effects, source);
    addChoices(race.choices, source);
    race.traits.forEach((t) => addTrait(t, "race", race.id));
  }
  if (race && subrace) {
    const source = ref("subrace", subrace.id, subrace.name);
    grant(subrace.effects, source);
    subrace.traits.forEach((t) => addTrait(t, "subrace", subrace.id));
  }

  // Classes, características até o nível atual e subclasse
  resolved.classes.forEach(({ cls, level, subclass }, index) => {
    if (!cls) return;
    const source = ref("class", cls.id, cls.name);
    // Proficiências: todas as iniciais na primeira classe; nas seguintes, só as da multiclasse (M20).
    const profs = index === 0 ? cls : cls.multiclass;
    const profSource =
      index === 0
        ? source
        : ref("class", cls.id, { pt: `${cls.name.pt} (multiclasse)`, en: `${cls.name.en} (multiclass)` });
    profs.armor.forEach((id) => grant([{ type: "proficiency", kind: "armor", id }], profSource));
    profs.tools.forEach((id) => grant([{ type: "proficiency", kind: "tool", id }], profSource));
    addChoices(profs.choices, profSource);
    cls.features.filter((f) => f.level <= level).forEach((f) => addTrait(f, "class-feature", cls.id, level));
    subclass?.features
      .filter((f) => f.level <= level)
      .forEach((f) => addTrait(f, "subclass", subclass.id, level));

    // Aumentos de atributo (2014) / talentos (2024) e Dádiva Épica (2024), conforme a regra da edição.
    const { ruleset } = resolved;
    for (const l of cls.improvementLevels.filter((x) => x <= level)) {
      const name = {
        pt: `${ruleset.improvementName.pt} (${cls.name.pt} nível ${l})`,
        en: `${ruleset.improvementName.en} (${cls.name.en} level ${l})`,
      };
      const featRule = state.optionalRules.feats && ruleset.optionalFeatChoice;
      addChoices(
        [featRule ? featRule(cls.id, l) : ruleset.improvementChoice(cls.id, l)],
        ref("class-feature", `${cls.id}/improvement-${l}`, name),
      );
    }
    const boon = cls.features.find((f) => f.id === "epic-boon");
    if (ruleset.epicBoonChoice && boon && boon.level <= level) {
      addChoices([ruleset.epicBoonChoice(cls.id)], ref("class-feature", `${cls.id}/epic-boon`, boon.name));
    }
  });

  // Antecedente e talento de origem (2024)
  const { background } = resolved;
  if (background) {
    const source = ref("background", background.id, background.name);
    background.skills.forEach((id) => grant([{ type: "proficiency", kind: "skill", id }], source));
    background.tools.forEach((id) => grant([{ type: "proficiency", kind: "tool", id }], source));
    addChoices(background.choices, source);
    if (background.originFeat) addFeat(background.originFeat.id, background.originFeat.variant, source);
  }

  // Características Homebrew com usos viram recursos (M21).
  for (const { effect, source } of homebrewResourceEffects(state)) grant([effect], source);

  // Fúria ativa: as vantagens e resistências "em Fúria" passam a valer sozinhas.
  if (state.rage)
    out.granted = out.granted.map((g) =>
      "when" in g.effect && g.effect.when && RAGE_WHENS.includes(g.effect.when)
        ? { ...g, effect: { ...g.effect, when: null } }
        : g,
    );
  return out;
}
