import type { Class } from "@dnd/content-schema";
import { dragonOptions } from "./dragons";
import { feature, lang, n, opt, prof, unarmoredDefense } from "../common";

/**
 * Características de NÍVEL 1 das classes do SRD 5.1 e subclasses escolhidas no nível 1
 * (Clérigo, Feiticeiro, Bruxo). Nomes conferidos com o Livro do Jogador 2014 do usuário.
 *
 * Só têm efeito mecânico as características que mudam valores da aba Principal na v0.1.
 * As demais ficam "pending" e aparecem na ficha como "efeito ainda não aplicado".
 */
type Extras = Pick<Class, "subclassLabel" | "features" | "subclasses">;

// A conjuração (espaços, CD, ataque, magias conhecidas/preparadas) está no motor desde o M19.
const spellcasting = feature("spellcasting", n("Conjuração", "Spellcasting"), 1, "complete");

export const FEATURES_2014: Record<string, Extras> = {
  barbarian: {
    subclassLabel: n("Caminho Primitivo", "Primal Path"),
    features: [
      feature("rage", n("Fúria", "Rage"), 1, "pending"),
      feature("unarmored-defense", n("Defesa sem Armadura", "Unarmored Defense"), 1, "complete", [
        unarmoredDefense(["dex", "con"], true),
      ]),
    ],
    subclasses: [],
  },
  bard: {
    subclassLabel: n("Colégio de Bardo", "Bard College"),
    features: [
      spellcasting,
      feature("bardic-inspiration", n("Inspiração de Bardo", "Bardic Inspiration"), 1, "pending"),
    ],
    subclasses: [],
  },
  cleric: {
    subclassLabel: n("Domínio Divino", "Divine Domain"),
    features: [spellcasting],
    subclasses: [
      {
        id: "life-domain",
        name: n("Domínio da Vida", "Life Domain"),
        features: [
          feature("bonus-proficiency", n("Proficiência Adicional", "Bonus Proficiency"), 1, "complete", [
            prof("armor", "heavy-armor"),
          ]),
          feature("disciple-of-life", n("Discípulo da Vida", "Disciple of Life"), 1, "pending"),
        ],
      },
    ],
  },
  druid: {
    subclassLabel: n("Círculo Druídico", "Druid Circle"),
    features: [feature("druidic", n("Druídico", "Druidic"), 1, "complete", [lang("druidic")]), spellcasting],
    subclasses: [],
  },
  fighter: {
    subclassLabel: n("Arquétipo Marcial", "Martial Archetype"),
    features: [
      feature(
        "fighting-style",
        n("Estilo de Luta", "Fighting Style"),
        1,
        "complete",
        [],
        [
          {
            id: "fighter-fighting-style",
            type: "option",
            label: n("Estilo de Luta", "Fighting Style"),
            options: [
              opt("archery", n("Arquearia", "Archery"), [{ type: "ranged_weapon_attack_bonus", value: 2 }]),
              opt("defense", n("Defesa", "Defense"), [{ type: "armor_ac_bonus", value: 1 }]),
              opt("dueling", n("Duelismo", "Dueling"), [{ type: "one_handed_melee_damage_bonus", value: 2 }]),
              // LdJ 2014: 1 ou 2 nos dados de dano de arma corpo a corpo a duas mãos rola de novo uma vez.
              opt("great-weapon-fighting", n("Combate com Armas Grandes", "Great Weapon Fighting"), [
                { type: "great_weapon_fighting", mode: "reroll" },
              ]),
              // Reação que impõe desvantagem a um ataque contra um aliado: decisão da cena.
              opt("protection", n("Proteção", "Protection"), [], "manual"),
              opt("two-weapon-fighting", n("Combate com Duas Armas", "Two-Weapon Fighting"), [
                { type: "two_weapon_fighting" },
              ]),
            ],
          },
        ],
      ),
      // A cura (1d10 + nível) é rolada pelo botão do recurso (B-15).
      feature("second-wind", n("Retomar o Fôlego", "Second Wind"), 1, "complete"),
    ],
    subclasses: [],
  },
  monk: {
    subclassLabel: n("Tradição Monástica", "Monastic Tradition"),
    features: [
      feature("unarmored-defense", n("Defesa sem Armadura", "Unarmored Defense"), 1, "complete", [
        unarmoredDefense(["dex", "wis"], false),
      ]),
      feature("martial-arts", n("Artes Marciais", "Martial Arts"), 1, "pending"),
    ],
    subclasses: [],
  },
  paladin: {
    subclassLabel: n("Juramento Sagrado", "Sacred Oath"),
    features: [
      feature("divine-sense", n("Sentido Divino", "Divine Sense"), 1, "pending"),
      feature("lay-on-hands", n("Cura pelas Mãos", "Lay on Hands"), 1, "pending"),
    ],
    subclasses: [],
  },
  ranger: {
    subclassLabel: n("Conclave de Patrulheiro", "Ranger Archetype"),
    features: [
      // A escolha do inimigo favorito (e o idioma que ela concede) entra junto com as características (v0.4).
      feature("favored-enemy", n("Inimigo Favorito", "Favored Enemy"), 1, "pending"),
      feature("natural-explorer", n("Explorador Natural", "Natural Explorer"), 1, "pending"),
    ],
    subclasses: [],
  },
  rogue: {
    subclassLabel: n("Arquétipo de Ladino", "Roguish Archetype"),
    features: [
      feature(
        "expertise",
        n("Especialização", "Expertise"),
        1,
        "complete",
        [],
        [{ id: "rogue-expertise", type: "expertise", choose: 2, extraToolIds: ["thieves-tools"] }],
      ),
      feature("sneak-attack", n("Ataque Furtivo", "Sneak Attack"), 1, "pending"),
      feature("thieves-cant", n("Gíria de Ladrão", "Thieves' Cant"), 1, "complete", [lang("thieves-cant")]),
    ],
    subclasses: [],
  },
  sorcerer: {
    subclassLabel: n("Origem de Feitiçaria", "Sorcerous Origin"),
    features: [spellcasting],
    subclasses: [
      {
        id: "draconic-bloodline",
        name: n("Linhagem Dracônica", "Draconic Bloodline"),
        features: [
          feature(
            "dragon-ancestor",
            n("Ancestral Dracônico", "Dragon Ancestor"),
            1,
            "partial",
            [lang("draconic")],
            [
              {
                id: "sorcerer-dragon-ancestor",
                type: "option",
                label: n("Ancestral Dracônico", "Dragon Ancestor"),
                options: dragonOptions(),
              },
            ],
          ),
          feature("draconic-resilience", n("Resiliência Dracônica", "Draconic Resilience"), 1, "complete", [
            { type: "hp_max_per_level", value: 1 },
            { type: "ac_base_formula", base: 13, abilities: ["dex"], allowsShield: true },
          ]),
        ],
      },
    ],
  },
  warlock: {
    subclassLabel: n("Patrono Transcendental", "Otherworldly Patron"),
    features: [feature("pact-magic", n("Magia de Pacto", "Pact Magic"), 1, "pending")],
    subclasses: [
      {
        id: "fiend",
        name: n("O Corruptor", "The Fiend"),
        features: [
          feature("dark-ones-blessing", n("Bênção do Obscuro", "Dark One's Blessing"), 1, "pending"),
        ],
      },
    ],
  },
  wizard: {
    subclassLabel: n("Tradição Arcana", "Arcane Tradition"),
    features: [
      spellcasting,
      feature("arcane-recovery", n("Recuperação Arcana", "Arcane Recovery"), 1, "pending"),
    ],
    subclasses: [],
  },
};
