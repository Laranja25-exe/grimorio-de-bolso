// @vitest-environment jsdom
import "../../test/setup-dom";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import {
  DEFAULT_SHEET_PREFS,
  moveTab,
  parseSheetPrefs,
  toggleSection,
  toggleTab,
  visibleTabs,
} from "../../app/sheetPrefs";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

const lia = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d9",
  name: "Lia",
  edition: "2024",
  classes: [{ classId: "druid", level: 1, subclassId: null, hitPointRolls: [] }],
  race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
  backgroundId: "sage",
  abilityScores: { method: "standard-array", base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 } },
  backgroundAbilityBonuses: { wis: 2, con: 1 },
  choices: {
    "elf-keen-senses": ["perception"],
    "druid-skills": ["insight", "nature"],
    "creation-languages": ["elvish", "halfling"],
    "druid-primal-order": ["warden"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
};

describe("Organização da ficha — regras (B-23)", () => {
  it("lê com segurança: ignora o que não conhece, completa a ordem e nunca esconde a Principal", () => {
    expect(parseSheetPrefs(null)).toEqual(DEFAULT_SHEET_PREFS);
    const p = parseSheetPrefs({
      order: ["spells", "x", "spells", "main"],
      hiddenTabs: ["main", "story", "nada"],
      hiddenSections: ["roll", "???"],
    });
    expect(p.order).toEqual(["spells", "main", "combat", "inventory", "features", "story"]);
    expect(p.hiddenTabs).toEqual(["story"]);
    expect(p.hiddenSections).toEqual(["roll"]);
    expect(visibleTabs(p)).toEqual(["spells", "main", "combat", "inventory", "features"]);
  });

  it("mover, esconder e mostrar", () => {
    let p = moveTab(DEFAULT_SHEET_PREFS, "spells", -1);
    expect(p.order.slice(0, 3)).toEqual(["main", "spells", "combat"]);
    expect(moveTab(p, "main", -1)).toBe(p); // já é a primeira
    p = toggleTab(p, "inventory", false);
    expect(toggleTab(p, "main", false).hiddenTabs).not.toContain("main");
    expect(toggleTab(p, "inventory", true).hiddenTabs).toEqual([]);
    expect(toggleSection(p, "pending", false).hiddenSections).toEqual(["pending"]);
  });
});

describe("Organização da ficha pela interface (B-23)", () => {
  it("na Aparência: troca a ordem, esconde aba e seção; a ficha segue e o perfil lembra", async () => {
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await storage.setPreference(profile.id, "appearance", {
      style: "bosque",
      mode: "dark",
      accent: "theme",
      custom: { light: null, dark: null },
    });
    await new CharacterService(storage).create(profile.id, lia);
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Lia / }));
    await screen.findByRole("heading", { name: /Lia/, level: 1 });
    expect(screen.getByRole("heading", { name: "Rolagem" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Aparência" }));
    const editor = screen.getByRole("region", { name: "Ficha: abas e seções" });
    expect((await axe.run(editor)).violations.map((v) => v.id)).toEqual([]);
    expect(within(editor).getByRole("button", { name: "Mover Principal para cima" })).toBeDisabled();
    await user.click(within(editor).getByRole("button", { name: "Mover Magias para cima" }));
    await user.click(within(editor).getByRole("checkbox", { name: "Mostrar a aba Inventário" }));
    await user.click(
      within(editor).getByRole("checkbox", { name: "Painel de rolagem (visuais com pacote)" }),
    );
    expect(await screen.findByText("Organização da ficha salva.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Voltar" }));

    const tabs = () => screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs()).toEqual(["Principal", "Magias", "Combate", "Características", "Personalidade e História"]);
    expect(screen.queryByRole("heading", { name: "Rolagem" })).toBeNull();
    expect(await storage.getPreference(profile.id, "sheet-layout")).toEqual({
      order: ["main", "spells", "combat", "inventory", "features", "story"],
      hiddenTabs: ["inventory"],
      hiddenSections: ["roll"],
    });

    // Abrindo de novo, o perfil lembra.
    cleanup();
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Lia / }));
    await screen.findByRole("heading", { name: /Lia/, level: 1 });
    expect(tabs()).toEqual(["Principal", "Magias", "Combate", "Características", "Personalidade e História"]);

    // Voltar ao padrão.
    await user.click(screen.getByRole("button", { name: "Aparência" }));
    await user.click(screen.getByRole("button", { name: "Voltar ao padrão" }));
    await screen.findByText("Organização da ficha salva.");
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(tabs()).toHaveLength(6);
    expect(screen.getByRole("heading", { name: "Rolagem" })).toBeInTheDocument();
  });
});
