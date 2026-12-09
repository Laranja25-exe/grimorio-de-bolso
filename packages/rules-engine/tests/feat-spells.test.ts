import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  castSpell,
  deriveSheet,
  learnSpell,
  planLongRest,
  setFeatSpells,
  setOptionalFeats,
  SpellError,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * B-21 — Iniciado em Magia. Regras: SRD 5.2 / LdJ 2024 (dois truques e uma magia de 1º círculo da
 * lista escolhida; Int, Sab ou Car; a magia sempre preparada, uma vez sem espaço por descanso longo e
 * também com os espaços que tiver) e LdJ 2014 (atributo da classe escolhida; a magia sai uma vez sem
 * espaço, no nível mais baixo, por descanso longo).
 */
const p24 = SRD["2024"];
const p14 = SRD["2014"];

/** Druida Elfo 5 (2024), antecedente Sábio → Iniciado em Magia (Mago). INT 12 (+1), proficiência +3. */
const lia = (): CharacterState =>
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
      "druid-land-terrain": ["temperate"],
    },
  });

const KEY = "magic-initiate";
const errors = (s: CharacterState, pack = p24) =>
  deriveSheet(s, pack).issues.filter((i) => i.severity === "error");
const ready = () => {
  let s = setFeatSpells(lia(), p24, KEY, { ability: "int" });
  s = learnSpell(s, p24, KEY, "fire-bolt");
  s = learnSpell(s, p24, KEY, "light");
  return learnSpell(s, p24, KEY, "magic-missile");
};

describe("Iniciado em Magia 2024 (B-21)", () => {
  it("ficha antiga: o talento pede o atributo com um aviso, sem erro, e ainda não conjura", () => {
    const sheet = deriveSheet(lia(), p24);
    const setup = sheet.spellcasting.featSetup;
    expect(setup).toHaveLength(1);
    expect(setup[0]).toMatchObject({
      key: KEY,
      listFixed: true,
      list: "wizard",
      abilities: ["int", "wis", "cha"],
      ability: null,
      ready: false,
    });
    expect(sheet.issues.find((i) => i.code === "feat-spells-missing")?.severity).toBe("warning");
    expect(errors(lia())).toEqual([]);
    expect(sheet.spellcasting.classes.map((c) => c.classId)).toEqual(["druid"]);
  });

  it("com o atributo: CD e ataque próprios, 2 truques e 1 magia; os espaços do Druida não mudam", () => {
    const before = deriveSheet(lia(), p24).spellcasting;
    const s = setFeatSpells(lia(), p24, KEY, { ability: "int" });
    const sc = deriveSheet(s, p24).spellcasting;
    const mi = sc.classes.find((c) => c.classId === KEY)!;
    expect(mi.name.pt).toBe("Iniciado em Magia (Mago)");
    expect(mi.ability).toBe("int");
    expect(mi.saveDc.total).toBe(12); // 8 + 3 + 1
    expect(mi.attack.total).toBe(4);
    expect(mi.cantrips.max).toBe(2);
    expect(mi.spells.max).toBe(1);
    expect(mi.maxSpellLevel).toBe(1);
    expect(mi.spellList).toBe("wizard");
    expect(sc.slots).toEqual(before.slots);
    expect(sc.slotsFrom).toEqual(before.slotsFrom);
    expect(deriveSheet(s, p24).issues.some((i) => i.code === "feat-spells-missing")).toBe(false);
  });

  it("magias só da lista de Mago, no limite e até o 1º círculo; as do Druida continuam separadas", () => {
    const s = ready();
    const mi = deriveSheet(s, p24).spellcasting.classes.find((c) => c.classId === KEY)!;
    expect([mi.cantrips.chosen, mi.spells.chosen]).toEqual([2, 1]);
    expect(() => learnSpell(s, p24, KEY, "mage-hand")).toThrow(/Limite de truques/);
    expect(() => learnSpell(lia(), p24, KEY, "fire-bolt")).toThrow(SpellError); // sem atributo ainda
    const base = setFeatSpells(lia(), p24, KEY, { ability: "int" });
    expect(() => learnSpell(base, p24, KEY, "cure-wounds")).toThrow(/não está na lista/);
    expect(() => learnSpell(base, p24, KEY, "misty-step")).toThrow(/2º círculo/);
    const druid = deriveSheet(s, p24).spellcasting.classes.find((c) => c.classId === "druid")!;
    expect([druid.cantrips.chosen, druid.spells.chosen]).toEqual([0, 0]);
  });

  it("conjura uma vez sem espaço; depois, com os espaços que tiver (e em círculo maior)", () => {
    const s = ready();
    const free = castSpell(s, p24, { classId: KEY, spellId: "magic-missile" });
    expect(free.report).toMatchObject({ free: true, slot: null, slotLevel: 1, saveDc: 12, attackBonus: 4 });
    expect(free.next.resources["magic-initiate-free-cast"]).toBe(1);
    expect(free.next.spellSlotsSpent).toEqual({});
    expect(() => castSpell(free.next, p24, { classId: KEY, spellId: "magic-missile", free: true })).toThrow(
      /volta no descanso longo/,
    );
    const slotted = castSpell(free.next, p24, { classId: KEY, spellId: "magic-missile", slotLevel: 2 });
    expect(slotted.report).toMatchObject({ free: false, slot: "shared", slotLevel: 2 });
    expect(slotted.next.spellSlotsSpent).toEqual({ "2": 1 });
    // Pode escolher gastar o espaço mesmo com a conjuração grátis ainda disponível.
    const choose = castSpell(s, p24, { classId: KEY, spellId: "magic-missile", free: false });
    expect(choose.report.slot).toBe("shared");
    expect(choose.next.resources["magic-initiate-free-cast"]).toBeUndefined();
  });

  it("o descanso longo devolve a conjuração sem espaço (e mostra na prévia)", () => {
    const used = castSpell(ready(), p24, { classId: KEY, spellId: "magic-missile" }).next;
    const sheet = deriveSheet(used, p24);
    expect(sheet.resources.find((r) => r.id === "magic-initiate-free-cast")).toMatchObject({
      max: 1,
      used: 1,
      shortRest: "none",
    });
    const plan = planLongRest(used, p24);
    expect(plan.resources.map((r) => r.id)).toContain("magic-initiate-free-cast");
    expect(plan.next.resources["magic-initiate-free-cast"]).toBeUndefined();
  });

  it("magia com a marca Ritual sai como Ritual, sem gastar nada", () => {
    let s = setFeatSpells(lia(), p24, KEY, { ability: "int" });
    s = learnSpell(s, p24, KEY, "detect-magic");
    const r = castSpell(s, p24, { classId: KEY, spellId: "detect-magic", ritual: true });
    expect(r.report).toMatchObject({ ritual: true, free: false, slot: null });
    expect(r.next.resources).toEqual(s.resources);
  });

  it("a lista vem do antecedente; atributo fora de Int/Sab/Car é recusado", () => {
    expect(() => setFeatSpells(lia(), p24, KEY, { list: "cleric" })).toThrow(/já vem com o talento/);
    expect(() => setFeatSpells(lia(), p24, KEY, { ability: "str" })).toThrow(/não oferece/);
    expect(() => setFeatSpells(lia(), p24, "outro", { ability: "int" })).toThrow(/não está na ficha/);
  });
});

/** Aldric: Guerreiro 5 (2014) com a regra opcional de talentos e Iniciado em Magia no nível 4. */
const aldric = (): CharacterState => {
  const base = character({
    edition: "2014",
    classId: "fighter",
    level: 5,
    subclassId: "champion",
    hitPointRolls: [null, null, null, null],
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
  const s = setOptionalFeats(base, p14, true).next;
  return { ...s, choices: { ...s.choices, "fighter-feat-4": ["magic-initiate"] } };
};
const K14 = "fighter-feat-4";

describe("Iniciado em Magia 2014 (B-21)", () => {
  it("pede a lista; o atributo é o da classe escolhida", () => {
    const setup = deriveSheet(aldric(), p14).spellcasting.featSetup[0]!;
    expect(setup).toMatchObject({ key: K14, listFixed: false, list: null, abilities: null, ready: false });
    expect(setup.lists.map((l) => l.id)).toEqual([
      "bard",
      "cleric",
      "druid",
      "sorcerer",
      "warlock",
      "wizard",
    ]);
    expect(errors(aldric(), p14)).toEqual([]);
    const s = setFeatSpells(aldric(), p14, K14, { list: "wizard" });
    const mi = deriveSheet(s, p14).spellcasting.classes.find((c) => c.classId === K14)!;
    expect(mi.ability).toBe("int");
    expect(mi.ritual).toBeNull();
    expect(() => setFeatSpells(s, p14, K14, { ability: "cha" })).toThrow(/da lista escolhida/);
  });

  it("a magia de 1º nível sai só uma vez, sem espaço; trocar a lista tira as magias da anterior", () => {
    let s = setFeatSpells(aldric(), p14, K14, { list: "wizard" });
    s = learnSpell(s, p14, K14, "magic-missile");
    const once = castSpell(s, p14, { classId: K14, spellId: "magic-missile" });
    expect(once.report).toMatchObject({ free: true, slotLevel: 1 });
    expect(() => castSpell(once.next, p14, { classId: K14, spellId: "magic-missile" })).toThrow(
      /volta no descanso longo/,
    );
    expect(() => castSpell(s, p14, { classId: K14, spellId: "magic-missile", free: false })).toThrow(
      /só sai pelo talento/,
    );
    const swapped = setFeatSpells(s, p14, K14, { list: "cleric" });
    expect(swapped.spells.filter((x) => x.classId === K14)).toEqual([]);
    expect(deriveSheet(swapped, p14).spellcasting.classes.find((c) => c.classId === K14)?.ability).toBe(
      "wis",
    );
  });
});
