// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

const lia = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d5",
  name: "Lia",
  edition: "2024",
  classes: [
    { classId: "druid", level: 5, subclassId: "circle-of-the-land", hitPointRolls: [null, null, null, null] },
  ],
  race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
  backgroundId: "sage",
  abilityScores: { method: "standard-array", base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 } },
  backgroundAbilityBonuses: { wis: 2, con: 1 },
  choices: {
    "elf-keen-senses": ["perception"],
    "druid-skills": ["insight", "nature"],
    "creation-languages": ["elvish", "halfling"],
    "druid-primal-order": ["warden"],
    "druid-feat-4": ["ability-score-improvement"],
    "druid-feat-4-ability": ["wis", "con"],
    "druid-land-terrain": ["temperate"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  spells: [{ spellId: "moonbeam", classId: "druid", prepared: true, favorite: false, note: "" }],
};

async function setup(withBook: boolean) {
  const storage = new MemoryStorage({ dialogs: { openPdf: async () => "C:/LdJ.pdf" } });
  if (withBook) {
    storage.pdfFiles.set("C:/LdJ.pdf", new TextEncoder().encode("%PDF-1.7 x"));
    const book = (await storage.importBook())!;
    await storage.saveBookPages(book.id, 1, [{ number: 1, label: "301", chapter: "Cap. 7", text: "x" }]);
    await storage.updateBook(book.id, { title: "LdJ 2024", edition: "2024", origin: "" });
    // texto inventado; o "3º Círculo" diverge do app (Raio Lunar é de 2º) de propósito
    await storage.saveBookLinks(book.id, [
      { kind: "spell", key: "moonbeam", page: 1, text: "Raio Lunar\n3º Círculo, Evocação\nTexto inventado." },
    ]);
  }
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, lia);
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Lia / }));
  await user.click(await screen.findByRole("tab", { name: "Magias" }));
  await user.click(screen.getAllByRole("button", { name: "Detalhes de Raio Lunar" })[0]!);
  await user.click(screen.getByRole("button", { name: "Texto do livro: Raio Lunar" }));
  return { storage, user };
}

describe("Texto do livro na ficha (M26)", () => {
  it("mostra o trecho com a página impressa, a divergência, e deixa corrigir e validar", async () => {
    const { storage, user } = await setup(true);
    expect(await screen.findByText(/LdJ 2024 · p\. 301/)).toBeInTheDocument();
    expect(screen.getByText("Extraído automaticamente")).toBeInTheDocument();
    expect(screen.getByLabelText("Texto do livro de Raio Lunar")).toHaveTextContent("Texto inventado.");
    expect(screen.getByRole("alert")).toHaveTextContent("círculo: livro diz 3º círculo, app usa 2º círculo");

    await user.click(screen.getByRole("button", { name: "Corrigir o texto" }));
    const box = screen.getByLabelText(/Texto do trecho/);
    await user.clear(box);
    await user.type(box, "Raio Lunar\n2º Círculo, Evocação\nTexto corrigido.");
    await user.click(screen.getByRole("button", { name: "Salvar correção" }));
    expect(await screen.findByText("Revisado")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Validar" }));
    expect(await screen.findByText("Validado")).toBeInTheDocument();
    expect(await storage.findBookLink("2024", "spell", "moonbeam")).toMatchObject({
      status: "validated",
      text: expect.stringContaining("Texto corrigido."),
    });
  });

  it("sem livro da edição: explica como ter o texto", async () => {
    await setup(false);
    const region = await screen.findByText(
      /Sem texto de livro para isto\. Se você tiver um PDF com esta regra \(D&D 2024\)/,
    );
    expect(within(region.parentElement!).queryByRole("button", { name: "Validar" })).toBeNull();
  });
});
