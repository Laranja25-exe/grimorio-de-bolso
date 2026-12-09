import { SRD } from "@dnd/content-srd";
import { CharacterStateSchema, CHARACTER_SCHEMA_VERSION, deriveSheet, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";

/*
 * Listas de opções do livro com mecânica (0.5.19). Só nomes (como o leitor tira do Livro do Jogador);
 * nenhum texto de livro.
 */
const list = (kind: "invocations" | "metamagic", classId: string, names: string[]): BookContent => ({
  bookId: "b",
  bookTitle: "LdJ",
  kind: "options",
  entityId: `${classId}/${kind}`,
  page: 1,
  label: null,
  status: "extracted",
  data: {
    id: `livro-${kind}`,
    edition: "2014",
    kind,
    classId,
    subclassId: null,
    name: { pt: kind, en: kind },
    options: names.map((pt, i) => ({ id: `o${i}`, name: { pt, en: pt }, effects: [], mechanics: "pending" })),
  },
});
const pack = mergeBookContent("2014", [
  list("invocations", "warlock", [
    "Explosão Agonizante",
    "Visão Diabólica",
    "Influência Enganadora",
    "Armadura de Sombras",
    "Lança Mística",
  ]),
  list("metamagic", "sorcerer", ["Magia Acelerada", "Magia Sutil"]),
]);
const warlock = (choices: Record<string, string[]>) =>
  CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000b1",
    name: "Nox",
    edition: "2014",
    classes: [{ classId: "warlock", level: 2, subclassId: "fiend", hitPointRolls: [null] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "manual", base: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 } },
    backgroundAbilityBonuses: null,
    choices,
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });

describe("Invocações do livro com mecânica", () => {
  it("Visão Diabólica dá visão no escuro de 36 m; Influência Enganadora dá Enganação e Persuasão", () => {
    const sheet = deriveSheet(warlock({ "livro-invocations-2": ["o1", "o2"] }), pack);
    expect(sheet.darkvisionFt).toBe(120);
    expect(sheet.skills.deception?.proficient && sheet.skills.persuasion?.proficient).toBe(true);
    expect(sheet.pending.map((p) => p.source.id)).not.toContain("warlock/eldritch-invocations");
  });

  it("Armadura de Sombras: Armadura Arcana sempre preparada", () => {
    const sheet = deriveSheet(warlock({ "livro-invocations-2": ["o3", "o4"] }), pack);
    expect(sheet.spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain("mage-armor");
  });

  it("a Metamagia do livro não repete a do conteúdo aberto", () => {
    const sorcerer = pack.classes.find((c) => c.id === "sorcerer")!;
    expect(sorcerer.features.some((f) => f.id.startsWith("livro-metamagic-escolha-"))).toBe(false);
    expect(SRD["2014"].classes.find((c) => c.id === "sorcerer")!.features.length).toBe(
      sorcerer.features.length,
    );
  });
});
