import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  applyLevelDown,
  applyLevelUp,
  deriveSheet,
  featureGroups,
  levelUpNeedsAuthorization,
  newChoices,
  planLevelUp,
  ProgressionError,
  xpStatus,
} from "../src";
import { character, scores } from "./helpers";

const aldric = (level = 1, extra: Record<string, string[]> = {}, subclassId: string | null = null) =>
  character({
    edition: "2014",
    classId: "fighter",
    level,
    subclassId,
    hitPointRolls: Array(level - 1).fill(null),
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
    choices: {
      "fighter-skills": ["athletics", "perception"],
      "human-language": ["elvish"],
      "acolyte-languages": ["dwarvish", "celestial"],
      "fighter-fighting-style": ["defense"],
      ...extra,
    },
  });
const pack = SRD["2014"];
const errors = (s: ReturnType<typeof deriveSheet>) => s.issues.filter((i) => i.severity === "error");

describe("ProgressionEngine", () => {
  it("plano do nível 2 → 3 do Guerreiro 2014: subclasse, sem aumento, mesmo bônus de proficiência", () => {
    const plan = planLevelUp(aldric(2), pack);
    expect([plan.from, plan.to, plan.hitDie, plan.fixedHitPoints]).toEqual([2, 3, 10, 6]);
    expect(plan.choosesSubclass).toBe(true);
    expect(plan.improvement).toBe(false);
    expect(plan.proficiencyBonus).toEqual({ before: 2, after: 2 });
  });

  it("plano do nível 4 → 5: Ataque Extra e bônus de proficiência +2 → +3", () => {
    const plan = planLevelUp(aldric(4, { "fighter-asi-4": ["str", "str"] }, "champion"), pack);
    expect(plan.gained.map((g) => g.feature.name.pt)).toEqual(["Ataque Extra"]);
    expect(plan.proficiencyBonus).toEqual({ before: 2, after: 3 });
  });

  it("características de subclasse aparecem no plano quando a subclasse já existe", () => {
    const plan = planLevelUp(
      aldric(6, { "fighter-asi-4": ["str", "str"], "fighter-asi-6": ["con", "con"] }, "champion"),
      pack,
    );
    expect(plan.gained.map((g) => [g.feature.name.pt, g.subclass?.pt ?? null])).toEqual([
      ["Atletismo Extraordinário", "Campeão"],
    ]);
  });

  it("subir 1 → 5 passo a passo, respondendo só as escolhas novas, dá o cenário 4 (44 PV)", () => {
    let state = aldric(1);
    const answers: Record<string, string[]> = { "fighter-asi-4": ["str", "str"] };
    for (let l = 1; l < 5; l++) {
      const next = applyLevelUp(state, pack);
      const fresh = newChoices(state, next, pack).map((c) => c.choice.id);
      if (l + 1 === 4) expect(fresh).toEqual(["fighter-asi-4"]);
      else expect(fresh).toEqual([]);
      state = {
        ...next,
        classes: [{ ...next.classes[0]!, subclassId: l + 1 >= 3 ? "champion" : null }],
        choices: { ...next.choices, ...Object.fromEntries(fresh.map((id) => [id, answers[id]!])) },
      };
      expect(errors(deriveSheet(state, pack))).toEqual([]);
    }
    expect(deriveSheet(state, pack).hitPointsMax.total).toBe(44);
  });

  it("voltar um nível desfaz PV, subclasse e deixa a escolha do nível órfã", () => {
    const five = aldric(5, { "fighter-asi-4": ["str", "str"] }, "champion");
    const four = applyLevelDown(five, pack);
    expect(four.classes[0]).toMatchObject({
      level: 4,
      subclassId: "champion",
      hitPointRolls: [null, null, null],
    });
    const two = applyLevelDown(applyLevelDown(four, pack), pack);
    expect(two.classes[0]).toMatchObject({ level: 2, subclassId: null, hitPointRolls: [null] });
    expect(newChoices(two, four, pack).map((c) => c.choice.id)).toEqual(["fighter-asi-4"]);
  });

  it("2024: escolher o talento revela a escolha do próprio talento", () => {
    const base = character({
      edition: "2024",
      classId: "druid",
      level: 3,
      subclassId: "circle-of-the-land",
      hitPointRolls: [null, null],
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
    });
    const next = applyLevelUp(base, SRD["2024"]);
    expect(newChoices(base, next, SRD["2024"]).map((c) => c.choice.id)).toEqual(["druid-feat-4"]);
    const withFeat = { ...next, choices: { ...next.choices, "druid-feat-4": ["ability-score-improvement"] } };
    expect(newChoices(base, withFeat, SRD["2024"]).map((c) => c.choice.id)).toEqual([
      "druid-feat-4",
      "druid-feat-4-ability",
    ]);
  });

  it("limites: não sobe além do 20 nem desce abaixo do 1", () => {
    expect(() => applyLevelDown(aldric(1), pack)).toThrow(ProgressionError);
    const twenty = {
      ...aldric(1),
      classes: [{ classId: "fighter", level: 20, subclassId: "champion", hitPointRolls: [] }],
    };
    expect(() => planLevelUp(twenty, pack)).toThrow(/nível 20/);
  });

  describe("XP e marcos (tabela Avanço de Personagem: 300, 900, 2.700, 6.500 …)", () => {
    const withXp = (level: number, xp: number) => ({
      ...aldric(level),
      progression: { mode: "xp" as const, xp },
    });

    it("nível permitido pelo XP, nos limites exatos da tabela", () => {
      expect(xpStatus(withXp(1, 299)).levelByXp).toBe(1);
      expect(xpStatus(withXp(1, 300)).levelByXp).toBe(2);
      expect(xpStatus(withXp(1, 6_499)).levelByXp).toBe(4);
      expect(xpStatus(withXp(1, 6_500)).levelByXp).toBe(5);
      expect(xpStatus(withXp(1, 355_000)).levelByXp).toBe(20);
      expect(xpStatus(withXp(1, 9_999_999)).levelByXp).toBe(20);
    });

    it("avisa quando já dá para subir e quanto falta para o próximo nível", () => {
      const s = xpStatus(withXp(1, 950));
      expect([s.canLevelUp, s.nextLevelXp, s.levelByXp]).toEqual([true, 300, 3]);
      const t = xpStatus(withXp(3, 950));
      expect([t.canLevelUp, t.nextLevelXp, t.currentLevelXp]).toEqual([false, 2_700, 900]);
    });

    it("subir sem XP suficiente é ajuste manual (só no modo XP) e a ficha mostra o aviso", () => {
      expect(levelUpNeedsAuthorization(withXp(1, 299))).toBe(true);
      expect(levelUpNeedsAuthorization(withXp(1, 300))).toBe(false);
      expect(levelUpNeedsAuthorization(aldric(1))).toBe(false); // marco: o mestre decide
      const sheet = deriveSheet(withXp(2, 100), pack);
      expect(sheet.issues.find((i) => i.code === "level-above-xp")?.severity).toBe("warning");
      expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
    });

    it("2014 e 2024 usam a mesma tabela (conferida nos dois livros)", () => {
      const s24 = xpStatus({ ...withXp(4, 6_500), edition: "2024" });
      expect([s24.levelByXp, s24.currentLevelXp, s24.nextLevelXp]).toEqual([5, 2_700, 6_500]);
    });
  });
});

describe("catálogo de características (aba Características)", () => {
  it("Aldric nível 5: classe por nível com o aumento do nível 4, subclasse, raça e antecedente", () => {
    const state = aldric(5, { "fighter-asi-4": ["str", "str"] }, "champion");
    const groups = featureGroups(state, pack);
    expect(groups.map((g) => [g.kind, g.title.pt])).toEqual([
      ["class", "Guerreiro"],
      ["subclass", "Campeão"],
      ["race", "Humano"],
      ["background", "Acólito"],
    ]);
    const cls = groups[0]!.entries.map((e) => [e.level, e.name.pt]);
    expect(cls).toEqual([
      [1, "Estilo de Luta"],
      [1, "Retomar o Fôlego"],
      [2, "Surto de Ação (um uso)"],
      [4, "Incremento no Valor de Habilidade"],
      [5, "Ataque Extra"],
    ]);
    expect(groups[0]!.entries.find((e) => e.level === 4)!.choices[0]!.answer).toEqual(["str", "str"]);
    expect(groups[0]!.entries[0]!.choices[0]!.answer).toEqual(["defense"]);
    expect(groups[1]!.entries.map((e) => e.name.pt)).toEqual(["Crítico Aprimorado"]); // nada acima do nível 5
  });

  it("2024: talentos com variante e a escolha do próprio talento", () => {
    const state = character({
      edition: "2024",
      classId: "druid",
      level: 4,
      subclassId: "circle-of-the-land",
      hitPointRolls: [null, null, null],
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
    const feats = featureGroups(state, SRD["2024"]).find((g) => g.kind === "feat")!;
    expect(feats.entries.map((e) => e.name.pt)).toEqual([
      "Aumento no Valor de Atributo",
      "Iniciado em Magia (Mago)",
    ]);
    expect(feats.entries[0]!.choices[0]!.answer).toEqual(["wis", "con"]);
  });
});
