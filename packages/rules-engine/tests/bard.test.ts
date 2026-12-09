import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  deriveSheet,
  initiativeRefresh,
  performClassAction,
  planShortRest,
  slotToResource,
  startCombat,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Bardo completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - Inspiração de Bardo: ação bônus; usos = mod. de Carisma (mín. 1); d6, d8 no 5º, d10 no 10º, d12 no 15º.
 *   Fonte de Inspiração (5º): volta no descanso curto; 2024 também com um espaço de magia.
 * - Canção do Descanso (2014): +1d6 a quem gastar Dados de Vida (d8 no 9º, d10 no 13º, d12 no 17º).
 * - Inspiração Superior: 2014 recupera 1 se não tiver nenhum; 2024 recupera até ter 2.
 * - Palavras de Interrupção: reação, gasta e subtrai o dado. Perícia Inigualável: 2014 soma ao teste;
 *   2024 só gasta se der certo.
 * - Palavras de Criação (2024, 20º): Palavra de Poder: Matar e Salvar sempre preparadas.
 */
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const pack = (s: CharacterState) => (s.edition === "2014" ? p14 : p24);
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));

const bard = (edition: "2014" | "2024", level: number): CharacterState =>
  character({
    edition,
    classId: "bard",
    level,
    subclassId: level >= 3 ? (edition === "2014" ? "lore" : "college-of-lore") : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(8, 14, 14, 10, 12, 17) },
    choices: {},
  });
const inspiration = (s: CharacterState) => sheetOf(s).resources.find((r) => r.id === "bardic-inspiration")!;
const spendAll = (s: CharacterState) => ({
  ...s,
  resources: { ...s.resources, "bardic-inspiration": inspiration(s).max! },
});

describe("Inspiração de Bardo", () => {
  it("dado por nível e dar o dado como ação bônus (gasta um uso)", () => {
    expect(inspiration(bard("2014", 1)).die).toBe(6);
    expect(inspiration(bard("2014", 5)).die).toBe(8);
    expect(inspiration(bard("2024", 10)).die).toBe(10);
    expect(inspiration(bard("2024", 15)).die).toBe(12);
    const s = bard("2014", 1); // Humano 2014: CAR 18 → 4 usos
    expect(inspiration(s).max).toBe(4);
    const give = sheetOf(s).classActions.find((a) => a.id === "bardic-inspiration-give")!;
    expect([give.slot, give.roll]).toEqual(["bonus", false]);
    const out = performClassAction(s, sheetOf(s), give.id).next;
    expect(inspiration(out).used).toBe(1);
    expect(out.combat).toBeNull();
    const fight = startCombat(s, 10);
    const inCombat = performClassAction(fight, sheetOf(fight), give.id).next;
    expect(inCombat.combat!.used.bonus).toBe(true);
    expect(() => performClassAction(inCombat, sheetOf(inCombat), give.id)).toThrow(/já usada/);
    const empty = spendAll(s);
    expect(() => performClassAction(empty, sheetOf(empty), give.id)).toThrow(/sem usos/);
  });

  it("Palavras de Interrupção (reação, rola o dado) e Perícia Inigualável", () => {
    const s14 = sheetOf(bard("2014", 14));
    const cutting = s14.classActions.find((a) => a.id === "cutting-words")!;
    expect([cutting.slot, cutting.roll, cutting.die]).toEqual(["reaction", true, 10]);
    expect(s14.classActions.find((a) => a.id === "peerless-skill")!.spend).toBe("always");
    const s24 = bard("2024", 14);
    const peerless = sheetOf(s24).classActions.find((a) => a.id === "peerless-skill")!;
    expect(peerless.spend).toBe("on-success");
    const notSpent = performClassAction(s24, sheetOf(s24), peerless.id, { spent: false }).next;
    expect(inspiration(notSpent).used).toBe(0);
  });

  it("Fonte de Inspiração 2024: um espaço de magia devolve um uso", () => {
    let s = bard("2024", 5);
    s = performClassAction(s, sheetOf(s), "bardic-inspiration-give").next;
    s = slotToResource(s, p24, sheetOf(s), "bardic-inspiration", 1);
    expect(inspiration(s).used).toBe(0);
    expect(sheetOf(s).spellcasting.slots.find((x) => x.level === 1)!.spent).toBe(1);
    expect(() => slotToResource(s, p24, sheetOf(s), "bardic-inspiration", 1)).toThrow(/já está cheio/);
    expect(sheetOf(bard("2014", 5)).slotRecovery).toHaveLength(0);
  });
});

describe("Inspiração Superior, Canção do Descanso e Palavras de Criação", () => {
  it("Inspiração Superior: 2014 volta a 1 sem nenhum; 2024 volta até 2", () => {
    const s14 = spendAll(bard("2014", 20));
    const r14 = initiativeRefresh(s14, sheetOf(s14));
    expect(inspiration(r14.next).available).toBe(1);
    expect(r14.restored[0]!.amount).toBe(1);
    const one = { ...s14, resources: { "bardic-inspiration": inspiration(s14).max! - 1 } };
    expect(initiativeRefresh(one, sheetOf(one)).restored).toHaveLength(0);
    const s24 = spendAll(bard("2024", 18));
    expect(inspiration(initiativeRefresh(s24, sheetOf(s24)).next).available).toBe(2);
    expect(initiativeRefresh(bard("2014", 19), sheetOf(bard("2014", 19))).restored).toHaveLength(0);
  });

  it("Canção do Descanso (2014): +1d8 no 9º para quem gastou Dados de Vida", () => {
    const s = { ...bard("2014", 9), hitPoints: { current: 10, temporary: 0 } };
    expect(sheetOf(s).songOfRest!.die).toBe(8);
    const plan = planShortRest(s, p14, [{ die: 8, roll: 4 }], 5);
    expect(plan.song!.roll).toBe(5);
    expect(plan.hitPoints.after).toBe(10 + 4 + 2 + 5);
    expect(planShortRest(s, p14, [], 5).song).toBeNull();
    expect(() => planShortRest(s, p14, [{ die: 8, roll: 4 }], 9)).toThrow(/impossível/);
    expect(sheetOf(bard("2024", 9)).songOfRest).toBeNull();
  });

  it("Palavras de Criação (2024): as duas Palavras de Poder sempre preparadas", () => {
    const always = sheetOf(bard("2024", 20)).spellcasting.alwaysPrepared.map((a) => a.spellId);
    expect(always).toEqual(expect.arrayContaining(["power-word-heal", "power-word-kill"]));
    expect(sheetOf(bard("2024", 19)).spellcasting.alwaysPrepared.map((a) => a.spellId)).not.toContain(
      "power-word-kill",
    );
  });

  it("nada do Bardo fica pendente (Conjuração inclusive)", () => {
    expect(sheetOf(bard("2014", 20)).pending).toHaveLength(0);
    expect(sheetOf(bard("2024", 20)).pending.filter((p) => p.source.id.startsWith("bard/"))).toHaveLength(0);
  });
});
