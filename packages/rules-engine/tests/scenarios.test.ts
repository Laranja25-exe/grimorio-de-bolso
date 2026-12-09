import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { deriveSheet, type DerivedSheet } from "../src";
import { character, scores } from "./helpers";

/*
 * Cenários obrigatórios da v0.1 — valores calculados à mão e APROVADOS pelo usuário em 15/11/2026.
 * Documento: documentation/tests/cenarios-v0.1.md
 */

const skillTotals = (sheet: DerivedSheet) =>
  Object.fromEntries(Object.entries(sheet.skills).map(([id, s]) => [id, s.total]));
const saveTotals = (sheet: DerivedSheet) =>
  Object.fromEntries(Object.entries(sheet.savingThrows).map(([a, s]) => [a, s.total]));
const abilityTotals = (sheet: DerivedSheet) =>
  Object.fromEntries(Object.entries(sheet.abilities).map(([a, s]) => [a, s.total]));
const ids = (list: Array<{ id: string }>) => list.map((x) => x.id).sort();
const errors = (sheet: DerivedSheet) => sheet.issues.filter((i) => i.severity === "error");

describe("Cenário 1 — Guerreiro Humano nível 1 (2014), compra de pontos", () => {
  const sheet = deriveSheet(
    character({
      edition: "2014",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
      choices: {
        "fighter-skills": ["athletics", "perception"],
        "human-language": ["elvish"],
        "acolyte-languages": ["dwarvish", "celestial"],
        "fighter-fighting-style": ["defense"],
      },
    }),
    SRD["2014"],
  );

  it("é válido (sem erros de regra)", () => expect(errors(sheet)).toEqual([]));

  it("atributos: base + Humano (+1 em todos)", () => {
    expect(abilityTotals(sheet)).toEqual({ str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11 });
    expect(sheet.abilities.int.modifier).toBe(-1);
  });

  it("testes de resistência (proficiente em FOR e CON)", () => {
    expect(saveTotals(sheet)).toEqual({ str: 5, dex: 2, con: 4, int: -1, wis: 1, cha: 0 });
  });

  it("perícias", () => {
    expect(skillTotals(sheet)).toEqual({
      acrobatics: 2,
      "animal-handling": 1,
      arcana: -1,
      athletics: 5,
      deception: 0,
      history: -1,
      insight: 3,
      intimidation: 0,
      investigation: -1,
      medicine: 1,
      nature: -1,
      perception: 3,
      performance: 0,
      persuasion: 0,
      religion: 1,
      "sleight-of-hand": 2,
      stealth: 2,
      survival: 1,
    });
  });

  it("valores derivados", () => {
    expect(sheet.proficiencyBonus.total).toBe(2);
    expect(sheet.hitPointsMax.total).toBe(12);
    expect(sheet.hitDice).toEqual([{ classId: "fighter", die: 10, count: 1, spent: 0, available: 1 }]);
    expect(sheet.armorClass.total).toBe(12);
    expect(sheet.initiative.total).toBe(2);
    expect(sheet.speedFt.total).toBe(30);
    expect(sheet.darkvisionFt).toBeNull();
    expect(sheet.passive.perception.total).toBe(13);
    expect(sheet.passive.investigation.total).toBe(9);
    expect(sheet.passive.insight.total).toBe(13);
  });

  it("proficiências e idiomas", () => {
    expect(ids(sheet.proficiencies.armor)).toEqual(["heavy-armor", "light-armor", "medium-armor", "shields"]);
    expect(sheet.proficiencies.weapons.map((w) => w.weapon)).toEqual([
      { type: "category", category: "simple" },
      { type: "category", category: "martial" },
    ]);
    expect(ids(sheet.proficiencies.languages)).toEqual(["celestial", "common", "dwarvish", "elvish"]);
  });

  it("explica a origem dos valores (ex.: CA e PV)", () => {
    expect(sheet.armorClass.contributions.map((c) => [c.source.name.pt, c.value])).toEqual([
      ["Base sem armadura", 10],
      ["Destreza", 2],
    ]);
    expect(sheet.hitPointsMax.contributions.map((c) => [c.source.name.pt, c.value])).toEqual([
      ["Guerreiro nível 1: máximo do d10", 10],
      ["Constituição", 2],
    ]);
    expect(sheet.abilities.str.contributions.map((c) => [c.source.name.pt, c.value])).toEqual([
      ["Valor-base", 15],
      ["Humano", 1],
    ]);
  });

  it("Estilo de Luta (Defesa) e Retomar o Fôlego já têm efeito: saem da lista de pendentes (04/12/2026)", () => {
    const pending = sheet.pending.map((p) => p.source.name.pt);
    expect(pending).not.toContain("Estilo de Luta");
    expect(pending).not.toContain("Retomar o Fôlego");
  });
});

describe("Cenário 2 — Druida Elfo Silvestre nível 1 (2024), array padrão, Sábio", () => {
  const sheet = deriveSheet(
    character({
      edition: "2024",
      classId: "druid",
      race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
      backgroundId: "sage",
      abilityScores: { method: "standard-array", base: scores(8, 13, 14, 12, 15, 10) },
      backgroundAbilityBonuses: { wis: 2, con: 1 },
      choices: {
        "elf-keen-senses": ["perception"],
        "druid-skills": ["insight", "nature"],
        "creation-languages": ["elvish", "halfling"],
        "druid-primal-order": ["warden"],
      },
    }),
    SRD["2024"],
  );

  it("é válido (sem erros de regra)", () => expect(errors(sheet)).toEqual([]));

  it("atributos: array padrão + Sábio (+2 SAB, +1 CON)", () => {
    expect(abilityTotals(sheet)).toEqual({ str: 8, dex: 13, con: 15, int: 12, wis: 17, cha: 10 });
  });

  it("testes de resistência (proficiente em INT e SAB)", () => {
    expect(saveTotals(sheet)).toEqual({ str: -1, dex: 1, con: 2, int: 3, wis: 5, cha: 0 });
  });

  it("perícias", () => {
    expect(skillTotals(sheet)).toEqual({
      acrobatics: 1,
      "animal-handling": 3,
      arcana: 3,
      athletics: -1,
      deception: 0,
      history: 3,
      insight: 5,
      intimidation: 0,
      investigation: 1,
      medicine: 3,
      nature: 3,
      perception: 5,
      performance: 0,
      persuasion: 0,
      religion: 1,
      "sleight-of-hand": 1,
      stealth: 1,
      survival: 3,
    });
  });

  it("valores derivados", () => {
    expect(sheet.hitPointsMax.total).toBe(10);
    expect(sheet.armorClass.total).toBe(11);
    expect(sheet.initiative.total).toBe(1);
    expect(sheet.speedFt.total).toBe(35);
    expect(sheet.speedFt.contributions[0]!.source.name.pt).toBe("Elfo Silvestre");
    expect(sheet.darkvisionFt).toBe(60);
    expect(sheet.passive.perception.total).toBe(15);
    expect(sheet.passive.investigation.total).toBe(11);
    expect(sheet.passive.insight.total).toBe(15);
  });

  it("proficiências: Druida + Ordem Primal Protetor (armas marciais e armadura média)", () => {
    expect(ids(sheet.proficiencies.armor)).toEqual(["light-armor", "medium-armor", "shields"]);
    expect(sheet.proficiencies.weapons.map((w) => w.weapon)).toEqual([
      { type: "category", category: "simple" },
      { type: "category", category: "martial" },
    ]);
    expect(ids(sheet.proficiencies.tools)).toEqual(["calligraphers-supplies", "herbalism-kit"]);
    expect(ids(sheet.proficiencies.languages)).toEqual(["common", "druidic", "elvish", "halfling"]);
  });

  it("registra o talento de origem do antecedente (Iniciado em Magia — Mago), com as magias do talento (B-21)", () => {
    expect(sheet.feats).toEqual([expect.objectContaining({ id: "magic-initiate", variant: "wizard" })]);
    // Antes do B-21 ficava como pendente; agora a lista vem do antecedente e só falta o atributo.
    expect(sheet.pending.map((p) => p.source.id)).not.toContain("magic-initiate");
    expect(sheet.spellcasting.featSetup).toEqual([
      expect.objectContaining({ key: "magic-initiate", list: "wizard", listFixed: true, ready: false }),
    ]);
  });
});

describe("Cenário 3 — mesmas escolhas, edições diferentes (Guerreiro Anão)", () => {
  const base = scores(15, 13, 14, 8, 12, 10);
  const s2014 = deriveSheet(
    character({
      edition: "2014",
      classId: "fighter",
      race: { raceId: "dwarf", subraceId: "hill-dwarf", size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base },
      choices: {
        "fighter-skills": ["athletics", "perception"],
        "dwarf-tool": ["smiths-tools"],
        "acolyte-languages": ["elvish", "giant"],
        "fighter-fighting-style": ["defense"],
      },
    }),
    SRD["2014"],
  );
  const s2024 = deriveSheet(
    character({
      edition: "2024",
      classId: "fighter",
      race: { raceId: "dwarf", subraceId: null, size: "medium" },
      backgroundId: "soldier",
      abilityScores: { method: "point-buy", base },
      backgroundAbilityBonuses: { str: 2, con: 1 },
      choices: {
        "fighter-skills": ["perception", "survival"],
        "creation-languages": ["dwarvish", "giant"],
        "soldier-gaming-set": ["dice-set"],
        "fighter-fighting-style": ["defense"],
      },
    }),
    SRD["2024"],
  );

  it("as duas fichas são válidas", () => {
    expect(errors(s2014)).toEqual([]);
    expect(errors(s2024)).toEqual([]);
  });

  it("2014 (Anão da Colina): FOR 15, CON 16, SAB 13; resistências FOR +4, CON +5", () => {
    expect([s2014.abilities.str.total, s2014.abilities.con.total, s2014.abilities.wis.total]).toEqual([
      15, 16, 13,
    ]);
    expect([s2014.savingThrows.str.total, s2014.savingThrows.con.total]).toEqual([4, 5]);
  });

  it("2024 (Soldado +2 FOR, +1 CON): FOR 17, CON 15, SAB 12; resistências FOR +5, CON +4", () => {
    expect([s2024.abilities.str.total, s2024.abilities.con.total, s2024.abilities.wis.total]).toEqual([
      17, 15, 12,
    ]);
    expect([s2024.savingThrows.str.total, s2024.savingThrows.con.total]).toEqual([5, 4]);
  });

  it("PV: 14 (2014: 10 + 3 + Tenacidade Anã) e 13 (2024: 10 + 2 + Tenacidade Anã)", () => {
    expect(s2014.hitPointsMax.total).toBe(14);
    expect(s2024.hitPointsMax.total).toBe(13);
  });

  it("deslocamento 25 vs 30 pés; visão no escuro 60 vs 120 pés", () => {
    expect([s2014.speedFt.total, s2024.speedFt.total]).toEqual([25, 30]);
    expect([s2014.darkvisionFt, s2024.darkvisionFt]).toEqual([60, 120]);
  });
});
