import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  activeConditions,
  addCondition,
  checkContext,
  ConditionError,
  deriveSheet,
  planLongRest,
  removeCondition,
  rollCheck,
  setExhaustion,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Cenários 7, 8 e o fim do 10 (exaustão no descanso longo) da v0.3 — aprovados em 15/11/2026.
 * documentation/tests/cenarios-v0.3.md
 */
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
const druid = (): CharacterState =>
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

const roll = (
  s: CharacterState,
  ed: "2014" | "2024",
  target: Parameters<typeof checkContext>[3],
  rng: Rng,
) => {
  const pack = SRD[ed];
  return rollCheck(checkContext(s, pack, deriveSheet(s, pack), target), "normal", rng);
};

describe("Cenário 7 — Envenenado", () => {
  const poisoned = addCondition(aldric(), "poisoned");

  it("Atletismo com desvantagem: 15 e 4 → 4 + 7 = 11, com o motivo", () => {
    const r = roll(poisoned, "2014", { kind: "skill", id: "athletics" }, fixed(15, 4));
    expect([r.mode, r.dice, r.total]).toEqual(["disadvantage", [15, 4], 11]);
    expect(r.disadvantage.map((n) => n.pt)).toEqual(["Envenenado"]);
  });

  it("Iniciativa (teste de Destreza) também: 18 e 9 → 9 + 2 = 11", () => {
    expect(roll(poisoned, "2014", { kind: "initiative" }, fixed(18, 9)).total).toBe(11);
  });

  it("resistência de Força sem efeito: 15 + 7 = 22", () => {
    const r = roll(poisoned, "2014", { kind: "save", ability: "str" }, fixed(15));
    expect([r.mode, r.total]).toEqual(["normal", 22]);
  });

  it("ao remover, volta ao normal; Druida 2024 envenenado: desvantagem em Percepção, resistências normais", () => {
    expect(
      roll(removeCondition(poisoned, "poisoned"), "2014", { kind: "skill", id: "athletics" }, fixed(15)).mode,
    ).toBe("normal");
    const d = addCondition(druid(), "poisoned");
    expect(roll(d, "2024", { kind: "skill", id: "perception" }, fixed(10, 3)).mode).toBe("disadvantage");
    expect(roll(d, "2024", { kind: "save", ability: "wis" }, fixed(10)).mode).toBe("normal");
  });

  it("valores passivos: −5 com desvantagem (as duas edições)", () => {
    const before = deriveSheet(aldric(), SRD["2014"]).passive.perception.total;
    const p = deriveSheet(poisoned, SRD["2014"]).passive.perception;
    expect([p.total, p.contributions.at(-1)!.source.name.pt]).toEqual([before - 5, "Envenenado"]);
  });

  it("não acumula: adicionar de novo é recusado", () => {
    expect(() => addCondition(poisoned, "poisoned")).toThrow(ConditionError);
  });
});

describe("Cenário 8 — Exaustão (diferença entre edições)", () => {
  it("Aldric 2014 nível 1: desvantagem em Atletismo (bônus +7), FOR +7, 9 m", () => {
    const s = setExhaustion(aldric(), SRD["2014"], 1);
    const sheet = deriveSheet(s, SRD["2014"]);
    expect([sheet.skills.athletics!.total, sheet.savingThrows.str.total, sheet.speedFt.total]).toEqual([
      7, 7, 30,
    ]);
    expect(
      roll(s, "2014", { kind: "skill", id: "athletics" }, fixed(12, 5)).disadvantage.map((n) => n.pt),
    ).toEqual(["Exaustão (nível 1)"]);
  });

  it("2014: nível 2 metade do deslocamento; 3 desvantagem em resistências; 4 metade dos PV; 6 morte", () => {
    const at = (l: number) => deriveSheet(setExhaustion(aldric(), SRD["2014"], l), SRD["2014"]);
    expect(at(2).speedFt.total).toBe(15);
    expect(
      roll(setExhaustion(aldric(), SRD["2014"], 3), "2014", { kind: "save", ability: "str" }, fixed(9, 2))
        .mode,
    ).toBe("disadvantage");
    expect(at(4).hitPointsMax.total).toBe(22); // 44 / 2
    expect(at(5).speedFt.total).toBe(0);
    expect([at(5).dead, at(6).dead?.pt]).toEqual([null, "Exaustão nível 6"]);
  });

  it("nível 4 de 2014 baixa os PV atuais junto com o máximo", () => {
    const hurt = { ...aldric(), hitPoints: { current: 40, temporary: 0 } };
    expect(setExhaustion(hurt, SRD["2014"], 4).hitPoints.current).toBe(22);
  });

  it("Druida 2024 nível 2: Percepção +7 → +3, SAB +7 → +3, 10,5 m → 7,5 m; passiva não muda", () => {
    const before = deriveSheet(druid(), SRD["2024"]);
    const sheet = deriveSheet(setExhaustion(druid(), SRD["2024"], 2), SRD["2024"]);
    expect([before.skills.perception!.total, before.savingThrows.wis.total, before.speedFt.total]).toEqual([
      7, 7, 35,
    ]);
    expect([sheet.skills.perception!.total, sheet.savingThrows.wis.total, sheet.speedFt.total]).toEqual([
      3, 3, 25,
    ]);
    expect(sheet.skills.perception!.contributions.at(-1)).toEqual({
      source: {
        kind: "condition",
        id: "exhaustion",
        name: { pt: "Exaustão (nível 2)", en: "Exhaustion (level 2)" },
      },
      value: -4,
    });
    expect(sheet.passive.perception.total).toBe(before.passive.perception.total);
    expect(sheet.initiative.total).toBe(before.initiative.total - 4);
  });
});

describe("Condições que trazem outras, falha automática e deslocamento", () => {
  it("Inconsciente traz Caído e Incapacitado; não dá para remover só o Caído; ao acordar continua Caído", () => {
    const s = addCondition(aldric(), "unconscious");
    expect(activeConditions(s).map((c) => [c.rule.id, c.explicit])).toEqual([
      ["unconscious", true],
      ["incapacitated", false],
      ["prone", false],
    ]);
    expect(() => removeCondition(s, "prone")).toThrow(/vem de Inconsciente/);
    expect(removeCondition(s, "unconscious").conditions).toEqual([{ id: "prone", note: "", rounds: null }]);
  });

  it("Paralisado: falha automática em FOR/DES, não em CON; deslocamento 0 explicado", () => {
    const s = addCondition(aldric(), "paralyzed");
    const r = roll(s, "2014", { kind: "save", ability: "dex" }, fixed(20));
    expect(r.autoFail?.map((n) => n.pt)).toEqual(["Paralisado"]);
    expect(roll(s, "2014", { kind: "save", ability: "con" }, fixed(10)).autoFail).toEqual([]);
    const speed = deriveSheet(s, SRD["2014"]).speedFt;
    expect([speed.total, speed.contributions.at(-1)!.source.name.pt]).toEqual([0, "Paralisado"]);
  });

  it("Atordoado: 2014 não se move; 2024 não perde o deslocamento", () => {
    expect(deriveSheet(addCondition(aldric(), "stunned"), SRD["2014"]).speedFt.total).toBe(0);
    expect(deriveSheet(addCondition(druid(), "stunned"), SRD["2024"]).speedFt.total).toBe(35);
  });

  it("2024: Invisível dá vantagem e Incapacitado desvantagem na Iniciativa; em 2014, não", () => {
    expect(roll(addCondition(druid(), "invisible"), "2024", { kind: "initiative" }, fixed(4, 17)).mode).toBe(
      "advantage",
    );
    expect(
      roll(addCondition(druid(), "incapacitated"), "2024", { kind: "initiative" }, fixed(4, 17)).mode,
    ).toBe("disadvantage");
    expect(roll(addCondition(aldric(), "invisible"), "2014", { kind: "initiative" }, fixed(4)).mode).toBe(
      "normal",
    );
  });

  it("Impedido (2014) / Contido (2024): desvantagem em resistência de Destreza", () => {
    const a = addCondition(aldric(), "restrained");
    expect(
      roll(a, "2014", { kind: "save", ability: "dex" }, fixed(8, 3)).disadvantage.map((n) => n.pt),
    ).toEqual(["Impedido"]);
    expect(activeConditions(addCondition(druid(), "restrained"))[0]!.rule.name.pt).toBe("Contido");
  });
});

describe("Cenário 10 — Exaustão no descanso longo", () => {
  it("Aldric 2014: exaustão 1 → 0; Druida 2024: 2 → 1", () => {
    expect(planLongRest(setExhaustion(aldric(), SRD["2014"], 1), SRD["2014"]).exhaustion).toEqual({
      before: 1,
      after: 0,
    });
    expect(planLongRest(setExhaustion(druid(), SRD["2024"], 2), SRD["2024"]).exhaustion).toEqual({
      before: 2,
      after: 1,
    });
  });

  it("2014 exaustão 4: o descanso tira 1 nível e os PV voltam ao máximo inteiro", () => {
    const s = { ...setExhaustion(aldric(), SRD["2014"], 4), hitPoints: { current: 10, temporary: 0 } };
    const plan = planLongRest(s, SRD["2014"]);
    expect([plan.exhaustion.after, plan.hitPoints.after, plan.hitPoints.max]).toEqual([3, 44, 44]);
  });
});
