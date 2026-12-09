import type { ContentPack } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { collect, choiceOptions, validate } from "../src";
import { character, scores } from "./helpers";

// Lista de opções INVENTADA presa ao Bruxo 2014 (como as Invocações lidas do livro no M33).
const opt = (id: string, extra: object = {}) => ({
  id,
  name: { pt: id, en: id },
  effects: [],
  mechanics: "pending" as const,
  ...extra,
});
const options = [
  opt("op-a"),
  opt("op-b"),
  opt("op-nivel-5", { prerequisite: { minLevel: 5, text: "Pacto Inventado" } }),
  opt("op-repetivel", { repeatable: true }),
];
const pack: ContentPack = {
  ...SRD["2014"],
  classes: SRD["2014"].classes.map((c) =>
    c.id !== "warlock"
      ? c
      : {
          ...c,
          features: [
            ...c.features,
            ...[
              [2, 2],
              [5, 1],
            ].map(([level, n]) => ({
              id: `lista-teste-escolha-${level}`,
              name: { pt: "Lista", en: "List" },
              level: level!,
              effects: [],
              choices: [
                {
                  id: `lista-teste-${level}`,
                  type: "option" as const,
                  label: { pt: "Lista de Teste", en: "Test List" },
                  choose: n!,
                  classId: "warlock",
                  options,
                },
              ],
              mechanics: "complete" as const,
            })),
          ],
        },
  ),
};

const warlock = (level: number, choices: Record<string, string[]>) =>
  character({
    edition: "2014",
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "manual", base: scores(10, 14, 14, 10, 12, 16) },
    choices,
    classId: "warlock",
    subclassId: level >= 1 ? "fiend" : null,
    level,
  });
const codes = (level: number, choices: Record<string, string[]>) =>
  validate(warlock(level, choices), pack, collect(warlock(level, choices), pack))
    .filter((i) => i.path.startsWith("choices.lista-teste"))
    .map((i) => `${i.path}:${i.code}`);

describe("listas de opções com várias escolhas e pré-requisitos (M33)", () => {
  it("cobra a quantidade de cada nível", () => {
    expect(codes(2, { "lista-teste-2": ["op-a"] })).toEqual(["choices.lista-teste-2:choice-count"]);
    expect(codes(2, { "lista-teste-2": ["op-a", "op-b"] })).toEqual([]);
  });

  it("só oferece a opção quando a classe tem o nível do pré-requisito", () => {
    const st = warlock(2, {});
    const col = collect(st, pack);
    const choice = col.choices.find((c) => c.choice.id === "lista-teste-2")!.choice;
    expect(choiceOptions(choice, pack, col, st)).not.toContain("op-nivel-5");
    expect(codes(2, { "lista-teste-2": ["op-a", "op-nivel-5"] })).toEqual([
      "choices.lista-teste-2:choice-not-allowed",
    ]);
    expect(codes(5, { "lista-teste-2": ["op-a", "op-b"], "lista-teste-5": ["op-nivel-5"] })).toEqual([]);
  });

  it("a mesma opção não vale duas vezes, a não ser que seja repetível", () => {
    expect(codes(5, { "lista-teste-2": ["op-a", "op-b"], "lista-teste-5": ["op-a"] })).toEqual([
      "choices.lista-teste-5:option-repeated",
    ]);
    expect(
      codes(5, { "lista-teste-2": ["op-a", "op-repetivel"], "lista-teste-5": ["op-repetivel"] }),
    ).toEqual([]);
  });
});
