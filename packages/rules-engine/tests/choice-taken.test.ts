import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { FeatureSchema, type ContentPack } from "@dnd/content-schema";
import { choiceOptions, collect, deriveSheet, type CharacterState } from "../src";
import { character, scores } from "./helpers";

/*
 * Na tela, a escolha não oferece o que já foi escolhido em outra escolha e não pode repetir — as
 * mesmas regras que a validação já recusava ("option-repeated", "feat-repeated"). Caso relatado pelo
 * usuário (23/11/2026): as manobras do 7º nível do Mestre da Batalha mostravam as do 3º.
 */
const p24 = SRD["2024"];

const options = (s: CharacterState, pack: ContentPack, id: string) => {
  const c = collect(s, pack);
  const choice = c.choices.find((x) => x.choice.id === id)!.choice;
  return choiceOptions(choice, pack, c, s);
};

const champion = (choices: Record<string, string[]> = {}) =>
  character({
    edition: "2024",
    classId: "fighter",
    level: 7,
    subclassId: "champion",
    hitPointRolls: [null, null, null, null, null, null],
    race: { raceId: "dwarf", subraceId: null, size: "medium" },
    backgroundId: "soldier",
    abilityScores: { method: "standard-array", base: scores(15, 13, 14, 8, 12, 10) },
    backgroundAbilityBonuses: { str: 2, con: 1 },
    choices: { "fighter-fighting-style": ["defense"], ...choices },
  });

describe("Escolhas que não repetem (B-25)", () => {
  it("Estilo de Luta Adicional não oferece o estilo que o Guerreiro já tem", () => {
    const s = champion();
    expect(options(s, p24, "champion-additional-fighting-style")).not.toContain("defense");
    expect(options(s, p24, "champion-additional-fighting-style")).toContain("archery");
    // A própria escolha continua vendo o que ela tem.
    expect(options(s, p24, "fighter-fighting-style")).toContain("defense");
  });

  it("listas iguais em níveis diferentes (manobras): as do nível anterior não aparecem de novo", () => {
    // Lista de manobras como a que vem do livro (M33): uma escolha por nível, com as mesmas opções.
    const opts = ["a", "b", "c", "d", "e", "f"].map((id) => ({
      id,
      name: { pt: id, en: id },
      effects: [],
      mechanics: "complete",
    }));
    const fighter = p24.classes.find((c) => c.id === "fighter")!;
    const pack: ContentPack = {
      ...p24,
      classes: p24.classes.map((c) =>
        c !== fighter
          ? c
          : {
              ...c,
              features: [
                ...c.features,
                ...[3, 7].map((level) =>
                  FeatureSchema.parse({
                    id: `manobras-escolha-${level}`,
                    name: { pt: "Manobras", en: "Maneuvers" },
                    level,
                    effects: [],
                    choices: [
                      {
                        id: `manobras-${level}`,
                        type: "option",
                        label: { pt: "Manobras", en: "Maneuvers" },
                        choose: level === 3 ? 3 : 2,
                        classId: "fighter",
                        options: opts,
                      },
                    ],
                    mechanics: "complete",
                  }),
                ),
              ].sort((a, b) => a.level - b.level),
            },
      ),
    };
    const s = champion({ "manobras-3": ["a", "b", "c"] });
    expect(options(s, pack, "manobras-7")).toEqual(["d", "e", "f"]);
    // Repetir continua recusado pela validação.
    const dup = { ...s, choices: { ...s.choices, "manobras-7": ["a", "d"] } };
    expect(deriveSheet(dup, pack).issues.map((i) => i.code)).toContain("option-repeated");
  });
});
