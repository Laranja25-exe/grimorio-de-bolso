import { SRD } from "@dnd/content-srd";
import {
  CharacterStateSchema,
  CHARACTER_SCHEMA_VERSION,
  collect,
  deriveSheet,
  emptyDetails,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";

/*
 * Mestre da Batalha lido do livro (nomes e níveis como o leitor do livro produz; nenhum texto de livro).
 * As regras vêm de BOOK_SUBCLASS_MECHANICS, conferidas nos Livros do Jogador (04/12/2026).
 */
const feature = (id: string, pt: string, level: number) => ({
  id: `livro-mestre-de-batalha-${id}`,
  name: { pt, en: pt },
  level,
  effects: [],
  choices: [],
  mechanics: "pending" as const,
});
const subclass = (edition: "2014" | "2024"): BookContent => ({
  bookId: "b",
  bookTitle: "LdJ",
  kind: "subclass",
  entityId: "fighter/livro-mestre-de-batalha",
  page: 1,
  label: null,
  status: "extracted",
  data: {
    classId: "fighter",
    subclass: {
      id: "livro-mestre-de-batalha",
      name: { pt: edition === "2014" ? "Mestre de Batalha" : "Mestre da Batalha", en: "Battle Master" },
      features: [
        feature("superioridade", "Superioridade em Combate", 3),
        feature("estudioso", "Estudioso da Guerra", 3),
        feature("inimigo", "Conheça Seu Inimigo", 7),
        feature("aprimorada", "Superioridade em Combate Aprimorada", 10),
        feature("implacavel", "Implacável", 15),
      ],
    },
  },
});
const maneuvers = (edition: "2014" | "2024"): BookContent => ({
  bookId: "b",
  bookTitle: "LdJ",
  kind: "options",
  entityId: "livro-manobras",
  page: 2,
  label: null,
  status: "extracted",
  data: {
    id: "livro-manobras",
    edition,
    kind: "maneuvers",
    classId: "fighter",
    subclassId: "livro-mestre-de-batalha",
    name: { pt: "Manobras", en: "Maneuvers" },
    options: ["Aparar", "Derrubar", "Ataque de Precisão", "Contra-Atacar", "Desarmar"].map((pt) => ({
      id: `livro-${pt
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z]/g, "")}`,
      name: { pt, en: pt },
      effects: [],
      mechanics: "pending" as const,
    })),
  },
});

const blade = (edition: "2014" | "2024", level: number, choices: Record<string, string[]>) =>
  CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000bb",
    name: "Blade",
    edition,
    classes: [{ classId: "fighter", level, subclassId: "livro-mestre-de-batalha", hitPointRolls: [] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: { str: 17, dex: 14, con: 14, int: 8, wis: 12, cha: 10 } },
    backgroundAbilityBonuses: null,
    choices,
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });

describe("Mestre da Batalha do livro: dados, CD, manobras e o que é da mesa", () => {
  it("2014 nível 10: cinco Dados de Superioridade d10, CD 8 + 4 (prof.) + 4 (Força 18 com +1 de Humano) = 16, manobras viram ações", () => {
    const pack = mergeBookContent("2014", [subclass("2014"), maneuvers("2014")]);
    const s = blade("2014", 10, {
      "livro-manobras-3": ["livro-aparar", "livro-derrubar", "livro-ataquedeprecisao"],
      "livro-manobras-7": ["livro-contraatacar", "livro-desarmar"],
    });
    const sheet = deriveSheet(s, pack);
    const dice = sheet.resources.find((r) => r.id === "superiority-dice")!;
    expect([dice.max, dice.die, dice.shortRest]).toEqual([5, 10, "all"]);
    expect(sheet.featureDcs.find((d) => d.id === "maneuver-dc")!.value.total).toBe(16);
    expect(sheet.maneuvers.map((m) => m.name.pt)).toEqual([
      "Aparar",
      "Derrubar",
      "Ataque de Precisão",
      "Contra-Atacar",
      "Desarmar",
    ]);
    expect(sheet.manual.map((m) => m.name.pt)).toContain("Conheça Seu Inimigo");
    const pending = sheet.pending.map((p) => p.source.name.pt);
    for (const n of [
      "Superioridade em Combate",
      "Conheça Seu Inimigo",
      "Superioridade em Combate Aprimorada",
    ])
      expect(pending).not.toContain(n);
    // Estudioso da Guerra: uma ferramenta de artesão.
    const tool = collect(s, pack).choices.find((c) => c.choice.id === "battle-master-student-of-war-tool");
    expect(tool?.choice).toMatchObject({ kind: "tool", choose: 1 });
  });

  it("dados por nível: 4 d8 no 3º, 5 no 7º, d10 no 10º, 6 no 15º, d12 no 18º", () => {
    const pack = mergeBookContent("2014", [subclass("2014")]);
    const at = (lvl: number) =>
      deriveSheet(blade("2014", lvl, {}), pack).resources.find((r) => r.id === "superiority-dice")!;
    expect([3, 7, 10, 15, 18].map((l) => [at(l).max, at(l).die])).toEqual([
      [4, 8],
      [5, 8],
      [5, 10],
      [6, 10],
      [6, 12],
    ]);
  });

  it("2024: Estudioso da Guerra também dá uma perícia da lista do Guerreiro", () => {
    const pack = mergeBookContent("2024", [subclass("2024")]);
    const ids = collect(blade("2024", 3, {}), pack).choices.map((c) => c.choice.id);
    expect(ids).toEqual(
      expect.arrayContaining(["battle-master-student-of-war-tool", "battle-master-student-of-war-skill"]),
    );
  });

  it("sem livro, nada muda no SRD", () => {
    expect(SRD["2014"].classes.find((c) => c.id === "fighter")!.subclasses.map((s) => s.id)).toEqual([
      "champion",
    ]);
  });
});
