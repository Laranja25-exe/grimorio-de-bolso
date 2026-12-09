// @vitest-environment jsdom
import "../../test/setup-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import { ACCESSIBILITY_PREF } from "../../app/accessibility";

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
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
};

/** Pressiona uma combinação no documento (os atalhos escutam a janela). */
const press = (code: string, mods: { altKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean } = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { code, key: code, ...mods });

async function setup() {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, aldric);
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  return { storage, profile, user };
}

describe("Acessibilidade (M29)", () => {
  it("tamanho do texto, alto contraste e animações: aplicam no documento e ficam salvos no perfil", async () => {
    const { storage, profile, user } = await setup();
    await user.click(await screen.findByRole("button", { name: "Acessibilidade" }));
    await screen.findByRole("heading", { name: "Acessibilidade" });

    await user.click(screen.getByRole("radio", { name: "Grande (130%)" }));
    await user.click(screen.getByRole("checkbox", { name: /Alto contraste/ }));
    await user.click(screen.getByRole("radio", { name: "Reduzir (sem animações)" }));
    const root = document.documentElement;
    expect(root.style.fontSize).toBe("130%");
    expect(root.dataset.contrast).toBe("high");
    expect(root.dataset.motion).toBe("reduce");
    expect(root.style.getPropertyValue("--ink")).toBe("#000000"); // por cima do tema

    expect(await storage.getPreference(profile.id, ACCESSIBILITY_PREF)).toMatchObject({
      textSize: 130,
      highContrast: true,
      motion: "reduce",
    });

    // A tela de Aparência avisa que o alto contraste esconde as cores do tema.
    await user.click(screen.getByRole("button", { name: "Aparência" }));
    expect(await screen.findByText(/O alto contraste está ligado/)).toBeInTheDocument();
  });

  it("pular para o conteúdo é o primeiro item do teclado e leva ao conteúdo", async () => {
    const { user } = await setup();
    await screen.findByRole("heading", { name: /Personagens/ });
    (document.activeElement as HTMLElement | null)?.blur();
    await user.tab();
    const skip = screen.getByRole("link", { name: "Pular para o conteúdo" });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute("href", "#conteudo");
    expect(document.getElementById("conteudo")).toHaveAttribute("tabindex", "-1");
  });

  it("atalhos padrão: Alt+3 abre Magias, Alt+J abre a aba Combate, Alt+K abre Acessibilidade", async () => {
    const { user } = await setup();
    await user.click(await screen.findByRole("button", { name: /^Aldric / }));
    await screen.findByRole("heading", { level: 1, name: "Aldric" });

    expect(screen.getByRole("tab", { name: "Magias" })).toHaveAttribute("aria-keyshortcuts", "Alt+3");
    press("Digit3", { altKey: true });
    expect(screen.getByRole("tab", { name: "Magias" })).toHaveAttribute("aria-selected", "true");
    press("Digit1", { altKey: true });
    expect(screen.getByRole("tab", { name: "Principal" })).toHaveAttribute("aria-selected", "true");

    press("KeyJ", { altKey: true }); // o antigo modo de jogo agora é a aba Combate
    expect(await screen.findByRole("tab", { name: "Combate" })).toHaveAttribute("aria-selected", "true");
    press("Digit1", { altKey: true });
    press("Digit2", { altKey: true });
    expect(await screen.findByRole("tab", { name: "Combate" })).toHaveAttribute("aria-selected", "true");

    press("KeyK", { altKey: true });
    expect(await screen.findByRole("heading", { name: "Acessibilidade" })).toBeInTheDocument();
    // Com uma tela por cima, os atalhos da ficha não mexem na ficha escondida.
    press("Digit4", { altKey: true });
    press("KeyK", { altKey: true });
    expect(await screen.findByRole("tab", { name: "Combate" })).toHaveAttribute("aria-selected", "true");
  });

  it("trocar atalho: recusa reservado e repetido, aceita novo, remove e restaura os padrões", async () => {
    const { storage, profile, user } = await setup();
    await user.click(await screen.findByRole("button", { name: "Acessibilidade" }));
    await screen.findByRole("heading", { name: "Acessibilidade" });

    await user.click(screen.getByRole("button", { name: "Alterar atalho: Abrir Livros" }));
    const capture = screen.getByRole("textbox", { name: "Nova combinação para Abrir Livros" });
    expect(capture).toHaveFocus();
    fireEvent.keyDown(capture, { code: "KeyC", key: "c", ctrlKey: true });
    expect(screen.getByRole("alert")).toHaveTextContent("Ctrl+C é do Windows");
    fireEvent.keyDown(capture, { code: "KeyB", key: "b", altKey: true }); // não abre Backups
    expect(screen.getByRole("alert")).toHaveTextContent("Alt+B já é o atalho de “Abrir Backups”");
    expect(screen.queryByRole("heading", { name: "Backups" })).not.toBeInTheDocument();
    fireEvent.keyDown(capture, { code: "KeyQ", key: "q" });
    expect(screen.getByRole("alert")).toHaveTextContent("Use Ctrl ou Alt");
    fireEvent.keyDown(capture, { code: "KeyL", key: "l", ctrlKey: true, shiftKey: true });

    const row = () => screen.getByRole("row", { name: /Abrir Livros/ });
    expect(await screen.findByText("Ctrl+Shift+L")).toBeInTheDocument();
    expect(row()).toHaveTextContent("Ctrl+Shift+L");
    await waitSaved(storage, profile.id, (s) => s["open.books"] === "Ctrl+Shift+L");
    expect(screen.getByRole("button", { name: "Alterar atalho: Abrir Livros" })).toHaveFocus();

    // O novo atalho funciona; o antigo não faz mais nada.
    press("KeyL", { altKey: true });
    expect(screen.queryByRole("heading", { name: "Biblioteca de livros" })).not.toBeInTheDocument();
    press("KeyL", { ctrlKey: true, shiftKey: true });
    expect(await screen.findByRole("heading", { name: "Biblioteca de livros" })).toBeInTheDocument();
    press("KeyK", { altKey: true });
    await screen.findByRole("heading", { name: "Acessibilidade" });

    await user.click(screen.getByRole("button", { name: "Remover atalho: Aba Combate" }));
    expect(screen.getByRole("row", { name: /Aba Combate/ })).toHaveTextContent("Sem atalho");

    await user.click(screen.getByRole("button", { name: "Restaurar atalhos padrão" }));
    expect(await screen.findByText("Atalhos padrão restaurados.")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Abrir Livros/ })).toHaveTextContent("Alt+L");
    expect(screen.getByRole("row", { name: /Aba Combate/ })).toHaveTextContent("Alt+2");
  });

  it("Esc cancela a captura sem mudar o atalho", async () => {
    const { user } = await setup();
    await user.click(await screen.findByRole("button", { name: "Acessibilidade" }));
    await user.click(await screen.findByRole("button", { name: "Alterar atalho: Aba Magias" }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: /Nova combinação/ }), {
      code: "Escape",
      key: "Escape",
    });
    expect(screen.queryByRole("textbox", { name: /Nova combinação/ })).not.toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Aba Magias/ })).toHaveTextContent("Alt+3");
  });
});

async function waitSaved(
  storage: MemoryStorage,
  profileId: string,
  ok: (s: Record<string, string | null>) => boolean,
) {
  for (let i = 0; i < 50; i++) {
    const raw = (await storage.getPreference(profileId, ACCESSIBILITY_PREF)) as {
      shortcuts?: Record<string, string | null>;
    } | null;
    if (raw?.shortcuts && ok(raw.shortcuts)) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("preferência não foi salva");
}
