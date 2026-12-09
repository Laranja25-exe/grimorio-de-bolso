import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { adjustSlot, deriveSheet, performClassAction, type CharacterState } from "../src";
import { character, scores } from "./helpers";

/*
 * Bruxo completo (06/12/2026).
 * - 2014 (SRD 5.1 / LdJ 2014): Dádiva do Pacto (Corrente: Convocar Familiar); Mestre Místico (20º:
 *   todos os espaços de pacto, 1×/descanso longo). Corruptor: Bênção do Obscuro (Car + nível de PV
 *   temporários), Sorte (+1d10, curto), Resistência Demoníaca (tipo escolhido), Lançar no Inferno (10d10).
 * - 2024 (LdJ 2024 em português): Astúcia Mágica (metade dos espaços de pacto, para cima); Contatar
 *   Patrono; Mestre Místico (Astúcia recupera todos). Ínfero: Sorte (Car usos), Resistência Ínfera
 *   (menos Energético), Lançar no Inferno (salvaguarda de Carisma, 8d10).
 */
const warlock = (edition: "2014" | "2024", level: number, choices: Record<string, string[]> = {}) =>
  character({
    edition,
    classId: "warlock",
    level,
    subclassId: edition === "2014" ? "fiend" : level >= 3 ? "fiend-patron" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(8, 14, 14, 10, 12, 16) },
    choices,
  });
const sheetOf = (s: CharacterState) => deriveSheet(s, SRD[s.edition]);
const act = (s: CharacterState, id: string) => sheetOf(s).classActions.find((a) => a.id === id);
const spendPact = (s: CharacterState, n: number) => {
  let out = s;
  const level = sheetOf(s).spellcasting.pact!.level;
  for (let i = 0; i < n; i++) out = adjustSlot(out, SRD[s.edition], "pact", level, 1);
  return out;
};

describe("Bruxo 2014", () => {
  it("Pacto da Corrente deixa Convocar Familiar sempre preparada", () => {
    const sheet = sheetOf(warlock("2014", 3, { "warlock-pact-boon": ["chain"] }));
    expect(sheet.spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain("find-familiar");
  });

  it("Mestre Místico devolve todos os espaços de pacto", () => {
    const s = spendPact(warlock("2014", 20), 4);
    const { next } = performClassAction(s, sheetOf(s), "eldritch-master-use");
    expect(next.pactSlotsSpent).toBe(0);
    expect(sheetOf(next).resources.find((r) => r.id === "eldritch-master")!.available).toBe(0);
  });

  it("Corruptor: Bênção = Carisma + nível; Lançar no Inferno 10d10; resistência escolhida", () => {
    const s = warlock("2014", 14, { "fiendish-resilience-type": ["fire"] });
    const cha = sheetOf(s).abilities.cha.modifier;
    expect(act(s, "dark-ones-blessing")).toMatchObject({ pool: 14 + cha, poolKind: "self-temp-hp" });
    expect(act(s, "hurl-through-hell-use")?.expr).toBe("10d10");
    expect(
      sheetOf(s).damageDefenses.some(
        (d) => d.defense === "resistance" && d.types !== "all" && d.types.includes("fire"),
      ),
    ).toBe(true);
  });
});

describe("Bruxo 2024", () => {
  it("Astúcia Mágica: metade dos espaços de pacto, arredondando para cima", () => {
    const s = spendPact(warlock("2024", 5), 2);
    const { next } = performClassAction(s, sheetOf(s), "magical-cunning-use");
    expect(next.pactSlotsSpent).toBe(1);
  });

  it("Mestre Místico (20º): a Astúcia Mágica devolve todos", () => {
    const s = spendPact(warlock("2024", 20), 4);
    const { next } = performClassAction(s, sheetOf(s), "magical-cunning-use");
    expect(next.pactSlotsSpent).toBe(0);
  });

  it("Contatar Patrono: Contato Extraplanar sempre preparada e uma vez sem espaço", () => {
    const sheet = sheetOf(warlock("2024", 9));
    expect(sheet.spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain("contact-other-plane");
    expect(sheet.resources.find((r) => r.id === "contact-patron")!.max).toBe(1);
  });

  it("Ínfero: Lançar no Inferno 8d10 com a CD de magia; Resistência Ínfera não tem Energético", () => {
    const s = warlock("2024", 14);
    const dc = sheetOf(s).spellcasting.classes.find((c) => c.classId === "warlock")!.saveDc.total;
    expect(act(s, "hurl-through-hell-use")).toMatchObject({ expr: "8d10", dc });
    const choice = SRD["2024"].classes
      .find((c) => c.id === "warlock")!
      .subclasses.flatMap((x) => x.features)
      .flatMap((f) => f.choices)
      .find((c) => c.id === "fiendish-resilience-type");
    expect(choice && choice.type === "option" && choice.options.map((o) => o.id)).not.toContain("force");
  });
});
