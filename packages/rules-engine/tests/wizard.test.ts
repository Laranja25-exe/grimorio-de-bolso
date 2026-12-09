import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  castSpell,
  deriveSheet,
  learnSpell,
  planLongRest,
  planShortRest,
  setPrepared,
  setSpellMark,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Mago completo (09/12/2026).
 * - 2014 (SRD 5.1 e Livro do Jogador 2014 em português): Dominar Magia (18º: uma de 1º e uma de 2º,
 *   no círculo delas sem espaço, quando preparadas); Assinatura Mágica (20º: duas de 3º, sempre
 *   preparadas e fora da conta, uma vez cada sem espaço até o descanso curto ou longo). Evocação:
 *   Truque Potente (metade do dano em quem passa na salvaguarda), Evocação Potencializada (+Int numa
 *   jogada de dano de magia de evocação), Sobrecarga (dano máximo com espaço até o 5º; o 2º uso causa
 *   2d12 Necrótico por círculo em você, +1d12 por uso seguinte, até o descanso longo).
 * - 2024 (Livro do Jogador em português): Maestria de Magias só aceita magias de uma ação e as deixa
 *   sempre preparadas; Truque Potente também quando o ataque erra; Versado em Evocação dá 2 magias de
 *   graça no grimório e mais uma a cada círculo novo.
 */
const wizard = (edition: "2014" | "2024", level: number) =>
  character({
    edition,
    classId: "wizard",
    level,
    subclassId: edition === "2014" ? (level >= 2 ? "evocation" : null) : level >= 3 ? "evoker" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "sage",
    abilityScores: { method: "manual", base: scores(8, 14, 14, 16, 12, 10) },
    choices: {},
  });
const pack = (s: CharacterState) => SRD[s.edition];
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));
const casterOf = (s: CharacterState) => sheetOf(s).spellcasting.classes.find((c) => c.classId === "wizard")!;
/** Põe magias no grimório (sem preparar). */
const book = (s: CharacterState, ...ids: string[]) =>
  ids.reduce((acc, id) => learnSpell(acc, pack(acc), "wizard", id, false), s);
const cast = (s: CharacterState, spellId: string, extra: Record<string, unknown> = {}) =>
  castSpell(s, pack(s), { classId: "wizard", spellId, ...extra });
/** Mago com os truques de teste. */
const withCantrips = (s: CharacterState) => book(s, "fire-bolt", "acid-splash");
const slotsSpent = (s: CharacterState) => Object.values(s.spellSlotsSpent).reduce((a, b) => a + (b ?? 0), 0);

describe("Assinatura Mágica", () => {
  it("duas magias de 3º: sempre prontas, fora da conta, uma vez cada sem espaço até o descanso curto", () => {
    let s = book(wizard("2014", 20), "fireball", "lightning-bolt", "counterspell");
    const before = casterOf(s).spells.chosen;
    s = setSpellMark(s, pack(s), "wizard", "fireball", "signature-spells");
    s = setSpellMark(s, pack(s), "wizard", "lightning-bolt", "signature-spells");
    expect(casterOf(s).spells.chosen).toBe(before);
    expect(() => setSpellMark(s, pack(s), "wizard", "counterspell", "signature-spells")).toThrow(
      /já é de outra/,
    );
    expect(() => setPrepared(s, pack(s), "wizard", "fireball", true)).toThrow(/sempre pronta/);

    const first = cast(s, "fireball", { free: true });
    expect(first.report.free).toBe(true);
    expect(slotsSpent(first.next)).toBe(0);
    expect(() => cast(first.next, "fireball", { free: true })).toThrow(/descanso curto ou longo/);
    // A outra magia tem o próprio uso; com espaço, a mesma magia continua saindo.
    expect(cast(first.next, "lightning-bolt", { free: true }).report.free).toBe(true);
    expect(cast(first.next, "fireball", { slotLevel: 3 }).report.slot).toBe("shared");

    const rested = planShortRest(first.next, pack(s), []).next;
    expect(cast(rested, "fireball", { free: true }).report.free).toBe(true);
  });

  it("só magias de 3º círculo", () => {
    const s = book(wizard("2024", 20), "magic-missile");
    expect(() => setSpellMark(s, pack(s), "wizard", "magic-missile", "signature-spells")).toThrow(
      /3º círculo/,
    );
  });
});

describe("Maestria de Magias", () => {
  it("2014: sem espaço no círculo da magia, à vontade, mas só preparada", () => {
    let s = book(wizard("2014", 18), "magic-missile", "shield", "scorching-ray");
    s = setSpellMark(s, pack(s), "wizard", "shield", "spell-mastery");
    expect(() => cast(s, "shield", { free: true })).toThrow(/não está preparada/);
    s = setPrepared(s, pack(s), "wizard", "shield", true);
    let next = cast(s, "shield", { free: true }).next;
    next = cast(next, "shield", { free: true }).next;
    expect(slotsSpent(next)).toBe(0);
    expect(() => cast(s, "shield", { free: true, slotLevel: 2 })).toThrow(/para subir, gaste um espaço/);
    expect(() => setSpellMark(s, pack(s), "wizard", "magic-missile", "spell-mastery")).toThrow(
      /já é de outra/,
    );
  });

  it("2024: só magias de uma ação, e ficam sempre preparadas", () => {
    let s = book(wizard("2024", 18), "shield", "magic-missile", "misty-step", "scorching-ray");
    expect(() => setSpellMark(s, pack(s), "wizard", "shield", "spell-mastery")).toThrow(/uma ação/);
    expect(() => setSpellMark(s, pack(s), "wizard", "misty-step", "spell-mastery")).toThrow(/uma ação/);
    s = setSpellMark(s, pack(s), "wizard", "magic-missile", "spell-mastery");
    expect(cast(s, "magic-missile", { free: true }).report.free).toBe(true);
    // Desmarcar devolve a magia ao grimório comum.
    const off = setSpellMark(s, pack(s), "wizard", "magic-missile", null);
    expect(() => cast(off, "magic-missile", { free: true })).toThrow();
  });

  it("sem a característica, não há marca", () => {
    const s = book(wizard("2024", 17), "magic-missile");
    expect(() => setSpellMark(s, pack(s), "wizard", "magic-missile", "spell-mastery")).toThrow(
      /ainda não tem/,
    );
  });
});

describe("Evocação", () => {
  it("Evocação Potencializada soma a Inteligência só em magias de evocação", () => {
    const s = book(withCantrips(wizard("2014", 10)), "burning-hands");
    const bolt = cast(s, "fire-bolt").report.effect.damage!;
    expect(bolt.modifier).toBe(3);
    expect(bolt.notes!.join(" ")).toMatch(/Evocação Potencializada: \+3/);
    const prepared = setPrepared(s, pack(s), "wizard", "burning-hands", true);
    expect(cast(prepared, "burning-hands", { slotLevel: 1 }).report.effect.damage!.modifier).toBe(3);
    // Respingo Ácido é de Conjuração em 2014: sem o bônus.
    expect(cast(s, "acid-splash").report.effect.damage!.modifier).toBe(0);
    expect(cast(withCantrips(wizard("2014", 9)), "fire-bolt").report.effect.damage!.modifier).toBe(0);
  });

  it("Truque Potente: 2014 só na salvaguarda; 2024 também quando o ataque erra", () => {
    const notes = (s: CharacterState, id: string) =>
      (cast(withCantrips(s), id).report.effect.damage!.notes ?? []).join(" ");
    expect(notes(wizard("2014", 6), "acid-splash")).toMatch(/Truque Potente: se passar na salvaguarda/);
    expect(notes(wizard("2014", 6), "fire-bolt")).not.toMatch(/Truque Potente/);
    expect(notes(wizard("2014", 5), "acid-splash")).not.toMatch(/Truque Potente/);
    expect(notes(wizard("2024", 3), "fire-bolt")).toMatch(/Truque Potente: se o ataque errar/);
  });

  it("Sobrecarga: dano máximo; o 2º uso custa 2d12 por círculo, o 3º 3d12, e o descanso longo zera", () => {
    for (const edition of ["2014", "2024"] as const) {
      let s = setPrepared(book(wizard(edition, 14), "fireball"), SRD[edition], "wizard", "fireball", true);
      const first = cast(s, "fireball", { slotLevel: 3, overchannel: true });
      expect(first.report.effect.damage!.dice).toBe("48");
      expect(first.report.selfDamage).toBeNull();
      const second = cast(first.next, "fireball", { slotLevel: 3, overchannel: true });
      expect(second.report.selfDamage!.expression).toBe("6d12");
      const third = cast(second.next, "fireball", { slotLevel: 4, overchannel: true });
      expect(third.report.selfDamage!.expression).toBe("12d12");
      expect(() => cast(third.next, "fireball", { slotLevel: 6, overchannel: true })).toThrow(/do 1º ao 5º/);
      s = planLongRest(third.next, SRD[edition]).next;
      expect(cast(s, "fireball", { slotLevel: 3, overchannel: true }).report.selfDamage).toBeNull();
      const no = setPrepared(book(wizard(edition, 13), "fireball"), SRD[edition], "wizard", "fireball", true);
      expect(() => cast(no, "fireball", { slotLevel: 3, overchannel: true })).toThrow(/não tem Sobrecarga/);
    }
  });

  it("2024 Versado em Evocação: 2 magias de graça no grimório e mais uma a cada círculo novo", () => {
    expect(casterOf(wizard("2024", 2)).spellbook!.fromLevels).toBe(8);
    expect(casterOf(wizard("2024", 3)).spellbook!.fromLevels).toBe(12);
    expect(casterOf(wizard("2024", 5)).spellbook!.fromLevels).toBe(17);
    expect(casterOf(wizard("2024", 17)).spellbook!.fromLevels).toBe(6 + 32 + 9);
    // 2014 Evocação Instruída só barateia a cópia: o grimório não muda.
    expect(casterOf(wizard("2014", 5)).spellbook!.fromLevels).toBe(14);
  });
});

it("nada do Mago fica sem efeito aplicado", () => {
  for (const edition of ["2014", "2024"] as const) {
    const pending = sheetOf(wizard(edition, 20)).pending.filter((p) =>
      ["wizard", "evocation", "evoker"].includes(String(p.source.id).split("/")[0]!),
    );
    expect(pending).toEqual([]);
  }
});
