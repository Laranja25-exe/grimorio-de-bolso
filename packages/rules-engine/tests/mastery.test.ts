import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { addItem, choiceOptions, collect, deriveSheet, setEquipped, type CharacterState } from "../src";
import { character, scores } from "./helpers";

/**
 * Maestria em Arma (LdJ 2024, cap. 3 e cap. 6 "Propriedades de Maestria"). Quantidades pela coluna
 * "Maestria em Arma" das tabelas de Bárbaro e Guerreiro; Ladino, Paladino e Guardião: 2.
 */
const p24 = SRD["2024"];
const p14 = SRD["2014"];

const hero = (classId: string, level = 1, choices: Record<string, string[]> = {}): CharacterState =>
  character({
    edition: "2024",
    classId,
    level,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "soldier",
    abilityScores: { method: "manual", base: scores(16, 16, 14, 10, 12, 8) },
    choices,
  });

const masteryChoice = (s: CharacterState, pack = p24) =>
  collect(s, pack).choices.find((c) => c.choice.type === "weapon_mastery");

const armed = (s: CharacterState, itemId: string) => {
  const withItem = addItem(s, p24, "w", itemId);
  return setEquipped(withItem, p24, "w", true).next;
};

describe("Maestria em Arma — quantas armas por classe e nível", () => {
  it.each([
    ["fighter", 1, 3],
    ["fighter", 4, 4],
    ["fighter", 10, 5],
    ["fighter", 16, 6],
    ["barbarian", 1, 2],
    ["barbarian", 4, 3],
    ["barbarian", 10, 4],
    ["rogue", 1, 2],
    ["rogue", 20, 2],
    ["paladin", 1, 2],
    ["ranger", 1, 2],
  ])("%s nível %i: %i tipos de arma", (cls, level, n) => {
    const c = masteryChoice(hero(cls, level));
    expect(c?.choice.type === "weapon_mastery" && c.choice.choose).toBe(n);
  });

  it("conjuradores e Monge 2024 não têm Maestria em Arma", () => {
    for (const cls of ["wizard", "cleric", "monk", "warlock"])
      expect(masteryChoice(hero(cls))).toBeUndefined();
  });

  it("2014 não tem maestria: nem escolha, nem efeito nos ataques", () => {
    const s = character({
      edition: "2014",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "manual", base: scores(16, 12, 14, 10, 12, 8) },
      choices: {},
    });
    expect(masteryChoice(s, p14)).toBeUndefined();
    let w = addItem(s, p14, "w", "longsword");
    w = setEquipped(w, p14, "w", true).next;
    expect(deriveSheet(w, p14).attacks.some((a) => a.mastery)).toBe(false);
  });

  it("multiclasse: cada classe traz a sua escolha (o livro só proíbe acumular Ataque Extra e CA)", () => {
    const base = hero("fighter", 3);
    const s: CharacterState = {
      ...base,
      classes: [...base.classes, { classId: "rogue", level: 1, subclassId: null, hitPointRolls: [] }],
    };
    const ids = collect(s, p24)
      .choices.filter((c) => c.choice.type === "weapon_mastery")
      .map((c) => c.choice.id);
    expect(ids).toEqual(["fighter-weapon-mastery", "rogue-weapon-mastery"]);
  });
});

describe("Maestria em Arma — quais armas podem ser escolhidas", () => {
  const options = (s: CharacterState) => {
    const c = masteryChoice(s)!;
    return choiceOptions(c.choice, p24, collect(s, p24), s);
  };

  it("Bárbaro: só armas corpo a corpo (simples ou marciais)", () => {
    const o = options(hero("barbarian"));
    expect(o).toContain("handaxe");
    expect(o).toContain("greataxe");
    expect(o).not.toContain("shortbow");
    expect(o).not.toContain("longbow");
  });

  it("Guerreiro: qualquer arma simples ou marcial, inclusive à distância", () => {
    const o = options(hero("fighter"));
    expect(o).toEqual(expect.arrayContaining(["longbow", "greatsword", "dagger", "hand-crossbow"]));
  });

  it("Ladino: só armas com proficiência (simples e marciais com Acuidade ou Leve)", () => {
    const o = options(hero("rogue"));
    expect(o).toEqual(expect.arrayContaining(["rapier", "shortsword", "shortbow", "dagger", "scimitar"]));
    expect(o).not.toContain("longsword");
    expect(o).not.toContain("greatsword");
  });

  it("toda arma do conteúdo 2024 tem uma das 8 maestrias", () => {
    const weapons = p24.items.filter((i) => i.kind === "weapon");
    expect(weapons.length).toBeGreaterThan(30);
    for (const w of weapons) expect(w.kind === "weapon" && w.mastery).toBeTruthy();
  });
});

describe("Maestria em Arma — validação", () => {
  it("sem escolha: aviso (a ficha continua salvando), não erro", () => {
    const issues = deriveSheet(hero("rogue"), p24).issues.filter(
      (i) => i.path === "choices.rogue-weapon-mastery",
    );
    expect(issues.map((i) => [i.severity, i.code])).toEqual([["warning", "weapon-mastery-missing"]]);
  });

  it("arma fora da lista: erro", () => {
    const s = hero("rogue", 1, { "rogue-weapon-mastery": ["rapier", "greatsword"] });
    const codes = deriveSheet(s, p24)
      .issues.filter((i) => i.path === "choices.rogue-weapon-mastery")
      .map((i) => i.code);
    expect(codes).toContain("choice-not-allowed");
  });

  it("escolha completa: sem avisos de maestria", () => {
    const s = hero("rogue", 1, { "rogue-weapon-mastery": ["rapier", "shortbow"] });
    expect(deriveSheet(s, p24).issues.filter((i) => i.path === "choices.rogue-weapon-mastery")).toEqual([]);
  });
});

describe("Maestria em Arma — efeito nos ataques (FOR 16 e DES 16: +3; bônus de proficiência +2)", () => {
  const attackOf = (s: CharacterState) => deriveSheet(s, p24).attacks.find((a) => a.origin === "weapon")!;

  it("Afligir (Rapieira): vantagem no próximo ataque depois de acertar e causar dano", () => {
    const a = attackOf(armed(hero("rogue", 1, { "rogue-weapon-mastery": ["rapier", "shortbow"] }), "rapier"));
    expect(a.mastery?.name.pt).toBe("Afligir");
    expect(a.mastery?.trigger).toBe("hit-damage");
  });

  it("Derrubar (Cajado): salvaguarda de Constituição CD 8 + 3 + 2 = 13", () => {
    const a = attackOf(
      armed(
        hero("fighter", 1, { "fighter-weapon-mastery": ["quarterstaff", "dagger", "longbow"] }),
        "quarterstaff",
      ),
    );
    expect(a.mastery?.name.pt).toBe("Derrubar");
    expect(a.mastery?.save).toEqual({ ability: "con", dc: 13 });
  });

  it("Garantido (Espada Grande): errou, ainda causa dano igual ao modificador (3)", () => {
    const a = attackOf(
      armed(
        hero("fighter", 1, { "fighter-weapon-mastery": ["greatsword", "dagger", "longbow"] }),
        "greatsword",
      ),
    );
    expect(a.mastery?.name.pt).toBe("Garantido");
    expect(a.mastery?.trigger).toBe("miss");
    expect(a.mastery?.damage).toBe(3);
  });

  it("Garantido com modificador 0: nenhum dano", () => {
    const s = character({
      edition: "2024",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "soldier",
      abilityScores: { method: "manual", base: scores(10, 10, 14, 10, 12, 8) },
      choices: { "fighter-weapon-mastery": ["greatsword", "dagger", "longbow"] },
    });
    expect(attackOf(armed(s, "greatsword")).mastery?.damage).toBe(0);
  });

  it("arma sem a maestria escolhida não traz efeito", () => {
    const a = attackOf(
      armed(hero("fighter", 1, { "fighter-weapon-mastery": ["dagger", "longbow", "maul"] }), "longsword"),
    );
    expect(a.mastery).toBeUndefined();
  });

  it("os 8 nomes conferem com o livro em português", () => {
    const names = new Set<string>();
    for (const id of [
      "handaxe",
      "dagger",
      "quarterstaff",
      "mace",
      "greatclub",
      "javelin",
      "greatsword",
      "halberd",
    ]) {
      const a = attackOf(
        armed(hero("fighter", 1, { "fighter-weapon-mastery": [id, "longbow", "maul"] }), id),
      );
      names.add(a.mastery!.name.pt);
    }
    expect([...names].sort()).toEqual(
      ["Afligir", "Ágil", "Derrubar", "Drenar", "Empurrar", "Garantido", "Lentidão", "Trespassar"].sort(),
    );
  });
});
