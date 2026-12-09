import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  deriveSheet,
  rollDamage,
  setEquipped,
  setOptionalFeats,
  withPowerAttack,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Guerreiro completo (04/12/2026). Regras conferidas nos Livros do Jogador em português:
 * - Combate com Armas Grandes 2014: "rolar novamente o dado" de 1 ou 2, uma vez, com arma corpo a corpo
 *   empunhada com as duas mãos (Duas Mãos ou Versátil); 2024: o 1 ou 2 conta como 3.
 * - Combate com Duas Armas: soma o modificador ao dano do ataque da mão inábil (sem o estilo, só se negativo).
 * - Ataque Extra: 2 ataques; Guerreiro 11º: 3; 20º: 4. Não acumula entre classes.
 * - Mestre de Armas Grandes 2014: −5 no ataque, +10 no dano com arma Pesada proficiente.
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

const fighter = (
  edition: "2014" | "2024",
  level: number,
  choices: Record<string, string[]>,
): CharacterState =>
  character({
    edition,
    classId: "fighter",
    level,
    subclassId: level >= 3 ? "champion" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(16, 14, 14, 8, 12, 10) },
    choices,
  });

function armed(s: CharacterState, ids: string[], pack = s.edition === "2014" ? p14 : p24) {
  let out = s;
  ids.forEach((id, i) => {
    out = addItem(out, pack, `w${i}`, id);
    out = setEquipped(out, pack, `w${i}`, true).next;
  });
  return out;
}
const sheetOf = (s: CharacterState) => deriveSheet(s, s.edition === "2014" ? p14 : p24);

describe("Guerreiro: estilos, Ataque Extra e Mestre de Armas Grandes", () => {
  it("Combate com Armas Grandes 2014: 1 e 2 rolam de novo uma vez (o novo vale, mesmo se for 1)", () => {
    const s = armed(fighter("2014", 1, { "fighter-fighting-style": ["great-weapon-fighting"] }), [
      "greatsword",
    ]);
    const atk = sheetOf(s).attacks.find((a) => a.name.pt === "Espada Grande")!;
    expect(atk.damage!.lowDice?.mode).toBe("reroll");
    // 2d6: 1 e 6; o 1 rola de novo e sai 1 (fica 1); +3 de Força.
    expect(rollDamage(atk, false, fixed(1, 6, 1))!.total).toBe(1 + 6 + 3);
    // 2 e 5: o 2 rola de novo e sai 4.
    expect(rollDamage(atk, false, fixed(2, 5, 4))!.total).toBe(4 + 5 + 3);
    // Crítico: 4 dados, cada 1 ou 2 rola de novo.
    expect(rollDamage(atk, true, fixed(1, 2, 6, 6, 5, 5))!.total).toBe(5 + 5 + 6 + 6 + 3);
  });

  it("Combate com Armas Grandes 2024: 1 e 2 contam como 3, só a duas mãos", () => {
    const s = armed(fighter("2024", 1, { "fighter-fighting-style": ["great-weapon-fighting"] }), [
      "longsword",
    ]);
    const lines = sheetOf(s).attacks.filter((a) => a.name.pt.startsWith("Espada Longa"));
    const oneHand = lines.find((a) => !a.name.pt.includes("duas mãos"))!;
    const twoHands = lines.find((a) => a.name.pt.includes("duas mãos"))!;
    expect(oneHand.damage!.lowDice).toBeUndefined();
    expect(twoHands.damage!.lowDice?.mode).toBe("min3");
    expect(rollDamage(twoHands, false, fixed(2))!.total).toBe(3 + 3); // 1d10 → 2 vira 3; +3 de Força
  });

  it("Duas armas leves: ataque da mão inábil como ação bônus; o modificador só com Combate com Duas Armas", () => {
    const plain = sheetOf(
      armed(fighter("2014", 1, { "fighter-fighting-style": ["defense"] }), ["shortsword", "dagger"]),
    );
    const off = plain.attacks.filter((a) => a.bonusAction);
    expect(off.map((a) => a.name.pt)).toEqual(["Espada Curta (mão inábil)", "Adaga (mão inábil)"]);
    expect(off[0]!.damage!.modifier.total).toBe(0); // Força +3 não entra
    const twf = sheetOf(
      armed(fighter("2014", 1, { "fighter-fighting-style": ["two-weapon-fighting"] }), [
        "shortsword",
        "dagger",
      ]),
    );
    expect(twf.attacks.find((a) => a.bonusAction)!.damage!.modifier.total).toBe(3);
    // Uma arma leve e uma pesada: sem ataque de mão inábil.
    expect(
      sheetOf(armed(fighter("2014", 1, {}), ["shortsword", "longsword"])).attacks.some((a) => a.bonusAction),
    ).toBe(false);
  });

  it("Ataque Extra: 2 no 5º, 3 no 11º e 4 no 20º; antes do 5º, 1", () => {
    expect(sheetOf(fighter("2014", 4, {})).attacksPerAction.count).toBe(1);
    expect(sheetOf(fighter("2014", 5, {})).attacksPerAction.count).toBe(2);
    expect(sheetOf(fighter("2014", 11, {})).attacksPerAction.count).toBe(3);
    expect(sheetOf(fighter("2014", 20, {})).attacksPerAction.count).toBe(4);
    expect(sheetOf(fighter("2024", 11, {})).attacksPerAction).toMatchObject({
      count: 3,
      source: { name: { pt: "Dois Ataques Extras" } },
    });
  });

  it("Mestre de Armas Grandes 2014: −5/+10 só em arma Pesada corpo a corpo", () => {
    const base = setOptionalFeats(fighter("2014", 4, { "fighter-asi-4": ["str", "str"] }), p14, true).next;
    const s = armed({ ...base, choices: { ...base.choices, "fighter-feat-4": ["great-weapon-master"] } }, [
      "greatsword",
    ]);
    const sheet = sheetOf(s);
    expect(sheet.feats.map((f) => f.id)).toContain("great-weapon-master");
    const gs = sheet.attacks.find((a) => a.name.pt === "Espada Grande")!;
    expect(gs.power).toMatchObject({ toHit: -5, damage: 10 });
    const on = withPowerAttack(gs);
    expect(on.toHit.total).toBe(gs.toHit.total - 5);
    expect(on.damage!.modifier.total).toBe(gs.damage!.modifier.total + 10);
    expect(sheet.attacks.find((a) => a.origin === "unarmed")!.power).toBeUndefined();
  });

  it("2024: Mente Tática e Ataques Estudados ficam em “Você aplica na mesa”, não em pendentes", () => {
    const sheet = sheetOf(fighter("2024", 13, {}));
    const manual = sheet.manual.map((m) => m.name.pt);
    expect(manual).toEqual(
      expect.arrayContaining(["Mente Tática", "Ajuste Tático", "Mestre Tático", "Ataques Estudados"]),
    );
    const pending = sheet.pending.map((p) => p.source.name.pt);
    for (const n of [
      "Mente Tática",
      "Ataque Extra",
      "Dois Ataques Extras",
      "Recuperar Fôlego",
      "Estilo de Luta",
    ])
      expect(pending).not.toContain(n);
  });
});
