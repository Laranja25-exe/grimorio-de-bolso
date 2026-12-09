import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  castSpell,
  deriveSheet,
  learnSpell,
  setFavorite,
  setPrepared,
  SpellError,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* M22 / B-19: magias de subclasse (sempre preparadas ou lista expandida). Listas conferidas nos LdJ. */
type Ed = "2014" | "2024";
const make = (
  edition: Ed,
  classId: string,
  level: number,
  subclassId: string | null,
  choices: Record<string, string[]> = {},
  base = scores(8, 14, 13, 10, 15, 12),
): CharacterState =>
  character({
    edition,
    classId,
    level,
    subclassId,
    hitPointRolls: Array(level - 1).fill(null),
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "sage",
    abilityScores: { method: "standard-array", base },
    ...(edition === "2024" ? { backgroundAbilityBonuses: { wis: 2, con: 1 } } : {}),
    choices,
  });
const always = (s: CharacterState, ed: Ed) =>
  deriveSheet(s, SRD[ed])
    .spellcasting.alwaysPrepared.map((a) => a.spellId)
    .sort();
const caster = (s: CharacterState, ed: Ed, id: string) =>
  deriveSheet(s, SRD[ed]).spellcasting.classes.find((c) => c.classId === id)!;

describe("B-19 — conteúdo", () => {
  it("todas as magias das listas existem no pacote da mesma edição", () => {
    for (const ed of ["2014", "2024"] as const) {
      for (const def of SRD[ed].subclassSpells) {
        for (const rows of Object.values(def.lists)) {
          for (const [, ids] of rows) {
            for (const id of ids)
              expect(
                SRD[ed].spells.some((sp) => sp.id === id),
                `${ed} ${id}`,
              ).toBe(true);
          }
        }
      }
    }
  });
});

describe("B-19 — Domínio da Vida", () => {
  it("2014: magias de domínio por nível de Clérigo, inclusive Guardião da Fé no 7º", () => {
    expect(always(make("2014", "cleric", 1, "life-domain"), "2014")).toEqual(["bless", "cure-wounds"]);
    expect(always(make("2014", "cleric", 5, "life-domain"), "2014")).toEqual(
      ["beacon-of-hope", "bless", "cure-wounds", "lesser-restoration", "revivify", "spiritual-weapon"].sort(),
    );
    expect(always(make("2014", "cleric", 7, "life-domain"), "2014")).toContain("guardian-of-faith");
  });

  it("2024: quatro magias no 3º nível; nada antes da subclasse", () => {
    expect(always(make("2024", "cleric", 2, null), "2024")).toEqual([]);
    expect(always(make("2024", "cleric", 3, "life-domain"), "2024")).toEqual(
      ["aid", "bless", "cure-wounds", "lesser-restoration"].sort(),
    );
  });

  it("não contam no limite, podem ser conjuradas sem preparar e não podem ser preparadas de novo", () => {
    const s = make("2014", "cleric", 3, "life-domain");
    expect(caster(s, "2014", "cleric").spells.chosen).toBe(0);
    const { report } = castSpell(s, SRD["2014"], { classId: "cleric", spellId: "bless", slotLevel: 1 });
    expect(report.spell.id).toBe("bless");
    expect(() => learnSpell(s, SRD["2014"], "cleric", "bless")).toThrow(SpellError);
  });

  it("favoritar uma magia sempre preparada cria a entrada sem gastar o limite", () => {
    const s = make("2014", "cleric", 3, "life-domain");
    expect(() => setFavorite(s, "cleric", "bless", true)).toThrow(SpellError);
    const fav = setFavorite(s, "cleric", "bless", true, SRD["2014"]);
    expect(fav.spells).toEqual([
      expect.objectContaining({ spellId: "bless", favorite: true, prepared: false }),
    ]);
    expect(caster(fav, "2014", "cleric").spells.chosen).toBe(0);
    // Uma magia comum preparada continua contando.
    const learned = learnSpell(fav, SRD["2014"], "cleric", "shield-of-faith");
    expect(caster(learned, "2014", "cleric").spells.chosen).toBe(1);
    const unprepared = setPrepared(learned, SRD["2014"], "cleric", "shield-of-faith", false);
    expect(caster(unprepared, "2014", "cleric").spells.chosen).toBe(0);
  });
});

describe("B-19 — Círculo da Terra", () => {
  it("2014: a lista depende do terreno escolhido", () => {
    const forest = make("2014", "druid", 5, "land", { "druid-land-terrain": ["forest"] });
    expect(always(forest, "2014")).toEqual(["barkskin", "call-lightning", "plant-growth", "spider-climb"]);
    const coast = make("2014", "druid", 3, "land", { "druid-land-terrain": ["coast"] });
    expect(always(coast, "2014")).toEqual(["mirror-image", "misty-step"]);
    expect(always(make("2014", "druid", 3, "land"), "2014")).toEqual([]);
  });

  it("2014: magia de círculo fora da lista de Druida conta como magia de Druida (Reflexos)", () => {
    const coast = make("2014", "druid", 3, "land", { "druid-land-terrain": ["coast"] });
    const { report } = castSpell(coast, SRD["2014"], {
      classId: "druid",
      spellId: "mirror-image",
      slotLevel: 2,
    });
    expect(report.spell.id).toBe("mirror-image");
  });

  it("2024: inclui o truque do terreno", () => {
    const arid = make("2024", "druid", 3, "circle-of-the-land", { "druid-land-terrain": ["arid"] });
    // + Falar com Animais, sempre preparada pelo Idioma Druídico 2024 (não é do terreno).
    expect(always(arid, "2024")).toEqual(["blur", "burning-hands", "fire-bolt", "speak-with-animals"]);
  });
});

describe("B-19 — Corruptor 2014 (lista expandida)", () => {
  it("Mãos Flamejantes entra na lista do Bruxo e é aprendida normalmente, contando no limite", () => {
    const s = make("2014", "warlock", 1, "fiend", {}, scores(8, 14, 13, 10, 12, 15));
    expect(caster(s, "2014", "warlock").expanded).toContain("burning-hands");
    expect(always(s, "2014")).toEqual([]);
    const learned = learnSpell(s, SRD["2014"], "warlock", "burning-hands");
    expect(caster(learned, "2014", "warlock").spells.chosen).toBe(1);
    // A lista expandida não libera círculos acima do que o Bruxo alcança.
    expect(() => learnSpell(s, SRD["2014"], "warlock", "fireball")).toThrow(SpellError);
    // Sem a subclasse, continua fora da lista.
    expect(() =>
      learnSpell(make("2014", "warlock", 1, null), SRD["2014"], "warlock", "burning-hands"),
    ).toThrow(/não está na lista/);
  });
});
