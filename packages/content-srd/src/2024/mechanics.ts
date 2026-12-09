import { rollMode, n, opt } from "../common";
import type { MechanicsPatch } from "../progression";
import { classAction } from "../resources";

/**
 * Mecânica das características de nível 2+ (2024) que mudam a aba Principal ou exigem escolha.
 * Regras conferidas no Livro do Jogador 2024 do usuário (capítulo 3).
 * Vantagens (ex.: Atleta Extraordinário: Vantagem em Iniciativa) chegam com as rolagens (v0.3).
 */
const allSaves = (["str", "dex", "con", "int", "wis", "cha"] as const).map((a) => ({
  type: "proficiency" as const,
  kind: "saving_throw" as const,
  id: a,
}));
const BARBARIAN_SKILLS = ["animal-handling", "athletics", "intimidation", "nature", "perception", "survival"];

export const MECHANICS_2024: Record<string, Record<string, MechanicsPatch>> = {
  druid: {
    // Círculo da Terra (3º): terreno das Magias do Círculo da Terra (B-19); muda a cada Descanso Longo.
    "circle-of-the-land-spells": {
      mechanics: "complete",
      choices: [
        {
          id: "druid-land-terrain",
          type: "option",
          label: n("Terreno", "Land"),
          options: [
            opt("arid", n("Árido", "Arid"), [], "complete"),
            opt("polar", n("Polar", "Polar"), [], "complete"),
            opt("temperate", n("Temperado", "Temperate"), [], "complete"),
            opt("tropical", n("Tropical", "Tropical"), [], "complete"),
          ],
        },
      ],
    },
  },
  barbarian: {
    // B-12: Vantagem em salvaguardas de Destreza, a menos que esteja Incapacitado.
    "danger-sense": { mechanics: "complete", effects: [rollMode(["save:dex"], null, "advantage", true)] },
    "feral-instinct": { mechanics: "complete", effects: [rollMode(["initiative"], null)] },
    "primal-knowledge": {
      mechanics: "manual", // a perícia entra; usar Força nos testes durante a Fúria é na mesa
      choices: [
        {
          id: "barbarian-primal-knowledge",
          type: "proficiency",
          kind: "skill",
          choose: 1,
          from: BARBARIAN_SKILLS,
        },
      ],
    },
    "fast-movement": {
      mechanics: "complete",
      effects: [{ type: "speed_bonus", steps: [[5, 10]], condition: "no-heavy-armor" }],
    },
    // "Força e Constituição aumentam em 4, até um máximo de 25"
    "primal-champion": {
      mechanics: "complete",
      effects: [
        { type: "ability_bonus", ability: "str", value: 4, raisesMaxTo: 25 },
        { type: "ability_bonus", ability: "con", value: 4, raisesMaxTo: 25 },
      ],
    },
  },
  bard: {
    // Escolha das magias de outras listas: SPELL_GRANTS / EXTRA_LISTS no motor (M33).
    "magical-secrets": { mechanics: "complete" },
    "magical-discoveries": { mechanics: "complete" },
    expertise: {
      mechanics: "complete",
      choices: [{ id: "bard-expertise-2", type: "expertise", choose: 2, extraToolIds: [] }],
    },
    "jack-of-all-trades": {
      mechanics: "complete",
      effects: [{ type: "half_proficiency", rounding: "down", abilities: null, includesInitiative: true }],
    },
    "expertise-2": {
      mechanics: "complete",
      choices: [{ id: "bard-expertise-9", type: "expertise", choose: 2, extraToolIds: [] }],
    },
    "bonus-proficiencies": {
      mechanics: "complete",
      choices: [
        { id: "lore-bonus-proficiencies", type: "proficiency", kind: "skill", choose: 3, from: "any" },
      ],
    },
  },
  fighter: {
    // Campeão (3º): Vantagem na Iniciativa e em testes de Força (Atletismo); o deslocamento após crítico fica no texto.
    "remarkable-athlete": {
      mechanics: "partial",
      effects: [rollMode(["initiative", "skill:athletics"], null)],
    },
    "additional-fighting-style": {
      mechanics: "complete",
      choices: [
        { id: "champion-additional-fighting-style", type: "feat", choose: 1, category: "fighting-style" },
      ],
    },
  },
  monk: {
    "unarmored-movement": {
      mechanics: "complete",
      effects: [
        {
          type: "speed_bonus",
          steps: [
            [2, 10],
            [6, 15],
            [10, 20],
            [14, 25],
            [18, 30],
          ],
          condition: "unarmored-no-shield",
        },
      ],
    },
    "disciplined-survivor": {
      mechanics: "complete",
      effects: [
        ...allSaves,
        classAction(
          "disciplined-survivor-reroll",
          n("Sobrevivente Disciplinado: rolar de novo", "Disciplined Survivor: reroll"),
          "focus-points",
          "none",
          "Falhou numa salvaguarda: role de novo e use o novo resultado.",
        ),
      ],
    },
    // "Destreza e Sabedoria aumentam em 4, até no máximo 25"
    "body-and-mind": {
      mechanics: "complete",
      effects: [
        { type: "ability_bonus", ability: "dex", value: 4, raisesMaxTo: 25 },
        { type: "ability_bonus", ability: "wis", value: 4, raisesMaxTo: 25 },
      ],
    },
  },
  paladin: {
    "fighting-style": {
      mechanics: "complete",
      choices: [{ id: "paladin-fighting-style", type: "feat", choose: 1, category: "fighting-style" }],
    },
    "aura-of-protection": {
      mechanics: "complete",
      effects: [{ type: "save_ability_bonus", ability: "cha", min: 1 }],
    },
  },
  ranger: {
    "deft-explorer": {
      mechanics: "complete",
      choices: [
        { id: "ranger-deft-explorer-expertise", type: "expertise", choose: 1, extraToolIds: [] },
        { id: "ranger-deft-explorer-languages", type: "language", choose: 2, from: "any" },
      ],
    },
    "fighting-style": {
      mechanics: "complete",
      choices: [{ id: "ranger-fighting-style", type: "feat", choose: 1, category: "fighting-style" }],
    },
    expertise: {
      mechanics: "complete",
      choices: [{ id: "ranger-expertise-9", type: "expertise", choose: 2, extraToolIds: [] }],
    },
  },
  rogue: {
    "expertise-2": {
      mechanics: "complete",
      choices: [{ id: "rogue-expertise-6", type: "expertise", choose: 2, extraToolIds: ["thieves-tools"] }],
    },
    // "proficiência em salvaguardas de Sabedoria e Carisma"
    "slippery-mind": {
      mechanics: "complete",
      effects: [
        { type: "proficiency", kind: "saving_throw", id: "wis" },
        { type: "proficiency", kind: "saving_throw", id: "cha" },
      ],
    },
  },
  sorcerer: {
    // PV +3 no nível 3 e +1 por nível de Feiticeiro depois = +1 por nível; CA sem armadura 10 + DES + CAR.
    "draconic-resilience": {
      mechanics: "complete",
      effects: [
        { type: "hp_max_per_level", value: 1 },
        { type: "ac_base_formula", base: 10, abilities: ["dex", "cha"], allowsShield: true },
      ],
    },
  },
  wizard: {
    // Especialização em uma destas perícias, se proficiente.
    scholar: {
      mechanics: "complete",
      choices: [
        {
          id: "wizard-scholar",
          type: "expertise",
          choose: 1,
          extraToolIds: [],
          skillsFrom: ["arcana", "history", "investigation", "medicine", "nature", "religion"],
        },
      ],
    },
  },
};
