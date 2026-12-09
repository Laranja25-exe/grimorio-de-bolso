import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addDamageDefense,
  adjustDamage,
  applyDamage,
  deriveSheet,
  endCombat,
  removeDamageDefense,
  setCover,
  startCombat,
  type CharacterState,
  type DamageDefense,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Resistência, imunidade, vulnerabilidade e cobertura (0.5.7). Conferido nos Livros do Jogador em
 * português (2014 cap. 9; 2024 glossário de regras):
 * - Resistência: metade do dano (arredondado para baixo); vulnerabilidade: o dobro; imunidade: nenhum.
 * - Várias instâncias de resistência ou vulnerabilidade ao mesmo tipo contam como uma só.
 * - Ordem: modificadores primeiro (o jogador digita o total), resistência e depois vulnerabilidade.
 * - Cobertura: meia +2 e três quartos +5 na CA e nas resistências de Destreza; total: não pode ser alvo.
 * - Petrificado: resistência a todo dano.
 */
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const pack = (s: CharacterState) => (s.edition === "2014" ? p14 : p24);
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));

const base = (
  edition: "2014" | "2024",
  raceId: string,
  subraceId: string | null,
  choices: Record<string, string[]> = {},
  classId = "fighter",
) =>
  character({
    edition,
    classId,
    level: 1,
    race: { raceId, subraceId, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(15, 14, 14, 10, 12, 8) },
    choices,
  });

const src = { kind: "rule" as const, id: "x", name: { pt: "X", en: "X" } };
const def = (
  defense: DamageDefense["defense"],
  when: string | null = null,
  key: string = defense,
): DamageDefense => ({
  defense,
  types: ["fire"],
  when,
  source: src,
  key,
});

describe("adjustDamage", () => {
  it("resistência corta pela metade arredondando para baixo; vulnerabilidade dobra", () => {
    expect(adjustDamage([def("resistance")], 7, "fire", []).amount).toBe(3);
    expect(adjustDamage([def("vulnerability")], 7, "fire", []).amount).toBe(14);
  });
  it("as duas juntas: metade e depois o dobro", () => {
    expect(adjustDamage([def("vulnerability"), def("resistance")], 7, "fire", []).amount).toBe(6);
  });
  it("duas resistências ao mesmo tipo contam uma vez", () => {
    const r = adjustDamage([def("resistance", null, "a"), def("resistance", null, "b")], 20, "fire", []);
    expect(r.amount).toBe(10);
    expect(r.applied).toHaveLength(1);
  });
  it("imunidade zera, mesmo com vulnerabilidade", () => {
    expect(adjustDamage([def("vulnerability"), def("immunity")], 9, "fire", []).amount).toBe(0);
  });
  it("outro tipo ou sem tipo não muda nada", () => {
    expect(adjustDamage([def("resistance")], 9, "cold", []).amount).toBe(9);
    expect(adjustDamage([def("resistance")], 9, null, []).amount).toBe(9);
  });
  it("defesa de situação só vale quando marcada", () => {
    const d = def("resistance", "em Fúria", "rage");
    expect(adjustDamage([d], 9, "fire", []).amount).toBe(9);
    expect(adjustDamage([d], 9, "fire", ["rage"]).amount).toBe(4);
  });
});

describe("defesas vindas das regras", () => {
  it("Draconato 2014 vermelho: resistência a fogo", () => {
    const s = base("2014", "dragonborn", null, { "draconic-ancestry": ["red"] });
    const d = sheetOf(s).damageDefenses;
    expect(d).toEqual([expect.objectContaining({ defense: "resistance", types: ["fire"], when: null })]);
    const { report } = applyDamage(s, p14, 11, false, { type: "fire" });
    expect(report.amount).toBe(5);
    expect(report.raw).toBe(11);
  });
  it("Tiferino 2014: resistência a fogo; Anão: a veneno", () => {
    const tiefling = sheetOf(base("2014", "tiefling", null)).damageDefenses;
    expect(
      tiefling.some((d) => d.defense === "resistance" && d.types !== "all" && d.types.includes("fire")),
    ).toBe(true);
    const dwarf = sheetOf(base("2014", "dwarf", "hill-dwarf")).damageDefenses;
    expect(dwarf.some((d) => d.types !== "all" && d.types.includes("poison"))).toBe(true);
  });
  it("Fúria: resistência a concussão, perfurante e cortante só quando marcada", () => {
    const s = base("2014", "human", null, {}, "barbarian");
    const rage = sheetOf(s).damageDefenses.find((d) => d.when !== null)!;
    expect(rage.types).toEqual(expect.arrayContaining(["bludgeoning", "piercing", "slashing"]));
    expect(applyDamage(s, p14, 10, false, { type: "slashing" }).report.amount).toBe(10);
    expect(applyDamage(s, p14, 10, false, { type: "slashing", active: [rage.key] }).report.amount).toBe(5);
    expect(applyDamage(s, p14, 10, false, { type: "fire", active: [rage.key] }).report.amount).toBe(10);
  });
  it("Petrificado: resistência a todo dano", () => {
    const s = {
      ...base("2024", "human", null),
      conditions: [{ id: "petrified", note: "" }],
    } as CharacterState;
    const parsed = sheetOf(s);
    expect(parsed.damageDefenses.some((d) => d.key === "condition/petrified" && d.types === "all")).toBe(
      true,
    );
    expect(applyDamage(s, p24, 9, false, { type: "psychic" }).report.amount).toBe(4);
  });
});

describe("defesas anotadas", () => {
  it("entram no dano e podem ser removidas; repetida é recusada", () => {
    let s = base("2024", "human", null);
    s = addDamageDefense(s, { defense: "immunity", type: "poison", note: " anel " }, "d1");
    expect(s.damageDefenses[0]!.note).toBe("anel");
    expect(applyDamage(s, p24, 12, false, { type: "poison" }).report.amount).toBe(0);
    expect(() => addDamageDefense(s, { defense: "immunity", type: "poison", note: "" }, "d2")).toThrow(
      /já está anotada/,
    );
    s = removeDamageDefense(s, "d1");
    expect(applyDamage(s, p24, 12, false, { type: "poison" }).report.amount).toBe(12);
  });
  it("dano zerado por imunidade não pede teste de Concentração", () => {
    let s = base("2024", "human", null);
    s = addDamageDefense(s, { defense: "immunity", type: "all", note: "" }, "d1");
    s = { ...s, concentration: { spellId: "bless", slotLevel: 1 } };
    expect(applyDamage(s, p24, 30, false, { type: "fire" }).report.concentrationDc).toBeNull();
  });
});

describe("cobertura", () => {
  it("meia +2 e três quartos +5 na CA e na resistência de Destreza; termina com o combate", () => {
    const s = base("2014", "human", null);
    const plain = sheetOf(s);
    const half = sheetOf(setCover(s, "half"));
    const three = sheetOf(setCover(s, "three-quarters"));
    expect(half.armorClass.total).toBe(plain.armorClass.total + 2);
    expect(three.armorClass.total).toBe(plain.armorClass.total + 5);
    expect(three.savingThrows.dex.total).toBe(plain.savingThrows.dex.total + 5);
    expect(sheetOf(setCover(s, "total")).armorClass.total).toBe(plain.armorClass.total);
    expect(half.armorClass.contributions.some((c) => c.source.id === "cover-half")).toBe(true);
    const fight = setCover(startCombat(s, 12), "half");
    expect(endCombat(fight).cover).toBe("none");
  });
});
