import type { DamageType, Race, Subrace, Trait } from "@dnd/content-schema";
import { darkvision, descriptiveTrait, meta, n, pendingTrait, advantageTrait, rollMode } from "../common";

/**
 * Espécies do SRD 5.2.1 (exibidas como "Raça" — ADR-001, D-03).
 * Em 2024 não há aumento de atributos pela raça (vem do antecedente) e os idiomas são escolhidos
 * na criação (Comum + 2 idiomas comuns) — regra do ruleset 2024, não da raça.
 * Conferido com o Livro do Jogador 2024 do usuário, capítulo 4 (15/11/2026).
 */
const m = meta("2024");

const dv = (rangeFt: number): Trait => ({
  id: rangeFt === 60 ? "darkvision" : `darkvision-${rangeFt}`,
  name: n("Visão no Escuro", "Darkvision"),
  effects: [darkvision(rangeFt)],
  choices: [],
  mechanics: "complete",
});

/** Sub-raça sem efeitos modelados na v0.1 (magias, resistências…): fica registrada e marcada como pendente. */
const pendingSub = (id: string, name: ReturnType<typeof n>, resistance?: DamageType): Subrace => ({
  id,
  name,
  // Resistência da Herança Dracônica / do Legado Ínfero (o resto do benefício fica no texto).
  effects: resistance
    ? [{ type: "damage_defense", defense: "resistance", types: [resistance], when: null }]
    : [],
  traits: [pendingTrait(`${id}-benefit`, name)],
});

export const races2024: Race[] = [
  {
    id: "dragonborn",
    ...m,
    kind: "race",
    name: n("Draconato", "Dragonborn"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      pendingTrait("breath-weapon", n("Ataque de Sopro", "Breath Weapon")),
      // A resistência vem da Herança Dracônica (sub-raça): o tipo de dano do dragão.
      {
        id: "damage-resistance",
        name: n("Resistência a Dano", "Damage Resistance"),
        effects: [],
        choices: [],
        mechanics: "complete",
      },
      dv(60),
      pendingTrait("draconic-flight", n("Voo Dracônico", "Draconic Flight")),
    ],
    subraceLabel: n("Herança Dracônica", "Draconic Ancestry"),
    subraces: [
      pendingSub("black", n("Negro", "Black"), "acid"),
      pendingSub("blue", n("Azul", "Blue"), "lightning"),
      pendingSub("brass", n("Latão", "Brass"), "fire"),
      pendingSub("bronze", n("Bronze", "Bronze"), "lightning"),
      pendingSub("copper", n("Cobre", "Copper"), "acid"),
      pendingSub("gold", n("Ouro", "Gold"), "fire"),
      pendingSub("green", n("Verde", "Green"), "poison"),
      pendingSub("red", n("Vermelho", "Red"), "fire"),
      pendingSub("silver", n("Prata", "Silver"), "cold"),
      pendingSub("white", n("Branco", "White"), "cold"),
    ],
  },
  {
    id: "dwarf",
    ...m,
    kind: "race",
    name: n("Anão", "Dwarf"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      dv(120),
      advantageTrait(
        "dwarven-resilience",
        n("Resistência a Toxinas", "Dwarven Resilience"),
        [
          rollMode(["save:all"], "para evitar ou encerrar Envenenado"),
          { type: "damage_defense", defense: "resistance", types: ["poison"], when: null },
        ],
        "complete",
      ),
      {
        id: "dwarven-toughness",
        name: n("Tenacidade Anã", "Dwarven Toughness"),
        effects: [{ type: "hp_max_per_level", value: 1 }],
        choices: [],
        mechanics: "complete",
      },
      pendingTrait("stonecunning", n("Conhecimento de Pedras", "Stonecunning")),
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "elf",
    ...m,
    kind: "race",
    name: n("Elfo", "Elf"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      dv(60),
      advantageTrait("fey-ancestry", n("Ancestralidade Feérica", "Fey Ancestry"), [
        rollMode(["save:all"], "para evitar ou encerrar Enfeitiçado"),
      ]),
      {
        id: "keen-senses",
        name: n("Sentidos Aguçados", "Keen Senses"),
        effects: [],
        choices: [
          {
            id: "elf-keen-senses",
            type: "proficiency",
            kind: "skill",
            choose: 1,
            from: ["insight", "perception", "survival"],
          },
        ],
        mechanics: "complete",
      },
      descriptiveTrait("trance", n("Transe", "Trance")),
    ],
    subraceLabel: n("Linhagem Élfica", "Elven Lineage"),
    subraces: [
      {
        id: "drow",
        name: n("Drow", "Drow"),
        effects: [darkvision(120)],
        traits: [pendingTrait("drow-lineage-spells", n("Drow", "Drow"))],
      },
      {
        id: "high-elf",
        name: n("Alto Elfo", "High Elf"),
        effects: [],
        traits: [pendingTrait("high-elf-lineage-spells", n("Alto Elfo", "High Elf"))],
      },
      {
        id: "wood-elf",
        name: n("Elfo Silvestre", "Wood Elf"),
        effects: [{ type: "speed_set", valueFt: 35 }],
        traits: [pendingTrait("wood-elf-lineage-spells", n("Elfo Silvestre", "Wood Elf"))],
      },
    ],
  },
  {
    id: "gnome",
    ...m,
    kind: "race",
    name: n("Gnomo", "Gnome"),
    sizeOptions: ["small"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      dv(60),
      advantageTrait("gnomish-cunning", n("Astúcia de Gnomo", "Gnomish Cunning"), [
        rollMode(["save:int", "save:wis", "save:cha"], null),
      ]),
    ],
    subraceLabel: n("Linhagem Gnômica", "Gnomish Lineage"),
    subraces: [
      pendingSub("forest-gnome", n("Gnomo do Bosque", "Forest Gnome")),
      pendingSub("rock-gnome", n("Gnomo das Rochas", "Rock Gnome")),
    ],
  },
  {
    id: "goliath",
    ...m,
    kind: "race",
    name: n("Golias", "Goliath"),
    sizeOptions: ["medium"],
    speedFt: 35,
    effects: [],
    choices: [],
    traits: [
      pendingTrait("large-form", n("Forma Grande", "Large Form")),
      pendingTrait("powerful-build", n("Porte Poderoso", "Powerful Build")),
    ],
    subraceLabel: n("Ancestralidade Gigante", "Giant Ancestry"),
    subraces: [
      pendingSub("clouds-jaunt", n("Salto da Nuvem", "Cloud's Jaunt")),
      pendingSub("fires-burn", n("Queimadura de Fogo", "Fire's Burn")),
      pendingSub("frosts-chill", n("Arrepio do Gelo", "Frost's Chill")),
      pendingSub("hills-tumble", n("Tombo da Colina", "Hill's Tumble")),
      pendingSub("stones-endurance", n("Resistência da Pedra", "Stone's Endurance")),
      pendingSub("storms-thunder", n("Trovão da Tempestade", "Storm's Thunder")),
    ],
  },
  {
    id: "halfling",
    ...m,
    kind: "race",
    name: n("Pequenino", "Halfling"),
    sizeOptions: ["small"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      advantageTrait("brave", n("Corajoso", "Brave"), [
        rollMode(["save:all"], "para evitar ou encerrar Amedrontado"),
      ]),
      descriptiveTrait("halfling-nimbleness", n("Agilidade Pequenina", "Halfling Nimbleness")),
      pendingTrait("luck", n("Sorte", "Luck")),
      descriptiveTrait("naturally-stealthy", n("Furtividade Natural", "Naturally Stealthy")),
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "human",
    ...m,
    kind: "race",
    name: n("Humano", "Human"),
    sizeOptions: ["small", "medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      pendingTrait("resourceful", n("Eficiente", "Resourceful")),
      {
        id: "skillful",
        name: n("Hábil", "Skillful"),
        effects: [],
        choices: [{ id: "human-skill", type: "proficiency", kind: "skill", choose: 1, from: "any" }],
        mechanics: "complete",
      },
      {
        id: "versatile",
        name: n("Versátil", "Versatile"),
        effects: [],
        choices: [{ id: "human-origin-feat", type: "feat", choose: 1, category: "origin" }],
        // A escolha é registrada; o efeito do talento escolhido entra na v0.4.
        mechanics: "partial",
      },
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "orc",
    ...m,
    kind: "race",
    name: n("Orc", "Orc"),
    sizeOptions: ["medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      pendingTrait("adrenaline-rush", n("Pico de Adrenalina", "Adrenaline Rush")),
      dv(120),
      pendingTrait("relentless-endurance", n("Vigor Implacável", "Relentless Endurance")),
    ],
    subraceLabel: null,
    subraces: [],
  },
  {
    id: "tiefling",
    ...m,
    kind: "race",
    name: n("Tiferino", "Tiefling"),
    sizeOptions: ["small", "medium"],
    speedFt: 30,
    effects: [],
    choices: [],
    traits: [
      dv(60),
      pendingTrait("otherworldly-presence", n("Presença Sobrenatural", "Otherworldly Presence")),
    ],
    subraceLabel: n("Legado Ínfero", "Fiendish Legacy"),
    subraces: [
      pendingSub("abyssal", n("Abissal", "Abyssal"), "poison"),
      pendingSub("chthonic", n("Ctônico", "Chthonic"), "necrotic"),
      pendingSub("infernal", n("Infernal", "Infernal"), "fire"),
    ],
  },
];
