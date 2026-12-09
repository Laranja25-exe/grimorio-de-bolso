import type { Background, Class, WeaponProficiency } from "@dnd/content-schema";
import { idsByCategory } from "../catalogs";
import { meta, n } from "../common";
import { FEATURES_2024 } from "./features";
import { PROGRESSION_2024 } from "./progression";
import { checkPatches, mergeProgression } from "../progression";
import { MECHANICS_2024 as BASE_MECHANICS } from "./mechanics";
import { RESOURCES_2024, SUBCLASS_RESOURCES_2024 } from "./resources";
import { COMBAT_2024 } from "./combat";
import { combinePatches } from "../resources";

const MECHANICS_2024 = combinePatches(
  combinePatches(combinePatches(BASE_MECHANICS, RESOURCES_2024), SUBCLASS_RESOURCES_2024),
  COMBAT_2024,
);

/**
 * Classes do SRD 5.2.1 — somente dados de nível 1 (v0.1).
 * Conferido com as tabelas "Traços Básicos" do Livro do Jogador 2024 do usuário (15/11/2026).
 * Em 2024 todas as subclasses começam no nível 3, e Paladino e Guardião conjuram desde o nível 1.
 */
const m = meta("2024");
const simple: WeaponProficiency = { type: "category", category: "simple" };
const martial: WeaponProficiency = { type: "category", category: "martial" };
const skills = (id: string, choose: number, from: string[] | "any") =>
  ({ id, type: "proficiency", kind: "skill", choose, from }) as const;

type BaseClass = Omit<
  Class,
  "subclassLabel" | "features" | "subclasses" | "improvementLevels" | "multiclass"
>;

const base: BaseClass[] = [
  {
    id: "barbarian",
    ...m,
    kind: "class",
    name: n("Bárbaro", "Barbarian"),
    hitDie: 12,
    primaryAbilities: { mode: "all", abilities: ["str"] },
    savingThrows: ["str", "con"],
    armor: ["light-armor", "medium-armor", "shields"],
    weapons: [simple, martial],
    tools: [],
    choices: [
      skills("barbarian-skills", 2, [
        "animal-handling",
        "athletics",
        "intimidation",
        "nature",
        "perception",
        "survival",
      ]),
    ],
    spellcasting: null,
    subclassLevel: 3,
  },
  {
    id: "bard",
    ...m,
    kind: "class",
    name: n("Bardo", "Bard"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["cha"] },
    savingThrows: ["dex", "cha"],
    armor: ["light-armor"],
    weapons: [simple],
    tools: [],
    choices: [
      skills("bard-skills", 3, "any"),
      {
        id: "bard-instruments",
        type: "proficiency",
        kind: "tool",
        choose: 3,
        from: idsByCategory("2024", "musical-instrument"),
      },
    ],
    spellcasting: { ability: "cha", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "cleric",
    ...m,
    kind: "class",
    name: n("Clérigo", "Cleric"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["wis"] },
    savingThrows: ["wis", "cha"],
    armor: ["light-armor", "medium-armor", "shields"],
    weapons: [simple],
    tools: [],
    choices: [skills("cleric-skills", 2, ["history", "insight", "medicine", "persuasion", "religion"])],
    spellcasting: { ability: "wis", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "druid",
    ...m,
    kind: "class",
    name: n("Druida", "Druid"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["wis"] },
    savingThrows: ["int", "wis"],
    armor: ["light-armor", "shields"],
    weapons: [simple],
    tools: ["herbalism-kit"],
    choices: [
      skills("druid-skills", 2, [
        "arcana",
        "animal-handling",
        "insight",
        "medicine",
        "nature",
        "perception",
        "religion",
        "survival",
      ]),
    ],
    spellcasting: { ability: "wis", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "fighter",
    ...m,
    kind: "class",
    name: n("Guerreiro", "Fighter"),
    hitDie: 10,
    primaryAbilities: { mode: "any", abilities: ["str", "dex"] },
    savingThrows: ["str", "con"],
    armor: ["light-armor", "medium-armor", "heavy-armor", "shields"],
    weapons: [simple, martial],
    tools: [],
    choices: [
      skills("fighter-skills", 2, [
        "acrobatics",
        "animal-handling",
        "athletics",
        "history",
        "insight",
        "intimidation",
        "perception",
        "persuasion",
        "survival",
      ]),
    ],
    spellcasting: null,
    subclassLevel: 3,
  },
  {
    id: "monk",
    ...m,
    kind: "class",
    name: n("Monge", "Monk"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["dex", "wis"] },
    savingThrows: ["str", "dex"],
    armor: [],
    weapons: [simple, { type: "category-with-property", category: "martial", anyOfProperties: ["light"] }],
    tools: [],
    choices: [
      skills("monk-skills", 2, ["acrobatics", "athletics", "history", "insight", "religion", "stealth"]),
      {
        id: "monk-tool",
        type: "proficiency",
        kind: "tool",
        choose: 1,
        from: [...idsByCategory("2024", "artisans-tools"), ...idsByCategory("2024", "musical-instrument")],
      },
    ],
    spellcasting: null,
    subclassLevel: 3,
  },
  {
    id: "paladin",
    ...m,
    kind: "class",
    name: n("Paladino", "Paladin"),
    hitDie: 10,
    primaryAbilities: { mode: "all", abilities: ["str", "cha"] },
    savingThrows: ["wis", "cha"],
    armor: ["light-armor", "medium-armor", "heavy-armor", "shields"],
    weapons: [simple, martial],
    tools: [],
    choices: [
      skills("paladin-skills", 2, [
        "athletics",
        "insight",
        "intimidation",
        "medicine",
        "persuasion",
        "religion",
      ]),
    ],
    spellcasting: { ability: "cha", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "ranger",
    ...m,
    kind: "class",
    name: n("Guardião", "Ranger"),
    hitDie: 10,
    primaryAbilities: { mode: "all", abilities: ["dex", "wis"] },
    savingThrows: ["str", "dex"],
    armor: ["light-armor", "medium-armor", "shields"],
    weapons: [simple, martial],
    tools: [],
    choices: [
      skills("ranger-skills", 3, [
        "animal-handling",
        "athletics",
        "insight",
        "investigation",
        "nature",
        "perception",
        "stealth",
        "survival",
      ]),
    ],
    spellcasting: { ability: "wis", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "rogue",
    ...m,
    kind: "class",
    name: n("Ladino", "Rogue"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["dex"] },
    savingThrows: ["dex", "int"],
    armor: ["light-armor"],
    weapons: [
      simple,
      { type: "category-with-property", category: "martial", anyOfProperties: ["finesse", "light"] },
    ],
    tools: ["thieves-tools"],
    choices: [
      skills("rogue-skills", 4, [
        "acrobatics",
        "athletics",
        "deception",
        "insight",
        "intimidation",
        "investigation",
        "perception",
        "persuasion",
        "sleight-of-hand",
        "stealth",
      ]),
    ],
    spellcasting: null,
    subclassLevel: 3,
  },
  {
    id: "sorcerer",
    ...m,
    kind: "class",
    name: n("Feiticeiro", "Sorcerer"),
    hitDie: 6,
    primaryAbilities: { mode: "all", abilities: ["cha"] },
    savingThrows: ["con", "cha"],
    armor: [],
    weapons: [simple],
    tools: [],
    choices: [
      skills("sorcerer-skills", 2, [
        "arcana",
        "deception",
        "insight",
        "intimidation",
        "persuasion",
        "religion",
      ]),
    ],
    spellcasting: { ability: "cha", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "warlock",
    ...m,
    kind: "class",
    name: n("Bruxo", "Warlock"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["cha"] },
    savingThrows: ["wis", "cha"],
    armor: ["light-armor"],
    weapons: [simple],
    tools: [],
    choices: [
      skills("warlock-skills", 2, [
        "arcana",
        "deception",
        "history",
        "intimidation",
        "investigation",
        "nature",
        "religion",
      ]),
    ],
    spellcasting: { ability: "cha", startsAtLevel: 1 },
    subclassLevel: 3,
  },
  {
    id: "wizard",
    ...m,
    kind: "class",
    name: n("Mago", "Wizard"),
    hitDie: 6,
    primaryAbilities: { mode: "all", abilities: ["int"] },
    savingThrows: ["int", "wis"],
    armor: [],
    weapons: [simple],
    tools: [],
    choices: [
      skills("wizard-skills", 2, [
        "arcana",
        "history",
        "insight",
        "investigation",
        "medicine",
        "nature",
        "religion",
      ]),
    ],
    spellcasting: { ability: "int", startsAtLevel: 1 },
    subclassLevel: 3,
  },
];

const mc = (
  armor: string[] = [],
  weapons: WeaponProficiency[] = [],
  tools: string[] = [],
  choices: Class["multiclass"]["choices"] = [],
): Class["multiclass"] => ({ armor, weapons, tools, choices });
const instrument = (id: string) =>
  ({
    id,
    type: "proficiency",
    kind: "tool",
    choose: 1,
    from: idsByCategory("2024", "musical-instrument"),
  }) as const;
/** Uma perícia da lista da própria classe (Patrulheiro e Ladino). */
const classSkill = (classId: string) => {
  const list = base.find((c) => c.id === classId)!.choices.find((c) => c.id === `${classId}-skills`)!;
  return skills(`${classId}-multiclass-skill`, 1, list.type === "proficiency" ? (list.from as string[]) : []);
};
/**
 * "Como um Personagem Multiclasse" de cada classe no LdJ 2024 (cap. 3), conferido em 16/11/2026.
 * Pré-requisito (cap. 2, p. 44): 13 no atributo primário da nova classe e das atuais.
 * As armas simples já vêm de qualquer classe inicial, por isso só aparecem as marciais.
 */
const MULTICLASS: Record<string, Class["multiclass"]> = {
  barbarian: mc(["shields"], [martial]),
  bard: mc(
    ["light-armor"],
    [],
    [],
    [skills("bard-multiclass-skill", 1, "any"), instrument("bard-multiclass-instrument")],
  ),
  cleric: mc(["light-armor", "medium-armor", "shields"]),
  druid: mc(["light-armor", "shields"]),
  fighter: mc(["light-armor", "medium-armor", "shields"], [martial]),
  monk: mc(),
  paladin: mc(["light-armor", "medium-armor", "shields"], [martial]),
  ranger: mc(["light-armor", "medium-armor", "shields"], [martial], [], [classSkill("ranger")]),
  rogue: mc(["light-armor"], [], ["thieves-tools"], [classSkill("rogue")]),
  sorcerer: mc(),
  warlock: mc(["light-armor"]),
  wizard: mc(),
};

export const classes2024: Class[] = base.map((c) =>
  mergeProgression(
    { ...c, ...FEATURES_2024[c.id]!, multiclass: MULTICLASS[c.id]! },
    PROGRESSION_2024[c.id]!,
    MECHANICS_2024[c.id],
  ),
);
checkPatches(classes2024, MECHANICS_2024);

/** Antecedentes do SRD 5.2.1. Os demais do livro entram por importação de PDF (ADR-001, D-01). */
export const backgrounds2024: Background[] = [
  {
    id: "acolyte",
    ...m,
    kind: "background",
    name: n("Acólito", "Acolyte"),
    skills: ["insight", "religion"],
    tools: ["calligraphers-supplies"],
    choices: [],
    abilityOptions: ["int", "wis", "cha"],
    originFeat: { id: "magic-initiate", variant: "cleric" },
  },
  {
    id: "criminal",
    ...m,
    kind: "background",
    name: n("Criminoso", "Criminal"),
    skills: ["sleight-of-hand", "stealth"],
    tools: ["thieves-tools"],
    choices: [],
    abilityOptions: ["dex", "con", "int"],
    originFeat: { id: "alert", variant: null },
  },
  {
    id: "sage",
    ...m,
    kind: "background",
    name: n("Sábio", "Sage"),
    skills: ["arcana", "history"],
    tools: ["calligraphers-supplies"],
    choices: [],
    abilityOptions: ["con", "int", "wis"],
    originFeat: { id: "magic-initiate", variant: "wizard" },
  },
  {
    id: "soldier",
    ...m,
    kind: "background",
    name: n("Soldado", "Soldier"),
    skills: ["athletics", "intimidation"],
    tools: [],
    choices: [
      {
        id: "soldier-gaming-set",
        type: "proficiency",
        kind: "tool",
        choose: 1,
        from: idsByCategory("2024", "gaming-set"),
      },
    ],
    abilityOptions: ["str", "dex", "con"],
    originFeat: { id: "savage-attacker", variant: null },
  },
];

/** Talentos de origem e de Estilo de Luta do SRD 5.2.1. Os efeitos mecânicos entram na v0.4 (escopo da v0.1, item B.2). */
export { feats2024 } from "./feats";
