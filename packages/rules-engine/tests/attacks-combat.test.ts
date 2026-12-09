import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCondition,
  attackOutcome,
  checkContext,
  CombatError,
  damageExpression,
  deriveSheet,
  endCombat,
  endTurn,
  move,
  rollCheck,
  rollDamage,
  setExhaustion,
  startCombat,
  spendTurnSlot,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("sem valores");
    return v;
  },
});
const aldric = (): CharacterState =>
  character({
    edition: "2014",
    classId: "fighter",
    level: 5,
    subclassId: "champion",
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
const monk = (edition: "2014" | "2024", level: number) =>
  character({
    edition,
    classId: "monk",
    level,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "sage",
    abilityScores: { method: "manual", base: scores(10, 16, 12, 10, 14, 10) },
    choices: {},
  });
const sword = {
  id: "espada-longa",
  name: "Espada longa",
  kind: "weapon" as const,
  ability: "str" as const,
  proficient: true,
  bonus: 1,
  damage: "1d8",
  damageAbility: true,
  damageType: "Cortante",
  note: "",
};
const pack = SRD["2014"];

describe("Ataques (M17)", () => {
  it("desarmado do Aldric 2014: +7 (FOR 4 + prof. 3), dano 1 + 4 = 5; crítico com 19 (Crítico Aprimorado)", () => {
    const a = deriveSheet(aldric(), pack).attacks[0]!;
    expect([
      a.name.pt,
      a.toHit.total,
      damageExpression(a, false),
      damageExpression(a, true),
      a.critMin,
    ]).toEqual(["Ataque desarmado", 7, "5", "5", 19]);
    expect(a.critSource?.name.pt).toBe("Crítico Aprimorado");
  });

  it("Monge: melhor entre FOR e DES e o dado de Artes Marciais (2014 d4→d6 no 5; 2024 d6)", () => {
    const m14 = deriveSheet(monk("2014", 1), pack).attacks[0]!;
    const m14b = deriveSheet(monk("2014", 5), pack).attacks[0]!;
    const m24 = deriveSheet(monk("2024", 1), SRD["2024"]).attacks[0]!;
    expect([
      damageExpression(m14, false),
      damageExpression(m14b, false),
      damageExpression(m24, true),
    ]).toEqual(["1d4+3", "1d6+3", "2d6+3"]);
    expect(m14.toHit.contributions[0]!.source.name.pt).toBe("Destreza");
  });

  it("ataque personalizado: FOR + prof. + ajuste manual; crítico dobra só os dados", () => {
    const s = { ...aldric(), attacks: [sword] };
    const a = deriveSheet(s, pack).attacks[1]!;
    expect([a.toHit.total, a.toHit.contributions.at(-1)!.source.name.pt]).toEqual([8, "Ajuste manual"]);
    expect([damageExpression(a, false), damageExpression(a, true)]).toEqual(["1d8+4", "2d8+4"]);
    const dmg = rollDamage(a, true, fixed(3, 6))!;
    expect([dmg.total, dmg.label.pt]).toEqual([13, "Dano: Espada longa (crítico) — Cortante"]);
  });

  it("rolagem de ataque: 19 é crítico para o Campeão; 1 é erro automático; Envenenado dá desvantagem", () => {
    const s = { ...aldric(), attacks: [sword] };
    const sheet = deriveSheet(s, pack);
    const ctx = checkContext(s, pack, sheet, { kind: "attack", id: "espada-longa" });
    const a = sheet.attacks[1]!;
    expect(attackOutcome(rollCheck(ctx, "normal", fixed(19)), a)).toEqual({ critical: true, fumble: false });
    expect(attackOutcome(rollCheck(ctx, "normal", fixed(1)), a)).toEqual({ critical: false, fumble: true });
    const p = addCondition(s, "poisoned");
    const r = rollCheck(
      checkContext(p, pack, deriveSheet(p, pack), { kind: "attack", id: "unarmed-strike" }),
      "normal",
      fixed(18, 6),
    );
    expect([r.mode, r.total, r.disadvantage.map((n) => n.pt)]).toEqual(["disadvantage", 13, ["Envenenado"]]);
  });

  it("Exaustão: 2014 nível 3 desvantagem no ataque; 2024 −2 por nível no bônus", () => {
    const e = setExhaustion(aldric(), pack, 3);
    expect(
      checkContext(e, pack, deriveSheet(e, pack), { kind: "attack", id: "unarmed-strike" }).disadvantage
        .length,
    ).toBe(1);
    const m = setExhaustion(monk("2024", 1), SRD["2024"], 2);
    expect(deriveSheet(m, SRD["2024"]).attacks[0]!.toHit.total).toBe(3 + 2 - 4);
  });
});

describe("Combate (M17)", () => {
  it("iniciativa, ação/ação bônus/reação e movimento do turno", () => {
    let s = startCombat(aldric(), 14);
    expect(s.combat).toEqual({
      round: 1,
      initiative: 14,
      used: { action: false, bonus: false, reaction: false },
      movedFt: 0,
      recklessRound: null,
    });
    s = spendTurnSlot(s, deriveSheet(s, pack), "action");
    expect(() => spendTurnSlot(s, deriveSheet(s, pack), "action")).toThrow(/já usada/);
    s = move(s, deriveSheet(s, pack), 20);
    expect(() => move(s, deriveSheet(s, pack), 15)).toThrow(CombatError); // 35 > 30
    expect(() => startCombat(s, 3)).toThrow(/já começou/);
    expect(endCombat(s).combat).toBeNull();
  });

  it("Incapacitado (ou Paralisado, que o traz) não age; deslocamento 0 não anda", () => {
    const s = startCombat(addCondition(aldric(), "paralyzed"), 10);
    const sheet = deriveSheet(s, pack);
    expect(() => spendTurnSlot(s, sheet, "reaction")).toThrow("Paralisado: não pode usar reação.");
    expect(() => move(s, sheet, 5)).toThrow(/Deslocamento 0/);
  });

  it("fim do turno: próxima rodada, usos renovados e duração das condições descontada", () => {
    let s = startCombat(addCondition(addCondition(aldric(), "poisoned", "", 2), "prone"), 12);
    s = spendTurnSlot(s, deriveSheet(s, pack), "bonus");
    let r = endTurn(s);
    expect([
      r.next.combat!.round,
      r.next.combat!.used.bonus,
      r.next.conditions[0]!.rounds,
      r.expired,
    ]).toEqual([2, false, 1, []]);
    r = endTurn(r.next);
    expect([r.expired.map((n) => n.pt), r.next.conditions.map((c) => c.id)]).toEqual([
      ["Envenenado"],
      ["prone"],
    ]);
  });
});
