// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { mergeBookContent } from "../../app/services";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import type { BookContent } from "../../data/storage";

/* Manobras pela interface: gasta um Dado de Superioridade, rola o dado e guarda no histórico. */
const fixed = (...values: number[]): Rng => ({ roll: () => values.shift() ?? 1 });
const feature = (id: string, pt: string, level: number) => ({
  id: `livro-mestre-de-batalha-${id}`,
  name: { pt, en: pt },
  level,
  effects: [],
  choices: [],
  mechanics: "pending" as const,
});
const book: BookContent[] = [
  {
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
        name: { pt: "Mestre de Batalha", en: "Battle Master" },
        features: [feature("sup", "Superioridade em Combate", 3), feature("est", "Estudioso da Guerra", 3)],
      },
    },
  },
  {
    bookId: "b",
    bookTitle: "LdJ",
    kind: "options",
    entityId: "livro-manobras",
    page: 2,
    label: null,
    status: "extracted",
    data: {
      id: "livro-manobras",
      edition: "2014",
      kind: "maneuvers",
      classId: "fighter",
      subclassId: "livro-mestre-de-batalha",
      name: { pt: "Manobras", en: "Maneuvers" },
      options: ["Aparar", "Derrubar", "Ataque de Precisão"].map((pt, i) => ({
        id: `livro-m${i}`,
        name: { pt, en: pt },
        effects: [],
        mechanics: "pending" as const,
      })),
    },
  },
];

describe("Manobras na aba Combate", () => {
  it("“Usar” gasta um dado d8, rola e guarda; sem dados, o botão desliga", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage({ dialogs: { openPdf: async () => "C:/livro.pdf" } });
    storage.pdfFiles.set("C:/livro.pdf", new TextEncoder().encode("%PDF-1.7 livro"));
    const b = (await storage.importBook())!;
    await storage.saveBookPages(b.id, 1, [{ number: 1, label: "1", chapter: null, text: "x" }]);
    await storage.updateBook(b.id, { title: "LdJ", edition: "2014", origin: "" });
    await storage.saveBookContent(
      b.id,
      book.map((c) => ({ kind: c.kind, entityId: c.entityId, page: c.page, data: c.data })),
    );
    const profile = await storage.createProfile("Rafa", null);
    const packs = { "2014": mergeBookContent("2014", book), "2024": mergeBookContent("2024", []) };
    await new CharacterService(storage, packs).create(
      profile.id,
      CharacterStateSchema.parse({
        schemaVersion: CHARACTER_SCHEMA_VERSION,
        id: "00000000-0000-4000-8000-0000000000bc",
        name: "Blade",
        edition: "2014",
        classes: [
          {
            classId: "fighter",
            level: 3,
            subclassId: "livro-mestre-de-batalha",
            hitPointRolls: [null, null],
          },
        ],
        race: { raceId: "human", subraceId: null, size: "medium" },
        backgroundId: "acolyte",
        abilityScores: { method: "manual", base: { str: 16, dex: 14, con: 14, int: 8, wis: 12, cha: 10 } },
        backgroundAbilityBonuses: null,
        choices: {
          "fighter-skills": ["athletics", "perception"],
          "human-language": ["elvish"],
          "acolyte-languages": ["dwarvish", "celestial"],
          "fighter-fighting-style": ["defense"],
          "battle-master-student-of-war-tool": ["smiths-tools"],
          "livro-manobras-3": ["livro-m0", "livro-m1", "livro-m2"],
        },
        hitPoints: { current: null, temporary: 0 },
        details: emptyDetails(),
        resources: { "superiority-dice": 3 },
      }),
    );
    render(<App storage={storage} rng={fixed(6)} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Blade Humano/ }));
    await user.click(await screen.findByRole("tab", { name: "Combate" }));
    const panel = screen.getByRole("region", { name: "Manobras" });
    expect(within(panel).getByText(/Dados de Superioridade: 1 de 4 \(d8\)/)).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /^CD das manobras: 13\./ })).toBeInTheDocument();
    await user.click(
      within(panel).getByRole("button", { name: "Usar Derrubar: gasta um Dado de Superioridade e rola d8" }),
    );
    expect(await screen.findByText("Derrubar: Dado de Superioridade gasto (d8 = 6).")).toBeInTheDocument();
    expect(within(panel).getByText(/Dados de Superioridade: 0 de 4/)).toBeInTheDocument();
    for (const b of within(panel).getAllByRole("button", { name: /^Usar / })) expect(b).toBeDisabled();
  });
});
