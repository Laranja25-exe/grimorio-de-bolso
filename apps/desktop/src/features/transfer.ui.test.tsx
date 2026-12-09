// @vitest-environment jsdom
import "../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";
import { CharacterService } from "../application/characters";
import { MemoryStorage } from "../data/memory-storage";

const aldric = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-00000000000a",
  name: "Aldric",
  edition: "2014",
  classes: [{ classId: "fighter", level: 1, subclassId: null, hitPointRolls: [] }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
  },
  hitPoints: { current: 9, temporary: 0 },
  details: emptyDetails(),
};

describe("Exportar e importar pela interface", () => {
  it("exporta a ficha para um arquivo e importa de volta como cópia", async () => {
    const user = userEvent.setup();
    let lastSaved = "";
    const storage = new MemoryStorage({
      dialogs: {
        savePath: async (suggested) => (lastSaved = `/pendrive/${suggested}`),
        openFile: async () => lastSaved,
      },
    });
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, aldric);
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));

    await user.click(await screen.findByRole("button", { name: "Ações de Aldric" }));
    await user.click(screen.getByRole("menuitem", { name: "Exportar ficha (JSON)" }));
    expect(await screen.findByText("Ficha exportada: /pendrive/Aldric (D&D 2014).json")).toBeInTheDocument();
    expect(JSON.parse(storage.files.get(lastSaved)!)).toMatchObject({
      format: "dnd-companion/character",
      edition: "2014",
      character: { name: "Aldric", hitPoints: { current: 9 } },
    });

    await user.click(screen.getByRole("button", { name: "Importar personagem" }));
    expect(await screen.findByText("Aldric (importado) foi importado.")).toBeInTheDocument();
    expect(await screen.findByText("2 personagens")).toBeInTheDocument(); // a lista recarrega depois da mensagem
  });

  it("arquivo adulterado: mostra o motivo e não importa nada", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage({ dialogs: { openFile: async () => "/x.json" } });
    storage.files.set(
      "/x.json",
      '{"format":"dnd-companion/character","formatVersion":1,"checksum":"sha256:0"}',
    );
    const profile = await storage.createProfile("Rafa", null);
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: "Importar personagem" }));
    expect(await screen.findByText(/verificação de integridade falhou/)).toBeInTheDocument();
    expect(await storage.listCharacters(profile.id, true)).toEqual([]);
  });
});

describe("Backup e restauração pela interface (cenário obrigatório)", () => {
  it("backup → excluir o perfil → restaurar: personagem e PV de volta, em um perfil novo", async () => {
    const user = userEvent.setup();
    // 1ª escolha: onde salvar o backup; 2ª: a pasta do backup a restaurar (como o usuário faria).
    const folders = ["/pendrive", "/pendrive/DnDCompanion-Rafa"];
    const storage = new MemoryStorage({ dialogs: { pickFolder: async () => folders.shift() ?? null } });
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, aldric);
    render(<App storage={storage} />);

    await user.click(await screen.findByRole("button", { name: "Ações do perfil Rafa" }));
    await user.click(screen.getByRole("menuitem", { name: "Fazer backup" }));
    expect(
      await screen.findByText(
        "Backup de Rafa concluído e verificado (1 personagem): /pendrive/DnDCompanion-Rafa",
      ),
    ).toBeInTheDocument();

    // Exclui o perfil original (arquivar → excluir, com confirmação)
    await user.click(screen.getByRole("button", { name: "Ações do perfil Rafa" }));
    await user.click(screen.getByRole("menuitem", { name: "Arquivar" }));
    await user.click(screen.getByLabelText("Mostrar perfis arquivados"));
    await user.click(await screen.findByRole("button", { name: "Ações do perfil Rafa" }));
    await user.click(screen.getByRole("menuitem", { name: "Excluir definitivamente" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Excluir definitivamente" }),
    );
    await waitFor(async () => expect(await storage.listProfiles(true)).toEqual([]));

    await user.click(screen.getByRole("button", { name: "Restaurar backup" }));
    expect(
      await screen.findByText('Backup restaurado como o perfil "Rafa (restaurado)".'),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa (restaurado)" }));
    await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
    expect(await screen.findByLabelText("PV atuais")).toHaveValue(9);
  });
});
