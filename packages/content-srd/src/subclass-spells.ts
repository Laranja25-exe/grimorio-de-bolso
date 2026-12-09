import type { SubclassSpells } from "@dnd/content-schema";

/**
 * Magias de subclasse (marco M22, pendência B-19). Listas conferidas nas tabelas dos livros de referência
 * em 16–17/11/2026 (só ids e níveis; nada de texto):
 * - LdJ 2014 cap. 3: Magias do Domínio da Vida, Magias de Círculo (8 terrenos), Magias de Juramento
 *   (Devoção) e a Lista de Magias Expandida do Corruptor. O 5e-database 2014 esquece o Guardião da Fé
 *   no Domínio da Vida (7º nível); vale o livro.
 * - LdJ 2024 cap. 3: Magias de Domínio da Vida, Magias do Círculo da Terra (4 terrenos, truques
 *   incluídos), Magias do Juramento da Devoção, Magias do Ínfero e Magias Dracônicas.
 *
 * "prepared": sempre preparadas, não contam no limite. "expanded": entram na lista da classe, mas
 * precisam ser aprendidas (Corruptor 2014). Cada linha: [nível na classe, magias].
 */
type Row = [number, string[]];
const L = (...rows: Row[]) => rows;

export const SUBCLASS_SPELLS_2014: SubclassSpells[] = [
  {
    classId: "cleric",
    subclassId: "life-domain",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [1, ["bless", "cure-wounds"]],
        [3, ["lesser-restoration", "spiritual-weapon"]],
        [5, ["beacon-of-hope", "revivify"]],
        [7, ["death-ward", "guardian-of-faith"]],
        [9, ["mass-cure-wounds", "raise-dead"]],
      ),
    },
  },
  {
    classId: "druid",
    subclassId: "land",
    mode: "prepared",
    choiceId: "druid-land-terrain",
    lists: {
      arctic: L(
        [3, ["hold-person", "spike-growth"]],
        [5, ["sleet-storm", "slow"]],
        [7, ["freedom-of-movement", "ice-storm"]],
        [9, ["commune-with-nature", "cone-of-cold"]],
      ),
      coast: L(
        [3, ["misty-step", "mirror-image"]],
        [5, ["water-walk", "water-breathing"]],
        [7, ["freedom-of-movement", "control-water"]],
        [9, ["scrying", "conjure-elemental"]],
      ),
      desert: L(
        [3, ["blur", "silence"]],
        [5, ["create-food-and-water", "protection-from-energy"]],
        [7, ["blight", "hallucinatory-terrain"]],
        [9, ["wall-of-stone", "insect-plague"]],
      ),
      forest: L(
        [3, ["spider-climb", "barkskin"]],
        [5, ["call-lightning", "plant-growth"]],
        [7, ["divination", "freedom-of-movement"]],
        [9, ["commune-with-nature", "tree-stride"]],
      ),
      grassland: L(
        [3, ["invisibility", "pass-without-trace"]],
        [5, ["daylight", "haste"]],
        [7, ["divination", "freedom-of-movement"]],
        [9, ["insect-plague", "dream"]],
      ),
      mountain: L(
        [3, ["spike-growth", "spider-climb"]],
        [5, ["meld-into-stone", "lightning-bolt"]],
        [7, ["stone-shape", "stoneskin"]],
        [9, ["passwall", "wall-of-stone"]],
      ),
      swamp: L(
        [3, ["darkness", "acid-arrow"]],
        [5, ["water-walk", "stinking-cloud"]],
        [7, ["locate-creature", "freedom-of-movement"]],
        [9, ["scrying", "insect-plague"]],
      ),
      underdark: L(
        [3, ["spider-climb", "web"]],
        [5, ["gaseous-form", "stinking-cloud"]],
        [7, ["greater-invisibility", "stone-shape"]],
        [9, ["insect-plague", "cloudkill"]],
      ),
    },
  },
  {
    classId: "paladin",
    subclassId: "devotion",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [3, ["protection-from-evil-and-good", "sanctuary"]],
        [5, ["lesser-restoration", "zone-of-truth"]],
        [9, ["beacon-of-hope", "dispel-magic"]],
        [13, ["freedom-of-movement", "guardian-of-faith"]],
        [17, ["commune", "flame-strike"]],
      ),
    },
  },
  {
    // Na tabela do livro a coluna é o CÍRCULO da magia; ela entra na lista e é aprendida normalmente.
    classId: "warlock",
    subclassId: "fiend",
    mode: "expanded",
    choiceId: null,
    lists: {
      all: L([
        1,
        [
          "burning-hands",
          "command",
          "blindness-deafness",
          "scorching-ray",
          "fireball",
          "stinking-cloud",
          "fire-shield",
          "wall-of-fire",
          "flame-strike",
          "hallow",
        ],
      ]),
    },
  },
];

export const SUBCLASS_SPELLS_2024: SubclassSpells[] = [
  {
    classId: "cleric",
    subclassId: "life-domain",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [3, ["aid", "bless", "cure-wounds", "lesser-restoration"]],
        [5, ["mass-healing-word", "revivify"]],
        [7, ["aura-of-life", "death-ward"]],
        [9, ["mass-cure-wounds", "greater-restoration"]],
      ),
    },
  },
  {
    // O terreno pode mudar a cada Descanso Longo (LdJ 2024).
    classId: "druid",
    subclassId: "circle-of-the-land",
    mode: "prepared",
    choiceId: "druid-land-terrain",
    lists: {
      arid: L(
        [3, ["burning-hands", "fire-bolt", "blur"]],
        [5, ["fireball"]],
        [7, ["blight"]],
        [9, ["wall-of-stone"]],
      ),
      polar: L(
        [3, ["fog-cloud", "hold-person", "ray-of-frost"]],
        [5, ["sleet-storm"]],
        [7, ["ice-storm"]],
        [9, ["cone-of-cold"]],
      ),
      temperate: L(
        [3, ["misty-step", "sleep", "shocking-grasp"]],
        [5, ["lightning-bolt"]],
        [7, ["freedom-of-movement"]],
        [9, ["tree-stride"]],
      ),
      tropical: L(
        [3, ["acid-splash", "ray-of-sickness", "web"]],
        [5, ["stinking-cloud"]],
        [7, ["polymorph"]],
        [9, ["insect-plague"]],
      ),
    },
  },
  {
    classId: "paladin",
    subclassId: "oath-of-devotion",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [3, ["shield-of-faith", "protection-from-evil-and-good"]],
        [5, ["aid", "zone-of-truth"]],
        [9, ["dispel-magic", "beacon-of-hope"]],
        [13, ["guardian-of-faith", "freedom-of-movement"]],
        [17, ["flame-strike", "commune"]],
      ),
    },
  },
  {
    classId: "warlock",
    subclassId: "fiend-patron",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [3, ["command", "burning-hands", "scorching-ray", "suggestion"]],
        [5, ["fireball", "stinking-cloud"]],
        [7, ["fire-shield", "wall-of-fire"]],
        [9, ["geas", "insect-plague"]],
      ),
    },
  },
  {
    classId: "sorcerer",
    subclassId: "draconic-sorcery",
    mode: "prepared",
    choiceId: null,
    lists: {
      all: L(
        [3, ["alter-self", "command", "chromatic-orb", "dragons-breath"]],
        [5, ["fear", "fly"]],
        [7, ["charm-monster", "arcane-eye"]],
        [9, ["summon-dragon", "legend-lore"]],
      ),
    },
  },
];
