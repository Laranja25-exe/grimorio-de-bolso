import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  deriveSheet,
  planLongRest,
  planShortRest,
  ResourceError,
  restoreResource,
  spendResource,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Cenários 9, 10 e 12 da v0.3 (aprovados em 15/11/2026): documentation/tests/cenarios-v0.3.md.
 * A exaustão do cenário 10 entra com as condições (M15).
 */

const aldric = () =>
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

const druid = () =>
  character({
    edition: "2024",
    classId: "druid",
    level: 5,
    subclassId: "circle-of-the-land",
    race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
    backgroundId: "sage",
    abilityScores: { method: "standard-array", base: scores(8, 13, 14, 12, 15, 10) },
    backgroundAbilityBonuses: { wis: 2, con: 1 },
    choices: {
      "elf-keen-senses": ["perception"],
      "druid-skills": ["insight", "nature"],
      "creation-languages": ["elvish", "halfling"],
      "druid-primal-order": ["warden"],
      "druid-feat-4": ["ability-score-improvement"],
      "druid-feat-4-ability": ["wis", "con"],
    },
  });

const with_ = (s: CharacterState, patch: Partial<CharacterState>): CharacterState => ({ ...s, ...patch });
const res = (s: CharacterState, ed: "2014" | "2024") =>
  Object.fromEntries(deriveSheet(s, SRD[ed]).resources.map((r) => [r.id, [r.available, r.max]]));

describe("Cenário 12 — recursos de classe (usos por nível)", () => {
  it("Aldric 2014 nível 5: Retomar o Fôlego 1 e Surto de Ação 1 (Indomável só no 9)", () => {
    expect(res(aldric(), "2014")).toEqual({ "second-wind": [1, 1], "action-surge": [1, 1] });
  });

  it("Guerreiro 2024 nível 5: Recuperar Fôlego 3 (2 nos níveis 1–3)", () => {
    const f = (level: number) =>
      character({
        edition: "2024",
        classId: "fighter",
        level,
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "soldier",
        abilityScores: { method: "standard-array", base: scores(15, 13, 14, 8, 12, 10) },
        choices: {},
      });
    expect(res(f(3), "2024")["second-wind"]).toEqual([2, 2]);
    expect(res(f(5), "2024")["second-wind"]).toEqual([3, 3]);
  });

  it("Druida 2024 nível 5: Forma Selvagem 2", () => {
    expect(res(druid(), "2024")["wild-shape"]).toEqual([2, 2]);
  });

  it("Bárbaro 2014: Fúria 3 no 5; ilimitada no 20", () => {
    const b = (level: number) =>
      character({
        edition: "2014",
        classId: "barbarian",
        level,
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
        choices: {},
      });
    expect(res(b(5), "2014").rage).toEqual([3, 3]);
    expect(res(b(20), "2014").rage).toEqual([null, null]);
  });

  it("usar sem usos disponíveis é recusado; o gasto fica gravado", () => {
    const s0 = aldric();
    const s1 = spendResource(s0, deriveSheet(s0, SRD["2014"]), "action-surge");
    expect(s1.resources).toEqual({ "action-surge": 1 });
    expect(() => spendResource(s1, deriveSheet(s1, SRD["2014"]), "action-surge")).toThrow(ResourceError);
    const s2 = restoreResource(s1, deriveSheet(s1, SRD["2014"]), "action-surge");
    expect(s2.resources).toEqual({});
  });

  it("Inspiração de Bardo: modificador de Carisma (mín. 1); Fonte de Inspiração no 5 muda o descanso curto", () => {
    const bard = (level: number, cha: number) =>
      character({
        edition: "2014",
        classId: "bard",
        level,
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "manual", base: scores(10, 10, 10, 10, 10, cha) },
        choices: {},
      });
    const at = (level: number, cha: number) =>
      deriveSheet(bard(level, cha), SRD["2014"]).resources.find((r) => r.id === "bardic-inspiration")!;
    expect([at(1, 7).max, at(1, 15).max]).toEqual([1, 3]); // 7+1=8 → −1 → mínimo 1; 15+1=16 → +3
    expect([at(4, 15).shortRest, at(5, 15).shortRest]).toEqual(["none", "all"]);
  });
});

describe("Cenário 9 — descanso curto", () => {
  const tired = () =>
    with_(aldric(), {
      hitPoints: { current: 20, temporary: 0 },
      resources: { "second-wind": 1, "action-surge": 1 },
    });

  it("Aldric 2014: 2 dados (3 e 8) curam 15; 35/44; restam 3 dados; Fôlego e Surto voltam", () => {
    const plan = planShortRest(tired(), SRD["2014"], [
      { die: 10, roll: 3 },
      { die: 10, roll: 8 },
    ]);
    expect(plan.refused).toBeNull();
    expect(plan.spends.map((s) => s.healed)).toEqual([5, 10]);
    expect(plan.hitPoints).toEqual({ before: 20, after: 35, max: 44 });
    expect(plan.hitDice).toEqual([{ die: 10, count: 5, before: 5, after: 3 }]);
    expect(plan.resources.map((r) => [r.id, r.before, r.after])).toEqual([
      ["second-wind", 0, 1],
      ["action-surge", 0, 1],
    ]);
    expect(plan.next.hitDiceSpent).toEqual({ d10: 2 });
    expect(plan.next.resources).toEqual({});
  });

  it("não cura acima do máximo nem gasta dado que não existe", () => {
    const plan = planShortRest(with_(aldric(), { hitPoints: { current: 40, temporary: 0 } }), SRD["2014"], [
      { die: 10, roll: 10 },
    ]);
    expect(plan.hitPoints.after).toBe(44);
    expect(plan.next.hitPoints.current).toBeNull();
    const all = Array.from({ length: 6 }, () => ({ die: 10, roll: 1 }));
    expect(() => planShortRest(aldric(), SRD["2014"], all)).toThrow(/Não há mais dados/);
    expect(() => planShortRest(aldric(), SRD["2014"], [{ die: 10, roll: 11 }])).toThrow(/impossível/);
  });

  it("mínimo por dado: CON −1 e dado 1 cura 0 em 2014 e 1 em 2024", () => {
    const weak = (edition: "2014" | "2024") =>
      with_(
        character({
          edition,
          classId: "fighter",
          level: 2,
          race: { raceId: "human", subraceId: null, size: "medium" },
          backgroundId: edition === "2014" ? "acolyte" : "soldier",
          abilityScores: { method: "manual", base: scores(10, 10, edition === "2014" ? 7 : 8, 10, 10, 10) },
          choices: {},
        }),
        { hitPoints: { current: 3, temporary: 0 } },
      );
    expect(planShortRest(weak("2014"), SRD["2014"], [{ die: 10, roll: 1 }]).spends[0]).toMatchObject({
      con: -1,
      healed: 0,
    });
    expect(planShortRest(weak("2024"), SRD["2024"], [{ die: 10, roll: 1 }]).spends[0]).toMatchObject({
      con: -1,
      healed: 1,
    });
  });

  it("2024: Forma Selvagem recupera 1 uso no curto; 2014: Canalizar Divindade recupera tudo", () => {
    const d = with_(druid(), { resources: { "wild-shape": 2 } });
    expect(planShortRest(d, SRD["2024"], []).resources).toEqual([
      expect.objectContaining({ id: "wild-shape", before: 0, after: 1 }),
    ]);
  });

  it("2024 com 0 PV: descanso curto recusado; 2014 permite gastar dados", () => {
    const d0 = with_(druid(), { hitPoints: { current: 0, temporary: 0 } });
    expect(planShortRest(d0, SRD["2024"], []).refused?.pt).toMatch(/1 PV/);
    const a0 = with_(aldric(), { hitPoints: { current: 0, temporary: 0 } });
    expect(planShortRest(a0, SRD["2014"], [{ die: 10, roll: 4 }]).refused).toBeNull();
  });
});

describe("Cenário 10 — descanso longo", () => {
  it("Aldric 2014: 12/44 → 44/44; 1/5 dados → 3/5; temporários somem; recursos voltam", () => {
    const s = with_(aldric(), {
      hitPoints: { current: 12, temporary: 5 },
      hitDiceSpent: { d10: 4 },
      resources: { "second-wind": 1 },
    });
    const plan = planLongRest(s, SRD["2014"]);
    expect(plan.refused).toBeNull();
    expect(plan.hitPoints).toEqual({ before: 12, after: 44, max: 44 });
    expect(plan.hitDice).toEqual([{ die: 10, count: 5, before: 1, after: 3 }]);
    expect(plan.temporary).toEqual({ before: 5, after: 0 });
    expect(plan.resources.map((r) => [r.id, r.before, r.after])).toEqual([["second-wind", 0, 1]]);
    expect(plan.next.hitPoints).toEqual({ current: null, temporary: 0 });
  });

  it("2014 nível 1: recupera no mínimo 1 dado", () => {
    const one = with_(
      character({
        edition: "2014",
        classId: "fighter",
        level: 1,
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
        choices: {},
      }),
      { hitDiceSpent: { d10: 1 } },
    );
    expect(planLongRest(one, SRD["2014"]).hitDice[0]).toMatchObject({ before: 0, after: 1 });
  });

  it("Druida 2024: 10/43 → 43/43; 1/5 → 5/5 dados; Forma Selvagem 0/2 → 2/2", () => {
    const s = with_(druid(), {
      hitPoints: { current: 10, temporary: 0 },
      hitDiceSpent: { d8: 4 },
      resources: { "wild-shape": 2 },
    });
    const plan = planLongRest(s, SRD["2024"]);
    expect(plan.hitPoints).toEqual({ before: 10, after: 43, max: 43 });
    expect(plan.hitDice).toEqual([{ die: 8, count: 5, before: 1, after: 5 }]);
    expect(plan.resources.map((r) => [r.id, r.before, r.after])).toEqual([["wild-shape", 0, 2]]);
  });

  it("com 0 PV o descanso longo é recusado nas duas edições", () => {
    expect(
      planLongRest(with_(aldric(), { hitPoints: { current: 0, temporary: 0 } }), SRD["2014"]).refused,
    ).not.toBeNull();
    expect(
      planLongRest(with_(druid(), { hitPoints: { current: 0, temporary: 0 } }), SRD["2024"]).refused,
    ).not.toBeNull();
  });
});
