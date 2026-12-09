/** Os seis atributos. IDs internos em inglês (ADR-001, D-03); rótulos ficam no i18n. */
export const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"] as const;
export type Ability = (typeof ABILITIES)[number];

/**
 * Modificador de atributo: arredonda para baixo (valor − 10) / 2.
 * Regra idêntica em 2014 (SRD 5.1, "Ability Scores and Modifiers") e 2024 (SRD 5.2.1, "Ability Scores").
 */
export function abilityModifier(score: number): number {
  if (!Number.isInteger(score)) {
    throw new RangeError(`Valor de atributo deve ser inteiro: ${score}`);
  }
  return Math.floor((score - 10) / 2);
}

/** Custos da compra de pontos (27 pontos, valores de 8 a 15) — iguais em 2014 e 2024. */
export const POINT_BUY_COSTS: Readonly<Record<number, number>> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};
export const POINT_BUY_BUDGET = 27;

/** Array padrão — igual em 2014 e 2024. */
export const STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8];

/** Valor máximo de atributo para personagens (salvo exceções explícitas). */
export const ABILITY_SCORE_MAX = 20;

/**
 * Bônus de proficiência por nível de personagem: +2 (1–4), +3 (5–8), +4 (9–12), +5 (13–16), +6 (17–20).
 * Tabela igual em 2014 e 2024.
 */
export function proficiencyBonus(characterLevel: number): number {
  if (!Number.isInteger(characterLevel) || characterLevel < 1 || characterLevel > 20) {
    throw new RangeError(`Nível de personagem inválido: ${characterLevel}`);
  }
  return 2 + Math.floor((characterLevel - 1) / 4);
}

/** Converte pés (unidade do SRD) para metros (convenção dos livros em pt-BR: 5 pés = 1,5 m). */
export function feetToMeters(feet: number): number {
  return Math.round((feet / 5) * 1.5 * 10) / 10;
}
