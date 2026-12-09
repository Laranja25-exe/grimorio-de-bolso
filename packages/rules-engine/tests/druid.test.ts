import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCondition,
  applyDamage,
  applyHealing,
  assumeWildShape,
  castSpell,
  deriveSheet,
  initiativeRefresh,
  planLongRest,
  revertWildShape,
  setKnownForms,
  startCombat,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Druida completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - Forma Selvagem 2014: ação; ND 1/4 sem voo nem natação (2º), 1/2 sem voo (4º), 1 (8º); PV da fera,
 *   excesso de dano passa para você; mantém Int/Sab/Car e usa o maior bônus de perícia; não conjura.
 * - Forma Selvagem 2024: Ação Bônus; formas conhecidas 4/6/8; PV temporários = nível de Druida;
 *   acaba com Incapacitado. Fúria Elemental (7º): Ataque Primal 1d8 (2d8 no 15º) ou Conjuração Poderosa.
 * - Círculo da Terra: Truque Adicional (2014), Proteção Natural (2014: imune a veneno; 2024: imune a
 *   Envenenado e resistência pelo terreno), Auxílio da Terra (2024: 2d6, 3d6 no 10º, 4d6 no 14º).
 * Feras: números do SRD (5.1 e 5.2).
 */
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const pack = (s: CharacterState) => (s.edition === "2014" ? p14 : p24);
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));

const druid = (edition: "2014" | "2024", level: number, choices: Record<string, string[]> = {}) =>
  character({
    edition,
    classId: "druid",
    level,
    subclassId: edition === "2014" ? (level >= 2 ? "land" : null) : level >= 3 ? "circle-of-the-land" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(10, 14, 14, 10, 17, 8) },
    choices,
  });
const assume = (s: CharacterState, id: string) => assumeWildShape(s, pack(s), sheetOf(s), id);

describe("Forma Selvagem 2014", () => {
  it("limites por nível: ND, voo e natação", () => {
    const ids = (s: CharacterState) => sheetOf(s).wildShape!.eligible.map((b) => b.id);
    expect(ids(druid("2014", 2))).toContain("wolf");
    expect(ids(druid("2014", 2))).not.toContain("crocodile"); // nada
    expect(ids(druid("2014", 4))).toContain("crocodile");
    expect(ids(druid("2014", 4))).not.toContain("giant-eagle"); // voa
    expect(ids(druid("2014", 8))).toEqual(expect.arrayContaining(["giant-eagle", "brown-bear"]));
    expect(() => assume(druid("2014", 2), "brown-bear")).toThrow(/ND 1; o máximo agora é 1\/4/);
    expect(sheetOf(druid("2014", 7)).wildShape!.hours).toBe(3);
  });

  it("assume a forma: atributos físicos, CA, deslocamento, ataques e perícias da fera", () => {
    const s = assume(druid("2014", 2), "wolf").next;
    const sheet = sheetOf(s);
    expect(sheet.resources.find((r) => r.id === "wild-shape")!.used).toBe(1);
    expect(sheet.abilities.str.total).toBe(12);
    expect(sheet.abilities.wis.total).toBe(18); // Humano 2014: SAB 17 + 1
    expect(sheet.armorClass.total).toBe(13);
    expect(sheet.speedFt.total).toBe(40);
    expect(sheet.attacks.map((a) => [a.name.pt, a.toHit.total])).toEqual([["Mordida", 4]]);
    expect(sheet.attacks[0]!.damage!.dice).toBe("2d4");
    expect(sheet.skills.stealth!.total).toBe(4); // bloco do lobo (+4) > o seu (+2)
    expect(sheet.wildShape!.active!.hp).toBe(11);
    expect(() => castSpell(s, p14, { classId: "druid", spellId: "cure-wounds", slotLevel: 1 })).toThrow(
      /Forma Selvagem/,
    );
    expect(revertWildShape(s).wildShape).toBeNull();
  });

  it("o dano sai dos PV da forma; ao zerar, volta e o excesso passa", () => {
    let s = assume({ ...druid("2014", 2), hitPoints: { current: 10, temporary: 0 } }, "wolf").next;
    const hit = applyDamage(s, p14, 5);
    expect(hit.next.wildShape!.hp).toBe(6);
    expect(hit.next.hitPoints.current).toBe(10);
    s = hit.next;
    expect(applyHealing(s, p14, 20).next.wildShape!.hp).toBe(11);
    const down = applyDamage(s, p14, 10);
    expect(down.next.wildShape).toBeNull();
    expect(down.next.hitPoints.current).toBe(6);
    expect(down.report.wildShape).toEqual({ before: 6, after: 0, reverted: true });
  });

  it("em combate ocupa a ação; Magias da Besta (18º) deixa conjurar", () => {
    const fight = startCombat(druid("2014", 2), 10);
    expect(assume(fight, "wolf").next.combat!.used.action).toBe(true);
    expect(sheetOf(assume(druid("2014", 18), "wolf").next).wildShape!.canCast).toBe(true);
    expect(sheetOf(druid("2014", 20)).resources.find((r) => r.id === "wild-shape")!.max).toBeNull();
  });
});

describe("Forma Selvagem 2024", () => {
  it("formas conhecidas (4 no 2º), PV temporários iguais ao nível e Ação Bônus", () => {
    const base = druid("2024", 2);
    expect(() => assume(base, "wolf")).toThrow(/formas conhecidas/);
    expect(() =>
      setKnownForms(base, sheetOf(base), p24, ["wolf", "rat", "spider", "riding-horse", "cat"]),
    ).toThrow(/no máximo 4/);
    expect(() => setKnownForms(base, sheetOf(base), p24, ["brown-bear"])).toThrow(/ND 1/);
    const known = setKnownForms(base, sheetOf(base), p24, ["wolf", "rat", "spider", "riding-horse"]);
    const fight = startCombat(known, 10);
    const out = assume(fight, "wolf");
    expect(out.tempHp).toBe(2);
    expect(out.next.hitPoints.temporary).toBe(2);
    expect(out.next.combat!.used.bonus).toBe(true);
    expect(out.next.wildShape!.hp).toBeNull();
    expect(sheetOf(out.next).armorClass.total).toBe(12);
    expect(sheetOf(out.next).skills.perception!.total).toBe(5);
  });

  it("acaba com Incapacitado, a 0 PV e no descanso longo", () => {
    const known = setKnownForms(druid("2024", 2), sheetOf(druid("2024", 2)), p24, ["wolf"]);
    const s = assume(known, "wolf").next;
    expect(addCondition(s, "stunned").wildShape).toBeNull();
    expect(applyDamage({ ...s, hitPoints: { current: 3, temporary: 0 } }, p24, 10).next.wildShape).toBeNull();
    expect(planLongRest(s, p24).next.wildShape).toBeNull();
  });

  it("Fúria Elemental: Ataque Primal vale nos ataques da forma (1d8; 2d8 no 15º)", () => {
    const s7 = druid("2024", 7, { "druid-elemental-fury": ["primal-strike"] });
    const known = setKnownForms(s7, sheetOf(s7), p24, ["wolf"]);
    const wolf = sheetOf(assume(known, "wolf").next).attacks[0]!;
    expect(wolf.extras![0]!.dice).toBe("1d8");
    const s15 = druid("2024", 15, { "druid-elemental-fury": ["primal-strike"] });
    expect(sheetOf(s15).attacks.find((a) => a.id === "unarmed-strike")!.extras).toBeUndefined();
  });

  it("Arquidruida: recupera um uso ao rolar iniciativa sem nenhum", () => {
    const s = druid("2024", 20);
    const empty = { ...s, resources: { "wild-shape": 4 } };
    expect(initiativeRefresh(empty, sheetOf(empty)).restored[0]!.amount).toBe(1);
  });
});

describe("Círculo da Terra", () => {
  it("2014: Truque Adicional e Proteção Natural (imune a veneno e a Envenenado)", () => {
    const base = sheetOf(druid("2014", 1)).spellcasting.classes[0]!.cantrips.max;
    expect(sheetOf(druid("2014", 2)).spellcasting.classes[0]!.cantrips.max).toBe(base + 1);
    const s = addCondition(druid("2014", 10), "poisoned");
    const sheet = sheetOf(s);
    expect(sheet.conditions.some((c) => c.rule.id === "poisoned")).toBe(false);
    expect(applyDamage(s, p14, 12, false, { type: "poison" }).report.amount).toBe(0);
  });

  it("2024: Proteção Natural pelo terreno e Auxílio da Terra", () => {
    const arid = druid("2024", 10, { "druid-land-terrain": ["arid"] });
    expect(applyDamage(arid, p24, 12, false, { type: "fire" }).report.amount).toBe(6);
    const polar = druid("2024", 10, { "druid-land-terrain": ["polar"] });
    expect(applyDamage(polar, p24, 12, false, { type: "fire" }).report.amount).toBe(12);
    const aid = (lvl: number) => sheetOf(druid("2024", lvl)).classActions.find((a) => a.id === "lands-aid")!;
    expect(aid(3).expr).toBe("2d6");
    expect(aid(10).expr).toBe("3d6");
    expect(aid(14).expr).toBe("4d6");
  });

  it("nada do Druida fica pendente", () => {
    expect(sheetOf(druid("2014", 20)).pending).toHaveLength(0);
    expect(
      sheetOf(druid("2024", 20)).pending.filter((p) => /^(druid|circle-of-the-land)\//.test(p.source.id)),
    ).toHaveLength(0);
  });
});
