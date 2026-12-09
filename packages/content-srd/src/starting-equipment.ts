// Gerado por scripts/starting-equipment.py a partir do banco do SRD (5e-database, CC BY 4.0) e
// conferido com os Livros do Jogador em português. Não editar à mão: rode o script de novo.
import type { StartingEquipment } from "@dnd/content-schema";

type Kits = { classes: Record<string, StartingEquipment>; backgrounds: Record<string, StartingEquipment> };

export const STARTING_EQUIPMENT: Record<"2014" | "2024", Kits> = {
  "2014": {
    classes: {
      barbarian: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                  {
                    item: "javelin",
                    quantity: 4,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "greataxe",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "martial-melee-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "handaxe",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 2,
          sides: 4,
          multiplier: 10,
        },
      },
      bard: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "rapier",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "longsword",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "diplomats-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "entertainers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "lute",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "musical-instrument",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 10,
        },
      },
      cleric: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "shield",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "mace",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "warhammer",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "scale-mail",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "chain-mail",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "light-crossbow",
                    quantity: 1,
                  },
                  {
                    item: "crossbow-bolt",
                    quantity: 20,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "priests-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 10,
        },
      },
      druid: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "shield",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "scimitar",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-melee-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "druidic-focus",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 2,
          sides: 4,
          multiplier: 10,
        },
      },
      fighter: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "chain-mail",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "longbow",
                    quantity: 1,
                  },
                  {
                    item: "arrow",
                    quantity: 20,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "martial-weapon",
                    quantity: 1,
                  },
                  {
                    item: "shield",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "martial-weapon",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "light-crossbow",
                    quantity: 1,
                  },
                  {
                    item: "crossbow-bolt",
                    quantity: 20,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "handaxe",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 10,
        },
      },
      monk: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "dart",
                    quantity: 10,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 1,
        },
      },
      paladin: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "chain-mail",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "martial-weapon",
                    quantity: 1,
                  },
                  {
                    item: "shield",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "martial-weapon",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "javelin",
                    quantity: 5,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "priests-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 10,
        },
      },
      ranger: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "longbow",
                    quantity: 1,
                  },
                  {
                    item: "arrow",
                    quantity: 20,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "scale-mail",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "shortsword",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-melee-weapon",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 5,
          sides: 4,
          multiplier: 10,
        },
      },
      rogue: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "thieves-tools",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "rapier",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "shortbow",
                    quantity: 1,
                  },
                  {
                    item: "arrow",
                    quantity: 20,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "burglars-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 4,
          sides: 4,
          multiplier: 10,
        },
      },
      sorcerer: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "light-crossbow",
                    quantity: 1,
                  },
                  {
                    item: "crossbow-bolt",
                    quantity: 20,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "component-pouch",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "arcane-focus",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 3,
          sides: 4,
          multiplier: 10,
        },
      },
      warlock: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "light-crossbow",
                    quantity: 1,
                  },
                  {
                    item: "crossbow-bolt",
                    quantity: 20,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "component-pouch",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "arcane-focus",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "scholars-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    any: "simple-weapon",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 4,
          sides: 4,
          multiplier: 10,
        },
      },
      wizard: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "spellbook",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "quarterstaff",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "dagger",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "component-pouch",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    any: "arcane-focus",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
          {
            options: [
              {
                items: [
                  {
                    item: "scholars-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
              {
                items: [
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 0,
              },
            ],
          },
        ],
        wealth: {
          count: 4,
          sides: 4,
          multiplier: 10,
        },
      },
    },
    backgrounds: {
      acolyte: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                  {
                    item: "book",
                    quantity: 1,
                  },
                  {
                    name: {
                      pt: "Incenso (vareta)",
                      en: "Stick of incense",
                    },
                    quantity: 5,
                  },
                  {
                    name: {
                      pt: "Vestes",
                      en: "Vestments",
                    },
                    quantity: 1,
                  },
                  {
                    item: "clothes-common",
                    quantity: 1,
                  },
                  {
                    item: "pouch",
                    quantity: 1,
                  },
                ],
                gp: 15,
              },
            ],
          },
        ],
        wealth: null,
      },
    },
  },
  "2024": {
    classes: {
      barbarian: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "greataxe",
                    quantity: 1,
                  },
                  {
                    item: "handaxe",
                    quantity: 4,
                  },
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 15,
              },
              {
                items: [],
                gp: 75,
              },
            ],
          },
        ],
        wealth: null,
      },
      bard: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    any: "musical-instrument",
                    quantity: 1,
                  },
                  {
                    item: "entertainers-pack",
                    quantity: 1,
                  },
                ],
                gp: 19,
              },
              {
                items: [],
                gp: 90,
              },
            ],
          },
        ],
        wealth: null,
      },
      cleric: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "chain-shirt",
                    quantity: 1,
                  },
                  {
                    item: "shield",
                    quantity: 1,
                  },
                  {
                    item: "mace",
                    quantity: 1,
                  },
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                  {
                    item: "priests-pack",
                    quantity: 1,
                  },
                ],
                gp: 7,
              },
              {
                items: [],
                gp: 110,
              },
            ],
          },
        ],
        wealth: null,
      },
      druid: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "shield",
                    quantity: 1,
                  },
                  {
                    item: "sickle",
                    quantity: 1,
                  },
                  {
                    item: "quarterstaff",
                    quantity: 1,
                  },
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                  {
                    item: "herbalism-kit",
                    quantity: 1,
                  },
                ],
                gp: 9,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      fighter: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "chain-mail",
                    quantity: 1,
                  },
                  {
                    item: "greatsword",
                    quantity: 1,
                  },
                  {
                    item: "flail",
                    quantity: 1,
                  },
                  {
                    item: "javelin",
                    quantity: 8,
                  },
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 4,
              },
              {
                items: [
                  {
                    item: "studded-leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "scimitar",
                    quantity: 1,
                  },
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                  {
                    item: "longbow",
                    quantity: 1,
                  },
                  {
                    item: "arrows",
                    quantity: 20,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 11,
              },
              {
                items: [],
                gp: 155,
              },
            ],
          },
        ],
        wealth: null,
      },
      monk: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "spear",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 5,
                  },
                  {
                    any: "artisans-tool-or-instrument",
                    quantity: 1,
                  },
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 11,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      paladin: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "chain-mail",
                    quantity: 1,
                  },
                  {
                    item: "shield",
                    quantity: 1,
                  },
                  {
                    item: "longsword",
                    quantity: 1,
                  },
                  {
                    item: "javelin",
                    quantity: 6,
                  },
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                  {
                    item: "priests-pack",
                    quantity: 1,
                  },
                ],
                gp: 9,
              },
              {
                items: [],
                gp: 150,
              },
            ],
          },
        ],
        wealth: null,
      },
      ranger: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "studded-leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "scimitar",
                    quantity: 1,
                  },
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                  {
                    item: "longbow",
                    quantity: 1,
                  },
                  {
                    item: "arrows",
                    quantity: 20,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                  {
                    item: "sprig-of-mistletoe",
                    quantity: 1,
                  },
                  {
                    item: "explorers-pack",
                    quantity: 1,
                  },
                ],
                gp: 7,
              },
              {
                items: [],
                gp: 150,
              },
            ],
          },
        ],
        wealth: null,
      },
      rogue: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "shortsword",
                    quantity: 1,
                  },
                  {
                    item: "shortbow",
                    quantity: 1,
                  },
                  {
                    item: "arrows",
                    quantity: 20,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                  {
                    item: "thieves-tools",
                    quantity: 1,
                  },
                  {
                    item: "burglars-pack",
                    quantity: 1,
                  },
                ],
                gp: 8,
              },
              {
                items: [],
                gp: 100,
              },
            ],
          },
        ],
        wealth: null,
      },
      sorcerer: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "spear",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "crystal",
                    quantity: 1,
                  },
                  {
                    item: "dungeoneers-pack",
                    quantity: 1,
                  },
                ],
                gp: 28,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      warlock: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "leather-armor",
                    quantity: 1,
                  },
                  {
                    item: "sickle",
                    quantity: 1,
                  },
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "orb",
                    quantity: 1,
                  },
                  {
                    item: "book",
                    quantity: 1,
                  },
                  {
                    item: "scholars-pack",
                    quantity: 1,
                  },
                ],
                gp: 15,
              },
              {
                items: [],
                gp: 100,
              },
            ],
          },
        ],
        wealth: null,
      },
      wizard: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "quarterstaff",
                    quantity: 1,
                  },
                  {
                    item: "robe",
                    quantity: 1,
                  },
                  {
                    item: "spellbook",
                    quantity: 1,
                  },
                  {
                    item: "scholars-pack",
                    quantity: 1,
                  },
                ],
                gp: 5,
              },
              {
                items: [],
                gp: 55,
              },
            ],
          },
        ],
        wealth: null,
      },
    },
    backgrounds: {
      acolyte: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "calligraphers-supplies",
                    quantity: 1,
                  },
                  {
                    item: "book",
                    quantity: 1,
                  },
                  {
                    any: "holy-symbol",
                    quantity: 1,
                  },
                  {
                    item: "parchment",
                    quantity: 10,
                  },
                  {
                    item: "robe",
                    quantity: 1,
                  },
                ],
                gp: 8,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      criminal: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "dagger",
                    quantity: 2,
                  },
                  {
                    item: "thieves-tools",
                    quantity: 1,
                  },
                  {
                    item: "crowbar",
                    quantity: 1,
                  },
                  {
                    item: "pouch",
                    quantity: 2,
                  },
                  {
                    item: "travelers-clothes",
                    quantity: 1,
                  },
                ],
                gp: 16,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      sage: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "quarterstaff",
                    quantity: 1,
                  },
                  {
                    item: "calligraphers-supplies",
                    quantity: 1,
                  },
                  {
                    item: "book",
                    quantity: 1,
                  },
                  {
                    item: "parchment",
                    quantity: 8,
                  },
                  {
                    item: "robe",
                    quantity: 1,
                  },
                ],
                gp: 8,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
      soldier: {
        groups: [
          {
            options: [
              {
                items: [
                  {
                    item: "spear",
                    quantity: 1,
                  },
                  {
                    item: "shortbow",
                    quantity: 1,
                  },
                  {
                    item: "arrows",
                    quantity: 20,
                  },
                  {
                    any: "gaming-set",
                    quantity: 1,
                  },
                  {
                    item: "healers-kit",
                    quantity: 1,
                  },
                  {
                    item: "quiver",
                    quantity: 1,
                  },
                  {
                    item: "travelers-clothes",
                    quantity: 1,
                  },
                ],
                gp: 14,
              },
              {
                items: [],
                gp: 50,
              },
            ],
          },
        ],
        wealth: null,
      },
    },
  },
};
