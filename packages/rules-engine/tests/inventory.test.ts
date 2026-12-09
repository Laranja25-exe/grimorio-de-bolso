import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCustomItem,
  addItem,
  addPack,
  checkContext,
  damageExpression,
  deriveSheet,
  InventoryError,
  rollCheck,
  setAttuned,
  setCoins,
  setEquipped,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

/* Cenário 13 da v0.4 (aprovado em 15/11/2026): documentation/tests/cenarios-v0.4.md */
const pack = SRD["2014"];
const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("sem valores");
    return v;
  },
});
const aldric = (): CharacterState =>
  character({
    edition: "2014",
    classId: "fighter",
    level: 5,
    subclassId: "champion",
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
    choices: {
      "fighter-skills": ["athletics", "perception"],
      "human-language": ["elvish"],
      "acolyte-languages": ["dwarvish", "celestial"],
      "fighter-fighting-style": ["defense"],
      "fighter-asi-4": ["str", "str"],
    },
  });
const equip = (s: CharacterState, uid: string, p = pack) => setEquipped(s, p, uid, true).next;
const geared = () => {
  let s = aldric();
  s = addItem(s, pack, "mail", "chain-mail");
  s = addItem(s, pack, "shield", "shield");
  s = addItem(s, pack, "sword", "longsword");
  return s;
};

describe("Cenário 13 — inventário e CA (2014)", () => {
  it("CA 12 sem nada; Cota de Malha 17 (16 + Defesa); com escudo 19", () => {
    const s0 = geared();
    expect(deriveSheet(s0, pack).armorClass.total).toBe(12);
    const s1 = equip(s0, "mail");
    const ac1 = deriveSheet(s1, pack).armorClass;
    expect([ac1.total, ac1.formula.pt, ac1.contributions.map((c) => [c.source.name.pt, c.value])]).toEqual([
      17,
      "Cota de Malha: 16",
      [
        ["Cota de Malha", 16],
        ["Defesa", 1],
      ],
    ]);
    const ac2 = deriveSheet(equip(s1, "shield"), pack).armorClass;
    expect([ac2.total, ac2.formula.pt]).toEqual([19, "Cota de Malha: 16 + escudo"]);
  });

  it("Cota de Malha: FOR 18 ≥ 13 mantém 9 m; desvantagem em Furtividade com o motivo", () => {
    const s = equip(geared(), "mail");
    const sheet = deriveSheet(s, pack);
    expect(sheet.speedFt.total).toBe(30);
    const r = rollCheck(
      checkContext(s, pack, sheet, { kind: "skill", id: "stealth" }),
      "normal",
      fixed(12, 5),
    );
    expect([r.mode, r.disadvantage.map((n) => n.pt)]).toEqual(["disadvantage", ["Cota de Malha"]]);
  });

  it("Espada Longa: +7, 1d8+4 cortante; com as duas mãos 1d10+4, que some com o escudo; crítico 19", () => {
    const s = equip(geared(), "sword");
    const lines = deriveSheet(s, pack).attacks.filter((a) => a.origin === "weapon");
    expect(
      lines.map((a) => [a.name.pt, a.toHit.total, damageExpression(a, false), a.damage?.type, a.critMin]),
    ).toEqual([
      ["Espada Longa", 7, "1d8+4", "cortante", 19],
      ["Espada Longa (duas mãos)", 7, "1d10+4", "cortante", 19],
    ]);
    const withShield = deriveSheet(equip(s, "shield"), pack).attacks.filter((a) => a.origin === "weapon");
    expect(withShield.map((a) => a.name.pt)).toEqual(["Espada Longa"]);
  });

  it("vestir outra armadura tira a primeira (avisando)", () => {
    let s = equip(geared(), "mail");
    s = addItem(s, pack, "leather", "leather-armor");
    const r = setEquipped(s, pack, "leather", true);
    expect(r.unequipped?.pt).toBe("Cota de Malha");
    expect(deriveSheet(r.next, pack).armorClass.formula.pt).toBe("Couro: 11 + DES");
  });

  it("Mago 2014 de Cota de Malha: sem proficiência = desvantagem em FOR/DES; FOR < 13 = −3 m", () => {
    let wiz = character({
      edition: "2014",
      classId: "wizard",
      level: 1,
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(8, 14, 13, 15, 12, 10) },
      choices: {},
    });
    wiz = equip(addItem(wiz, pack, "mail", "chain-mail"), "mail");
    const sheet = deriveSheet(wiz, pack);
    expect(sheet.speedFt.total).toBe(20); // 30 − 10
    expect(sheet.equipment.untrained?.name.pt).toBe("Cota de Malha");
    const dis = (t: Parameters<typeof checkContext>[3]) =>
      checkContext(wiz, pack, sheet, t).disadvantage.map((n) => n.name.pt);
    expect(dis({ kind: "save", ability: "dex" })).toEqual(["Cota de Malha sem proficiência"]);
    expect(dis({ kind: "skill", id: "athletics" })).toEqual(["Cota de Malha sem proficiência"]);
    expect(dis({ kind: "skill", id: "arcana" })).toEqual([]);
  });

  it("Anão de 2014 não perde deslocamento com armadura pesada sem a Força", () => {
    let dw = character({
      edition: "2014",
      classId: "cleric",
      level: 1,
      race: { raceId: "dwarf", subraceId: "hill-dwarf", size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(8, 10, 14, 10, 15, 13) },
      choices: {},
    });
    dw = equip(addItem(dw, pack, "plate", "plate-armor"), "plate");
    expect(deriveSheet(dw, pack).speedFt.total).toBe(25);
  });

  it("carga: 2014 FOR × 7,5 kg (Aldric: 135 kg); 2024 Médio FOR × 7 kg (FOR 8: 56 kg); moedas 100 = 1 kg", () => {
    const s = setCoins(geared(), { cp: 0, sp: 0, ep: 0, gp: 150, pp: 50 });
    const eq = deriveSheet(s, pack).equipment;
    expect([eq.capacityKg, eq.weightKg]).toEqual([135, 27.5 + 3 + 1.5 + 2]);
    const druid = character({
      edition: "2024",
      classId: "druid",
      level: 1,
      race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
      backgroundId: "sage",
      abilityScores: { method: "standard-array", base: scores(8, 13, 14, 12, 15, 10) },
      backgroundAbilityBonuses: { wis: 2, con: 1 },
      choices: {},
    });
    expect(deriveSheet(druid, SRD["2024"]).equipment.capacityKg).toBe(56);
  });

  it("sintonia: no máximo 3; item comum não aceita sintonia", () => {
    let s = aldric();
    for (const i of [1, 2, 3, 4]) {
      s = addCustomItem(s, `ring-${i}`, {
        name: `Anel ${i}`,
        weightKg: 0,
        requiresAttunement: true,
        note: "",
      });
    }
    for (const i of [1, 2, 3]) s = setAttuned(s, `ring-${i}`, true);
    expect(() => setAttuned(s, "ring-4", true)).toThrow(/no máximo 3/);
    s = addItem(s, pack, "sword", "longsword");
    expect(() => setAttuned(s, "sword", true)).toThrow(InventoryError);
  });

  it("Monge: Defesa sem Armadura e Movimento sem Armadura somem com armadura ou escudo", () => {
    let monk = character({
      edition: "2014",
      classId: "monk",
      level: 2,
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "manual", base: scores(10, 16, 12, 10, 14, 10) },
      choices: {},
    });
    const before = deriveSheet(monk, pack);
    expect([before.armorClass.total, before.speedFt.total]).toEqual([3 + 2 + 10 + 0, 40]); // DES 17→+3, SAB 15→+2
    monk = equip(addItem(monk, pack, "shield", "shield"), "shield");
    const after = deriveSheet(monk, pack);
    expect([after.armorClass.formula.pt, after.speedFt.total]).toEqual([
      "Sem armadura: 10 + DES + escudo",
      30,
    ]);
  });
});

describe("Pacotes de equipamento (B-22)", () => {
  it("abrir o Pacote de Explorador (2014) adiciona o conteúdo; a tocha que já existia só soma", () => {
    let uid = 0;
    const next = () => `u${++uid}`;
    const start = addItem(aldric(), pack, "t0", "torch", 2);
    const { state, added } = addPack(start, pack, "explorers-pack", next);
    expect(added).toBe(8);
    const qty = (id: string) => state.inventory.filter((e) => e.itemId === id).map((e) => e.quantity);
    expect(qty("torch")).toEqual([12]);
    expect(qty("rations-1-day")).toEqual([10]);
    expect(qty("rope-hempen-50-feet")).toEqual([1]);
    expect(state.inventory.some((e) => e.itemId === "explorers-pack")).toBe(false);
    // Peso conferido pelo motor: 2,5+3,5+0,5+0,5+5+10+2,5+5 = 29,5 kg, mais as 2 tochas de antes (1 kg).
    expect(deriveSheet(state, pack).equipment.weightKg).toBeCloseTo(30.5, 5);
  });

  it("itens que não são vendidos à parte (Pacote de Sacerdote 2014) entram como personalizados sem peso", () => {
    let uid = 0;
    const { state } = addPack(aldric(), pack, "priests-pack", () => `p${++uid}`);
    const custom = state.inventory
      .filter((e) => e.custom)
      .map((e) => [e.custom!.name, e.quantity, e.custom!.weightKg]);
    expect(custom).toEqual([
      ["Caixa de esmolas", 1, 0],
      ["Bloco de incenso", 2, 0],
      ["Incensário", 1, 0],
      ["Vestes", 1, 0],
    ]);
    expect(() => addPack(aldric(), pack, "torch", () => "x")).toThrow(InventoryError);
  });

  it("2024: o Kit de Aventureiro (Explorer's Pack) traz 2 potes de óleo", () => {
    const p24 = SRD["2024"];
    const s = character({
      edition: "2024",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "soldier",
      abilityScores: { method: "standard-array", base: scores(15, 14, 13, 8, 10, 12) },
      backgroundAbilityBonuses: { str: 2, con: 1 },
      choices: {},
    });
    let uid = 0;
    const { state } = addPack(s, p24, "explorers-pack", () => `k${++uid}`);
    expect(state.inventory.find((e) => e.itemId === "oil")?.quantity).toBe(2);
  });
});
