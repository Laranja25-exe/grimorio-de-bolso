import type { ContentPack } from "@dnd/content-schema";
import { SRD, SUBCLASS_CASTERS } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { castSpell, deriveSheet, learnSpell, multiclassCasterLevel, SpellError } from "../src";
import { character, scores } from "./helpers";

const scoresInt = { method: "manual" as const, base: scores(10, 14, 12, 16, 12, 16) };
const human = { raceId: "human", subraceId: null, size: "medium" as const };
const caster = (state: ReturnType<typeof character>, pack: ContentPack, classId: string) =>
  deriveSheet(state, pack).spellcasting.classes.find((c) => c.classId === classId)!;
const errorCode = (fn: () => unknown) => {
  try {
    fn();
    return null;
  } catch (e) {
    return e instanceof SpellError ? e.code : String(e);
  }
};

describe("grimório do Mago (as duas edições): 6 no nível 1 e +2 por nível", () => {
  it.each(["2014", "2024"] as const)("%s", (edition) => {
    const st = character({
      edition,
      race: human,
      backgroundId: edition === "2014" ? "acolyte" : "sage",
      abilityScores: scoresInt,
      choices: {},
      classId: "wizard",
      level: 5,
      ...(edition === "2024" ? { backgroundAbilityBonuses: { int: 2, con: 1 } } : {}),
    });
    const pack = SRD[edition];
    let s = st;
    for (const id of ["magic-missile", "shield", "sleep"]) s = learnSpell(s, pack, "wizard", id, false);
    expect(caster(s, pack, "wizard").spellbook).toEqual({ count: 3, fromLevels: 14 });
    expect(caster(s, pack, "wizard").spells.chosen).toBe(0); // no grimório, sem preparar
  });
});

describe("Arcana Mística do Bruxo", () => {
  const warlock = (level: number) =>
    character({
      edition: "2014",
      race: human,
      backgroundId: "acolyte",
      abilityScores: scoresInt,
      choices: {},
      classId: "warlock",
      subclassId: "fiend",
      level,
    });
  const pack = SRD["2014"];
  const sixth = pack.spells.find((s) => s.level === 6 && s.classes.includes("warlock"))!;
  const other6 = pack.spells.find(
    (s) => s.level === 6 && s.classes.includes("warlock") && s.id !== sixth.id,
  )!;
  const seventh = pack.spells.find((s) => s.level === 7 && s.classes.includes("warlock"))!;

  it("libera uma magia de 6º no nível 11, fora das magias conhecidas", () => {
    expect(errorCode(() => learnSpell(warlock(10), pack, "warlock", sixth.id))).toBe("too-high");
    const s = learnSpell(warlock(11), pack, "warlock", sixth.id);
    const c = caster(s, pack, "warlock");
    expect(c.arcanum).toEqual([{ level: 6, spellId: sixth.id, resourceId: "mystic-arcanum-6" }]);
    expect(c.spells.chosen).toBe(0);
    expect(errorCode(() => learnSpell(s, pack, "warlock", other6.id))).toBe("limit");
    expect(errorCode(() => learnSpell(s, pack, "warlock", seventh.id))).toBe("too-high");
  });

  it("conjura sem espaço, uma vez até o descanso longo", () => {
    const s = learnSpell(warlock(11), pack, "warlock", sixth.id);
    const { next, report } = castSpell(s, pack, { classId: "warlock", spellId: sixth.id });
    expect(report.slot).toBeNull();
    expect(next.pactSlotsSpent).toBe(0);
    expect(next.resources["mystic-arcanum-6"]).toBe(1);
    expect(errorCode(() => castSpell(next, pack, { classId: "warlock", spellId: sixth.id }))).toBe("no-slot");
  });
});

describe("Cavaleiro Arcano / Trapaceiro Arcano (subclasse que conjura)", () => {
  // Subclasse INVENTADA no lugar da do livro, com a conjuração das regras.
  const withCaster = (edition: "2014" | "2024"): ContentPack => ({
    ...SRD[edition],
    classes: SRD[edition].classes.map((c) =>
      c.id !== "fighter"
        ? c
        : {
            ...c,
            subclasses: [
              ...c.subclasses,
              {
                id: "livro-cavaleiro",
                name: { pt: "Cavaleiro", en: "Knight" },
                features: [],
                spellcasting: SUBCLASS_CASTERS[edition].fighter!,
              },
            ],
          },
    ),
  });
  const fighter = (edition: "2014" | "2024", level: number) =>
    character({
      edition,
      race: human,
      backgroundId: edition === "2014" ? "acolyte" : "sage",
      abilityScores: scoresInt,
      choices: {},
      classId: "fighter",
      subclassId: "livro-cavaleiro",
      level,
      ...(edition === "2024" ? { backgroundAbilityBonuses: { int: 2, con: 1 } } : {}),
    });

  it("conjura pela tabela da subclasse, com a lista e a Inteligência do Mago", () => {
    const pack = withCaster("2014");
    expect(deriveSheet(fighter("2014", 2), pack).spellcasting.classes).toEqual([]);
    const c = caster(fighter("2014", 7), pack, "fighter");
    expect([c.cantrips.max, c.spells.max, c.maxSpellLevel, c.ability, c.spellList]).toEqual([
      2,
      5,
      2,
      "int",
      "wizard",
    ]);
    expect(deriveSheet(fighter("2014", 7), pack).spellcasting.slots.map((r) => [r.level, r.max])).toEqual([
      [1, 4],
      [2, 2],
    ]);
  });

  it("2014: abjuração/evocação, com uma de qualquer escola no nível 3", () => {
    const pack = withCaster("2014");
    let s = learnSpell(fighter("2014", 3), pack, "fighter", "shield"); // abjuração
    s = learnSpell(s, pack, "fighter", "sleep"); // encantamento: a vaga livre do nível 3
    expect(errorCode(() => learnSpell(s, pack, "fighter", "charm-person"))).toBe("school");
    expect(caster(s, pack, "fighter").schools).toEqual({
      schools: ["abjuration", "evocation"],
      anySchool: 1,
      anySchoolUsed: 1,
    });
  });

  it("2024: qualquer magia de Mago, preparadas pela tabela", () => {
    const pack = withCaster("2024");
    const c = caster(fighter("2024", 3), pack, "fighter");
    expect([c.mode, c.spells.max, c.schools]).toEqual(["table", 3, null]);
  });

  it("multiclasse: um terço do nível, arredondado para baixo", () => {
    const pack = withCaster("2014");
    const s = fighter("2014", 8);
    expect(
      multiclassCasterLevel(
        {
          ...s,
          classes: [...s.classes, { classId: "wizard", level: 2, subclassId: null, hitPointRolls: [null] }],
        },
        pack,
      ),
    ).toBe(4);
  });
});

describe("Segredos Mágicos e Descobertas Mágicas do Bardo", () => {
  const bard = (edition: "2014" | "2024", level: number, subclassId: string | null) =>
    character({
      edition,
      race: human,
      backgroundId: edition === "2014" ? "acolyte" : "sage",
      abilityScores: scoresInt,
      choices: {},
      classId: "bard",
      subclassId,
      level,
      ...(edition === "2024" ? { backgroundAbilityBonuses: { cha: 2, con: 1 } } : {}),
    });

  it("2014: Segredos Mágicos no 10 — duas de qualquer classe, contadas nas conhecidas", () => {
    const pack = SRD["2014"];
    expect(errorCode(() => learnSpell(bard("2014", 9, "lore"), pack, "bard", "fireball"))).toBe(
      "not-on-list",
    );
    let s = bard("2014", 10, "lore");
    s = learnSpell(s, pack, "bard", "fireball", true, "magical-secrets");
    s = learnSpell(s, pack, "bard", "counterspell", true, "magical-secrets");
    const c = caster(s, pack, "bard");
    expect(c.grants.find((g) => g.id === "magical-secrets")).toMatchObject({ max: 2, used: 2, counts: true });
    expect(c.spells.chosen).toBe(2);
    expect(errorCode(() => learnSpell(s, pack, "bard", "fly", true, "magical-secrets"))).toBe("limit");
  });

  it("2014: Segredos Mágicos Adicionais (Conhecimento, 6) não contam", () => {
    const pack = SRD["2014"];
    const s = learnSpell(
      bard("2014", 6, "lore"),
      pack,
      "bard",
      "fireball",
      true,
      "additional-magical-secrets",
    );
    const c = caster(s, pack, "bard");
    expect(c.spells.chosen).toBe(0);
    expect(c.grants).toEqual([
      expect.objectContaining({ id: "additional-magical-secrets", max: 2, used: 1, counts: false }),
    ]);
  });

  it("2024: Descobertas Mágicas (6) de Clérigo/Druida/Mago, sempre prontas; Segredos Mágicos (10) abrem as listas", () => {
    const pack = SRD["2024"];
    const s6 = bard("2024", 6, "college-of-lore");
    expect(errorCode(() => learnSpell(s6, pack, "bard", "hunters-mark", true, "magical-discoveries"))).toBe(
      "not-on-list",
    );
    const s = learnSpell(s6, pack, "bard", "fireball", true, "magical-discoveries");
    expect(caster(s, pack, "bard").spells.chosen).toBe(0);
    expect(
      errorCode(() => castSpell(s, pack, { classId: "bard", spellId: "fireball", slotLevel: 3 })),
    ).toBeNull();
    // Antes do 10, Bola de Fogo não está na lista do Bardo; no 10, está (lista de Mago).
    expect(errorCode(() => learnSpell(bard("2024", 9, null), pack, "bard", "fireball"))).toBe("not-on-list");
    expect(caster(bard("2024", 10, null), pack, "bard").extraLists).toEqual(["cleric", "druid", "wizard"]);
    expect(errorCode(() => learnSpell(bard("2024", 10, null), pack, "bard", "fireball"))).toBeNull();
  });
});
