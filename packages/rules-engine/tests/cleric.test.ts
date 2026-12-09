import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  castSpell,
  damageExpression,
  deriveSheet,
  setEquipped,
  withFeatureExtra,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Clérigo completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - Canalizar Divindade 2014: Expulsar Mortos-Vivos (ação, CD de magia); Destruir Mortos-Vivos pelo ND
 *   da tabela (1/2, 1, 2, 3, 4 nos níveis 5, 8, 11, 14, 17). Intervenção Divina: d100 ≤ nível; 20º sem rolar.
 * - Canalizar Divindade 2024: Centelha Divina (1d8 + Sabedoria; 2d8 no 7º, 3d8 no 13º, 4d8 no 18º),
 *   Expulsar Mortos-Vivos, Fulminar Mortos-Vivos (d8s = Sabedoria, mín. 1). Golpes Abençoados (7º).
 * - Domínio da Vida: Discípulo da Vida (+2 + círculo), Preservar a Vida (5 × nível), Curandeiro
 *   Abençoado (2 + círculo em você), Golpe Divino 2014 (1d8 radiante; 2d8 no 14º), Cura Suprema (máximo).
 */
const p14 = SRD["2014"];
const p24 = SRD["2024"];
const pack = (s: CharacterState) => (s.edition === "2014" ? p14 : p24);
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));

const cleric = (edition: "2014" | "2024", level: number, choices: Record<string, string[]> = {}) =>
  character({
    edition,
    classId: "cleric",
    level,
    subclassId: edition === "2014" || level >= 3 ? "life-domain" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(14, 10, 14, 10, 17, 8) },
    choices,
  });
const action = (s: CharacterState, id: string) => sheetOf(s).classActions.find((a) => a.id === id)!;

describe("Canalizar Divindade e Intervenção Divina", () => {
  it("2014: Expulsar Mortos-Vivos com a CD de magia; Destruir pelo ND do nível; Preservar a Vida 5 × nível", () => {
    const s = cleric("2014", 2);
    const turn = action(s, "turn-undead");
    expect(turn.dc).toBe(sheetOf(s).spellcasting.classes[0]!.saveDc.total);
    expect(turn.summary).not.toMatch(/destruído/);
    expect(action(cleric("2014", 5), "turn-undead").summary).toMatch(/ND 1\/2 ou menor/);
    expect(action(cleric("2014", 17), "turn-undead").summary).toMatch(/ND 4 ou menor/);
    expect(action(s, "preserve-life").pool).toBe(10);
  });

  it("Intervenção Divina 2014: d100 até o nível de Clérigo; no 20º não rola", () => {
    const di = action(cleric("2014", 10), "divine-intervention");
    expect([di.expr, di.successAtMost, di.slot]).toEqual(["1d100", 10, "action"]);
    expect(sheetOf(cleric("2014", 10)).resources.find((r) => r.id === "divine-intervention")!.max).toBe(1);
    expect(action(cleric("2014", 20), "divine-intervention").roll).toBe(false);
  });

  it("2024: Centelha Divina sobe de dado; Fulminar Mortos-Vivos rola d8 = Sabedoria", () => {
    expect(action(cleric("2024", 2), "divine-spark").expr).toBe("1d8+3");
    expect(action(cleric("2024", 7), "divine-spark").expr).toBe("2d8+3");
    expect(action(cleric("2024", 18), "divine-spark").expr).toBe("4d8+3");
    expect(action(cleric("2024", 2), "turn-undead").roll).toBe(false);
    expect(action(cleric("2024", 5), "turn-undead").expr).toBe("3d8");
  });
});

describe("Domínio da Vida: cura", () => {
  const cast = (s: CharacterState, slotLevel = 1) =>
    castSpell(s, pack(s), { classId: "cleric", spellId: "cure-wounds", slotLevel }).report;

  it("Discípulo da Vida: +2 + círculo na magia de cura com espaço", () => {
    const r = cast(cleric("2014", 1));
    expect(r.effect.heal!.modifier).toBe(4 + 3); // Humano 2014: SAB 18 (+4); Discípulo +2 +1
    expect(r.effect.heal!.notes!.join()).toMatch(/Discípulo da Vida: \+3/);
    expect(cast(cleric("2014", 3), 2).effect.heal!.modifier).toBe(4 + 4);
    expect(r.selfHeal).toBeNull();
  });

  it("Curandeiro Abençoado (6º) e Cura Suprema (17º)", () => {
    expect(cast(cleric("2024", 6), 2).selfHeal!.amount).toBe(4);
    const supreme = cast(cleric("2014", 17));
    // Curar Ferimentos 2014: 1d8 + SAB; máximo 8 + 4 + Discípulo 3 = 15
    expect(supreme.effect.heal!.expression).toBe("15");
  });

  it("Golpe Divino 2014 (8º): +1d8 radiante opcional nos ataques com arma (2d8 no 14º)", () => {
    let s = addItem(cleric("2014", 8), p14, "mace", "mace");
    s = setEquipped(s, p14, "mace", true).next;
    const mace = sheetOf(s).attacks.find((a) => a.name.pt === "Maça")!;
    expect(mace.extras![0]!.dice).toBe("1d8");
    expect(damageExpression(withFeatureExtra(mace, "divine-strike"), false)).toBe("1d6+1d8+2");
    expect(sheetOf(cleric("2014", 14)).attacks[0]!.extras![0]!.dice).toBe("2d8");
  });
});

describe("Escolhas de 2024", () => {
  it("Golpes Abençoados: Golpe Divino (1d8, 2d8 no 14º) ou Conjuração Poderosa (Sabedoria no truque)", () => {
    const strike = cleric("2024", 7, { "cleric-blessed-strikes": ["divine-strike"] });
    expect(sheetOf(strike).attacks.find((a) => a.id === "unarmed-strike")!.extras).toBeUndefined();
    let armed = addItem(strike, p24, "mace", "mace");
    armed = setEquipped(armed, p24, "mace", true).next;
    expect(sheetOf(armed).attacks.find((a) => a.name.pt === "Maça")!.extras![0]!.dice).toBe("1d8");
    const s14 = addItem(
      cleric("2024", 14, { "cleric-blessed-strikes": ["divine-strike"] }),
      p24,
      "m",
      "mace",
    );
    expect(sheetOf(setEquipped(s14, p24, "m", true).next).attacks[0]!.extras![0]!.dice).toBe("2d8");
    const potent = cleric("2024", 7, { "cleric-blessed-strikes": ["potent-spellcasting"] });
    const knows = {
      ...potent,
      spells: [{ spellId: "sacred-flame", classId: "cleric", prepared: true, favorite: false, note: "" }],
    };
    const flame = castSpell(knows, p24, { classId: "cleric", spellId: "sacred-flame" }).report;
    expect(flame.effect.damage!.modifier).toBe(3);
    expect(flame.effect.damage!.notes!.join()).toMatch(/Conjuração Poderosa/);
  });

  it("Ordem Divina: Taumaturgo dá um truque a mais; Xamã do Druida também", () => {
    const base = sheetOf(cleric("2024", 1, { "cleric-divine-order": ["protector"] })).spellcasting
      .classes[0]!;
    const thaum = sheetOf(cleric("2024", 1, { "cleric-divine-order": ["thaumaturge"] })).spellcasting
      .classes[0]!;
    expect(thaum.cantrips.max).toBe(base.cantrips.max + 1);
    const druid = (order: string) =>
      deriveSheet(
        character({
          edition: "2024",
          classId: "druid",
          level: 1,
          race: { raceId: "human", subraceId: null, size: "medium" },
          backgroundId: "soldier",
          abilityScores: { method: "manual", base: scores(10, 12, 14, 10, 17, 8) },
          choices: { "druid-primal-order": [order] },
        }),
        p24,
      ).spellcasting;
    expect(druid("magician").classes[0]!.cantrips.max).toBe(druid("warden").classes[0]!.cantrips.max + 1);
    expect(druid("warden").alwaysPrepared.map((a) => a.spellId)).toContain("speak-with-animals");
  });

  it("nada do Clérigo fica pendente", () => {
    expect(sheetOf(cleric("2014", 20)).pending).toHaveLength(0);
    expect(
      sheetOf(cleric("2024", 20)).pending.filter((p) => /^(cleric|life-domain)\//.test(p.source.id)),
    ).toHaveLength(0);
  });
});
