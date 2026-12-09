import type { Class } from "@dnd/content-schema";
import { feature, lang, n, opt, prof, unarmoredDefense } from "../common";

/**
 * Características de NÍVEL 1 das classes do SRD 5.2.1. Em 2024 nenhuma subclasse é escolhida no nível 1.
 * Nomes conferidos com o Livro do Jogador 2024 do usuário (capítulo 3).
 */
type Extras = Pick<Class, "subclassLabel" | "features" | "subclasses">;

// A conjuração (espaços, CD, ataque, magias conhecidas/preparadas) está no motor desde o M19.
const spellcasting = feature("spellcasting", n("Conjuração", "Spellcasting"), 1, "complete");
/**
 * Maestria em Arma (LdJ 2024, cap. 3). Quantidade pela coluna "Maestria em Arma" de cada classe:
 * Bárbaro 2/3 (nv 4)/4 (nv 10), só armas corpo a corpo; Guerreiro 3/4 (nv 4)/5 (nv 10)/6 (nv 16);
 * Ladino, Paladino e Guardião: 2, com proficiência. Na multiclasse cada classe traz a sua escolha:
 * o livro só impede acumular Ataque Extra e formas de calcular a CA.
 */
const weaponMastery = (
  classId: string,
  steps: Array<[number, number]>,
  meleeOnly: boolean,
  requiresProficiency: boolean,
) =>
  feature(
    "weapon-mastery",
    n("Maestria em Arma", "Weapon Mastery"),
    1,
    "complete",
    [],
    [
      {
        id: `${classId}-weapon-mastery`,
        type: "weapon_mastery",
        choose: steps[0]![1],
        ...(steps.length > 1 ? { chooseByLevel: steps } : {}),
        meleeOnly,
        requiresProficiency,
      },
    ],
  );
const sub = (pt: string, en: string) => n(`Subclasse de ${pt}`, `${en} Subclass`);

export const FEATURES_2024: Record<string, Extras> = {
  barbarian: {
    subclassLabel: sub("Bárbaro", "Barbarian"),
    features: [
      feature("rage", n("Fúria", "Rage"), 1, "pending"),
      feature("unarmored-defense", n("Defesa sem Armadura", "Unarmored Defense"), 1, "complete", [
        unarmoredDefense(["dex", "con"], true),
      ]),
      weaponMastery(
        "barbarian",
        [
          [1, 2],
          [4, 3],
          [10, 4],
        ],
        true,
        false,
      ),
    ],
    subclasses: [],
  },
  bard: {
    subclassLabel: sub("Bardo", "Bard"),
    features: [
      feature("bardic-inspiration", n("Inspiração de Bardo", "Bardic Inspiration"), 1, "pending"),
      spellcasting,
    ],
    subclasses: [],
  },
  cleric: {
    subclassLabel: sub("Clérigo", "Cleric"),
    features: [
      spellcasting,
      feature(
        "divine-order",
        n("Ordem Divina", "Divine Order"),
        1,
        "complete",
        [],
        [
          {
            id: "cleric-divine-order",
            type: "option",
            label: n("Ordem Divina", "Divine Order"),
            options: [
              opt(
                "protector",
                n("Protetor", "Protector"),
                [prof("weapon", "martial-weapons"), prof("armor", "heavy-armor")],
                "complete",
              ),
              // Um truque de Clérigo a mais e Sabedoria (mín. +1) em Arcanismo e Religião.
              opt(
                "thaumaturge",
                n("Taumaturgo", "Thaumaturge"),
                [
                  { type: "skill_ability_bonus", skills: ["arcana", "religion"], ability: "wis", min: 1 },
                  { type: "extra_cantrips", classId: "cleric", count: 1 },
                ],
                "complete",
              ),
            ],
          },
        ],
      ),
    ],
    subclasses: [],
  },
  druid: {
    subclassLabel: sub("Druida", "Druid"),
    features: [
      spellcasting,
      // O idioma e a magia Falar com Animais sempre preparada.
      feature("druidic", n("Idioma Druídico", "Druidic"), 1, "complete", [
        lang("druidic"),
        { type: "always_prepared", classId: "druid", spells: ["speak-with-animals"] },
      ]),
      feature(
        "primal-order",
        n("Ordem Primal", "Primal Order"),
        1,
        "complete",
        [],
        [
          {
            id: "druid-primal-order",
            type: "option",
            label: n("Ordem Primal", "Primal Order"),
            options: [
              opt(
                "warden",
                n("Protetor", "Warden"),
                [prof("weapon", "martial-weapons"), prof("armor", "medium-armor")],
                "complete",
              ),
              opt(
                "magician",
                n("Xamã", "Magician"),
                [
                  { type: "skill_ability_bonus", skills: ["arcana", "nature"], ability: "wis", min: 1 },
                  { type: "extra_cantrips", classId: "druid", count: 1 },
                ],
                "complete",
              ),
            ],
          },
        ],
      ),
    ],
    subclasses: [],
  },
  fighter: {
    subclassLabel: sub("Guerreiro", "Fighter"),
    features: [
      feature(
        "fighting-style",
        n("Estilo de Luta", "Fighting Style"),
        1,
        // O efeito vem do talento de Estilo de Luta escolhido.
        "complete",
        [],
        [{ id: "fighter-fighting-style", type: "feat", choose: 1, category: "fighting-style" }],
      ),
      // A cura (1d10 + nível) é rolada pelo botão do recurso (B-15).
      feature("second-wind", n("Recuperar Fôlego", "Second Wind"), 1, "complete"),
      weaponMastery(
        "fighter",
        [
          [1, 3],
          [4, 4],
          [10, 5],
          [16, 6],
        ],
        false,
        false,
      ),
    ],
    subclasses: [],
  },
  monk: {
    subclassLabel: sub("Monge", "Monk"),
    features: [
      feature("martial-arts", n("Artes Marciais", "Martial Arts"), 1, "pending"),
      feature("unarmored-defense", n("Defesa sem Armadura", "Unarmored Defense"), 1, "complete", [
        unarmoredDefense(["dex", "wis"], false),
      ]),
    ],
    subclasses: [],
  },
  paladin: {
    subclassLabel: sub("Paladino", "Paladin"),
    features: [
      feature("lay-on-hands", n("Mãos Consagradas", "Lay On Hands"), 1, "pending"),
      spellcasting,
      weaponMastery("paladin", [[1, 2]], false, true),
    ],
    subclasses: [],
  },
  ranger: {
    subclassLabel: sub("Guardião", "Ranger"),
    features: [
      spellcasting,
      feature("favored-enemy", n("Inimigo Favorito", "Favored Enemy"), 1, "pending"),
      weaponMastery("ranger", [[1, 2]], false, true),
    ],
    subclasses: [],
  },
  rogue: {
    subclassLabel: sub("Ladino", "Rogue"),
    features: [
      feature(
        "expertise",
        n("Especialista", "Expertise"),
        1,
        "complete",
        [],
        [{ id: "rogue-expertise", type: "expertise", choose: 2, extraToolIds: [] }],
      ),
      feature("sneak-attack", n("Ataque Furtivo", "Sneak Attack"), 1, "pending"),
      feature(
        "thieves-cant",
        n("Gíria do Ladrão", "Thieves' Cant"),
        1,
        "complete",
        [lang("thieves-cant")],
        [{ id: "rogue-thieves-cant-language", type: "language", choose: 1, from: "any" }],
      ),
      weaponMastery("rogue", [[1, 2]], false, true),
    ],
    subclasses: [],
  },
  sorcerer: {
    subclassLabel: sub("Feiticeiro", "Sorcerer"),
    features: [
      spellcasting,
      feature("innate-sorcery", n("Feitiçaria Inata", "Innate Sorcery"), 1, "pending"),
    ],
    subclasses: [],
  },
  warlock: {
    subclassLabel: sub("Bruxo", "Warlock"),
    features: [
      feature("eldritch-invocations", n("Invocações Místicas", "Eldritch Invocations"), 1, "pending"),
      feature("pact-magic", n("Magia de Pacto", "Pact Magic"), 1, "pending"),
    ],
    subclasses: [],
  },
  wizard: {
    subclassLabel: sub("Mago", "Wizard"),
    features: [
      spellcasting,
      feature("ritual-adept", n("Adepto de Ritual", "Ritual Adept"), 1, "pending"),
      feature("arcane-recovery", n("Recuperação Arcana", "Arcane Recovery"), 1, "pending"),
    ],
    subclasses: [],
  },
};
