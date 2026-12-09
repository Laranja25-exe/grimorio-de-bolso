import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  applyAddClass,
  applyLevelDown,
  applyLevelUp,
  deriveSheet,
  planAddClass,
  ProgressionError,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* Cenário 15 da v0.4 (aprovado em 15/11/2026): documentation/tests/cenarios-v0.4.md */
const p14 = SRD["2014"];
const p24 = SRD["2024"];

/** Druida 5 (2014), Humano, array padrão: SAB 15, CON 14, FOR 13, DES 12 (+1 em tudo; ASI SAB +2). */
const druid5 = (str = 13, dex = 12): CharacterState =>
  character({
    edition: "2014",
    classId: "druid",
    level: 5,
    subclassId: "land",
    hitPointRolls: [null, null, null, null],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "standard-array", base: scores(str, dex, 14, 10, 15, 8) },
    choices: {
      "human-language": ["elvish"],
      "druid-skills": ["medicine", "nature"],
      "druid-asi-4": ["wis", "wis"],
      "druid-land-terrain": ["forest"],
      "acolyte-languages": ["dwarvish", "celestial"],
    },
  });

/** Druida 5 / Guerreiro 3 (Campeão), pelo motor de progressão. */
function scenario15(): CharacterState {
  let s = applyAddClass(druid5(), p14, "fighter");
  s = applyLevelUp(s, p14, 1);
  s = applyLevelUp(s, p14, 1);
  return {
    ...s,
    classes: s.classes.map((c, i) => (i === 1 ? { ...c, subclassId: "champion" } : c)),
    choices: { ...s.choices, "fighter-fighting-style": ["defense"] },
  };
}

describe("Cenário 15 — Druida 5 / Guerreiro 3 (2014)", () => {
  const s = scenario15();
  const sheet = deriveSheet(s, p14);

  it("pré-requisito: SAB 13+ (Druida) e FOR ou DES 13+ (Guerreiro)", () => {
    const plan = planAddClass(druid5(), p14, "fighter");
    expect(plan.checks.map((c) => [c.name.pt, c.text, c.ok])).toEqual([
      ["Druida", "Sabedoria 13", true],
      ["Guerreiro", "Força 13 ou Destreza 13", true],
    ]);
    expect(plan.fixedHitPoints).toBe(6);
    expect(plan.gained.map((f) => f.name.pt)).toEqual(["Estilo de Luta", "Retomar o Fôlego"]);
  });

  it("sem pendências: a ficha é válida", () => {
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("nível 8, proficiência +3", () => {
    expect([s.classes.map((c) => c.level), sheet.proficiencyBonus.total]).toEqual([[5, 3], 3]);
  });

  it("PV 62 = 8 + 4 × 5 + 3 × 6 + CON 2 × 8", () => {
    expect(sheet.hitPointsMax.total).toBe(62);
    const labels = sheet.hitPointsMax.contributions.map((c) => c.source.name.pt);
    expect(labels[0]).toBe("Druida nível 1: máximo do d8");
    expect(labels).toContain("Guerreiro nível 1: valor fixo");
  });

  it("dados de vida separados: 5d8 + 3d10", () => {
    expect(sheet.hitDice.map((h) => [h.die, h.count])).toEqual([
      [8, 5],
      [10, 3],
    ]);
  });

  it("proficiências da multiclasse: armaduras leve e média, escudos, armas simples e marciais; nada de pesada", () => {
    const armor = sheet.proficiencies.armor.map((a) => a.id);
    expect(armor).toEqual(expect.arrayContaining(["light-armor", "medium-armor", "shields"]));
    expect(armor).not.toContain("heavy-armor");
    const martial = sheet.proficiencies.weapons.find(
      (w) => w.weapon.type === "category" && w.weapon.category === "martial",
    );
    expect(martial?.sources.map((x) => x.name.pt)).toEqual(["Guerreiro (multiclasse)"]);
  });

  it("resistências: só as do Druida (INT, SAB), não as do Guerreiro", () => {
    const prof = Object.entries(sheet.savingThrows)
      .filter(([, v]) => v.proficient)
      .map(([k]) => k);
    expect(prof).toEqual(["int", "wis"]);
  });

  it("magia: só o Druida conjura — espaços 4/3/2, 9 preparadas (SAB 4 + Druida 5), CD 15", () => {
    const sc = sheet.spellcasting;
    expect(sc.classes.map((c) => c.classId)).toEqual(["druid"]);
    expect(sc.slots.map((r) => r.max)).toEqual([4, 3, 2]);
    expect(sc.slotsFrom?.pt).toBe("Druida 5");
    expect([sc.classes[0]!.spells.max, sc.classes[0]!.saveDc.total]).toEqual([9, 15]);
  });

  it("Guerreiro 3: Estilo de Luta (Defesa), Retomar o Fôlego, Surto de Ação, Crítico Aprimorado 19–20", () => {
    expect(sheet.resources.map((r) => r.id)).toEqual(expect.arrayContaining(["second-wind", "action-surge"]));
    expect(sheet.attacks[0]!.critMin).toBe(19);
  });

  it("voltar o nível 1 do Guerreiro remove a classe", () => {
    let t = applyLevelDown(scenario15(), p14, 1);
    t = applyLevelDown(t, p14, 1);
    t = applyLevelDown(t, p14, 1);
    expect(t.classes.map((c) => c.classId)).toEqual(["druid"]);
  });
});

describe("Cenário 15 — recusas", () => {
  it("FOR 12 e DES 12: Guerreiro recusado, com o motivo", () => {
    expect(() => planAddClass(druid5(11, 11), p14, "fighter")).toThrow(ProgressionError);
    expect(() => planAddClass(druid5(11, 11), p14, "fighter")).toThrow(
      "Multiclasse com Guerreiro exige Força 13 ou Destreza 13 (você tem Força 12, Destreza 12).",
    );
  });

  it("a classe atual também precisa cumprir o pré-requisito (Paladino exige FOR e CAR)", () => {
    expect(() => planAddClass(druid5(), p14, "paladin")).toThrow(/Paladino exige Força 13 e Carisma 13/);
  });

  it("não repete classe e o validador acusa pré-requisito quebrado em ficha importada", () => {
    expect(() => planAddClass(druid5(), p14, "druid")).toThrow(/já tem níveis de Druida/);
    const bad: CharacterState = {
      ...druid5(11, 11),
      classes: [
        ...druid5().classes,
        { classId: "fighter", level: 1, subclassId: null, hitPointRolls: [null] },
      ],
    };
    expect(deriveSheet(bad, p14).issues.map((i) => i.code)).toContain("multiclass-prerequisite");
  });
});

describe("Cenário 15 — diferença em 2024", () => {
  const druid24 = (): CharacterState =>
    character({
      edition: "2024",
      classId: "druid",
      level: 5,
      subclassId: "circle-of-the-land",
      hitPointRolls: [null, null, null, null],
      race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
      backgroundId: "sage",
      abilityScores: { method: "standard-array", base: scores(13, 12, 14, 10, 15, 8) },
      backgroundAbilityBonuses: { wis: 2, con: 1 },
      choices: {
        "elf-keen-senses": ["perception"],
        "druid-skills": ["insight", "nature"],
        "creation-languages": ["elvish", "halfling"],
        "druid-primal-order": ["magician"],
        "druid-feat-4": ["ability-score-improvement"],
        "druid-feat-4-ability": ["wis", "con"],
      },
    });

  it("Guerreiro como segunda classe: armas marciais, armadura leve e média, escudos (simples já vinham)", () => {
    const s = applyAddClass(druid24(), p24, "fighter");
    const sheet = deriveSheet(s, p24);
    const fromFighter = <T extends { sources: Array<{ id: string }> }>(list: T[]) =>
      list.filter((x) => x.sources.some((src) => src.id === "fighter"));
    expect(
      fromFighter(sheet.proficiencies.armor)
        .map((a) => a.id)
        .sort(),
    ).toEqual(["light-armor", "medium-armor", "shields"]);
    expect(fromFighter(sheet.proficiencies.weapons).map((w) => w.weapon)).toEqual([
      { type: "category", category: "martial" },
    ]);
    expect(Object.values(sheet.savingThrows).filter((v) => v.proficient).length).toBe(2);
  });

  it("Druida 2024 em multiclasse dá só armadura leve e escudos", () => {
    expect(p24.classes.find((c) => c.id === "druid")!.multiclass.armor).toEqual(["light-armor", "shields"]);
    expect(p14.classes.find((c) => c.id === "druid")!.multiclass.armor).toEqual([
      "light-armor",
      "medium-armor",
      "shields",
    ]);
  });

  it("dois conjuradores: espaços pela tabela de multiclasse (Druida 3 + Paladino 2 = 4 em 2024)", () => {
    let s: CharacterState = {
      ...druid24(),
      abilityScores: { method: "standard-array", base: scores(15, 10, 14, 8, 12, 13) },
      classes: [
        { classId: "druid", level: 3, subclassId: "circle-of-the-land", hitPointRolls: [null, null] },
      ],
      choices: { ...druid24().choices, "druid-feat-4": [], "druid-feat-4-ability": [] },
    };
    s = applyAddClass(s, p24, "paladin");
    s = applyLevelUp(s, p24, 1);
    const sc = deriveSheet(s, p24).spellcasting;
    expect(sc.slotsFrom?.pt).toBe("Multiclasse: nível de conjurador 4");
    expect(sc.slots.map((r) => r.max)).toEqual([4, 3]);
  });
});
