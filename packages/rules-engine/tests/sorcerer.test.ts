import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  adjustSlot,
  deriveSheet,
  performClassAction,
  planShortRest,
  pointsToSlot,
  slotCost,
  slotToPoints,
  spendResource,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Feiticeiro completo (05/12/2026).
 * - 2014 (SRD 5.1): Conjuração Flexível (espaço → pontos = círculo; pontos → espaço 2/3/5/6/7, até o
 *   5º; ambos Ação Bônus); Metamágica (2 no 3º, +1 no 10º e 17º); Restauração Mística (20º: 4 pontos
 *   no descanso curto). Dracônica: Presença Dracônica (5 pontos).
 * - 2024 (Livro do Jogador em português): criar espaço pede nível mínimo (1º:2, 2º:3, 3º:5, 4º:7, 5º:9);
 *   Metamagia 2/+2/+2; Restauração Feiticeira (5º: metade do nível, 1×/descanso longo); Feitiçaria
 *   Encarnada (2 pontos). Dracônica: Afinidade Elemental (resistência ao tipo escolhido), Asas (3 pontos).
 */
const sorcerer = (edition: "2014" | "2024", level: number, choices: Record<string, string[]> = {}) =>
  character({
    edition,
    classId: "sorcerer",
    level,
    subclassId: edition === "2014" ? "draconic-bloodline" : level >= 3 ? "draconic-sorcery" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(8, 14, 14, 10, 12, 16) },
    choices,
  });
const sheetOf = (s: CharacterState) => deriveSheet(s, SRD[s.edition]);
const pointsOf = (s: CharacterState) => sheetOf(s).resources.find((r) => r.id === "sorcery-points")!;

describe("Conjuração Flexível", () => {
  it("espaço → pontos iguais ao círculo, sem passar do máximo", () => {
    const s = sorcerer("2014", 5);
    const spent = spendResource(s, sheetOf(s), "sorcery-points", 3);
    const { next, gained } = slotToPoints(spent, SRD["2014"], sheetOf(spent), 2);
    expect(gained).toBe(2);
    expect(pointsOf(next).available).toBe(4);
    expect(sheetOf(next).spellcasting.slots.find((x) => x.level === 2)!.spent).toBe(1);
    expect(() => slotToPoints(s, SRD["2014"], sheetOf(s), 1)).toThrow(/máximo/);
  });

  it("pontos → espaço: 3º círculo custa 5 e recupera um espaço gasto", () => {
    const s = adjustSlot(sorcerer("2014", 5), SRD["2014"], "shared", 3, 1);
    const { next, cost } = pointsToSlot(s, SRD["2014"], sheetOf(s), 3);
    expect(cost).toBe(5);
    expect(pointsOf(next).available).toBe(0);
    expect(sheetOf(next).spellcasting.slots.find((x) => x.level === 3)!.spent).toBe(0);
  });

  it("sem espaço gasto daquele círculo, recusa com o motivo", () => {
    const s = sorcerer("2014", 5);
    expect(() => pointsToSlot(s, SRD["2014"], sheetOf(s), 1)).toThrow(/Nenhum espaço de 1º círculo gasto/);
  });

  it("2024: nível mínimo para criar o espaço (4º círculo pede nível 7)", () => {
    expect(slotCost(sheetOf(sorcerer("2024", 6)), 4)).toMatchObject({
      reason: expect.stringMatching(/nível 7/),
    });
    expect(slotCost(sheetOf(sorcerer("2024", 7)), 4)).toEqual({ cost: 6 });
    expect(slotCost(sheetOf(sorcerer("2014", 7)), 6)).toMatchObject({ reason: expect.any(String) });
  });
});

describe("Metamágica", () => {
  it("a opção escolhida vira ação com o custo em pontos", () => {
    const s = sorcerer("2014", 5, { "sorcerer-metamagic": ["quickened", "twinned"] });
    const sheet = sheetOf(s);
    expect(sheet.classActions.find((a) => a.id === "metamagic-quickened")).toMatchObject({ cost: 2 });
    expect(sheet.classActions.find((a) => a.id === "metamagic-twinned")?.choosePoints).toBe(true);
    expect(sheet.classActions.some((a) => a.id === "metamagic-subtle")).toBe(false);
    const { next } = performClassAction(s, sheet, "metamagic-twinned", { amount: 3 });
    expect(pointsOf(next).available).toBe(2);
  });

  it("2024: Magia Agravada custa 2", () => {
    const s = sorcerer("2024", 2, { "sorcerer-metamagic": ["heightened", "seeking"] });
    expect(sheetOf(s).classActions.find((a) => a.id === "metamagic-heightened")?.cost).toBe(2);
  });
});

describe("Restauração", () => {
  it("2014 (20º): 4 pontos de volta em cada descanso curto", () => {
    const s = sorcerer("2014", 20);
    const spent = spendResource(s, sheetOf(s), "sorcery-points", 10);
    const plan = planShortRest(spent, SRD["2014"], []);
    expect(pointsOf(plan.next).available).toBe(14);
  });

  it("2024 (5º): até metade do nível, uma vez por descanso longo", () => {
    const s = sorcerer("2024", 6);
    const spent = spendResource(s, sheetOf(s), "sorcery-points", 6);
    const first = planShortRest(spent, SRD["2024"], []).next;
    expect(pointsOf(first).available).toBe(3);
    const second = planShortRest(first, SRD["2024"], []).next;
    expect(pointsOf(second).available).toBe(3);
  });
});

describe("Dracônica 2024", () => {
  it("Afinidade Elemental: resistência ao tipo escolhido", () => {
    const sheet = sheetOf(sorcerer("2024", 6, { "draconic-elemental-affinity": ["fire"] }));
    expect(
      sheet.damageDefenses.some(
        (d) => d.defense === "resistance" && d.types !== "all" && d.types.includes("fire"),
      ),
    ).toBe(true);
  });

  it("nada pendente no 20º além do que depende da mesa", () => {
    for (const edition of ["2014", "2024"] as const) {
      const sheet = sheetOf(sorcerer(edition, 20));
      const pending = sheet.pending
        .filter((p) => p.mechanics === "pending")
        .map((p) => p.source.id)
        .filter((id) => id.startsWith("sorcerer/") || id.startsWith("draconic"));
      expect(pending).toEqual([]);
    }
  });
});
