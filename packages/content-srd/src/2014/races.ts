import type { Race, Trait } from "@dnd/content-schema";
import {
  bonus,
  darkvision,
  descriptiveTrait,
  lang,
  meta,
  n,
  pendingTrait,
  prof,
  advantageTrait,
  rollMode,
} from "../common";
import { dragonbornOptions } from "./dragons";

/**
 * Raças do SRD 5.1. Fonte: SRD 5.1 "Races"; nomes em pt conferidos com o Livro do Jogador 2014 do usuário.
 * Sub-raças fora do SRD (anão da montanha, elfo da floresta, drow…) só entram por importação de PDF (ADR-001, D-01).
 */
const m = meta("2014");

const darkvision60: Trait = {
  id: "darkvision",
  name: n("Visão no Escuro", "Darkvision"),
  effects: [darkvision(60)],
  choices: [],
  mechanics: "complete",
};
// B-12: o imune a sono mágico fica no texto (partial).
const feyAncestry = advantageTrait(
  "fey-ancestry",
  n("Ancestral Feérico", "Fey Ancestry"),
  [rollMode(["save:all"], "contra ser enfeitiçado")],
  "partial",
);

export const races2014: Race[] = [
  {
    id: "dwarf",
    ...m,
    kind: "race",
    name: n("Anão", "Dwarf"),
    sizeOptions: ["medium"],
    speedFt: 25,
    // "Seu deslocamento não é reduzido por usar armadura pesada" (LdJ 2014, Anão).
    effects: [
      bonus("con", 2),
      lang("common"),
      lang("dwarvish"),
      { type: "ignore_heavy_armor_speed_penalty" },
    ],
    choices: [],
    traits: [
      darkvision60,
      advantageTrait(
        "dwarven-resilience",
        n("Resiliência Anã", "Dwarven Resilience"),
        [
          rollMode(["save:all"], "contra veneno"),
          { type: "damage_defense", defense: "resistance", types: ["poison"], when: null },
        ],
        "complete",
      ),
      {
        id: "dwarven-combat-training",
        name: n("Treinamento Anão em Combate", "Dwarven Combat Training"),
        effects: ["battleaxe", "handaxe", "light-hammer", "warhammer"].map((w) => prof("weapon", w)),
        choices: [],
        mechanics: "complete",
      },
      {
        id: "tool-proficiency",
        name: n("Proficiência com Ferramentas", "Tool Proficiency"),
        effects: [],
        choices: [
          {
            id: "dwarf-tool",
            type: "proficiency",
            kind: "tool",
            choose: 1,
            from: ["smiths-tools", "brewers-supplies", "masons-tools"],
          },
        ],
        mechanics: "complete",
      },
      pendingTrait("stonecunning", n("Especialização em Rochas", "Stonecunning")),
    ],
    subraceLabel: n("Sub-raça", "Subrace"),
    subraces: [
      {
        id: "hill-dwarf",
        name: n("Anão da Colina", "Hill Dwarf"),
        effects: [bonus("wis", 1)],
        traits: [
          {
            id: "dwarven-toughness",
            name: n("Tenacidade Anã", "Dwarven Toughness"),
            effects: [{ type: "hp_max_per_level", value: 1 }],
            choices: [],
            mechanics: "complete",
          },
        ],
      },
    ],
  },
  {
    id: "elf",
    ...m,
    kind: "race",
    name: n("Elfo", "Elf"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [bonus("dex", 2), lang("common"), lang("elvish")],
    choices: [],
    traits: [
      darkvision60,
      {
        id: "keen-senses",
        name: n("Sentidos Aguçados", "Keen Senses"),
        effects: [prof("skill", "perception")],
        choices: [],
        mechanics: "complete",
      },
      feyAncestry,
      descriptiveTrait("trance", n("Transe", "Trance")),
    ],
    subraceLabel: n("Sub-raça", "Subrace"),
    subraces: [
      {
        id: "high-elf",
        name: n("Alto Elfo", "High Elf"),
        effects: [bonus("int", 1)],
        traits: [
          {
            id: "elf-weapon-training",
            name: n("Treinamento Élfico com Armas", "Elf Weapon Training"),
            effects: ["longsword", "shortsword", "shortbow", "longbow"].map((w) => prof("weapon", w)),
            choices: [],
            mechanics: "complete",
          },
          pendingTrait("cantrip", n("Truque", "Cantrip")),
          {
            id: "extra-language",
            name: n("Idioma Adicional", "Extra Language"),
            effects: [],
            choices: [{ id: "high-elf-language", type: "language", choose: 1, from: "any" }],
            mechanics: "complete",
          },
        ],
      },
    ],
  },
  {
    id: "halfling",
    ...m,
    kind: "race",
    name: n("Halfling", "Halfling"),
    sizeOptions: ["small"],
    speedFt: 25,
    effects: [bonus("dex", 2), lang("common"), lang("halfling")],
    choices: [],
    traits: [
      pendingTrait("lucky", n("Sortudo", "Lucky")),
      advantageTrait("brave", n("Bravura", "Brave"), [rollMode(["save:all"], "contra ficar amedrontado")]),
      descriptiveTrait("halfling-nimbleness", n("Agilidade Halfling", "Halfling Nimbleness")),
    ],
    subraceLabel: n("Sub-raça", "Subrace"),
    subraces: [
      {
        id: "lightfoot",
        name: n("Pés-Leves", "Lightfoot"),
        effects: [bonus("cha", 1)],
        traits: [descriptiveTrait("naturally-stealthy", n("Furtividade Natural", "Naturally Stealthy"))],
      },
    ],
  },
  {
    id: "human",
    ...m,
    kind: "race",
    name: n("Humano", "Human"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [
      bonus("str", 1),
      bonus("dex", 1),
      bonus("con", 1),
      bonus("int", 1),
      bonus("wis", 1),
      bonus("cha", 1),
      lang("common"),
    ],
    choices: [{ id: "human-language", type: "language", choose: 1, from: "any" }],
    traits: [],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "dragonborn",
    ...m,
    kind: "race",
    name: n("Draconato", "Dragonborn"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [bonus("str", 2), bonus("cha", 1), lang("common"), lang("draconic")],
    choices: [],
    traits: [
      {
        id: "draconic-ancestry",
        name: n("Ancestral Dracônico", "Draconic Ancestry"),
        effects: [],
        choices: [
          {
            id: "draconic-ancestry",
            type: "option",
            label: n("Ancestral Dracônico", "Draconic Ancestry"),
            options: dragonbornOptions(),
          },
        ],
        mechanics: "pending",
      },
      pendingTrait("breath-weapon", n("Arma de Sopro", "Breath Weapon")),
      // A resistência vem do Ancestral Dracônico escolhido (o tipo do dragão).
      {
        id: "damage-resistance",
        name: n("Resistência a Dano", "Damage Resistance"),
        effects: [],
        choices: [],
        mechanics: "complete",
      },
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "gnome",
    ...m,
    kind: "race",
    name: n("Gnomo", "Gnome"),
    sizeOptions: ["small"],
    speedFt: 25,
    effects: [bonus("int", 2), lang("common"), lang("gnomish")],
    choices: [],
    traits: [
      darkvision60,
      advantageTrait("gnome-cunning", n("Esperteza Gnômica", "Gnome Cunning"), [
        rollMode(["save:int", "save:wis", "save:cha"], "contra magia"),
      ]),
    ],
    subraceLabel: n("Sub-raça", "Subrace"),
    subraces: [
      {
        id: "rock-gnome",
        name: n("Gnomo das Rochas", "Rock Gnome"),
        effects: [bonus("con", 1)],
        traits: [
          pendingTrait("artificers-lore", n("Conhecimento de Artífice", "Artificer's Lore")),
          {
            id: "tinker",
            name: n("Engenhoqueiro", "Tinker"),
            effects: [prof("tool", "tinkers-tools")],
            choices: [],
            mechanics: "partial",
          },
        ],
      },
    ],
  },
  {
    id: "half-elf",
    ...m,
    kind: "race",
    name: n("Meio-Elfo", "Half-Elf"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [bonus("cha", 2), lang("common"), lang("elvish")],
    choices: [
      {
        id: "half-elf-abilities",
        type: "ability_bonus",
        choose: 2,
        value: 1,
        from: ["str", "dex", "con", "int", "wis"],
      },
      { id: "half-elf-language", type: "language", choose: 1, from: "any" },
    ],
    traits: [
      darkvision60,
      feyAncestry,
      {
        id: "skill-versatility",
        name: n("Versatilidade em Perícia", "Skill Versatility"),
        effects: [],
        choices: [{ id: "half-elf-skills", type: "proficiency", kind: "skill", choose: 2, from: "any" }],
        mechanics: "complete",
      },
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "half-orc",
    ...m,
    kind: "race",
    name: n("Meio-Orc", "Half-Orc"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [bonus("str", 2), bonus("con", 1), lang("common"), lang("orc")],
    choices: [],
    traits: [
      darkvision60,
      {
        id: "menacing",
        name: n("Ameaçador", "Menacing"),
        effects: [prof("skill", "intimidation")],
        choices: [],
        mechanics: "complete",
      },
      pendingTrait("relentless-endurance", n("Resistência Implacável", "Relentless Endurance")),
      pendingTrait("savage-attacks", n("Ataques Selvagens", "Savage Attacks")),
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "tiefling",
    ...m,
    kind: "race",
    name: n("Tiefling", "Tiefling"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [bonus("int", 1), bonus("cha", 2), lang("common"), lang("infernal")],
    choices: [],
    traits: [
      darkvision60,
      {
        id: "hellish-resistance",
        name: n("Resistência Infernal", "Hellish Resistance"),
        effects: [{ type: "damage_defense", defense: "resistance", types: ["fire"], when: null }],
        choices: [],
        mechanics: "complete",
      },
      pendingTrait("infernal-legacy", n("Legado Infernal", "Infernal Legacy")),
    ],
    subraceLabel: null,
    subraces: [],
  },
];
