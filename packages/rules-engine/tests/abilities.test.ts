import { describe, expect, it } from "vitest";
import { abilityModifier, isEdition } from "../src";

describe("abilityModifier", () => {
  // Tabela de modificadores: SRD 5.1 e SRD 5.2 (valores 1–30).
  it.each([
    [1, -5],
    [2, -4],
    [3, -4],
    [8, -1],
    [9, -1],
    [10, 0],
    [11, 0],
    [12, 1],
    [15, 2],
    [18, 4],
    [20, 5],
    [30, 10],
  ])("valor %i → modificador %i", (score, expected) => {
    expect(abilityModifier(score)).toBe(expected);
  });

  it("rejeita valores não inteiros", () => {
    expect(() => abilityModifier(10.5)).toThrow(RangeError);
  });
});

describe("isEdition", () => {
  it("aceita somente 2014 e 2024", () => {
    expect(isEdition("2014")).toBe(true);
    expect(isEdition("2024")).toBe(true);
    expect(isEdition("5e")).toBe(false);
    expect(isEdition(2014)).toBe(false);
  });
});
