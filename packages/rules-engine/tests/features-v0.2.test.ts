import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import type { Edition } from "@dnd/content-schema";
import { deriveSheet, type DerivedSheet } from "../src";
import { character, scores } from "./helpers";

/*
 * Características de nível 2+ que mudam a aba Principal (M10, parte 3).
 * Cada expectativa vem do texto da característica no Livro do Jogador da edição.
 * Estes testes conferem o CÁLCULO de cada efeito; a validade completa das fichas está nos cenários.
 */
const ABIL = ["str", "dex", "con", "int", "wis", "cha"] as const;

/** Personagem de teste: humano, atributos 15/14/13/12/10/8 → +1 em todos (2014) ou antecedente (2024). */
function build(
  edition: Edition,
  classId: string,
  level: number,
  subclassId: string | null,
  extra: Record<string, string[]> = {},
  base = scores(15, 14, 13, 12, 10, 8),
) {
  const cls = SRD[edition].classes.find((c) => c.id === classId)!;
  const improvements: Record<string, string[]> = {};
  cls.improvementLevels
    .filter((l) => l <= level)
    .forEach((l, i) => {
      // Aumentos distribuídos em INT/SAB (não interferem nos atributos testados).
      const pair = i % 2 === 0 ? ["int", "wis"] : ["wis", "int"];
      if (edition === "2014") improvements[`${classId}-asi-${l}`] = pair;
      else {
        improvements[`${classId}-feat-${l}`] = ["ability-score-improvement"];
        improvements[`${classId}-feat-${l}-ability`] = pair;
      }
    });
  return deriveSheet(
    character({
      edition,
      classId,
      level,
      subclassId,
      hitPointRolls: Array(level - 1).fill(null),
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: edition === "2014" ? "acolyte" : "sage",
      abilityScores: { method: "standard-array", base },
      backgroundAbilityBonuses: edition === "2024" ? { con: 1, int: 1, wis: 1 } : null,
      choices: { ...improvements, ...extra },
    }),
    SRD[edition],
  );
}
const codes = (s: DerivedSheet) => s.issues.filter((i) => i.severity === "error").map((i) => i.code);
const names = (v: { contributions: Array<{ source: { name: { pt: string } }; value: number }> }) =>
  v.contributions.map((c) => [c.source.name.pt, c.value]);

describe("deslocamento", () => {
  it("Bárbaro 2014 nível 5, Movimento Rápido: 30 + 10 pés (sem armadura pesada, explicado)", () => {
    const s = build("2014", "barbarian", 5, "berserker");
    expect(s.speedFt.total).toBe(40);
    expect(names(s.speedFt)).toContainEqual(["Movimento Rápido (sem armadura pesada)", 10]);
    expect(build("2014", "barbarian", 4, "berserker").speedFt.total).toBe(30);
  });

  it("Monge 2024, Movimento sem Armadura: +10 (2), +15 (6), +30 (18)", () => {
    expect(build("2024", "monk", 1, null).speedFt.total).toBe(30);
    expect(build("2024", "monk", 2, null).speedFt.total).toBe(40);
    expect(build("2024", "monk", 6, "warrior-of-the-open-hand").speedFt.total).toBe(45);
    expect(build("2024", "monk", 18, "warrior-of-the-open-hand").speedFt.total).toBe(60);
  });
});

describe("metade da proficiência", () => {
  it("Versatilidade (Bardo 2014 nível 2): +1 em perícias sem proficiência e na iniciativa", () => {
    const s1 = build("2014", "bard", 1, null);
    const s2 = build("2014", "bard", 2, null);
    expect(s2.skills.athletics!.total - s1.skills.athletics!.total).toBe(1);
    expect(s2.initiative.total - s1.initiative.total).toBe(1);
    expect(s2.skills.religion!.total).toBe(s1.skills.religion!.total); // proficiente (Acólito): não muda
  });

  it("Atletismo Extraordinário (Campeão 2014 nível 7): metade arredondada para CIMA em FOR/DES/CON", () => {
    const s = build("2014", "fighter", 7, "champion");
    // Bônus de proficiência +3 → metade para cima = +2. DES 15 (+2) → Acrobacia +4, iniciativa +4.
    expect(s.proficiencyBonus.total).toBe(3);
    expect(s.skills.acrobatics!.total).toBe(4);
    expect(s.initiative.total).toBe(4);
    expect(s.skills.arcana!.total).toBe(s.abilities.int.modifier); // INT: não se aplica
  });
});

describe("testes de resistência", () => {
  it("Aura de Proteção (Paladino 2014 nível 6): + mod. de CAR, mínimo +1", () => {
    const low = build("2014", "paladin", 6, "devotion"); // CAR 8 + 1 (Humano) = 9 → −1 → mínimo +1
    expect(low.savingThrows.str.total - low.abilities.str.modifier).toBe(1);
    expect(names(low.savingThrows.dex)).toContainEqual(["Aura de Proteção", 1]);
    const high = build("2014", "paladin", 6, "devotion", {}, scores(14, 10, 13, 8, 12, 15)); // CAR 16 → +3
    expect(high.savingThrows.dex.total).toBe(high.abilities.dex.modifier + 3);
  });

  it("Mente Escorregadia: SAB em 2014; SAB e CAR em 2024", () => {
    const old = build("2014", "rogue", 15, "thief");
    expect([old.savingThrows.wis.proficient, old.savingThrows.cha.proficient]).toEqual([true, false]);
    const neo = build("2024", "rogue", 15, "thief");
    expect([neo.savingThrows.wis.proficient, neo.savingThrows.cha.proficient]).toEqual([true, true]);
  });

  it("Alma de Diamante (Monge 2014 nível 14): proficiência em todas", () => {
    const s = build("2014", "monk", 14, "open-hand");
    expect(ABIL.every((a) => s.savingThrows[a].proficient)).toBe(true);
  });
});

describe("atributos acima de 20", () => {
  it("Campeão Primitivo (Bárbaro 2014 nível 20): FOR e CON +4; aumentos comuns continuam limitados a 20", () => {
    const s = build("2014", "barbarian", 20, "berserker");
    expect(s.abilities.str.total).toBe(15 + 1 + 4);
    expect(s.abilities.con.total).toBe(13 + 1 + 4);
    expect(codes(s)).not.toContain("ability-increase-cap");
  });

  it("Corpo e Mente (Monge 2024 nível 20): DES e SAB +4 (até 25)", () => {
    const s20 = build("2024", "monk", 20, "warrior-of-the-open-hand");
    const s19 = build("2024", "monk", 19, "warrior-of-the-open-hand");
    expect(s20.abilities.dex.total - s19.abilities.dex.total).toBe(4);
    expect(s20.abilities.wis.total - s19.abilities.wis.total).toBe(4);
  });
});

describe("escolhas de nível alto", () => {
  it("Acadêmico (Mago 2024): só perícias da lista, e em que o mago já é proficiente", () => {
    // Sábio: Arcanismo e História. Religião não é proficiente; Atletismo não está na lista.
    const ok = build("2024", "wizard", 2, null, { "wizard-scholar": ["arcana"] });
    expect(ok.skills.arcana!.total).toBe(ok.abilities.int.modifier + 2 * 2);
    for (const bad of ["religion", "athletics"]) {
      expect(codes(build("2024", "wizard", 2, null, { "wizard-scholar": [bad] }))).toContain(
        "choice-not-allowed",
      );
    }
  });

  it("Especialização não se repete entre níveis (Ladino 2014 nível 6)", () => {
    const s = build("2014", "rogue", 6, "thief", {
      "rogue-expertise": ["insight", "religion"],
      "rogue-expertise-6": ["insight", "thieves-tools"],
    });
    expect(codes(s)).toContain("expertise-duplicate");
  });

  it("Estilo de Luta Adicional diferente do primeiro: 2014 (opção) e 2024 (talento)", () => {
    const old = build("2014", "fighter", 10, "champion", {
      "fighter-fighting-style": ["defense"],
      "champion-additional-fighting-style": ["defense"],
    });
    expect(codes(old)).toContain("option-repeated");
    const neo = build("2024", "fighter", 7, "champion", {
      "fighter-fighting-style": ["defense"],
      "champion-additional-fighting-style": ["defense"],
    });
    expect(codes(neo)).toContain("feat-repeated");
  });

  it("Resiliência Dracônica 2024 (nível 3): +1 PV por nível e CA 10 + DES + CAR", () => {
    const s = build("2024", "sorcerer", 3, "draconic-sorcery", {}, scores(8, 14, 13, 10, 12, 15));
    const without = build("2024", "sorcerer", 2, null, {}, scores(8, 14, 13, 10, 12, 15));
    expect(s.armorClass.total).toBe(10 + s.abilities.dex.modifier + s.abilities.cha.modifier);
    // Nível 3: +5 (fixo d6=4 +1 CON) … e a Resiliência soma 3 (1 × nível 3).
    expect(s.hitPointsMax.total - without.hitPointsMax.total).toBe(4 + s.abilities.con.modifier + 3);
  });
});
