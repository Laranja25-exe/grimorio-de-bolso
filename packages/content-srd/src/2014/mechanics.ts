import type { Choice, Effect } from "@dnd/content-schema";
import { n, opt, rollMode } from "../common";
import type { MechanicsPatch } from "../progression";
import { classAction } from "../resources";

/**
 * Mecânica das características de nível 2+ (2014) que mudam a aba Principal ou exigem escolha.
 * Regras conferidas no Livro do Jogador 2014 do usuário (texto de cada característica).
 * Condições de equipamento ("sem armadura pesada") aparecem na explicação até o inventário (v0.4).
 */
const allSaves = (["str", "dex", "con", "int", "wis", "cha"] as const).map((a) => ({
  type: "proficiency" as const,
  kind: "saving_throw" as const,
  id: a,
}));
const style = (id: string, label: string, options: Array<[string, string, string]>): Choice => ({
  id,
  type: "option",
  label: n(label, "Fighting Style"),
  options: options.map(([oid, pt, en]) =>
    opt(oid, n(pt, en), STYLE_EFFECTS[oid] ?? [], STYLE_EFFECTS[oid] ? "complete" : "manual"),
  ),
});
/** Estilos de luta com efeito numérico (LdJ 2014, cap. 3): Arquearia +2 no ataque à distância,
 * Defesa +1 na CA com armadura, Duelismo +2 no dano com uma arma corpo a corpo numa mão. */
const STYLE_EFFECTS: Record<string, Effect[]> = {
  archery: [{ type: "ranged_weapon_attack_bonus", value: 2 }],
  defense: [{ type: "armor_ac_bonus", value: 1 }],
  dueling: [{ type: "one_handed_melee_damage_bonus", value: 2 }],
  // 1 ou 2 nos dados de dano com arma corpo a corpo a duas mãos: rola de novo uma vez.
  "great-weapon-fighting": [{ type: "great_weapon_fighting", mode: "reroll" }],
  // Soma o modificador de atributo ao dano do ataque da mão inábil.
  "two-weapon-fighting": [{ type: "two_weapon_fighting" }],
};
const DEFENSE: [string, string, string] = ["defense", "Defesa", "Defense"];
const DUELING: [string, string, string] = ["dueling", "Duelismo", "Dueling"];

export const MECHANICS_2014: Record<string, Record<string, MechanicsPatch>> = {
  druid: {
    // Círculo da Terra (3º): o terreno escolhido decide as Magias de Círculo (B-19).
    "circle-spells": {
      mechanics: "complete",
      choices: [
        {
          id: "druid-land-terrain",
          type: "option",
          label: n("Terreno", "Land"),
          options: [
            opt("arctic", n("Ártico", "Arctic"), [], "complete"),
            opt("coast", n("Costa", "Coast"), [], "complete"),
            opt("desert", n("Deserto", "Desert"), [], "complete"),
            opt("forest", n("Floresta", "Forest"), [], "complete"),
            opt("grassland", n("Planície", "Grassland"), [], "complete"),
            opt("mountain", n("Montanha", "Mountain"), [], "complete"),
            opt("swamp", n("Pântano", "Swamp"), [], "complete"),
            opt("underdark", n("Subterrâneo", "Underdark"), [], "complete"),
          ],
        },
      ],
    },
  },
  barbarian: {
    // B-12: vantagem em resistências de Destreza contra efeitos que pode ver (não cego, surdo nem incapacitado).
    "danger-sense": {
      mechanics: "complete",
      effects: [
        rollMode(
          ["save:dex"],
          "contra efeitos que você pode ver, como armadilhas e magias (não vale cego, surdo nem incapacitado)",
        ),
      ],
    },
    // Vantagem nas jogadas de iniciativa (aplicada); a parte de surpresa é na mesa.
    "feral-instinct": { mechanics: "manual", effects: [rollMode(["initiative"], null)] },
    // "seu deslocamento aumenta em 3 metros enquanto você não estiver usando armadura pesada"
    "fast-movement": {
      mechanics: "complete",
      effects: [{ type: "speed_bonus", steps: [[5, 10]], condition: "no-heavy-armor" }],
    },
    // "+4 em Força e Constituição; o máximo desses valores passa a ser 24"
    "primal-champion": {
      mechanics: "complete",
      effects: [
        { type: "ability_bonus", ability: "str", value: 4, raisesMaxTo: 24 },
        { type: "ability_bonus", ability: "con", value: 4, raisesMaxTo: 24 },
      ],
    },
  },
  bard: {
    // Escolha das magias de outras listas: SPELL_GRANTS / EXTRA_LISTS no motor (M33).
    "magical-secrets": { mechanics: "complete" },
    "magical-secrets-2": { mechanics: "complete" },
    "magical-secrets-3": { mechanics: "complete" },
    "additional-magical-secrets": { mechanics: "complete" },
    // Versatilidade: metade da proficiência (arredondada para baixo) em testes sem proficiência.
    "jack-of-all-trades": {
      mechanics: "complete",
      effects: [{ type: "half_proficiency", rounding: "down", abilities: null, includesInitiative: true }],
    },
    expertise: {
      mechanics: "complete",
      choices: [{ id: "bard-expertise-3", type: "expertise", choose: 2, extraToolIds: [] }],
    },
    "expertise-2": {
      mechanics: "complete",
      choices: [{ id: "bard-expertise-10", type: "expertise", choose: 2, extraToolIds: [] }],
    },
    "bonus-proficiencies": {
      mechanics: "complete",
      choices: [
        { id: "lore-bonus-proficiencies", type: "proficiency", kind: "skill", choose: 3, from: "any" },
      ],
    },
  },
  fighter: {
    // "metade do bônus de proficiência (arredondado para cima) em testes de FOR, DES ou CON sem proficiência"
    "remarkable-athlete": {
      mechanics: "partial", // + salto em distância
      effects: [
        {
          type: "half_proficiency",
          rounding: "up",
          abilities: ["str", "dex", "con"],
          includesInitiative: true,
        },
      ],
    },
    "additional-fighting-style": {
      mechanics: "complete", // cada estilo traz o efeito (ou é "você aplica": Proteção)
      choices: [
        style("champion-additional-fighting-style", "Estilo de Luta Adicional", [
          ["archery", "Arquearia", "Archery"],
          DEFENSE,
          DUELING,
          ["great-weapon-fighting", "Combate com Armas Grandes", "Great Weapon Fighting"],
          ["protection", "Proteção", "Protection"],
          ["two-weapon-fighting", "Combate com Duas Armas", "Two-Weapon Fighting"],
        ]),
      ],
    },
  },
  monk: {
    // Tabela O Monge, coluna Movimento sem Armadura: +3 m (2) … +9 m (18), sem armadura e sem escudo.
    // Correr em paredes e líquidos (9º) fica em "Movimento sem Armadura Aprimorado", na mesa.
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
    "diamond-soul": {
      mechanics: "complete",
      effects: [
        ...allSaves,
        classAction(
          "diamond-soul-reroll",
          n("Alma de Diamante: rolar de novo", "Diamond Soul: reroll"),
          "ki",
          "none",
          "Falhou num teste de resistência: role de novo e fique com o segundo resultado.",
        ),
      ],
    },
  },
  paladin: {
    "fighting-style": {
      mechanics: "complete",
      choices: [
        style("paladin-fighting-style", "Estilo de Luta", [
          DEFENSE,
          DUELING,
          ["great-weapon-fighting", "Combate com Armas Grandes", "Great Weapon Fighting"],
          ["protection", "Proteção", "Protection"],
        ]),
      ],
    },
    // "bônus igual ao seu modificador de Carisma (mínimo +1)" — você e aliados a até 3 m, consciente.
    "aura-of-protection": {
      mechanics: "complete",
      effects: [{ type: "save_ability_bonus", ability: "cha", min: 1 }],
    },
  },
  ranger: {
    "fighting-style": {
      mechanics: "complete",
      choices: [
        style("ranger-fighting-style", "Estilo de Luta", [
          ["archery", "Arquearia", "Archery"],
          DEFENSE,
          DUELING,
          ["two-weapon-fighting", "Combate com Duas Armas", "Two-Weapon Fighting"],
        ]),
      ],
    },
  },
  rogue: {
    "expertise-2": {
      mechanics: "complete",
      choices: [{ id: "rogue-expertise-6", type: "expertise", choose: 2, extraToolIds: ["thieves-tools"] }],
    },
    "slippery-mind": {
      mechanics: "complete",
      effects: [{ type: "proficiency", kind: "saving_throw", id: "wis" }],
    },
  },
};
