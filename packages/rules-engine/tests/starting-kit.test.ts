import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { applyStartingKit, InventoryError, kitCandidates, kitProblem, kitSlots } from "../src";
import { character, scores } from "./helpers";

/* Equipamento inicial: listas conferidas no Livro do Jogador de cada edição (em português). */
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const kitOf = (pack: typeof p14, id: string) => pack.classes.find((c) => c.id === id)!.startingEquipment!;
const bgKit = (pack: typeof p14, id: string) => pack.backgrounds.find((b) => b.id === id)!.startingEquipment!;
let n = 0;
const uid = () => `kit-${++n}`;

const fighter24 = character({
  edition: "2024",
  classId: "fighter",
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "soldier",
  abilityScores: { method: "standard-array", base: scores(15, 13, 14, 8, 12, 10) },
  backgroundAbilityBonuses: { str: 2, con: 1 },
  choices: {},
});
const fighter14 = {
  ...fighter24,
  edition: "2014" as const,
  backgroundAbilityBonuses: null,
  backgroundId: "acolyte",
};
const qty = (s: typeof fighter24, id: string) =>
  s.inventory.filter((e) => e.itemId === id).reduce((a, e) => a + e.quantity, 0);

describe("equipamento inicial", () => {
  it("todas as classes e antecedentes do SRD têm kit, e todo item existe no catálogo da edição", () => {
    for (const pack of [p14, p24]) {
      const ids = new Set(pack.items.map((i) => i.id));
      for (const x of [...pack.classes, ...pack.backgrounds]) {
        const kit = x.startingEquipment;
        expect(kit, `${pack.edition} ${x.id}`).toBeDefined();
        for (const g of kit!.groups)
          for (const o of g.options)
            for (const e of o.items) {
              if ("item" in e) expect(ids.has(e.item), `${pack.edition} ${x.id}: ${e.item}`).toBe(true);
              if ("any" in e) expect(kitCandidates(pack, e.any).length).toBeGreaterThan(0);
            }
      }
    }
  });

  it("Guerreiro 2024, opção A: cota de malha, espada grande, mangual, 8 azagaias, kit aberto e 4 PO", () => {
    const kit = kitOf(p24, "fighter");
    expect(kit.groups[0]!.options.map((o) => o.gp)).toEqual([4, 11, 155]);
    const s = applyStartingKit(
      fighter24,
      p24,
      kit,
      { mode: "items", groups: [{ option: 0, picks: [] }] },
      uid,
    );
    expect(qty(s, "chain-mail")).toBe(1);
    expect(qty(s, "greatsword")).toBe(1);
    expect(qty(s, "flail")).toBe(1);
    expect(qty(s, "javelin")).toBe(8);
    // O Kit de Explorador de Masmorras entra aberto (mochila, pé de cabra…), não como um item só.
    expect(qty(s, "dungeoneers-pack")).toBe(0);
    expect(qty(s, "backpack")).toBe(1);
    expect(qty(s, "crowbar")).toBe(1);
    expect(s.coins.gp).toBe(4);
    expect(s.inventory.every((e) => !e.equipped)).toBe(true);
  });

  it("Guerreiro 2024, opção C: só 155 PO", () => {
    const s = applyStartingKit(
      fighter24,
      p24,
      kitOf(p24, "fighter"),
      { mode: "items", groups: [{ option: 2, picks: [] }] },
      uid,
    );
    expect(s.inventory).toEqual([]);
    expect(s.coins.gp).toBe(155);
  });

  it("Guerreiro 2014: “duas armas marciais” pede duas escolhas, e iguais se somam", () => {
    const kit = kitOf(p14, "fighter");
    expect(kitSlots(kit.groups[1]!.options[1]!.items)).toEqual(["martial-weapon", "martial-weapon"]);
    const selection = {
      mode: "items" as const,
      groups: [
        { option: 1, picks: [] }, // couro, arco longo e 20 flechas
        { option: 1, picks: ["longsword", "longsword"] },
        { option: 1, picks: [] }, // duas machadinhas
        { option: 0, picks: [] },
      ],
    };
    expect(
      kitProblem(p14, kit, {
        ...selection,
        groups: selection.groups.map((g, i) => (i === 1 ? { ...g, picks: ["longsword"] } : g)),
      }),
    ).toMatch(/à sua escolha/);
    expect(
      kitProblem(p14, kit, {
        ...selection,
        groups: selection.groups.map((g, i) => (i === 1 ? { ...g, picks: ["dagger", "dagger"] } : g)),
      }),
    ).toMatch(/à sua escolha/);
    const s = applyStartingKit(fighter14, p14, kit, selection, uid);
    expect(qty(s, "longsword")).toBe(2);
    expect(s.inventory.filter((e) => e.itemId === "longsword")).toHaveLength(1);
    expect(qty(s, "arrow")).toBe(20);
    expect(qty(s, "handaxe")).toBe(2);
    expect(s.coins.gp).toBe(0);
  });

  it("2014: riqueza inicial no lugar do equipamento da classe (Guerreiro 5d4 × 10 po)", () => {
    const kit = kitOf(p14, "fighter");
    expect(kit.wealth).toEqual({ count: 5, sides: 4, multiplier: 10 });
    expect(kitOf(p14, "monk").wealth).toEqual({ count: 5, sides: 4, multiplier: 1 });
    expect(kitProblem(p14, kit, { mode: "wealth", gp: 210 })).toMatch(/50 a 200/);
    const s = applyStartingKit(fighter14, p14, kit, { mode: "wealth", gp: 120 }, uid);
    expect(s.inventory).toEqual([]);
    expect(s.coins.gp).toBe(120);
    expect(() =>
      applyStartingKit(fighter24, p24, kitOf(p24, "fighter"), { mode: "wealth", gp: 100 }, uid),
    ).toThrow(InventoryError);
  });

  it("Acólito 2014: símbolo sagrado à escolha, incenso e vestes como itens próprios, 15 po", () => {
    const kit = bgKit(p14, "acolyte");
    const s = applyStartingKit(
      fighter14,
      p14,
      kit,
      { mode: "items", groups: [{ option: 0, picks: ["amulet"] }] },
      uid,
    );
    expect(qty(s, "amulet")).toBe(1);
    expect(s.inventory.find((e) => e.custom?.name === "Incenso (vareta)")?.quantity).toBe(5);
    expect(s.coins.gp).toBe(15);
  });

  it("correções do SRD conferidas no livro: aljava do Ladino 2014, instrumento do Bardo e lança do Feiticeiro 2024", () => {
    const rogue = kitOf(p14, "rogue").groups[2]!.options[0]!.items;
    expect(rogue).toContainEqual({ item: "quiver", quantity: 1 });
    expect(kitOf(p24, "bard").groups[0]!.options[0]!.items).toContainEqual({
      any: "musical-instrument",
      quantity: 1,
    });
    const sorc = kitOf(p24, "sorcerer").groups[0]!.options[0]!.items;
    expect(sorc[0]).toEqual({ item: "spear", quantity: 1 });
    expect(sorc).not.toContainEqual({ item: "leather-armor", quantity: 1 });
  });
});
