import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { deriveSheet, type DerivedSheet } from "../src";
import { character, scores } from "./helpers";

/*
 * Cenários obrigatórios da v0.2 — valores calculados à mão e APROVADOS pelo usuário em 15/11/2026.
 * Documento: documentation/tests/cenarios-v0.2.md
 */

const totals = (rec: Record<string, { total: number }>) =>
  Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, v.total]));
const errors = (sheet: DerivedSheet) => sheet.issues.filter((i) => i.severity === "error");
const explain = (v: { contributions: Array<{ source: { name: { pt: string } }; value: number }> }) =>
  v.contributions.map((c) => [c.source.name.pt, c.value]);

/** Aldric (cenário 1) levado ao nível 5: Campeão no 3, +2 FOR no 4. */
const aldric = (hitPointRolls: Array<number | null> = [null, null, null, null]) =>
  character({
    edition: "2014",
    classId: "fighter",
    level: 5,
    subclassId: "champion",
    hitPointRolls,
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

describe("Cenário 4 — Aldric, Guerreiro Humano nível 5 (2014)", () => {
  const sheet = deriveSheet(aldric(), SRD["2014"]);

  it("é válido", () => expect(errors(sheet)).toEqual([]));

  it("FOR 18 (15 + 1 Humano + 2 do nível 4) e bônus de proficiência +3", () => {
    expect(totals(sheet.abilities)).toEqual({ str: 18, dex: 14, con: 15, int: 9, wis: 13, cha: 11 });
    expect(explain(sheet.abilities.str)).toEqual([
      ["Valor-base", 15],
      ["Humano", 1],
      ["Incremento no Valor de Habilidade (Guerreiro nível 4)", 2],
    ]);
    expect(sheet.proficiencyBonus.total).toBe(3);
  });

  it("PV 44 = 12 + 8 + 8 + 8 + 8, com 5d10", () => {
    expect(sheet.hitPointsMax.total).toBe(44);
    expect(sheet.hitDice).toEqual([{ classId: "fighter", die: 10, count: 5, spent: 0, available: 5 }]);
  });

  it("resistências, perícias e passivos", () => {
    expect(totals(sheet.savingThrows)).toEqual({ str: 7, dex: 2, con: 5, int: -1, wis: 1, cha: 0 });
    const skills = totals(sheet.skills);
    expect([skills.athletics, skills.perception, skills.insight, skills.religion]).toEqual([7, 4, 4, 2]);
    expect(totals(sheet.passive)).toEqual({ perception: 14, investigation: 9, insight: 14 });
  });

  it("CA, iniciativa e deslocamento não mudam (a Defesa só vale de armadura)", () => {
    expect([sheet.armorClass.total, sheet.initiative.total, sheet.speedFt.total]).toEqual([12, 2, 30]);
  });

  it("características até o nível 5, incluindo as do Campeão", () => {
    const pending = sheet.pending.map((p) => p.source.name.pt);
    // 04/12/2026: Retomar o Fôlego (cura pelo botão) e Ataque Extra (2 ataques por ação) têm efeito.
    for (const name of ["Retomar o Fôlego", "Ataque Extra"]) {
      expect(pending).not.toContain(name);
    }
    expect(sheet.attacksPerAction).toEqual({
      count: 2,
      source: expect.objectContaining({ name: expect.objectContaining({ pt: "Ataque Extra" }) }),
    });
    // M14: o Surto de Ação é só um contador de usos — agora completo, sai da lista de pendentes.
    expect(pending).not.toContain("Surto de Ação (um uso)");
    // M17: o Crítico Aprimorado muda a margem de crítico dos ataques — completo.
    expect(pending).not.toContain("Crítico Aprimorado");
    expect(pending).not.toContain("Atletismo Extraordinário"); // nível 7
  });
});

describe("Cenário 5 — Druida Elfo Silvestre nível 5 (2024): CON retroativa", () => {
  const druid = (asi: string[]) =>
    character({
      edition: "2024",
      classId: "druid",
      level: 5,
      subclassId: "circle-of-the-land",
      hitPointRolls: [null, null, null, null],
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
        "druid-feat-4-ability": asi,
        "druid-land-terrain": ["temperate"],
      },
    });
  const sheet = deriveSheet(druid(["wis", "con"]), SRD["2024"]);

  it("é válido", () => expect(errors(sheet)).toEqual([]));

  it("talento Aumento no Valor de Atributo: +1 SAB e +1 CON", () => {
    expect(totals(sheet.abilities)).toEqual({ str: 8, dex: 13, con: 16, int: 12, wis: 18, cha: 10 });
    expect(sheet.feats.map((f) => f.id)).toContain("ability-score-improvement");
  });

  it("PV 43: 8 + 5 + 5 + 5 + 5 + 5 × CON 3 (a CON nova vale para todos os níveis)", () => {
    expect(sheet.hitPointsMax.total).toBe(43);
    expect(sheet.hitDice).toEqual([{ classId: "druid", die: 8, count: 5, spent: 0, available: 5 }]);
  });

  it("resistências, perícias e passivos", () => {
    expect(totals(sheet.savingThrows)).toEqual({ str: -1, dex: 1, con: 3, int: 4, wis: 7, cha: 0 });
    const s = totals(sheet.skills);
    expect([s.insight, s.perception, s.nature, s.arcana, s.history]).toEqual([7, 7, 4, 4, 4]);
    expect([s["animal-handling"], s.medicine, s.survival]).toEqual([4, 4, 4]);
    expect(totals(sheet.passive)).toEqual({ perception: 17, investigation: 11, insight: 17 });
  });

  it("CA 11, iniciativa +1, deslocamento 35 pés", () => {
    expect([sheet.armorClass.total, sheet.initiative.total, sheet.speedFt.total]).toEqual([11, 1, 35]);
  });

  it("o aumento não pode passar de 20, nem dar +2 e +1 juntos (talento de 2 pontos)", () => {
    const over = deriveSheet(druid(["wis", "wis"]), SRD["2024"]); // 17 + 2 = 19: permitido
    expect(errors(over)).toEqual([]);
    expect(over.abilities.wis.total).toBe(19);
    const three = deriveSheet(druid(["wis", "con", "int"]), SRD["2024"]);
    expect(errors(three).map((e) => e.code)).toContain("choice-count");
  });
});

describe("Cenário 6 — Aldric com PV rolados (2014)", () => {
  const sheet = deriveSheet(aldric([7, 2, 10, 4]), SRD["2014"]);

  it("PV 43 = 12 + (7+2) + (2+2) + (10+2) + (4+2)", () => {
    expect(errors(sheet)).toEqual([]);
    expect(sheet.hitPointsMax.total).toBe(43);
  });

  it("a explicação mostra cada nível e a Constituição", () => {
    expect(explain(sheet.hitPointsMax)).toEqual([
      ["Guerreiro nível 1: máximo do d10", 10],
      ["Guerreiro nível 2: rolagem no d10", 7],
      ["Guerreiro nível 3: rolagem no d10", 2],
      ["Guerreiro nível 4: rolagem no d10", 10],
      ["Guerreiro nível 5: rolagem no d10", 4],
      ["Constituição", 10],
    ]);
  });
});

describe("Validação da progressão (modo estrito)", () => {
  const codes = (s: DerivedSheet) => errors(s).map((e) => e.code);
  const fighter2024 = (
    level: number,
    choices: Record<string, string[]>,
    base = scores(15, 13, 14, 8, 12, 10),
  ) =>
    character({
      edition: "2024",
      classId: "fighter",
      level,
      subclassId: level >= 3 ? "champion" : null,
      hitPointRolls: Array(level - 1).fill(null),
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "soldier",
      abilityScores: { method: "point-buy", base },
      backgroundAbilityBonuses: { str: 2, con: 1 },
      choices: {
        "fighter-skills": ["acrobatics", "perception"],
        "creation-languages": ["elvish", "dwarvish"],
        "fighter-fighting-style": ["defense"],
        "human-skill": ["insight"],
        "human-origin-feat": ["alert"],
        "soldier-gaming-set": ["dice-set"],
        ...choices,
      },
    });

  it("o cenário-base de Guerreiro 2024 é válido no nível 1", () => {
    expect(codes(deriveSheet(fighter2024(1, {}), SRD["2024"]))).toEqual([]);
  });

  it("subclasse no nível certo: Druida 2014 escolhe no 2; antes disso é recusada", () => {
    const druid = (level: number, subclassId: string | null) =>
      character({
        edition: "2014",
        classId: "druid",
        level,
        subclassId,
        hitPointRolls: Array(level - 1).fill(null),
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "point-buy", base: scores(8, 13, 14, 12, 15, 10) },
        choices: {
          "druid-skills": ["nature", "perception"],
          "human-language": ["elvish"],
          "acolyte-languages": ["dwarvish", "celestial"],
        },
      });
    expect(codes(deriveSheet(druid(1, "land"), SRD["2014"]))).toContain("subclass-too-early");
    expect(codes(deriveSheet(druid(2, null), SRD["2014"]))).toContain("subclass-required");
    expect(codes(deriveSheet(druid(2, "land"), SRD["2014"]))).toEqual([]);
  });

  it("nível 4 sem a escolha do nível 4 é recusado", () => {
    expect(codes(deriveSheet(fighter2024(4, {}), SRD["2024"]))).toContain("choice-count");
  });

  it("aumento acima de 20 é recusado (FOR 17 + 2 = 19 ok; 19 + 2 no nível 6 = 21 não)", () => {
    const ok = fighter2024(4, {
      "fighter-feat-4": ["ability-score-improvement"],
      "fighter-feat-4-ability": ["str", "str"],
    });
    expect(codes(deriveSheet(ok, SRD["2024"]))).toEqual([]);
    const over = fighter2024(6, {
      "fighter-feat-4": ["ability-score-improvement"],
      "fighter-feat-4-ability": ["str", "str"],
      "fighter-feat-6": ["ability-score-improvement"],
      "fighter-feat-6-ability": ["str", "str"],
    });
    expect(codes(deriveSheet(over, SRD["2024"]))).toContain("ability-increase-cap");
  });

  it("Imobilizador exige FOR ou DES 13 (sem contar o próprio +1) e não pode ser repetido", () => {
    const weak = fighter2024(
      4,
      { "fighter-feat-4": ["grappler"], "fighter-feat-4-ability": ["str"] },
      scores(8, 8, 15, 15, 15, 8),
    );
    // FOR 8 + 2 (Soldado) = 10, DES 8: não atende.
    expect(codes(deriveSheet(weak, SRD["2024"]))).toContain("feat-prerequisite");
    const twice = fighter2024(6, {
      "fighter-feat-4": ["grappler"],
      "fighter-feat-4-ability": ["str"],
      "fighter-feat-6": ["grappler"],
      "fighter-feat-6-ability": ["dex"],
    });
    expect(codes(deriveSheet(twice, SRD["2024"]))).toContain("feat-repeated");
  });

  it("2024 nível 19: Dádiva Épica obrigatória, +1 até 30; 2014 não tem Dádiva", () => {
    const improvements: Record<string, string[]> = { "champion-additional-fighting-style": ["archery"] };
    for (const l of [4, 6, 8, 12, 14, 16]) {
      improvements[`fighter-feat-${l}`] = ["ability-score-improvement"];
      // FOR 15 + 2 (Soldado) = 17 → +2 no nível 4 = 19 → +1 no nível 6 = 20 (teto dos aumentos comuns).
      improvements[`fighter-feat-${l}-ability`] =
        l === 4 ? ["str", "str"] : l === 6 ? ["str", "con"] : ["dex", "wis"];
    }
    const without = fighter2024(19, improvements);
    expect(errors(deriveSheet(without, SRD["2024"])).map((e) => e.path)).toContain(
      "choices.fighter-epic-boon",
    );
    const withBoon = fighter2024(19, {
      ...improvements,
      "fighter-epic-boon": ["boon-of-combat-prowess"],
      "fighter-epic-boon-ability": ["str"],
    });
    const sheet = deriveSheet(withBoon, SRD["2024"]);
    expect(codes(sheet)).toEqual([]);
    expect(sheet.abilities.str.total).toBe(21); // 20 + 1 da Dádiva (teto 30)
    expect(sheet.proficiencyBonus.total).toBe(6);
  });

  it("Dádiva da Recordação de Magia exige Conjuração: não aparece para o Guerreiro", () => {
    const sheet = deriveSheet(
      fighter2024(19, { "fighter-epic-boon": ["boon-of-spell-recall"] }),
      SRD["2024"],
    );
    expect(codes(sheet)).toContain("choice-not-allowed");
  });

  it("criar direto no nível 5 = o mesmo estado que subir do 1 ao 5 (o motor só lê escolhas)", () => {
    const direct = deriveSheet(aldric(), SRD["2014"]);
    const again = deriveSheet(JSON.parse(JSON.stringify(aldric())), SRD["2014"]);
    expect(again).toEqual(direct);
  });
});
