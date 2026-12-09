import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { CharacterService } from "../application/characters";
import type { MemoryStorage } from "../data/memory-storage";

/**
 * Só no navegador em desenvolvimento (`?demo`): cria um perfil com uma Druida 5 para conferir
 * telas e temas sem passar pelo assistente. Não existe no app instalado.
 */
export async function seedDemo(storage: MemoryStorage) {
  // "Escolher retrato" abre o seletor de arquivos do navegador (no app é o diálogo do Windows).
  storage.overrideDialogs({
    pickImage: () =>
      new Promise<string | null>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/png,image/jpeg,image/webp";
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        };
        input.click();
      }),
  });
  const profile = await storage.createProfile("Demo", null);
  // `?demo&style=bosque&mode=dark`: abre já com um visual, para conferir temas.
  const q = new URLSearchParams(location.search);
  if (q.get("style"))
    await storage.setPreference(profile.id, "appearance", {
      style: q.get("style"),
      mode: q.get("mode") ?? "auto",
      accent: "theme",
      custom: { light: null, dark: null },
    });
  await new CharacterService(storage).create(profile.id, {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-00000000de30",
    name: "Lia",
    edition: "2024",
    classes: [
      {
        classId: "druid",
        level: 5,
        subclassId: "circle-of-the-land",
        hitPointRolls: [null, null, null, null],
      },
    ],
    race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
    backgroundId: "sage",
    abilityScores: {
      method: "standard-array",
      base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 },
    },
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
    hitPoints: { current: 31, temporary: 0 },
    details: emptyDetails(),
    knownForms: ["wolf", "riding-horse", "spider", "rat", "giant-badger", "crocodile"],
    spells: [
      { spellId: "moonbeam", classId: "druid", prepared: true, favorite: true, note: "" },
      { spellId: "cure-wounds", classId: "druid", prepared: true, favorite: false, note: "" },
      { spellId: "produce-flame", classId: "druid", prepared: true, favorite: true, note: "" },
      { spellId: "guidance", classId: "druid", prepared: true, favorite: false, note: "" },
      { spellId: "shillelagh", classId: "druid", prepared: true, favorite: false, note: "" },
      { spellId: "healing-word", classId: "druid", prepared: true, favorite: true, note: "" },
      { spellId: "entangle", classId: "druid", prepared: true, favorite: false, note: "" },
      { spellId: "goodberry", classId: "druid", prepared: true, favorite: false, note: "" },
      { spellId: "conjure-animals", classId: "druid", prepared: true, favorite: false, note: "" },
    ],
    inventory: [
      item("quarterstaff", { equipped: true }),
      item("sickle", { equipped: true }),
      item("leather-armor", { equipped: true }),
      item("shield", { equipped: true }),
      item("yew-wand", { equipped: true }),
      item("herbalism-kit"),
      item("backpack"),
      item("bedroll"),
      item("rations", { quantity: 5 }),
      item("rope"),
      item("torch", { quantity: 3 }),
      item("potion-of-healing", { quantity: 2 }),
    ],
    coins: { cp: 34, sp: 12, ep: 0, gp: 47, pp: 1 },
  });

  // Ladina 3 / Guerreira 2: brasão partido e tábuas de armas.
  await new CharacterService(storage).create(profile.id, {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-00000000de31",
    name: "Nyx",
    edition: "2024",
    classes: [
      { classId: "rogue", level: 3, subclassId: "thief", hitPointRolls: [null, null] },
      { classId: "fighter", level: 2, subclassId: null, hitPointRolls: [null, null] },
    ],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "criminal",
    abilityScores: {
      method: "standard-array",
      base: { str: 12, dex: 15, con: 13, int: 10, wis: 14, cha: 8 },
    },
    backgroundAbilityBonuses: { dex: 2, con: 1 },
    choices: {
      "creation-languages": ["elvish", "halfling"],
      "human-skill": ["perception"],
      "human-origin-feat": ["savage-attacker"],
      "rogue-skills": ["acrobatics", "insight", "deception", "investigation"],
      "rogue-expertise": ["stealth", "sleight-of-hand"],
      "rogue-thieves-cant-language": ["dwarvish"],
      "rogue-weapon-mastery": ["rapier", "shortbow"],
      "fighter-fighting-style": ["archery"],
      "fighter-weapon-mastery": ["rapier", "shortbow", "dagger"],
    },
    hitPoints: { current: 33, temporary: 0 },
    details: emptyDetails(),
    spells: [],
    inventory: [
      item("rapier", { equipped: true }),
      item("shortbow", { equipped: true }),
      item("dagger", { quantity: 2 }),
      item("leather-armor", { equipped: true }),
    ],
  });

  // Guerreiro 7 (Campeão) para conferir a subida ao nível 8 (aumento de atributo) na tela.
  await new CharacterService(storage).create(profile.id, {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-00000000b707",
    name: "Brom",
    edition: "2024",
    classes: [
      {
        classId: "fighter",
        level: 7,
        subclassId: "champion",
        hitPointRolls: [null, null, null, null, null, null],
      },
    ],
    race: { raceId: "dwarf", subraceId: null, size: "medium" },
    backgroundId: "soldier",
    abilityScores: {
      method: "standard-array",
      base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    },
    backgroundAbilityBonuses: { str: 2, con: 1 },
    choices: {
      "creation-languages": ["giant", "orc"],
      "fighter-skills": ["acrobatics", "perception"],
      "fighter-fighting-style": ["defense"],
      "fighter-weapon-mastery": ["greatsword", "longsword", "handaxe", "javelin"],
      "champion-additional-fighting-style": ["great-weapon-fighting"],
      "fighter-feat-4": ["ability-score-improvement"],
      "fighter-feat-4-ability": ["str", "str"],
      "fighter-feat-6": ["ability-score-improvement"],
      "fighter-feat-6-ability": ["con", "con"],
      "soldier-gaming-set": ["dice-set"],
    },
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
    spells: [],
    inventory: [item("greatsword", { equipped: true }), item("chain-mail", { equipped: true })],
  });
  await new CharacterService(storage).create(profile.id, {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-00000000b9a9",
    name: "Grog",
    edition: "2024",
    classes: [
      {
        classId: "barbarian",
        level: 9,
        subclassId: "path-of-the-berserker",
        hitPointRolls: [null, null, null, null, null, null, null, null],
      },
    ],
    race: { raceId: "dwarf", subraceId: null, size: "medium" },
    backgroundId: "soldier",
    abilityScores: {
      method: "standard-array",
      base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    },
    backgroundAbilityBonuses: { str: 2, con: 1 },
    choices: {
      "creation-languages": ["giant", "orc"],
      "barbarian-skills": ["perception", "survival"],
      "barbarian-weapon-mastery": ["greataxe", "handaxe", "javelin"],
      "barbarian-primal-knowledge": ["animal-handling"],
      "barbarian-feat-4": ["ability-score-improvement"],
      "barbarian-feat-4-ability": ["str", "str"],
      "barbarian-feat-8": ["ability-score-improvement"],
      "barbarian-feat-8-ability": ["con", "con"],
      "soldier-gaming-set": ["dice-set"],
    },
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
    spells: [],
    inventory: [item("greataxe", { equipped: true }), item("handaxe", { quantity: 2 })],
  });
}

let n = 0;
function item(itemId: string, o: { equipped?: boolean; quantity?: number } = {}) {
  n += 1;
  return {
    uid: `demo-${n}`,
    itemId,
    custom: null,
    quantity: o.quantity ?? 1,
    equipped: o.equipped ?? false,
    attuned: false,
    charges: null,
  };
}
