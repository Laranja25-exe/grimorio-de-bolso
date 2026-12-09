import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addCondition,
  applyDamage,
  arcaneRecovery,
  castSpell,
  checkContext,
  deriveSheet,
  forgetSpell,
  learnSpell,
  planLongRest,
  planShortRest,
  resolveConcentrationSave,
  setEquipped,
  addItem,
  setPrepared,
  spellEffect,
  SpellError,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* Cenário 14 da v0.4 (aprovado em 15/11/2026): documentation/tests/cenarios-v0.4.md */
const p24 = SRD["2024"];
const p14 = SRD["2014"];

/** Druida Elfo 5 (2024) do cenário 5: SAB 18, CON 16. */
const druid24 = (): CharacterState =>
  character({
    edition: "2024",
    classId: "druid",
    level: 5,
    subclassId: "circle-of-the-land",
    hitPointRolls: [null, null, null, null],
    race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
    backgroundId: "sage",
    abilityScores: { method: "standard-array", base: scores(8, 13, 14, 12, 15, 10) },
    backgroundAbilityBonuses: { wis: 2, con: 1 },
    choices: {
      "elf-keen-senses": ["perception"],
      "druid-skills": ["insight", "nature"],
      "creation-languages": ["elvish", "halfling"],
      "druid-primal-order": ["warden"],
      "druid-feat-4": ["ability-score-improvement"],
      "druid-feat-4-ability": ["wis", "con"],
    },
  });

/** Druida 5 (2014), Humano, SAB 18. */
const druid14 = (): CharacterState =>
  character({
    edition: "2014",
    classId: "druid",
    level: 5,
    subclassId: "land",
    hitPointRolls: [null, null, null, null],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "standard-array", base: scores(13, 12, 14, 10, 15, 8) },
    choices: { "druid-asi-4": ["wis", "wis"] },
  });

/** AURA: Bruxa 2 (2014). */
const aura = (): CharacterState =>
  character({
    edition: "2014",
    classId: "warlock",
    level: 2,
    subclassId: "fiend",
    hitPointRolls: [null],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "standard-array", base: scores(8, 14, 13, 10, 12, 15) },
    choices: {},
  });

const withSpells = (s: CharacterState, pack = p24, ...ids: string[]) =>
  ids.reduce((acc, id) => learnSpell(acc, pack, s.classes[0]!.classId, id), s);

describe("Cenário 14 — valores de magia (Druida 5, 2024)", () => {
  const sc = deriveSheet(druid24(), p24).spellcasting;
  const druid = sc.classes[0]!;

  it("CD 15 (8 + 3 + 4) e ataque +7, com origem", () => {
    expect(druid.saveDc.total).toBe(15);
    expect(druid.saveDc.contributions.map((c) => [c.source.name.pt, c.value])).toEqual([
      ["Base", 8],
      ["Bônus de proficiência", 3],
      ["Sabedoria", 4],
    ]);
    expect(druid.attack.total).toBe(7);
  });

  it("espaços 4/3/2, 9 preparadas, 3 truques, até o 3º círculo", () => {
    expect(sc.slots.map((r) => [r.level, r.max])).toEqual([
      [1, 4],
      [2, 3],
      [3, 2],
    ]);
    expect([druid.spells.max, druid.cantrips.max, druid.maxSpellLevel, druid.mode]).toEqual([
      9,
      3,
      3,
      "table",
    ]);
    expect(sc.pact).toBeNull();
  });

  it("2014: preparadas = SAB + nível de Druida (4 + 5 = 9), mesma CD 15", () => {
    const d = deriveSheet(druid14(), p14).spellcasting.classes[0]!;
    expect([d.spells.max, d.mode, d.saveDc.total, d.attack.total]).toEqual([9, "mod+level", 15, 7]);
    expect(d.spells.maxContributions.map((c) => c.value)).toEqual([4, 5]);
  });
});

describe("Cenário 14 — lista de magias", () => {
  it("só magias da lista da classe e até o círculo que já conjura", () => {
    const s = druid24();
    expect(() => learnSpell(s, p24, "druid", "fireball")).toThrow(SpellError);
    expect(() => learnSpell(s, p24, "druid", "wall-of-stone")).toThrow(/5º círculo/);
    expect(() => learnSpell(s, p24, "fighter", "moonbeam")).toThrow(/não conjura/);
  });

  it("limite de 9 preparadas; despreparar libera vaga", () => {
    let s = withSpells(
      druid24(),
      p24,
      "moonbeam",
      "cure-wounds",
      "healing-word",
      "entangle",
      "faerie-fire",
      "thunderwave",
      "barkskin",
      "call-lightning",
      "longstrider", // Falar com Animais é sempre preparada pelo Idioma Druídico (2024)
    );
    expect(deriveSheet(s, p24).spellcasting.classes[0]!.spells.chosen).toBe(9);
    expect(() => learnSpell(s, p24, "druid", "fog-cloud")).toThrow(
      /Limite de magias preparadas de Druida: 9/,
    );
    s = learnSpell(s, p24, "druid", "fog-cloud", false); // fica na lista, sem preparar
    expect(() => setPrepared(s, p24, "druid", "fog-cloud", true)).toThrow(SpellError);
    s = setPrepared(s, p24, "druid", "entangle", false);
    s = setPrepared(s, p24, "druid", "fog-cloud", true);
    expect(deriveSheet(s, p24).spellcasting.classes[0]!.spells.chosen).toBe(9);
  });

  it("truques: limite próprio, sem contar nas preparadas", () => {
    const s = withSpells(druid24(), p24, "guidance", "produce-flame", "shillelagh");
    const d = deriveSheet(s, p24).spellcasting.classes[0]!;
    expect([d.cantrips.chosen, d.spells.chosen]).toEqual([3, 0]);
    expect(() => learnSpell(s, p24, "druid", "resistance")).toThrow(/Limite de truques/);
  });
});

describe("Cenário 14 — Concentração", () => {
  const ready = () => withSpells(druid24(), p24, "moonbeam", "faerie-fire", "cure-wounds");

  it("Raio Lunar gasta um espaço de 2º círculo (3 → 2) e fica em Concentração", () => {
    const { next, report } = castSpell(ready(), p24, { classId: "druid", spellId: "moonbeam" });
    const sc = deriveSheet(next, p24).spellcasting;
    expect(sc.slots.find((r) => r.level === 2)).toMatchObject({ max: 3, available: 2 });
    expect(sc.concentration?.name.pt).toBe("Raio Lunar");
    expect(report.effect.damage).toMatchObject({ dice: "2d10", type: "radiant", typeName: "Radiante" });
    expect(report.saveDc).toBe(15);
  });

  it("22 de dano: CD 11; resistência de CON +3; tira 7 (total 10) e perde a Concentração", () => {
    const cast = castSpell(ready(), p24, { classId: "druid", spellId: "moonbeam" }).next;
    const { next, report } = applyDamage(cast, p24, 22);
    expect(report.concentrationDc).toBe(11);
    const sheet = deriveSheet(next, p24);
    const ctx = checkContext(next, p24, sheet, { kind: "save", ability: "con" });
    expect(ctx.modifier).toBe(3);
    const failed = resolveConcentrationSave(next, 11, 7 + ctx.modifier);
    expect(failed.kept).toBe(false);
    expect(deriveSheet(failed.next, p24).spellcasting.concentration).toBeNull();
    expect(resolveConcentrationSave(next, 11, 11).kept).toBe(true);
  });

  it("segunda magia de Concentração encerra a primeira e avisa qual foi", () => {
    const first = castSpell(ready(), p24, { classId: "druid", spellId: "moonbeam" }).next;
    const { next, report } = castSpell(first, p24, { classId: "druid", spellId: "faerie-fire" });
    expect(report.endedConcentration?.pt).toBe("Raio Lunar");
    expect(deriveSheet(next, p24).spellcasting.concentration?.name.pt).toBe("Fogo das Fadas");
  });

  it("Incapacitado ou cair a 0 PV encerra a Concentração; sem espaço não conjura", () => {
    const cast = castSpell(ready(), p24, { classId: "druid", spellId: "moonbeam" }).next;
    expect(addCondition(cast, "stunned").concentration).toBeNull();
    expect(addCondition(cast, "poisoned").concentration).not.toBeNull();
    const down = applyDamage(cast, p24, deriveSheet(cast, p24).hitPointsMax.total);
    expect([down.report.concentrationEnded, down.next.concentration]).toEqual([true, null]);
    expect(() =>
      castSpell(addCondition(ready(), "stunned"), p24, { classId: "druid", spellId: "moonbeam" }),
    ).toThrow(/Atordoado: não pode conjurar/);
    let s = ready();
    for (let i = 0; i < 2; i++)
      s = castSpell(s, p24, { classId: "druid", spellId: "moonbeam", slotLevel: 3 }).next;
    expect(() => castSpell(s, p24, { classId: "druid", spellId: "moonbeam", slotLevel: 3 })).toThrow(
      /Não há espaço de 3º círculo/,
    );
  });

  it("descanso longo devolve os espaços", () => {
    const cast = castSpell(ready(), p24, { classId: "druid", spellId: "moonbeam" }).next;
    const plan = planLongRest(cast, p24);
    expect(plan.spellSlots.map((r) => [r.name.pt, r.before, r.after])).toEqual([
      ["Espaços de 2º círculo", 2, 3],
    ]);
    expect(deriveSheet(plan.next, p24).spellcasting.slots.every((r) => r.spent === 0)).toBe(true);
  });
});

describe("Cenário 14 — nível superior: Curar Ferimentos no 2º círculo", () => {
  it("2024: 4d8 + 4; 2014: 2d8 + 4", () => {
    const s24 = withSpells(druid24(), p24, "cure-wounds");
    const r24 = castSpell(s24, p24, { classId: "druid", spellId: "cure-wounds", slotLevel: 2 }).report;
    expect(r24.effect.heal).toMatchObject({ dice: "4d8", modifier: 4 });
    const s14 = withSpells(druid14(), p14, "cure-wounds");
    const r14 = castSpell(s14, p14, { classId: "druid", spellId: "cure-wounds", slotLevel: 2 }).report;
    expect(r14.effect.heal).toMatchObject({ dice: "2d8", modifier: 4 });
  });

  it("B-20: Coluna de Chamas tem dois tipos; o aumento de 2014 vai no fogo, o de 2024 nos dois", () => {
    const fs14 = p14.spells.find((x) => x.id === "flame-strike")!;
    const e14 = spellEffect(fs14, 6, 9, 4, "2014");
    expect([e14.damage?.dice, e14.extraDamage]).toEqual([
      "5d6",
      [{ dice: "4d6", type: "radiant", typeName: "radiante" }],
    ]);
    const fs24 = p24.spells.find((x) => x.id === "flame-strike")!;
    const e24 = spellEffect(fs24, 6, 11, 4, "2024");
    expect([e24.damage?.dice, e24.extraDamage.map((x) => [x.dice, x.typeName])]).toEqual([
      "6d6",
      [["6d6", "Radiante"]],
    ]);
    const ice24 = spellEffect(
      p24.spells.find((x) => x.id === "ice-storm")!,
      5,
      9,
      4,
      "2024",
    );
    expect([ice24.damage?.dice, ice24.extraDamage[0]?.dice]).toEqual(["3d10", "4d6"]);
  });

  it("truques crescem com o nível do personagem; Bola de Fogo no 5º círculo = 10d6", () => {
    const fireBolt = p14.spells.find((x) => x.id === "fire-bolt")!;
    expect(spellEffect(fireBolt, 0, 4, 3, "2014").damage?.dice).toBe("1d10");
    expect(spellEffect(fireBolt, 0, 5, 3, "2014").damage?.dice).toBe("2d10");
    expect(spellEffect(fireBolt, 0, 17, 3, "2014").damage?.dice).toBe("4d10");
    const fireball = p24.spells.find((x) => x.id === "fireball")!;
    expect(spellEffect(fireball, 5, 9, 4, "2024").damage).toMatchObject({ dice: "10d6", typeName: "Ígneo" });
  });
});

describe("Cenário 14 — Magia de Pacto (AURA, Bruxa 2, 2014)", () => {
  const s = () => learnSpell(aura(), p14, "warlock", "hellish-rebuke");

  it("2 espaços de 1º nível, separados da Conjuração", () => {
    const sc = deriveSheet(aura(), p14).spellcasting;
    expect(sc.pact).toMatchObject({ level: 1, max: 2, available: 2 });
    expect(sc.slots).toEqual([]);
    expect(sc.classes[0]).toMatchObject({ mode: "known", cantrips: { max: 2 } });
    expect(sc.classes[0]!.spells.max).toBe(3);
  });

  it("gasta o espaço de pacto e o descanso curto devolve", () => {
    const { next, report } = castSpell(s(), p14, { classId: "warlock", spellId: "hellish-rebuke" });
    expect([report.slot, report.slotLevel]).toEqual(["pact", 1]);
    expect(deriveSheet(next, p14).spellcasting.pact?.available).toBe(1);
    const plan = planShortRest(next, p14, []);
    expect(plan.spellSlots.map((r) => [r.name.pt, r.before, r.after])).toEqual([
      ["Espaços de pacto (1º círculo)", 1, 2],
    ]);
    expect(deriveSheet(plan.next, p14).spellcasting.pact?.available).toBe(2);
  });

  it("o descanso curto NÃO devolve espaços da Conjuração (Druida)", () => {
    const cast = castSpell(withSpells(druid24(), p24, "moonbeam"), p24, {
      classId: "druid",
      spellId: "moonbeam",
    }).next;
    const plan = planShortRest(cast, p24, []);
    expect(plan.spellSlots).toEqual([]);
    expect(plan.next.spellSlotsSpent).toEqual({ "2": 1 });
  });
});

describe("M19 — Ritual, armadura e Recuperação Arcana", () => {
  it("Ritual não gasta espaço; 2014 só para classes com Conjuração de Ritual", () => {
    const s = withSpells(druid14(), p14, "speak-with-animals");
    const { next, report } = castSpell(s, p14, {
      classId: "druid",
      spellId: "speak-with-animals",
      ritual: true,
    });
    expect([report.ritual, report.slot]).toEqual([true, null]);
    expect(next.spellSlotsSpent).toEqual({});
    expect(() => castSpell(s, p14, { classId: "druid", spellId: "cure-wounds", ritual: true })).toThrow(
      SpellError,
    );
  });

  it("armadura sem treinamento impede conjurar (Druida com Cota de Malha)", () => {
    let s = withSpells(druid24(), p24, "cure-wounds");
    s = addItem(s, p24, "mail", "chain-mail");
    s = setEquipped(s, p24, "mail", true).next;
    expect(deriveSheet(s, p24).spellcasting.blockedBy?.name.pt).toBe("Cota de Malha");
    expect(() => castSpell(s, p24, { classId: "druid", spellId: "cure-wounds" })).toThrow(/sem treinamento/);
  });

  it("Recuperação Arcana: soma até metade do nível de Mago, uma vez por descanso longo", () => {
    let s = character({
      edition: "2014",
      classId: "wizard",
      level: 5,
      subclassId: "evocation",
      hitPointRolls: [null, null, null, null],
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "standard-array", base: scores(8, 14, 13, 15, 12, 10) },
      choices: {},
    });
    s = learnSpell(s, p14, "wizard", "magic-missile");
    s = learnSpell(s, p14, "wizard", "fireball");
    s = castSpell(s, p14, { classId: "wizard", spellId: "fireball" }).next;
    s = castSpell(s, p14, { classId: "wizard", spellId: "magic-missile" }).next;
    expect(() => arcaneRecovery(s, p14, [3, 1])).toThrow(/não pode passar de 3/);
    const back = arcaneRecovery(s, p14, [3]);
    expect(deriveSheet(back, p14).spellcasting.slots.find((r) => r.level === 3)?.available).toBe(2);
    expect(() => arcaneRecovery(back, p14, [1])).toThrow(/já foi usada/);
    expect(forgetSpell(back, "wizard", "fireball").spells.map((x) => x.spellId)).toEqual(["magic-missile"]);
  });

  it("ataque de magia usa vantagem/desvantagem das condições (Envenenado)", () => {
    const s = addCondition(druid24(), "poisoned");
    const ctx = checkContext(s, p24, deriveSheet(s, p24), { kind: "spell-attack", classId: "druid" });
    expect([ctx.modifier, ctx.disadvantage.map((d) => d.name.pt)]).toEqual([7, ["Envenenado"]]);
  });
});
