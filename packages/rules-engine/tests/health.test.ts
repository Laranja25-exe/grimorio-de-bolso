import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  activeConditions,
  applyDamage,
  applyDeathSave,
  applyHealing,
  checkContext,
  concentrationDc,
  deriveSheet,
  gainTemporaryHitPoints,
  HealthError,
  healthStatus,
  setExhaustion,
  stabilize,
  undoDeath,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* Cenário 11 da v0.3 (aprovado em 15/11/2026): Aldric 2014, 44 PV máximos. */
const pack = SRD["2014"];
const aldric = (current: number | null = null, temporary = 0): CharacterState => ({
  ...character({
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
  }),
  hitPoints: { current, temporary },
});
const save = (s: CharacterState, natural: number) => applyDeathSave(s, natural, natural);

describe("Cenário 11 — 0 PV, testes contra a morte e morte instantânea", () => {
  it("1. com 6 PV sofre 10: fica com 0, Inconsciente (e Caído), sem morrer", () => {
    const { next, report } = applyDamage(aldric(6), pack, 10);
    expect([next.hitPoints.current, report.droppedToZero, report.died, healthStatus(next)]).toEqual([
      0,
      true,
      null,
      "dying",
    ]);
    expect(activeConditions(next).map((c) => [c.rule.id, c.impliedBy.map((n) => n.pt)])).toEqual([
      ["unconscious", ["0 PV"]],
      ["incapacitated", ["Inconsciente"]],
      ["prone", ["Inconsciente"]],
    ]);
    expect(deriveSheet(next, pack).speedFt.total).toBe(0);
  });

  it("2. 12 (sucesso), 7 (falha), 1 (duas falhas) = 3 falhas: morto", () => {
    let s = applyDamage(aldric(6), pack, 10).next;
    let r = save(s, 12);
    expect([r.outcome, r.next.death.successes]).toEqual(["success", 1]);
    r = save(r.next, 7);
    expect([r.outcome, r.next.death.failures]).toEqual(["failure", 1]);
    r = save(r.next, 1);
    s = r.next;
    expect([r.outcome, s.death.failures, healthStatus(s)]).toEqual(["dead", 3, "dead"]);
    expect(deriveSheet(s, pack).dead?.pt).toBe("três falhas em testes contra a morte");
    expect(() => applyHealing(s, pack, 5)).toThrow(HealthError);
  });

  it("3. tirar 20 volta com 1 PV, consciente (continua Caído), e a contagem zera", () => {
    const s = save(save(applyDamage(aldric(6), pack, 10).next, 7).next, 20).next;
    expect([s.hitPoints.current, s.death.failures, healthStatus(s)]).toEqual([1, 0, "ok"]);
    expect(activeConditions(s).map((c) => c.rule.id)).toEqual(["prone"]);
  });

  it("4. dano com 0 PV: 1 falha; crítico: 2", () => {
    const s = applyDamage(aldric(6), pack, 10).next;
    expect(applyDamage(s, pack, 3).next.death.failures).toBe(1);
    expect(applyDamage(s, pack, 3, true).report.failuresAdded).toBe(2);
    expect(applyDamage(s, pack, 44).report.died).toBe("instant"); // dano ≥ PV máximos com 0 PV
  });

  it("5. curar 5 com 0 PV: 5 PV, consciente, contagem zerada", () => {
    const s = save(applyDamage(aldric(6), pack, 10).next, 7).next;
    const { next } = applyHealing(s, pack, 5);
    expect([next.hitPoints.current, next.death.failures, healthStatus(next)]).toEqual([5, 0, "ok"]);
  });

  it("6. três sucessos: estável (0 PV, Inconsciente), não rola mais; dano tira a estabilidade", () => {
    let s = applyDamage(aldric(6), pack, 10).next;
    for (const n of [10, 15, 11]) s = save(s, n).next;
    expect([healthStatus(s), s.hitPoints.current]).toEqual(["stable", 0]);
    expect(activeConditions(s)[0]!.rule.id).toBe("unconscious");
    expect(() => save(s, 12)).toThrow(/estável/);
    const hit = applyDamage(s, pack, 2).next;
    expect([healthStatus(hit), hit.death.failures]).toEqual(["dying", 1]);
    expect(healthStatus(stabilize(applyDamage(aldric(6), pack, 10).next))).toBe("stable");
  });

  it("7. com 6 PV sofre 50: sobram 44 ≥ 44, morte instantânea", () => {
    const { next, report } = applyDamage(aldric(6), pack, 50);
    expect([report.died, healthStatus(next)]).toEqual(["instant", "dead"]);
    expect(applyDamage(aldric(6), pack, 49).report.died).toBeNull(); // sobram 43
    expect(undoDeath(next).death.dead).toBeNull();
  });

  it("8. com 5 temporários sofre 7: perde os 5 e mais 2 PV", () => {
    const { next, report } = applyDamage(aldric(30, 5), pack, 7);
    expect([report.temporaryAbsorbed, next.hitPoints]).toEqual([5, { current: 28, temporary: 0 }]);
  });

  it("PV temporários não acumulam: fica o maior", () => {
    expect(gainTemporaryHitPoints(aldric(30, 5), 3).hitPoints.temporary).toBe(5);
    expect(gainTemporaryHitPoints(aldric(30, 5), 8).hitPoints.temporary).toBe(8);
  });

  it("a cura não passa do máximo", () => {
    expect(applyHealing(aldric(40), pack, 10).next.hitPoints.current).toBeNull();
  });

  it("teste contra a morte com Exaustão: 2014 nível 3 dá desvantagem; 2024 tira 2 por nível", () => {
    const s = setExhaustion(aldric(0), pack, 3);
    const ctx = checkContext(s, pack, deriveSheet(s, pack), { kind: "death-save" });
    expect([ctx.modifier, ctx.disadvantage.map((n) => n.name.pt)]).toEqual([0, ["Exaustão (nível 3)"]]);
    // total 9 (11 − 2) é falha mesmo com 11 no dado
    expect(applyDeathSave(aldric(0), 11, 9).outcome).toBe("failure");
  });

  it("Concentração: CD 10 ou metade do dano; 2024 limita a 30", () => {
    expect([
      concentrationDc("2014", 7),
      concentrationDc("2014", 30),
      concentrationDc("2014", 80),
      concentrationDc("2024", 80),
    ]).toEqual([10, 15, 40, 30]);
  });
});
