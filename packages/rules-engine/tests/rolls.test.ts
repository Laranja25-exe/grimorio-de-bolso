import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { checkContext, deriveSheet, MANUAL_SOURCE, resolveMode, rollCheck, rollFree, type Rng } from "../src";
import { character, scores } from "./helpers";

/** Dado controlado: devolve os valores na ordem, um por rolagem. */
const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("acabaram os valores do dado de teste");
    return v;
  },
});

const aldric5 = character({
  edition: "2014",
  classId: "fighter",
  level: 5,
  subclassId: "champion",
  hitPointRolls: [null, null, null, null],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
    "fighter-asi-4": ["str", "str"],
  },
});
const pack = SRD["2014"];
const sheet = deriveSheet(aldric5, pack);

describe("rolagens de teste (DiceEngine + ficha)", () => {
  it("Atletismo do Aldric (+7) com desvantagem: 15 e 4 → usa o 4 → 11 (cenário 7)", () => {
    const ctx = checkContext(aldric5, pack, sheet, { kind: "skill", id: "athletics" });
    const r = rollCheck(ctx, "disadvantage", fixed(15, 4));
    expect([r.mode, r.dice, r.keptIndex, r.modifier, r.total]).toEqual(["disadvantage", [15, 4], 1, 7, 11]);
    expect(r.disadvantage.map((n) => n.pt)).toEqual([MANUAL_SOURCE.name.pt]);
  });

  it("resistência de Força normal: um dado só", () => {
    const ctx = checkContext(aldric5, pack, sheet, { kind: "save", ability: "str" });
    const r = rollCheck(ctx, "normal", fixed(15));
    expect([r.dice, r.total, r.label.pt]).toEqual([[15], 22, "Resistência de Força"]);
  });

  it("vantagem: usa o maior; 20 e 1 naturais são marcados no dado usado", () => {
    const ctx = checkContext(aldric5, pack, sheet, { kind: "initiative" });
    expect(rollCheck(ctx, "advantage", fixed(3, 20)).natural).toBe(20);
    expect(rollCheck(ctx, "disadvantage", fixed(1, 20)).natural).toBe(1);
    expect(rollCheck(ctx, "advantage", fixed(1, 12)).natural).toBeNull(); // o 1 foi descartado
  });

  it("vantagem e desvantagem juntas se anulam, não importa quantas fontes", () => {
    expect(resolveMode(true, true)).toBe("normal");
    const ctx = {
      ...checkContext(aldric5, pack, sheet, { kind: "skill", id: "athletics" }),
      advantage: [MANUAL_SOURCE, MANUAL_SOURCE],
    };
    const r = rollCheck(ctx, "disadvantage", fixed(9));
    expect([r.mode, r.dice]).toEqual(["normal", [9]]);
  });

  it("teste de atributo puro usa o modificador (com meia proficiência quando houver)", () => {
    expect(checkContext(aldric5, pack, sheet, { kind: "ability", ability: "str" }).modifier).toBe(4);
    expect(sheet.abilityChecks.dex.total).toBe(2);
  });

  it("expressões livres: 2d6+3, d100 e 4d6 mantendo os 3 maiores", () => {
    const a = rollFree("2d6+3", fixed(4, 6));
    expect([a.total, a.terms.map((t) => t.text)]).toEqual([13, ["2d6", "+3"]]);
    expect(rollFree("1d100", fixed(73)).total).toBe(73);
    const c = rollFree("4d6kh3", fixed(1, 5, 3, 6));
    expect([c.total, c.terms[0]!.kept]).toEqual([14, [1, 2, 3]]);
  });
});
