import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { deriveSheet, feetToMeters, proficiencyBonus, type CharacterState } from "../src";
import { character, scores } from "./helpers";

const codes = (state: CharacterState) =>
  deriveSheet(state, SRD[state.edition])
    .issues.filter((i) => i.severity === "error")
    .map((i) => i.code);

describe("Tabelas gerais (SRD 5.1 e 5.2.1)", () => {
  it("bônus de proficiência por nível", () => {
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    expect(() => proficiencyBonus(0)).toThrow(RangeError);
  });
  it("pés → metros (5 pés = 1,5 m)", () => {
    expect([25, 30, 35, 60, 120].map(feetToMeters)).toEqual([7.5, 9, 10.5, 18, 36]);
  });
});

describe("Características de nível 1 que mudam a aba Principal", () => {
  it("Bárbaro: Defesa sem Armadura = 10 + DES + CON (vence a CA padrão)", () => {
    const sheet = deriveSheet(
      character({
        edition: "2014",
        classId: "barbarian",
        race: { raceId: "half-orc", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "standard-array", base: scores(15, 14, 13, 8, 12, 10) },
        choices: { "barbarian-skills": ["athletics", "survival"], "acolyte-languages": ["giant", "elvish"] },
      }),
      SRD["2014"],
    );
    // DES 14 (+2), CON 13 + 1 (Meio-Orc) = 14 (+2) → 10 + 2 + 2 = 14
    expect(sheet.armorClass.total).toBe(14);
    expect(sheet.armorClass.formula.pt).toContain("Defesa sem Armadura");
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("Monge 2024: Defesa sem Armadura = 10 + DES + SAB", () => {
    const sheet = deriveSheet(
      character({
        edition: "2024",
        classId: "monk",
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "criminal",
        abilityScores: { method: "standard-array", base: scores(10, 15, 13, 8, 14, 12) },
        backgroundAbilityBonuses: { dex: 2, con: 1 },
        choices: {
          "monk-skills": ["acrobatics", "insight"],
          "monk-tool": ["flute"],
          "human-skill": ["perception"],
          "human-origin-feat": ["skilled"],
          "creation-languages": ["elvish", "dwarvish"],
        },
      }),
      SRD["2024"],
    );
    // DES 17 (+3), SAB 14 (+2) → 15
    expect(sheet.armorClass.total).toBe(15);
    expect(sheet.feats.map((f) => f.id).sort()).toEqual(["alert", "skilled"]);
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("Feiticeiro 2014, Linhagem Dracônica: PV +1/nível e CA 13 + DES; fala Dracônico", () => {
    const sheet = deriveSheet(
      character({
        edition: "2014",
        classId: "sorcerer",
        subclassId: "draconic-bloodline",
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "point-buy", base: scores(8, 14, 14, 8, 12, 15) },
        choices: {
          "sorcerer-skills": ["arcana", "persuasion"],
          "human-language": ["elvish"],
          "acolyte-languages": ["dwarvish", "giant"],
          "sorcerer-dragon-ancestor": ["red"],
        },
      }),
      SRD["2014"],
    );
    // DES 15 (+2) → 13 + 2 = 15; CON 15 (+2) → 6 + 2 + 1 = 9
    expect(sheet.armorClass.total).toBe(15);
    expect(sheet.hitPointsMax.total).toBe(9);
    expect(sheet.proficiencies.languages.map((l) => l.id)).toContain("draconic");
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("Ladino 2014: Especialização dobra o bônus de proficiência", () => {
    const state = character({
      edition: "2014",
      classId: "rogue",
      race: { raceId: "halfling", subraceId: "lightfoot", size: "small" },
      backgroundId: "acolyte",
      abilityScores: { method: "standard-array", base: scores(8, 15, 14, 12, 13, 10) },
      choices: {
        "rogue-skills": ["stealth", "acrobatics", "perception", "deception"],
        "rogue-expertise": ["stealth", "thieves-tools"],
        "acolyte-languages": ["elvish", "dwarvish"],
      },
    });
    const sheet = deriveSheet(state, SRD["2014"]);
    // DES 17 (+3) + 2 + 2 = 7
    expect(sheet.skills.stealth!.total).toBe(7);
    expect(sheet.skills.stealth!.expertise).toBe(true);
    expect(sheet.proficiencies.languages.map((l) => l.id)).toContain("thieves-cant");
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("Especialização só em perícias proficientes", () => {
    const state = character({
      edition: "2014",
      classId: "rogue",
      race: { raceId: "halfling", subraceId: "lightfoot", size: "small" },
      backgroundId: "acolyte",
      abilityScores: { method: "standard-array", base: scores(8, 15, 14, 12, 13, 10) },
      choices: {
        "rogue-skills": ["stealth", "acrobatics", "perception", "deception"],
        "rogue-expertise": ["stealth", "athletics"],
        "acolyte-languages": ["elvish", "dwarvish"],
      },
    });
    expect(codes(state)).toContain("choice-not-allowed");
  });

  it("Clérigo 2024 Taumaturgo: bônus de SAB em Arcanismo/Religião com mínimo +1", () => {
    const sheet = deriveSheet(
      character({
        edition: "2024",
        classId: "cleric",
        race: { raceId: "dwarf", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        // SAB 8 (−1): o bônus mínimo +1 prevalece
        abilityScores: { method: "manual", base: scores(14, 10, 14, 10, 8, 12) },
        backgroundAbilityBonuses: { int: 1, wis: 1, cha: 1 },
        choices: {
          "cleric-skills": ["history", "medicine"],
          "creation-languages": ["dwarvish", "giant"],
          "cleric-divine-order": ["thaumaturge"],
        },
      }),
      SRD["2024"],
    );
    // INT 11 (+0); Religião proficiente (Acólito? não — Acólito 2024 dá Intuição e Religião) → 0 + 2 + 1 = 3
    expect(sheet.skills.religion!.total).toBe(3);
    expect(sheet.skills.arcana!.total).toBe(1);
  });

  it("Drow: Visão no Escuro de 120 pés substitui a de 60", () => {
    const sheet = deriveSheet(
      character({
        edition: "2024",
        classId: "wizard",
        race: { raceId: "elf", subraceId: "drow", size: "medium" },
        backgroundId: "sage",
        abilityScores: { method: "standard-array", base: scores(8, 14, 13, 15, 12, 10) },
        backgroundAbilityBonuses: { int: 2, con: 1 },
        choices: {
          "elf-keen-senses": ["perception"],
          "wizard-skills": ["investigation", "medicine"],
          "creation-languages": ["elvish", "draconic"],
        },
      }),
      SRD["2024"],
    );
    expect(sheet.darkvisionFt).toBe(120);
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
  });
});

describe("Validação no modo estrito", () => {
  const fighter2014 = (over: Partial<Parameters<typeof character>[0]> = {}) =>
    character({
      edition: "2014",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
      choices: {
        "fighter-skills": ["athletics", "perception"],
        "human-language": ["elvish"],
        "acolyte-languages": ["dwarvish", "celestial"],
        "fighter-fighting-style": ["defense"],
      },
      ...over,
    });

  it("o personagem de referência é válido", () => expect(codes(fighter2014())).toEqual([]));

  it("compra de pontos acima de 27", () => {
    expect(
      codes(fighter2014({ abilityScores: { method: "point-buy", base: scores(15, 15, 15, 10, 8, 8) } })),
    ).toContain("point-buy-over");
  });

  it("compra de pontos fora de 8–15", () => {
    expect(
      codes(fighter2014({ abilityScores: { method: "point-buy", base: scores(16, 8, 8, 8, 8, 8) } })),
    ).toContain("point-buy-range");
  });

  it("array padrão com valores errados", () => {
    expect(
      codes(
        fighter2014({ abilityScores: { method: "standard-array", base: scores(15, 15, 13, 12, 10, 8) } }),
      ),
    ).toContain("standard-array");
  });

  it("2014 não aceita aumento de atributo pelo antecedente", () => {
    expect(codes(fighter2014({ backgroundAbilityBonuses: { str: 2, con: 1 } }))).toContain(
      "background-bonus-edition",
    );
  });

  it("escolha com quantidade errada, repetida ou fora da lista", () => {
    const base = fighter2014().choices;
    expect(codes(fighter2014({ choices: { ...base, "fighter-skills": ["athletics"] } }))).toContain(
      "choice-count",
    );
    expect(
      codes(fighter2014({ choices: { ...base, "fighter-skills": ["athletics", "athletics"] } })),
    ).toContain("choice-duplicate");
    expect(codes(fighter2014({ choices: { ...base, "fighter-skills": ["athletics", "arcana"] } }))).toContain(
      "choice-not-allowed",
    );
  });

  it("proficiência repetida (Intuição já vem do Acólito)", () => {
    const base = fighter2014().choices;
    expect(
      codes(fighter2014({ choices: { ...base, "fighter-skills": ["athletics", "insight"] } })),
    ).toContain("proficiency-duplicate");
  });

  it("sub-raça obrigatória quando a raça tem sub-raças", () => {
    expect(codes(fighter2014({ race: { raceId: "dwarf", subraceId: null, size: "medium" } }))).toContain(
      "subrace-required",
    );
  });

  it("tamanho precisa ser permitido pela raça", () => {
    expect(codes(fighter2014({ race: { raceId: "human", subraceId: null, size: "small" } }))).toContain(
      "size-invalid",
    );
  });

  it("subclasse: obrigatória no nível 1 para o Clérigo 2014; proibida antes do nível certo", () => {
    const cleric = character({
      edition: "2014",
      classId: "cleric",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(14, 10, 14, 8, 15, 10) },
      choices: {
        "cleric-skills": ["history", "medicine"],
        "human-language": ["elvish"],
        "acolyte-languages": ["dwarvish", "celestial"],
      },
    });
    expect(codes(cleric)).toContain("subclass-required");
    expect(codes(fighter2014({ subclassId: "life-domain" }))).toContain("subclass-too-early");
  });

  it("PV por nível: exige um registro (fixo ou rolado) por nível depois do 1º, dentro do dado", () => {
    expect(codes(fighter2014({ level: 3 }))).toContain("hp-rolls-length");
    expect(codes(fighter2014({ level: 3, hitPointRolls: [null, 11] }))).toContain("hp-roll-out-of-range");
  });

  it("conteúdo de outra edição é recusado", () => {
    const state = fighter2014();
    const sheet = deriveSheet(state, SRD["2024"]);
    expect(sheet.issues.map((i) => i.code)).toEqual(["edition-mismatch"]);
  });

  it("2024: aumentos do antecedente seguem +2/+1 ou +1/+1/+1 entre os atributos listados", () => {
    const druid = (bonuses: CharacterState["backgroundAbilityBonuses"]) =>
      character({
        edition: "2024",
        classId: "druid",
        race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
        backgroundId: "sage",
        abilityScores: { method: "standard-array", base: scores(8, 13, 14, 12, 15, 10) },
        backgroundAbilityBonuses: bonuses,
        choices: {
          "elf-keen-senses": ["perception"],
          "druid-skills": ["insight", "nature"],
          "creation-languages": ["elvish", "halfling"],
          "druid-primal-order": ["warden"],
        },
      });
    expect(codes(druid({ wis: 2, con: 1 }))).toEqual([]);
    expect(codes(druid({ wis: 1, con: 1, int: 1 }))).toEqual([]);
    expect(codes(druid({ wis: 2, cha: 1 }))).toContain("background-bonus-invalid"); // CAR não é opção do Sábio
    expect(codes(druid({ wis: 2, con: 2 }))).toContain("background-bonus-invalid");
    expect(codes(druid(null))).toContain("background-bonus-invalid");
  });

  it("2024: idiomas da criação devem ser idiomas comuns (não raros)", () => {
    const state = character({
      edition: "2024",
      classId: "fighter",
      race: { raceId: "dwarf", subraceId: null, size: "medium" },
      backgroundId: "soldier",
      abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
      backgroundAbilityBonuses: { str: 2, con: 1 },
      choices: {
        "fighter-skills": ["perception", "survival"],
        "creation-languages": ["dwarvish", "abyssal"],
        "soldier-gaming-set": ["dice-set"],
        "fighter-fighting-style": ["defense"],
      },
    });
    expect(codes(state)).toContain("choice-not-allowed");
  });

  it("valores finais acima de 20 são recusados", () => {
    expect(
      codes(fighter2014({ abilityScores: { method: "manual", base: scores(20, 13, 14, 8, 12, 10) } })),
    ).toContain("ability-over-max");
  });

  it("PV atuais entre 0 e o máximo", () => {
    const hp = (current: number | null) => codes({ ...fighter2014(), hitPoints: { current, temporary: 5 } });
    expect(hp(null)).toEqual([]);
    expect(hp(0)).toEqual([]);
    expect(hp(12)).toEqual([]); // máximo do cenário 1
    expect(hp(13)).toContain("hp-out-of-range");
    expect(hp(-1)).toContain("hp-out-of-range");
  });

  it("respostas órfãs geram aviso (não erro)", () => {
    const state = fighter2014({
      choices: { ...fighter2014().choices, "wizard-skills": ["arcana", "history"] },
    });
    const sheet = deriveSheet(state, SRD["2014"]);
    expect(sheet.issues).toContainEqual(
      expect.objectContaining({ severity: "warning", code: "choice-orphan" }),
    );
  });
});

describe("Pureza do cálculo", () => {
  it("o mesmo estado sempre gera a mesma ficha", () => {
    const state = character({
      edition: "2014",
      classId: "fighter",
      race: { raceId: "human", subraceId: null, size: "medium" },
      backgroundId: "acolyte",
      abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
      choices: {},
    });
    expect(deriveSheet(state, SRD["2014"])).toEqual(
      deriveSheet(JSON.parse(JSON.stringify(state)), SRD["2014"]),
    );
  });
});
