// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Íris, Feiticeira 2014 nível 5 (Linhagem Dracônica), com 3 Pontos de Feitiçaria gastos. */
const iris = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000f5",
  name: "Íris",
  edition: "2014",
  classes: [
    {
      classId: "sorcerer",
      level: 5,
      subclassId: "draconic-bloodline",
      hitPointRolls: [null, null, null, null],
    },
  ],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "manual", base: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 } },
  backgroundAbilityBonuses: null,
  choices: {
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "sorcerer-skills": ["arcana", "persuasion"],
    "sorcerer-dragon-ancestor": ["red"],
    "sorcerer-metamagic": ["quickened", "subtle"],
    "sorcerer-asi-4": ["cha", "cha"],
  },
  hitPoints: { current: null, temporary: 0 },
  resources: { "sorcery-points": 3 },
  details: emptyDetails(),
};

describe("Fonte de Magia (pela interface)", () => {
  it("converte um espaço em pontos e mostra a Metamágica escolhida", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, iris);
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Íris Humano/ }));
    await screen.findByRole("heading", { name: "Íris" });
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const panel = screen.getByRole("region", { name: "Ações de classe" });
    expect(within(panel).getByText("Magia Acelerada")).toBeInTheDocument();
    const font = within(panel).getByRole("group", { name: "Fonte de Magia" });
    expect(within(font).getByText(/2\/5 Pontos de Feitiçaria/)).toBeInTheDocument();
    await user.selectOptions(within(font).getByLabelText(/Espaço → pontos/), "2");
    await user.click(within(font).getByRole("button", { name: "Converter" }));
    expect(await screen.findByText("Espaço de 2º círculo virou 2 Pontos de Feitiçaria.")).toBeInTheDocument();
    const [c] = await storage.listCharacters(profile.id, false);
    const state = CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
    expect(state.resources["sorcery-points"]).toBe(1);
    expect(state.spellSlotsSpent["2"]).toBe(1);
  });
});
