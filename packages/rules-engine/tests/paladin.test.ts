import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  deriveSheet,
  performClassAction,
  setEquipped,
  slotDiceExpr,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Paladino completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - 2014: Sentido Divino (1 + Car, ação); Cura pelas Mãos (5 × nível, ação; 5 pontos para doença ou
 *   veneno); Destruição Divina (espaço: 2d8 + 1d8 por círculo acima, até 5d8; +1d8 contra corruptor ou
 *   morto-vivo); Aura de Coragem; Destruição Divina Aprimorada (11º: +1d8 radiante corpo a corpo);
 *   Toque Purificador (Car usos). Devoção: Arma Sagrada, Expulsar o Profano, Aura de Devoção, Halo Sagrado.
 * - 2024: Mãos Consagradas (Ação Bônus; 5 pontos tiram Envenenado); Destruição do Paladino (sempre
 *   preparada, uma vez sem espaço); Canalizar Divindade 2/3 com Sentido Divino; Montaria Fiel;
 *   Repudiar Inimigos; Golpes Radiantes (11º); Toque Restaurador. Devoção: Arma Sagrada, Aura de Devoção.
 */
const paladin = (edition: "2014" | "2024", level: number) =>
  character({
    edition,
    classId: "paladin",
    level,
    subclassId: level >= 3 ? (edition === "2014" ? "devotion" : "oath-of-devotion") : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(16, 10, 14, 8, 10, 16) },
    choices: {},
  });
const sheetOf = (s: CharacterState) => deriveSheet(s, SRD[s.edition]);
const act = (s: CharacterState, id: string) => sheetOf(s).classActions.find((a) => a.id === id);
const available = (s: CharacterState, id: string) => sheetOf(s).resources.find((r) => r.id === id)!.available;

describe("Paladino 2014", () => {
  it("Destruição Divina: 2d8 no 1º círculo, +1d8 por círculo, até 5d8; +1d8 contra morto-vivo", () => {
    const smite = act(paladin("2014", 9), "divine-smite")!.slotDice!;
    expect([1, 2, 3, 4, 5].map((l) => slotDiceExpr(smite, l, false))).toEqual([
      "2d8",
      "3d8",
      "4d8",
      "5d8",
      "5d8",
    ]);
    expect(slotDiceExpr(smite, 4, true)).toBe("6d8");
  });

  it("Destruição Divina gasta o espaço escolhido", () => {
    const s = paladin("2014", 5);
    const sheet = sheetOf(s);
    const { next } = performClassAction(s, sheet, "divine-smite", { slotLevel: 2, pack: SRD["2014"] });
    expect(sheetOf(next).spellcasting.slots.find((x) => x.level === 2)!.spent).toBe(1);
    const empty = performClassAction(next, sheetOf(next), "divine-smite", {
      slotLevel: 2,
      pack: SRD["2014"],
    }).next;
    expect(() =>
      performClassAction(empty, sheetOf(empty), "divine-smite", { slotLevel: 2, pack: SRD["2014"] }),
    ).toThrow(/Sem espaço/);
  });

  it("Cura pelas Mãos: você escolhe quantos pontos gastar; doença/veneno custa 5", () => {
    const s = paladin("2014", 4);
    expect(sheetOf(s).resources.find((r) => r.id === "lay-on-hands")!.max).toBe(20);
    const healed = performClassAction(s, sheetOf(s), "lay-on-hands-heal", { amount: 7 }).next;
    expect(available(healed, "lay-on-hands")).toBe(13);
    const cured = performClassAction(healed, sheetOf(healed), "lay-on-hands-cure").next;
    expect(available(cured, "lay-on-hands")).toBe(8);
  });

  it("Sentido Divino: 1 + Carisma usos; Expulsar o Profano com a CD de magia", () => {
    const s = paladin("2014", 3);
    expect(sheetOf(s).resources.find((r) => r.id === "divine-sense")!.max).toBe(4);
    expect(act(s, "turn-the-unholy")).toMatchObject({ resourceId: "channel-divinity", dc: 13 });
  });

  it("Destruição Divina Aprimorada: +1d8 radiante já no dano corpo a corpo a partir do 11º", () => {
    const withSword = (level: number) => {
      let s = addItem(paladin("2014", level), SRD["2014"], "sword", "longsword");
      s = setEquipped(s, SRD["2014"], "sword", true).next;
      return sheetOf(s).attacks.find((a) => a.name.pt === "Espada Longa");
    };
    expect(withSword(10)?.damage?.extra ?? []).toEqual([]);
    expect(withSword(11)?.damage?.extra?.map((x) => x.dice)).toEqual(["1d8"]);
  });

  it("Auras: imune a Amedrontado (10º) e Enfeitiçado (Devoção, 7º); nada pendente no 20º", () => {
    const sheet = sheetOf(paladin("2014", 20));
    expect(sheet.conditionImmunities.map((c) => c.id)).toEqual(
      expect.arrayContaining(["frightened", "charmed"]),
    );
    expect(
      sheet.pending.filter((p) => p.source.id.startsWith("paladin/") || p.source.id.startsWith("devotion/")),
    ).toEqual(
      sheet.pending.filter((p) => p.mechanics === "partial" && p.source.id.endsWith("sacred-weapon")),
    );
  });
});

describe("Paladino 2024", () => {
  it("Mãos Consagradas é Ação Bônus; tirar Envenenado custa 5", () => {
    const s = paladin("2024", 2);
    expect(act(s, "lay-on-hands-heal")).toMatchObject({ slot: "bonus", spendPoints: true });
    expect(act(s, "lay-on-hands-cure")?.cost).toBe(5);
  });

  it("Destruição do Paladino: Destruição Divina sempre preparada e uma vez sem espaço (2d8)", () => {
    const s = paladin("2024", 2);
    expect(sheetOf(s).spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain("divine-smite");
    expect(act(s, "paladins-smite-free")?.expr).toBe("2d8");
    const { next } = performClassAction(s, sheetOf(s), "paladins-smite-free");
    expect(available(next, "paladins-smite")).toBe(0);
  });

  it("Canalizar Divindade 2 (3 no 11º) com Sentido Divino; Repudiar Inimigos com a CD", () => {
    expect(sheetOf(paladin("2024", 3)).resources.find((r) => r.id === "channel-divinity")!.max).toBe(2);
    expect(sheetOf(paladin("2024", 11)).resources.find((r) => r.id === "channel-divinity")!.max).toBe(3);
    expect(act(paladin("2024", 3), "divine-sense-use")?.slot).toBe("bonus");
    const p9 = paladin("2024", 9);
    const spellDc = sheetOf(p9).spellcasting.classes.find((c) => c.classId === "paladin")!.saveDc.total;
    expect(act(p9, "abjure-foes")?.dc).toBe(spellDc);
  });

  it("Montaria Fiel: Convocar Montaria sempre preparada e uma vez sem espaço", () => {
    const s = paladin("2024", 5);
    expect(sheetOf(s).spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain("find-steed");
    expect(available(s, "faithful-steed")).toBe(1);
  });
});
