import { describe, expect, it } from "vitest";
import {
  CryptoRng,
  DiceExpressionError,
  SeededRng,
  parseDice,
  rollAbilityScore,
  rollD20,
  rollExpression,
  type Rng,
} from "../src";

/** RNG que devolve uma sequência fixa — para verificar cálculos exatos. */
const fixed = (...values: number[]): Rng => {
  let i = 0;
  return { roll: () => values[i++ % values.length]! };
};

describe("parseDice", () => {
  it("interpreta expressões comuns", () => {
    expect(parseDice("1d20+5")).toEqual([
      { type: "dice", sign: 1, count: 1, sides: 20, keep: null },
      { type: "constant", sign: 1, value: 5 },
    ]);
    expect(parseDice("d100")).toEqual([{ type: "dice", sign: 1, count: 1, sides: 100, keep: null }]);
    expect(parseDice("4D6kh3")[0]).toMatchObject({ count: 4, sides: 6, keep: { mode: "highest", count: 3 } });
    expect(parseDice("2d6 + 1d4 - 1")).toHaveLength(3);
  });

  it.each(["", "abc", "1d", "d1", "0d6", "4d6kh5", "1d20++2", "2d6 3"])("recusa %j", (expr) => {
    expect(() => parseDice(expr)).toThrow(DiceExpressionError);
  });
});

describe("rollExpression", () => {
  it("soma dados e constantes", () => {
    expect(rollExpression("2d6+3", fixed(4, 5)).total).toBe(12);
    expect(rollExpression("1d8-2", fixed(1)).total).toBe(-1);
  });

  it("4d6kh3 descarta o menor", () => {
    const r = rollExpression("4d6kh3", fixed(3, 6, 1, 5));
    expect(r.total).toBe(14);
    expect(r.terms[0]!.kept).toEqual([0, 1, 3]);
  });

  it("valores de atributo rolados ficam entre 3 e 18", () => {
    const rng = new SeededRng(42);
    for (let i = 0; i < 2000; i++) {
      const v = rollAbilityScore(rng).total;
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(18);
    }
  });
});

describe("rollD20", () => {
  it("vantagem usa o maior, desvantagem o menor", () => {
    expect(rollD20(3, "advantage", fixed(4, 17))).toMatchObject({ chosen: 17, total: 20 });
    expect(rollD20(3, "disadvantage", fixed(4, 17))).toMatchObject({ chosen: 4, total: 7 });
    expect(rollD20(0, "normal", fixed(11)).rolls).toEqual([11]);
  });
});

describe("Fontes de aleatoriedade", () => {
  it("SeededRng é reproduzível", () => {
    const a = new SeededRng(2026);
    const b = new SeededRng(2026);
    const seqA = Array.from({ length: 50 }, () => a.roll(20));
    const seqB = Array.from({ length: 50 }, () => b.roll(20));
    expect(seqA).toEqual(seqB);
    expect(new Set(seqA).size).toBeGreaterThan(10);
  });

  it.each([
    ["CryptoRng", new CryptoRng()],
    ["SeededRng", new SeededRng(7)],
  ])("%s: d20 cobre 1–20 com distribuição plausível", (_, rng) => {
    const counts = new Array(21).fill(0);
    const n = 20000;
    for (let i = 0; i < n; i++) counts[rng.roll(20)]++;
    expect(counts[0]).toBe(0);
    for (let face = 1; face <= 20; face++) {
      // esperado 1000 por face; tolerância ampla (±25%) para não gerar testes instáveis
      expect(counts[face]).toBeGreaterThan(750);
      expect(counts[face]).toBeLessThan(1250);
    }
  });
});
