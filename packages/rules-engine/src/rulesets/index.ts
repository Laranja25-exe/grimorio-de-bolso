import type { Choice, Edition, Effect, Name } from "@dnd/content-schema";

/**
 * Regras que mudam entre edições e NÃO estão no conteúdo (arquitetura §4.3).
 * Tudo o que for específico de uma edição passa por aqui — nunca por `if (edition === ...)` espalhado.
 */
export interface Ruleset {
  edition: Edition;
  /** Escolhas impostas pela regra de criação (ex.: idiomas em 2024). */
  creationChoices: readonly Choice[];
  /** Efeitos concedidos pela regra de criação (ex.: Comum em 2024). */
  creationEffects: readonly Effect[];
  /** O antecedente concede aumentos de atributo (2024) em vez da raça (2014). */
  backgroundGrantsAbilityBonuses: boolean;
  /** Idiomas aceitos em escolhas "any" (2014: padrão e exóticos; secretos só por classe). */
  anyLanguageRarities: ReadonlyArray<"standard" | "rare" | "secret">;
  /** Nome da característica dos níveis de aumento (`Class.improvementLevels`). */
  improvementName: Name;
  /** Escolha concedida em cada nível de aumento da classe. */
  improvementChoice: (classId: string, level: number) => Choice;
  /**
   * 2014: regra opcional de talentos (LdJ 2014 cap. 6) — com ela ligada na ficha, o nível de aumento
   * oferece um talento (inclusive o próprio Incremento). `null` em 2024, onde talento já é a regra.
   */
  optionalFeatChoice: ((classId: string, level: number) => Choice) | null;
  /** 2024: Dádiva Épica no nível 19 (característica `epic-boon`). 2014: não existe. */
  epicBoonChoice: ((classId: string) => Choice) | null;
  /** XP mínimo de cada nível, do 1 ao 20 (tabelas de Avanço de Personagem). */
  xpByLevel: readonly number[];
}

/** Tabela "Avanço de Personagem": idêntica no LdJ 2014 (cap. 1) e no LdJ 2024 (cap. 2). */
const XP_BY_LEVEL = [
  0, 300, 900, 2_700, 6_500, 14_000, 23_000, 34_000, 48_000, 64_000, 85_000, 100_000, 120_000, 140_000,
  165_000, 195_000, 225_000, 265_000, 305_000, 355_000,
] as const;

/** SRD 5.1 — Livro do Jogador 2014. */
export const RULESET_2014: Ruleset = {
  edition: "2014",
  creationChoices: [],
  creationEffects: [],
  backgroundGrantsAbilityBonuses: false,
  anyLanguageRarities: ["standard", "rare"],
  // LdJ 2014, cap. 3: "aumentar um valor de habilidade em 2, ou dois valores em 1; não acima de 20".
  // (Talentos no lugar do aumento são regra opcional — fora do SRD 5.1 exceto Agarrador; ver BACKLOG.)
  improvementName: { pt: "Incremento no Valor de Habilidade", en: "Ability Score Improvement" },
  improvementChoice: (classId, level) => ({
    id: `${classId}-asi-${level}`,
    type: "ability_increase",
    points: 2,
    maxPerAbility: 2,
    cap: 20,
    from: ["str", "dex", "con", "int", "wis", "cha"],
  }),
  optionalFeatChoice: (classId, level) => ({
    id: `${classId}-feat-${level}`,
    type: "feat",
    choose: 1,
    category: "general",
  }),
  epicBoonChoice: null,
  xpByLevel: XP_BY_LEVEL,
};

/**
 * SRD 5.2.1 — Livro do Jogador 2024.
 * Idiomas (cap. 2, passo 3): todo personagem conhece o Comum e mais dois idiomas da tabela Idiomas Comuns.
 */
export const RULESET_2024: Ruleset = {
  edition: "2024",
  creationChoices: [{ id: "creation-languages", type: "language", choose: 2, from: "standard" }],
  creationEffects: [{ type: "proficiency", kind: "language", id: "common" }],
  backgroundGrantsAbilityBonuses: true,
  anyLanguageRarities: ["standard", "rare"],
  // LdJ 2024, cap. 3: "Você adquire o talento Aumento no Valor de Atributo ou outro talento
  // à sua escolha para o qual atenda os pré-requisitos".
  improvementName: { pt: "Aumento no Valor de Atributo", en: "Ability Score Improvement" },
  improvementChoice: (classId, level) => ({
    id: `${classId}-feat-${level}`,
    type: "feat",
    choose: 1,
    category: "general",
  }),
  optionalFeatChoice: null,
  epicBoonChoice: (classId) => ({
    id: `${classId}-epic-boon`,
    type: "feat",
    choose: 1,
    category: "epic-boon",
  }),
  xpByLevel: XP_BY_LEVEL,
};

export const RULESETS: Record<Edition, Ruleset> = { "2014": RULESET_2014, "2024": RULESET_2024 };
