import type { Ability, Choice, Feat, Name } from "@dnd/content-schema";
import { ABILITY_IDS, meta, n } from "../common";

/**
 * Talentos do SRD 5.2.1. Nomes, categorias e pré-requisitos conferidos no capítulo 5 do Livro do
 * Jogador 2024 do usuário (tabela Talentos e descrições). Só o aumento de atributo dos talentos tem
 * efeito mecânico por enquanto; os demais benefícios ficam pendentes.
 */
const m = meta("2024");
const NO_PREREQ: Feat["prerequisites"] = { minLevel: null, abilityAtLeast: null, spellcasting: false };

/** LdJ 2024 cap. 5: Arquearia +2 no ataque à distância; Defesa +1 na CA com armadura Leve, Média ou Pesada. */
const STYLE_EFFECTS_2024: Record<string, Feat["effects"]> = {
  archery: [{ type: "ranged_weapon_attack_bonus", value: 2 }],
  defense: [{ type: "armor_ac_bonus", value: 1 }],
  // LdJ 2024: 1 ou 2 nos dados de dano com arma corpo a corpo a duas mãos conta como 3.
  "great-weapon-fighting": [{ type: "great_weapon_fighting", mode: "min3" }],
  // Ataque extra da propriedade Leve: soma o modificador de atributo ao dano.
  "two-weapon-fighting": [{ type: "two_weapon_fighting" }],
};

function feat(
  id: string,
  name: Name,
  category: Feat["category"],
  options: Partial<
    Pick<
      Feat,
      "repeatable" | "variants" | "prerequisites" | "choices" | "effects" | "mechanics" | "spellGrant"
    >
  > = {},
): Feat {
  return {
    id,
    ...m,
    kind: "feat",
    name,
    category,
    repeatable: false,
    variants: [],
    prerequisites: NO_PREREQ,
    choices: [],
    effects: [],
    mechanics: "pending",
    ...options,
  };
}

const increase = (
  id: string,
  points: 1 | 2,
  cap: 20 | 30,
  from: readonly Ability[] = ABILITY_IDS,
): Choice => ({
  id,
  type: "ability_increase",
  points,
  maxPerAbility: points,
  cap,
  from: [...from],
});

/** Dádiva Épica: nível 19+, +1 em um atributo à escolha até no máximo 30, e o benefício próprio. */
const boon = (id: string, pt: string, en: string, spellcasting = false) =>
  feat(id, n(pt, en), "epic-boon", {
    prerequisites: { minLevel: 19, abilityAtLeast: null, spellcasting },
    choices: [increase("ability", 1, 30)],
    mechanics: "partial",
  });

export const feats2024: Feat[] = [
  // ── Origem ──
  feat("alert", n("Alerta", "Alert"), "origin"),
  feat("magic-initiate", n("Iniciado em Magia", "Magic Initiate"), "origin", {
    repeatable: true,
    variants: [
      { id: "cleric", name: n("Clérigo", "Cleric") },
      { id: "druid", name: n("Druida", "Druid") },
      { id: "wizard", name: n("Mago", "Wizard") },
    ],
    // SRD 5.2 / LdJ 2024: dois truques e uma magia de 1º círculo da lista escolhida; Int, Sab ou Car
    // como atributo; a magia fica sempre preparada, uma vez sem espaço por descanso longo e também
    // com os espaços que tiver. Repetível com outra lista.
    spellGrant: {
      lists: ["cleric", "druid", "wizard"],
      cantrips: 2,
      level1: 1,
      ability: ["int", "wis", "cha"],
      slotCasting: true,
    },
    mechanics: "complete",
  }),
  feat("savage-attacker", n("Atacante Selvagem", "Savage Attacker"), "origin"),
  feat("skilled", n("Habilidoso", "Skilled"), "origin", { repeatable: true }),

  // ── Gerais ──
  feat(
    "ability-score-improvement",
    n("Aumento no Valor de Atributo", "Ability Score Improvement"),
    "general",
    {
      repeatable: true,
      prerequisites: { minLevel: 4, abilityAtLeast: null, spellcasting: false },
      // "Aumente um valor de atributo em 2, ou dois valores em 1; não pode passar de 20."
      choices: [increase("ability", 2, 20)],
      mechanics: "complete",
    },
  ),
  // No LdJ 2024 em português, "Agressor" é o Charger; o Grappler é "Imobilizador" (corrigido no M33).
  feat("grappler", n("Imobilizador", "Grappler"), "general", {
    // LdJ 2024 p. 205: "Nível 4 ou superior, Força ou Destreza 13 ou superior" (a base comunitária omite o atributo).
    prerequisites: { minLevel: 4, abilityAtLeast: { anyOf: ["str", "dex"], value: 13 }, spellcasting: false },
    choices: [increase("ability", 1, 20, ["str", "dex"])],
    mechanics: "partial",
  }),

  // ── Estilos de Luta (afetam ataques e CA com armadura, que entram na v0.4) ──
  ...(
    [
      ["archery", "Arquearia", "Archery"],
      ["defense", "Defensivo", "Defense"], // nome do LdJ 2024 em português
      ["great-weapon-fighting", "Combate com Armas Grandes", "Great Weapon Fighting"],
      ["two-weapon-fighting", "Combate com Duas Armas", "Two-Weapon Fighting"],
    ] as const
  ).map(([id, pt, en]) =>
    feat(
      id,
      n(pt, en),
      "fighting-style",
      STYLE_EFFECTS_2024[id] ? { effects: STYLE_EFFECTS_2024[id], mechanics: "complete" } : {},
    ),
  ),

  // ── Dádivas Épicas ──
  boon("boon-of-combat-prowess", "Dádiva da Proeza em Combate", "Boon of Combat Prowess"),
  boon("boon-of-dimensional-travel", "Dádiva da Viagem Dimensional", "Boon of Dimensional Travel"),
  boon("boon-of-fate", "Dádiva do Destino", "Boon of Fate"),
  boon("boon-of-irresistible-offense", "Dádiva do Ataque Irresistível", "Boon of Irresistible Offense"),
  boon("boon-of-spell-recall", "Dádiva da Recordação de Magia", "Boon of Spell Recall", true),
  boon("boon-of-the-night-spirit", "Dádiva do Espírito da Noite", "Boon of the Night Spirit"),
  boon("boon-of-truesight", "Dádiva da Visão Verdadeira", "Boon of Truesight"),
];
