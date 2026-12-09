import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCondition,
  addItem,
  applyDamage,
  checkContext,
  damageExpression,
  deriveSheet,
  endRage,
  endTurn,
  persistentRestore,
  planLongRest,
  resolveRelentless,
  rollCheck,
  setEquipped,
  startCombat,
  startRage,
  attackRecklessly,
  withBrutalStrike,
  withFrenzy,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Bárbaro completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - Fúria 2014: ação bônus; vantagem em testes e resistências de Força; Dano de Fúria (+2/+3 no 9º/+4 no
 *   16º) em ataques corpo a corpo com arma usando Força; resistência a concussão, cortante e perfurante;
 *   não conjura nem se concentra; dura 1 minuto; não vale com armadura pesada.
 * - Fúria 2024: o mesmo para ataques com Força (arma ou desarmado); não entra de armadura Pesada; acaba
 *   com Incapacitado; até 10 minutos.
 * - Ataque Descuidado (2014: corpo a corpo com Força; 2024: ataques com Força).
 * - Crítico Brutal 2014: +1 dado de arma no crítico corpo a corpo (2 no 13º, 3 no 17º).
 * - Golpe Brutal 2024: abre mão da vantagem; +1d10 (2d10 no 17º).
 * - Fúria Implacável: CON CD 10, +5 a cada uso; 2014 volta com 1 PV, 2024 com 2 × nível.
 * - Força Indomável: 2014 testes de Força; 2024 testes e salvaguardas de Força.
 * - Frenesi 2014: Exaustão ao fim da Fúria; 2024: d6s iguais ao Dano da Fúria.
 * - Fúria Inconsciente 2014 suspende; Irracional 2024 encerra Amedrontado/Enfeitiçado.
 */
const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("sem valores");
    return v;
  },
});
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const pack = (s: CharacterState) => (s.edition === "2014" ? p14 : p24);
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));

const barbarian = (edition: "2014" | "2024", level: number, sub = true): CharacterState => {
  const s = character({
    edition,
    classId: "barbarian",
    level,
    subclassId: sub && level >= 3 ? (edition === "2014" ? "berserker" : "path-of-the-berserker") : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(17, 14, 16, 8, 12, 10) },
    choices: {},
  });
  const withAxe = addItem(s, pack(s), "axe", "greataxe");
  return setEquipped(withAxe, pack(s), "axe", true).next;
};
const axe = (s: CharacterState) => sheetOf(s).attacks.find((a) => a.name.pt.startsWith("Machado Grande"))!;
const rage = (s: CharacterState, frenzy = false) => startRage(s, sheetOf(s), { frenzy }).next;

describe("Fúria", () => {
  it("2014: gasta um uso, soma o Dano de Fúria no corpo a corpo com Força e a resistência vale sozinha", () => {
    const s = barbarian("2014", 9);
    const before = axe(s).damage!.modifier.total;
    const r = rage(s);
    const sheet = sheetOf(r);
    expect(sheet.rage!.active).toBe(true);
    expect(sheet.rage!.rounds).toBe(10);
    expect(sheet.resources.find((x) => x.id === "rage")!.used).toBe(1);
    expect(axe(r).damage!.modifier.total).toBe(before + 3); // 9º: +3
    expect(applyDamage(r, p14, 10, false, { type: "slashing" }).report.amount).toBe(5);
    expect(applyDamage(s, p14, 10, false, { type: "slashing" }).report.amount).toBe(10);
    const str = checkContext(r, p14, sheet, { kind: "ability", ability: "str" });
    expect(str.advantage.map((a) => a.name.pt)).toContain("Fúria");
    expect(str.notes).toHaveLength(0);
  });

  it("encerra a Concentração, ocupa a ação bônus e recusa armadura pesada", () => {
    let s = startCombat(barbarian("2014", 3), 10);
    s = { ...s, concentration: { spellId: "bless", slotLevel: 1 } };
    const out = startRage(s, sheetOf(s));
    expect(out.concentrationEnded).toBe(true);
    expect(out.next.concentration).toBeNull();
    expect(out.next.combat!.used.bonus).toBe(true);
    let plate = addItem(barbarian("2024", 3), p24, "plate", "plate-armor");
    plate = setEquipped(plate, p24, "plate", true).next;
    expect(() => startRage(plate, sheetOf(plate))).toThrow(/armadura pesada/);
    // Vestir armadura pesada em Fúria a encerra.
    const raging = rage(addItem(barbarian("2024", 3), p24, "plate", "plate-armor"));
    expect(setEquipped(raging, p24, "plate", true).next.rage).toBeNull();
  });

  it("2014 dura 10 rodadas; 2024 acaba com Incapacitado; sem usos, recusa", () => {
    let s = rage(startCombat(barbarian("2014", 1), 10));
    for (let i = 0; i < 9; i++) s = endTurn(s).next;
    expect(s.rage!.rounds).toBe(1);
    const last = endTurn(s);
    expect(last.next.rage).toBeNull();
    expect(last.expired.map((n) => n.pt)).toContain("Fúria");
    const r24 = rage(barbarian("2024", 1));
    expect(addCondition(r24, "stunned").rage).toBeNull();
    let tired = barbarian("2014", 1);
    tired = endRage(rage(tired)).next;
    tired = endRage(rage(tired)).next;
    expect(() => startRage(tired, sheetOf(tired))).toThrow(/Sem usos/);
  });

  it("não conjura em Fúria e o descanso a encerra", () => {
    const r = rage(barbarian("2014", 3));
    const rested = planLongRest(r, p14).next;
    expect(rested.rage).toBeNull();
  });
});

describe("Ataque Descuidado, Crítico Brutal e Golpe Brutal", () => {
  it("Ataque Descuidado dá vantagem no corpo a corpo com Força só nesta rodada", () => {
    let s = startCombat(barbarian("2014", 2), 10);
    s = attackRecklessly(s, sheetOf(s));
    const ctx = checkContext(s, p14, sheetOf(s), { kind: "attack", id: axe(s).id });
    expect(ctx.advantage.map((a) => a.name.pt)).toContain("Ataque Descuidado");
    s = endTurn(s).next;
    expect(checkContext(s, p14, sheetOf(s), { kind: "attack", id: axe(s).id }).advantage).toHaveLength(0);
  });

  it("Crítico Brutal 2014: 1 dado de arma a mais no crítico (9º), 3 no 17º", () => {
    expect(damageExpression(axe(barbarian("2014", 9)), true)).toBe("2d12+1d12+4"); // Humano 2014: FOR 18
    expect(damageExpression(axe(barbarian("2014", 9)), false)).toBe("1d12+4");
    expect(damageExpression(axe(barbarian("2014", 17)), true)).toMatch(/^2d12\+3d12\+/);
  });

  it("Golpe Brutal 2024: só com Ataque Imprudente; tira a vantagem e soma 1d10 (2d10 no 17º)", () => {
    let s = startCombat(barbarian("2024", 9), 10);
    expect(axe(s).brutal).toBeUndefined();
    s = attackRecklessly(s, sheetOf(s));
    const line = axe(s);
    expect(line.brutal!.dice).toBe("1d10");
    expect(line.brutal!.effects.map((e) => e.name.pt)).toEqual(["Golpe Debilitador", "Golpe Poderoso"]);
    const brutal = withBrutalStrike(line);
    const sheet = sheetOf(s);
    const swapped = { ...sheet, attacks: sheet.attacks.map((a) => (a.id === line.id ? brutal : a)) };
    expect(checkContext(s, p24, swapped, { kind: "attack", id: line.id }).advantage).toHaveLength(0);
    expect(damageExpression(brutal, false)).toBe("1d12+1d10+3");
    let high = startCombat(barbarian("2024", 17), 10);
    high = attackRecklessly(high, sheetOf(high));
    expect(axe(high).brutal!.dice).toBe("2d10");
    expect(axe(high).brutal!.two).toBe(true);
    expect(axe(high).brutal!.effects).toHaveLength(4);
  });
});

describe("Fúria Implacável e Força Indomável", () => {
  it("2014: a 0 PV em Fúria pede CON CD 10; sucesso volta com 1 PV; a CD sobe 5", () => {
    let s = rage(barbarian("2014", 11));
    s = { ...s, hitPoints: { current: 5, temporary: 0 } };
    const hit = applyDamage(s, p14, 30, false, { type: "fire" });
    expect(hit.report.relentlessDc).toBe(10);
    expect(hit.next.rage).not.toBeNull();
    const ok = resolveRelentless(hit.next, sheetOf(hit.next), true);
    expect(ok.hp).toBe(1);
    expect(ok.next.hitPoints.current).toBe(1);
    expect(sheetOf(ok.next).rage!.relentless!.dc).toBe(15);
    const again = applyDamage(ok.next, p14, 5, false, { type: "fire" });
    expect(again.report.relentlessDc).toBe(15);
    const fail = resolveRelentless(again.next, sheetOf(again.next), false);
    expect(fail.next.rage).toBeNull();
    expect(fail.next.hitPoints.current).toBe(0);
  });

  it("2024: sucesso volta com o dobro do nível de Bárbaro; sem Fúria Implacável, a Fúria acaba a 0 PV", () => {
    let s = rage(barbarian("2024", 11));
    s = { ...s, hitPoints: { current: 5, temporary: 0 } };
    const hit = applyDamage(s, p24, 20, false, { type: "fire" });
    expect(resolveRelentless(hit.next, sheetOf(hit.next), true).hp).toBe(22);
    let low = rage(barbarian("2024", 5));
    low = { ...low, hitPoints: { current: 5, temporary: 0 } };
    const down = applyDamage(low, p24, 20, false, { type: "fire" });
    expect(down.report.rageEnded).toBe(true);
    expect(down.next.rage).toBeNull();
  });

  it("Força Indomável: total mínimo igual à Força (2014 só teste; 2024 também salvaguarda)", () => {
    const s14 = barbarian("2014", 18);
    const str = sheetOf(s14).abilities.str.total;
    const check = rollCheck(
      checkContext(s14, p14, sheetOf(s14), { kind: "ability", ability: "str" }),
      "normal",
      fixed(1),
    );
    expect(check.total).toBe(str);
    expect(check.floor?.name.pt).toBe("Força Indomável");
    const save14 = rollCheck(
      checkContext(s14, p14, sheetOf(s14), { kind: "save", ability: "str" }),
      "normal",
      fixed(1),
    );
    expect(save14.total).toBeLessThan(str);
    const s24 = barbarian("2024", 18);
    const save24 = rollCheck(
      checkContext(s24, p24, sheetOf(s24), { kind: "save", ability: "str" }),
      "normal",
      fixed(1),
    );
    expect(save24.total).toBe(sheetOf(s24).abilities.str.total);
  });
});

describe("Berserker e Fúria Persistente", () => {
  it("Frenesi 2014: ao fim da Fúria, 1 nível de Exaustão", () => {
    const s = rage(barbarian("2014", 3), true);
    expect(s.rage!.frenzy).toBe(true);
    expect(endRage(s).next.exhaustion).toBe(1);
    expect(endRage(rage(barbarian("2014", 3))).next.exhaustion).toBe(0);
  });

  it("Frenesi 2024: em Fúria com Ataque Imprudente, d6s iguais ao Dano da Fúria", () => {
    let s = startCombat(barbarian("2024", 3), 10);
    s = rage(s);
    expect(axe(s).frenzy).toBeUndefined();
    s = attackRecklessly(s, sheetOf(s));
    expect(axe(s).frenzy!.dice).toBe("2d6");
    expect(damageExpression(withFrenzy(axe(s)), false)).toBe("1d12+2d6+5");
  });

  it("Fúria Inconsciente 2014 suspende Amedrontado; Irracional 2024 encerra ao entrar em Fúria", () => {
    const s14 = rage(addCondition(barbarian("2014", 6), "frightened"));
    const sheet14 = sheetOf(s14);
    expect(sheet14.conditions.some((c) => c.rule.id === "frightened")).toBe(false);
    expect(sheet14.rage!.suspended.map((n) => n.pt)).toContain("Amedrontado");
    expect(endRage(s14).next.conditions.some((c) => c.id === "frightened")).toBe(true);
    const s24 = addCondition(barbarian("2024", 6), "frightened");
    const out = startRage(s24, sheetOf(s24));
    expect(out.next.conditions).toHaveLength(0);
    expect(out.conditionsEnded.map((n) => n.pt)).toContain("Amedrontado");
  });

  it("Presença Intimidante: CD com Carisma (2014) e com Força (2024)", () => {
    const dc = (s: CharacterState) =>
      sheetOf(s).featureDcs.find((d) => d.id === "intimidating-presence-dc")!.value.total;
    expect(dc(barbarian("2014", 10))).toBe(8 + 4 + 0); // CHA 10
    expect(dc(barbarian("2024", 14))).toBe(8 + 5 + 3); // FOR 17 → +3
  });

  it("Fúria Persistente 2024: recupera todas as Fúrias uma vez por descanso longo", () => {
    let s = barbarian("2024", 15);
    s = endRage(rage(s)).next;
    s = endRage(rage(s)).next;
    expect(sheetOf(s).resources.find((r) => r.id === "rage")!.used).toBe(2);
    s = persistentRestore(s, sheetOf(s));
    expect(sheetOf(s).resources.find((r) => r.id === "rage")!.used).toBe(0);
    expect(() => persistentRestore(s, sheetOf(s))).toThrow(/já usada/);
  });
});
