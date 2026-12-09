import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  choiceOptions,
  collect,
  deriveSheet,
  planShortRest,
  setEquipped,
  setOptionalFeats,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* B-11 (decisão do usuário, 16/11/2026): talentos do LdJ 2014 como regra opcional, por ficha. */
const pack = SRD["2014"];

/** Aldric: Guerreiro 5 (Campeão), Humano, FOR 18 DES 14 CON 15 SAB 13; 44 PV. */
const aldric = (choices: Record<string, string[]> = { "fighter-asi-4": ["str", "str"] }): CharacterState =>
  character({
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
      ...choices,
    },
  });
const withFeat = (featId: string, extra: Record<string, string[]> = {}) => {
  const s = setOptionalFeats(aldric(), pack, true).next;
  return { ...s, choices: { ...s.choices, "fighter-feat-4": [featId], ...extra } };
};
const errors = (s: CharacterState) => deriveSheet(s, pack).issues.filter((i) => i.severity === "error");

describe("Regra opcional de talentos (2014)", () => {
  it("desligada por padrão: o nível 4 continua sendo o Incremento no Valor de Habilidade", () => {
    const ids = collect(aldric(), pack).choices.map((c) => c.choice.id);
    expect(ids).toContain("fighter-asi-4");
    expect(ids).not.toContain("fighter-feat-4");
  });

  it("ligar mantém o +2 FOR já escolhido como 'talento' Incremento, sem pendências", () => {
    const { next, dropped } = setOptionalFeats(aldric(), pack, true);
    expect(dropped).toEqual([]);
    expect([next.choices["fighter-feat-4"], next.choices["fighter-feat-4-ability"]]).toEqual([
      ["ability-score-improvement"],
      ["str", "str"],
    ]);
    expect(errors(next)).toEqual([]);
    expect(deriveSheet(next, pack).abilities.str.total).toBe(18);
  });

  it("desligar devolve o Incremento; com talento de verdade, recusa e diz qual trocar", () => {
    const back = setOptionalFeats(setOptionalFeats(aldric(), pack, true).next, pack, false);
    expect(back.next.choices["fighter-asi-4"]).toEqual(["str", "str"]);
    expect(back.next.optionalRules.feats).toBe(false);
    expect(() => setOptionalFeats(withFeat("tough"), pack, false)).toThrow(
      "Antes de desligar, troque estes talentos pelo Incremento no Valor de Habilidade: Robusto.",
    );
  });

  it("a edição 2024 não usa esta chave", () => {
    const s24 = { ...aldric(), edition: "2024" as const };
    expect(() => setOptionalFeats(s24, SRD["2024"], true)).toThrow(/2014/);
  });

  it("43 opções: os 42 talentos do LdJ 2014 + o próprio Incremento; pré-requisito de armadura filtra", () => {
    const s = withFeat("tough");
    const active = collect(s, pack).choices.find((c) => c.choice.id === "fighter-feat-4")!;
    const options = choiceOptions(active.choice, pack, collect(s, pack), s);
    expect(options).toHaveLength(43 - 3); // sem os 3 que exigem Conjuração
    expect(options).toContain("heavily-armored");
  });
});

describe("Talentos de 2014 aplicados na ficha", () => {
  it("Robusto: +2 PV por nível (44 → 54)", () => {
    expect(deriveSheet(withFeat("tough"), pack).hitPointsMax.total).toBe(54);
  });

  it("Alerta: +5 na iniciativa, com a origem", () => {
    const init = deriveSheet(withFeat("alert"), pack).initiative;
    expect(init.total).toBe(2 + 5);
    expect(init.contributions.at(-1)?.source.name.pt).toBe("Alerta");
  });

  it("Resiliente (SAB): +1 em Sabedoria e proficiência na resistência", () => {
    const sheet = deriveSheet(withFeat("resilient", { "fighter-feat-4-ability": ["wis"] }), pack);
    expect([
      sheet.abilities.wis.total,
      sheet.savingThrows.wis.proficient,
      sheet.savingThrows.wis.total,
    ]).toEqual([14, true, 2 + 3]);
  });

  it("Observador: +1 INT ou SAB e +5 em Percepção e Investigação passivas", () => {
    const sheet = deriveSheet(withFeat("observant", { "fighter-feat-4-ability": ["wis"] }), pack);
    expect(sheet.passive.perception.total).toBe(10 + 2 + 3 + 5);
    expect(sheet.passive.investigation.total).toBe(10 - 1 + 5);
  });

  it("Perito: três perícias ou ferramentas, em qualquer combinação", () => {
    const s = withFeat("skilled", { "fighter-feat-4-proficiencies": ["stealth", "arcana", "thieves-tools"] });
    expect(errors(s)).toEqual([]);
    const sheet = deriveSheet(s, pack);
    expect([sheet.skills.stealth!.proficient, sheet.skills.arcana!.proficient]).toEqual([true, true]);
    expect(sheet.proficiencies.tools.map((t) => t.id)).toContain("thieves-tools");
  });

  it("Resistente: +1 CON e cada Dado de Vida cura no mínimo 2 × CON", () => {
    const s = { ...withFeat("durable"), hitPoints: { current: 10, temporary: 0 } };
    expect(deriveSheet(s, pack).abilities.con.total).toBe(16);
    const plan = planShortRest(s, pack, [{ die: 10, roll: 1 }]);
    expect(plan.spends[0]!.healed).toBe(6); // 1 + 3 = 4, mínimo 2 × 3 = 6
  });

  it("Proteção Pesada exige proficiência em armadura média; Mago não pode", () => {
    const wizard = setOptionalFeats(
      character({
        edition: "2014",
        classId: "wizard",
        level: 4,
        subclassId: "evocation",
        hitPointRolls: [null, null, null],
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "point-buy", base: scores(8, 14, 13, 15, 12, 10) },
        choices: {},
      }),
      pack,
      false,
    ).next;
    const on = setOptionalFeats(wizard, pack, true).next;
    const forced = { ...on, choices: { ...on.choices, "wizard-feat-4": ["heavily-armored"] } };
    expect(errors(forced).map((e) => e.message)).toContain(
      "Proteção Pesada exige proficiência em armaduras médias.",
    );
    const active = collect(forced, pack).choices.find((c) => c.choice.id === "wizard-feat-4")!;
    expect(choiceOptions(active.choice, pack, collect(forced, pack), forced)).not.toContain(
      "heavily-armored",
    );
  });

  it("Imobilizador exige FOR 13; Maestria em Armadura Média: DES até +3 e sem desvantagem em Furtividade", () => {
    expect(errors(withFeat("grappler"))).toEqual([]);
    let s: CharacterState = withFeat("medium-armor-master");
    s = { ...s, abilityScores: { method: "point-buy", base: scores(15, 15, 13, 8, 12, 10) } };
    s = setEquipped(addItem(s, pack, "scale", "scale-mail"), pack, "scale", true).next;
    const sheet = deriveSheet(s, pack);
    expect(sheet.armorClass.formula.pt).toBe("Brunea: 14 + DES (máx. 3)");
    expect(sheet.equipment.stealthDisadvantage).toBeNull();
  });

  it("Sortudo vira recurso (3 pontos por descanso longo); Mobilidade +3 m", () => {
    expect(deriveSheet(withFeat("lucky"), pack).resources.find((r) => r.id === "luck-points")).toMatchObject({
      max: 3,
      shortRest: "none",
    });
    expect(deriveSheet(withFeat("mobile"), pack).speedFt.total).toBe(40);
  });
});
