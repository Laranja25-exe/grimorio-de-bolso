// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import { fileName } from "./PdfActions";
import type { PdfSheet } from "./sheetModel";

// No jsdom não há como desenhar o PDF de verdade (isso é testado em pdf.test.tsx, no Node).
const rendered: PdfSheet[] = [];
const looks: string[] = [];
vi.mock("./render", () => ({
  renderSheetPdf: async (model: PdfSheet, look: string) => {
    rendered.push(model);
    looks.push(look);
    return new TextEncoder().encode("%PDF-1.7 teste");
  },
  pdfImage: async (x: string | null) => x,
}));

const aldric = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000b8",
  name: "Aldric",
  edition: "2014",
  classes: [
    { classId: "fighter", level: 5, subclassId: "champion", hitPointRolls: [null, null, null, null] },
  ],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
    "fighter-asi-4": ["str", "str"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
};

describe("Ficha em PDF pela interface (M24)", () => {
  it("Salvar em PDF grava o arquivo escolhido; Imprimir abre a cópia no leitor de PDF", async () => {
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, aldric);
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Aldric / }));

    await user.click(await screen.findByRole("button", { name: "Salvar em PDF" }));
    expect(await screen.findByText("Ficha salva em /memoria/Aldric.pdf.")).toBeInTheDocument();
    expect(storage.pdfs.has("/memoria/Aldric.pdf")).toBe(true);
    expect(rendered[0]).toMatchObject({ name: "Aldric", edition: "2014", editionLabel: "D&D 2014" });
    expect(rendered[0]!.vitals.find((v) => v.label === "PV atuais / máximos")?.value).toBe("44 / 44");

    await user.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(await screen.findByText(/abriu no leitor de PDF/)).toBeInTheDocument();
    expect(storage.printed.map((p) => p.name)).toEqual(["Aldric"]);
    expect(looks).toEqual(["classic", "classic"]);
  });

  it("na ficha temática o PDF começa no visual do estilo e dá para trocar", async () => {
    looks.length = 0;
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await storage.setPreference(profile.id, "appearance", {
      style: "cripta",
      mode: "dark",
      accent: "theme",
      custom: { light: null, dark: null },
    });
    await new CharacterService(storage).create(profile.id, aldric);
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Aldric / }));
    await user.click(await screen.findByRole("button", { name: /^Mais opções da ficha/ }));
    const select = await screen.findByLabelText("Visual do PDF");
    expect(select).toHaveValue("cripta");
    await user.click(screen.getByRole("button", { name: "Salvar em PDF" }));
    await screen.findByText(/Ficha salva em/);
    await user.selectOptions(screen.getByLabelText("Visual do PDF"), "classic");
    await user.click(screen.getByRole("button", { name: "Salvar em PDF" }));
    await waitFor(() => expect(looks).toEqual(["cripta", "classic"]));
  });

  it("nome de arquivo seguro para o Windows", () => {
    expect(fileName("Lia")).toBe("Lia.pdf");
    expect(fileName('Ka:ra/"x"?')).toBe("Ka_ra__x__.pdf");
    expect(fileName("   ")).toBe("ficha.pdf");
  });
});
