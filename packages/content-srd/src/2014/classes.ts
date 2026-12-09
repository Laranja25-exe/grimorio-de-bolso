import type { Background, Class, WeaponProficiency } from "@dnd/content-schema";
import { idsByCategory } from "../catalogs";
import { meta, n } from "../common";
import { FEATURES_2014 } from "./features";
import { PROGRESSION_2014 } from "./progression";
import { checkPatches, mergeProgression } from "../progression";
import { MECHANICS_2014 as BASE_MECHANICS } from "./mechanics";
import { RESOURCES_2014, SUBCLASS_RESOURCES_2014 } from "./resources";
import { COMBAT_2014 } from "./combat";
import { combinePatches } from "../resources";

const MECHANICS_2014 = combinePatches(
  combinePatches(combinePatches(BASE_MECHANICS, RESOURCES_2014), SUBCLASS_RESOURCES_2014),
  COMBAT_2014,
);

/**
 * Classes do SRD 5.1 — somente dados de nível 1 (v0.1).
 * Conferido com o quadro "Proficiências" de cada classe no Livro do Jogador 2014 do usuário (15/11/2026).
 */
const m = meta("2014");
const simple: WeaponProficiency = { type: "category", category: "simple" };
const martial: WeaponProficiency = { type: "category", category: "martial" };
const w = (...ids: string[]): WeaponProficiency[] => ids.map((id) => ({ type: "weapon", id }));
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
    weapons: [simple, ...w("hand-crossbow", "longsword", "rapier", "shortsword")],
    tools: [],
    choices: [
      skills("bard-skills", 3, "any"),
      {
        id: "bard-instruments",
        type: "proficiency",
        kind: "tool",
        choose: 3,
        from: idsByCategory("2014", "musical-instrument"),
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
    subclassLevel: 1,
  },
  {
    id: "druid",
    ...m,
    kind: "class",
    name: n("Druida", "Druid"),
    hitDie: 8,
    primaryAbilities: { mode: "all", abilities: ["wis"] },
    savingThrows: ["int", "wis"],
    armor: ["light-armor", "medium-armor", "shields"],
    weapons: w(
      "club",
      "dagger",
      "dart",
      "javelin",
      "mace",
      "quarterstaff",
      "scimitar",
      "sickle",
      "sling",
      "spear",
    ),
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
    subclassLevel: 2,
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
    weapons: [simple, ...w("shortsword")],
    tools: [],
    choices: [
      skills("monk-skills", 2, ["acrobatics", "athletics", "history", "insight", "religion", "stealth"]),
      {
        id: "monk-tool",
        type: "proficiency",
        kind: "tool",
        choose: 1,
        from: [...idsByCategory("2014", "artisans-tools"), ...idsByCategory("2014", "musical-instrument")],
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
    spellcasting: { ability: "cha", startsAtLevel: 2 },
    subclassLevel: 3,
  },
  {
    id: "ranger",
    ...m,
    kind: "class",
    name: n("Patrulheiro", "Ranger"),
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
    spellcasting: { ability: "wis", startsAtLevel: 2 },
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
    weapons: [simple, ...w("hand-crossbow", "longsword", "rapier", "shortsword")],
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
        "performance",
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
    weapons: w("dagger", "dart", "sling", "quarterstaff", "light-crossbow"),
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
    subclassLevel: 1,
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
    subclassLevel: 1,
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
    weapons: w("dagger", "dart", "sling", "quarterstaff", "light-crossbow"),
    tools: [],
    choices: [
      skills("wizard-skills", 2, ["arcana", "history", "insight", "investigation", "medicine", "religion"]),
    ],
    spellcasting: { ability: "int", startsAtLevel: 1 },
    subclassLevel: 2,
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
    from: idsByCategory("2014", "musical-instrument"),
  }) as const;
/** Uma perícia da lista da própria classe (Patrulheiro e Ladino). */
const classSkill = (classId: string) => {
  const list = base.find((c) => c.id === classId)!.choices.find((c) => c.id === `${classId}-skills`)!;
  return skills(`${classId}-multiclass-skill`, 1, list.type === "proficiency" ? (list.from as string[]) : []);
};
/**
 * Proficiências de Multiclasse — tabela do LdJ 2014 (cap. 6, p. 165), conferida em 16/11/2026.
 * Pré-requisitos (mesma página) = 13 nos `primaryAbilities` de cada classe.
 */
const MULTICLASS: Record<string, Class["multiclass"]> = {
  barbarian: mc(["shields"], [simple, martial]),
  bard: mc(
    ["light-armor"],
    [],
    [],
    [skills("bard-multiclass-skill", 1, "any"), instrument("bard-multiclass-instrument")],
  ),
  cleric: mc(["light-armor", "medium-armor", "shields"]),
  druid: mc(["light-armor", "medium-armor", "shields"]),
  fighter: mc(["light-armor", "medium-armor", "shields"], [simple, martial]),
  monk: mc([], [simple, ...w("shortsword")]),
  paladin: mc(["light-armor", "medium-armor", "shields"], [simple, martial]),
  ranger: mc(["light-armor", "medium-armor", "shields"], [simple, martial], [], [classSkill("ranger")]),
  rogue: mc(["light-armor"], [], ["thieves-tools"], [classSkill("rogue")]),
  sorcerer: mc(),
  warlock: mc(["light-armor"], [simple]),
  wizard: mc(),
};

export const classes2014: Class[] = base.map((c) =>
  mergeProgression(
    { ...c, ...FEATURES_2014[c.id]!, multiclass: MULTICLASS[c.id]! },
    PROGRESSION_2014[c.id]!,
    MECHANICS_2014[c.id],
  ),
);
checkPatches(classes2014, MECHANICS_2014);

/** Único antecedente do SRD 5.1. Os demais do livro entram por importação de PDF (ADR-001, D-01). */
export const backgrounds2014: Background[] = [
  {
    id: "acolyte",
    ...m,
    kind: "background",
    name: n("Acólito", "Acolyte"),
    skills: ["insight", "religion"],
    tools: [],
    choices: [{ id: "acolyte-languages", type: "language", choose: 2, from: "any" }],
    abilityOptions: null,
    originFeat: null,
  },
];
