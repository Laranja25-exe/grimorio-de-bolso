import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCondition,
  checkContext,
  deriveSheet,
  healWithResource,
  planShortRest,
  recoverSlots,
  resourceHealing,
  castSpell,
  learnSpell,
  addItem,
  setEquipped,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* M22: B-12 (vantagens que não são números), B-14 (recursos de subclasse), B-15 (cura de recursos). */
type Ed = "2014" | "2024";
const make = (
  edition: Ed,
  classId: string,
  level: number,
  subclassId: string | null,
  race: CharacterState["race"] = { raceId: "human", subraceId: null, size: "medium" },
  base = scores(15, 14, 13, 10, 12, 8),
): CharacterState =>
  character({
    edition,
    classId,
    level,
    subclassId,
    hitPointRolls: Array(level - 1).fill(null),
    race,
    backgroundId: edition === "2014" ? "acolyte" : "sage",
    abilityScores: { method: "standard-array", base },
    ...(edition === "2024" ? { backgroundAbilityBonuses: { wis: 2, con: 1 } } : {}),
    choices: {},
  });
const res = (s: CharacterState, ed: Ed, id: string) =>
  deriveSheet(s, SRD[ed]).resources.find((r) => r.id === id);
const ctx = (s: CharacterState, ed: Ed, target: Parameters<typeof checkContext>[3]) =>
  checkContext(s, SRD[ed], deriveSheet(s, SRD[ed]), target);

describe("B-15 — recursos que curam", () => {
  it("Retomar o Fôlego (2014): 1d10 + nível de Guerreiro, gasta o uso e cura", () => {
    const s = { ...make("2014", "fighter", 5, "champion"), hitPoints: { current: 20, temporary: 0 } };
    expect(resourceHealing(s, SRD["2014"], "second-wind")?.text).toBe("1d10 + 5");
    const out = healWithResource(s, SRD["2014"], "second-wind", 6);
    expect([out.healed, out.after]).toEqual([11, 31]);
    expect(res(out.next, "2014", "second-wind")?.available).toBe(0);
    expect(() => healWithResource(out.next, SRD["2014"], "second-wind", 6)).toThrow();
    expect(() => healWithResource(s, SRD["2014"], "second-wind", 11)).toThrow(/impossível em 1d10/);
  });

  it("Recuperar Fôlego (2024): também 1d10 + nível, com 2 usos no 1º nível", () => {
    const s = { ...make("2024", "fighter", 1, null), hitPoints: { current: 3, temporary: 0 } };
    const out = healWithResource(s, SRD["2024"], "second-wind", 4);
    expect([out.healed, res(out.next, "2024", "second-wind")?.available]).toEqual([5, 1]);
  });

  it("Integridade Corporal: 2014 = 3 × nível de Monge; 2024 = d8 (Artes Marciais no 6º) + SAB", () => {
    const m14 = { ...make("2014", "monk", 6, "open-hand"), hitPoints: { current: 1, temporary: 0 } };
    expect(resourceHealing(m14, SRD["2014"], "wholeness-of-body")?.text).toBe("18");
    expect(healWithResource(m14, SRD["2014"], "wholeness-of-body", null).healed).toBe(18);
    const m24 = make("2024", "monk", 6, "warrior-of-the-open-hand");
    expect(resourceHealing(m24, SRD["2024"], "wholeness-of-body")?.text).toBe("1d8 + 2");
    expect(res(m24, "2024", "wholeness-of-body")).toMatchObject({ max: 2, shortRest: "none" });
  });
});

describe("B-14 — recursos de subclasse", () => {
  it("Sorte do Próprio Obscuro: 2014 volta no descanso curto; 2024 usa CAR (mínimo 1), só longo", () => {
    expect(res(make("2014", "warlock", 6, "fiend"), "2014", "dark-ones-own-luck")).toMatchObject({
      max: 1,
      shortRest: "all",
    });
    expect(res(make("2024", "warlock", 6, "fiend-patron"), "2024", "dark-ones-own-luck")).toMatchObject({
      max: 1,
      shortRest: "none",
    });
    expect(res(make("2014", "warlock", 14, "fiend"), "2014", "hurl-through-hell")?.shortRest).toBe("none");
  });

  it("Recuperação Natural (2014, Círculo da Terra 4): recupera até 2 círculos, uma vez por descanso longo", () => {
    const p = SRD["2014"];
    let s = learnSpell(make("2014", "druid", 4, "land"), p, "druid", "healing-word");
    s = castSpell(s, p, { classId: "druid", spellId: "healing-word" }).next;
    s = castSpell(s, p, { classId: "druid", spellId: "healing-word", slotLevel: 2 }).next;
    expect(() => recoverSlots(s, p, "natural-recovery", [2, 1])).toThrow(/não pode passar de 2/);
    const back = recoverSlots(s, p, "natural-recovery", [2]);
    expect(deriveSheet(back, p).spellcasting.slots.find((r) => r.level === 2)?.available).toBe(3);
    expect(() => recoverSlots(back, p, "natural-recovery", [1])).toThrow(/Recuperação Natural já foi usada/);
    expect(planShortRest(back, p, []).next.resources["natural-recovery"]).toBe(1); // curto não devolve
  });

  it("Recuperação Natural (2024, 6º): magia sem espaço e recuperação de espaços, cada uma 1/descanso longo", () => {
    const s = make("2024", "druid", 6, "circle-of-the-land");
    expect(res(s, "2024", "natural-recovery")?.max).toBe(1);
    expect(res(s, "2024", "natural-recovery-spell")?.max).toBe(1);
    expect(res(make("2024", "druid", 5, "circle-of-the-land"), "2024", "natural-recovery")).toBeUndefined();
  });
});

describe("B-12 — vantagens que não são números", () => {
  it("Instinto Selvagem (Bárbaro 7, 2014): vantagem na iniciativa, com a origem", () => {
    const c = ctx(make("2014", "barbarian", 7, "berserker"), "2014", { kind: "initiative" });
    expect(c.advantage.map((a) => a.name.pt)).toEqual(["Instinto Selvagem"]);
  });

  it("Sentido de Perigo: 2014 é lembrete (efeitos que pode ver); 2024 vale sempre, menos Incapacitado", () => {
    const c14 = ctx(make("2014", "barbarian", 2, null), "2014", { kind: "save", ability: "dex" });
    expect([c14.advantage, c14.notes.map((n) => n.source.name.pt)]).toEqual([[], ["Sentido de Perigo"]]);
    const b24 = make("2024", "barbarian", 2, null);
    expect(ctx(b24, "2024", { kind: "save", ability: "dex" }).advantage.map((a) => a.name.pt)).toEqual([
      "Sentido de Perigo",
    ]);
    expect(ctx(addCondition(b24, "stunned"), "2024", { kind: "save", ability: "dex" }).advantage).toEqual([]);
  });

  it("Fúria lembra a vantagem em testes de Força (Atletismo inclusive) e resistências de Força", () => {
    const b = make("2014", "barbarian", 1, null);
    expect(ctx(b, "2014", { kind: "skill", id: "athletics" }).notes[0]?.when).toBe(
      "enquanto estiver em Fúria",
    );
    expect(ctx(b, "2014", { kind: "save", ability: "str" }).notes).toHaveLength(1);
    expect(ctx(b, "2014", { kind: "save", ability: "dex" }).notes).toHaveLength(0);
  });

  it("Atleta Extraordinário (Campeão 3, 2024): vantagem na Iniciativa e em Atletismo", () => {
    const f = make("2024", "fighter", 3, "champion");
    expect(ctx(f, "2024", { kind: "skill", id: "athletics" }).advantage.map((a) => a.name.pt)).toEqual([
      "Atleta Extraordinário",
    ]);
    expect(ctx(f, "2024", { kind: "initiative" }).advantage).toHaveLength(1);
  });

  it("raças: Anão 2014 lembra veneno; Gnomo 2024 tem vantagem em INT/SAB/CAR sempre, 2014 só contra magia", () => {
    const dwarf = make("2014", "fighter", 1, null, {
      raceId: "dwarf",
      subraceId: "hill-dwarf",
      size: "medium",
    });
    expect(ctx(dwarf, "2014", { kind: "save", ability: "con" }).notes[0]?.when).toBe("contra veneno");
    const g24 = make("2024", "wizard", 1, null, {
      raceId: "gnome",
      subraceId: "forest-gnome",
      size: "small",
    });
    expect(ctx(g24, "2024", { kind: "save", ability: "int" }).advantage.map((a) => a.name.pt)).toEqual([
      "Astúcia de Gnomo",
    ]);
    const g14 = make("2014", "wizard", 1, null, { raceId: "gnome", subraceId: "rock-gnome", size: "small" });
    expect(ctx(g14, "2014", { kind: "save", ability: "wis" }).notes[0]?.when).toBe("contra magia");
  });
});

describe("B-18 — armas de monge com Artes Marciais", () => {
  const monk = (ed: Ed, level: number, weapon: string, armor?: string) => {
    const p = SRD[ed];
    let s = make(
      ed,
      "monk",
      level,
      level >= 3 ? (ed === "2014" ? "open-hand" : "warrior-of-the-open-hand") : null,
      undefined,
      scores(10, 15, 13, 8, 14, 12),
    );
    s = addItem(s, p, "w", weapon);
    s = setEquipped(s, p, "w", true).next;
    if (armor) s = setEquipped(addItem(s, p, "a", armor), p, "a", true).next;
    return deriveSheet(s, p).attacks.find((a) => a.id === "item-w")!;
  };

  it("2014: Bordão usa DES e o próprio d6 (maior que o d4 de Artes Marciais)", () => {
    const a = monk("2014", 1, "quarterstaff");
    expect([a.ability, a.damage?.dice]).toEqual(["dex", "1d6"]);
    expect(a.note).toContain("arma de monge");
  });

  it("2014: Adaga no 11º nível troca o d4 pelo d8 de Artes Marciais; Espada Curta também é arma de monge", () => {
    expect(monk("2014", 11, "dagger").damage?.dice).toBe("1d8");
    expect(monk("2014", 1, "shortsword").ability).toBe("dex");
  });

  it("2014: Espada Longa (marcial) não é arma de monge em 2014", () => {
    expect(monk("2014", 5, "longsword").ability).toBe("str");
  });

  it("2024: armas marciais Leves contam (Cimitarra); com armadura, Artes Marciais não vale", () => {
    expect(monk("2024", 1, "scimitar").ability).toBe("dex");
    expect(monk("2024", 1, "dagger").damage?.dice).toBe("1d6");
    expect(monk("2024", 1, "dagger", "leather-armor").ability).toBe("dex"); // acuidade continua valendo
    expect(monk("2024", 1, "dagger", "leather-armor").damage?.dice).toBe("1d4");
  });
});
