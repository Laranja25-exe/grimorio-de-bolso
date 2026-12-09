// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Lia, Druida 5 (2024), antecedente Sábio → Iniciado em Magia (Mago). INT 12, proficiência +3. */
const lia = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d7",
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
};

async function open(style?: string) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  if (style)
    await storage.setPreference(profile.id, "appearance", {
      style,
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
  await user.click(screen.getByRole("tab", { name: "Magias" }));
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { user, stored };
}

describe("Iniciado em Magia pela interface (B-21)", () => {
  it("escolhe o atributo, pega as magias de Mago e conjura uma vez sem espaço, depois com espaço", async () => {
    const { user, stored } = await open();
    expect(screen.getByText("Escolha para usar as magias do talento.")).toBeInTheDocument();
    const setup = screen.getByRole("group", { name: "Iniciado em Magia (Mago)" });
    expect((await axe.run(setup)).violations.map((v) => v.id)).toEqual([]);

    await user.selectOptions(within(setup).getByLabelText("Atributo de conjuração"), "int");
    expect(await screen.findByText("Iniciado em Magia: atributo Inteligência.")).toBeInTheDocument();
    expect((await stored()).featSpells).toEqual({ "magic-initiate": { list: null, ability: "int" } });
    expect(
      screen.getByRole("button", { name: /^CD de magia \(Iniciado em Magia \(Mago\)\): 12/ }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Adicionar para"), "magic-initiate");
    const box = screen.getByRole("searchbox");
    await user.type(box, "Mísseis Mágicos");
    await user.click(screen.getByRole("button", { name: "Adicionar Mísseis Mágicos" }));
    await screen.findByText("Mísseis Mágicos: adicionada.");
    expect((await stored()).spells).toEqual([
      expect.objectContaining({ spellId: "magic-missile", classId: "magic-initiate" }),
    ]);

    await user.click(screen.getAllByRole("button", { name: "Conjurar Mísseis Mágicos" })[0]!);
    let form = screen.getByRole("group", { name: "Conjurar Mísseis Mágicos" });
    expect(within(form).getByRole("radio", { name: "Sem espaço (1 por descanso longo)" })).toBeChecked();
    await user.click(within(form).getByRole("button", { name: "Conjurar" }));
    await screen.findByText(/sem espaço \(talento\)/);
    let s = await stored();
    expect(s.resources["magic-initiate-free-cast"]).toBe(1);
    expect(s.spellSlotsSpent).toEqual({});

    await user.click(screen.getAllByRole("button", { name: "Conjurar Mísseis Mágicos" })[0]!);
    form = screen.getByRole("group", { name: "Conjurar Mísseis Mágicos" });
    expect(
      within(form).getByRole("radio", { name: "Sem espaço — já usada; volta no descanso longo" }),
    ).toBeDisabled();
    expect(within(form).getByRole("radio", { name: "Com espaço" })).toBeChecked();
    await user.click(within(form).getByRole("button", { name: "Conjurar" }));
    await screen.findByText(/com espaço de 1º círculo/);
    s = await stored();
    expect(s.spellSlotsSpent).toEqual({ "1": 1 });
  });

  it("na ficha temática a escolha aparece no painel de conjuração", async () => {
    const { user, stored } = await open("bosque");
    const setup = await screen.findByRole("group", { name: "Iniciado em Magia (Mago)" });
    expect(setup.closest(".tk-casting")).not.toBeNull();
    await user.selectOptions(within(setup).getByLabelText("Atributo de conjuração"), "wis");
    await screen.findByText("Iniciado em Magia: atributo Sabedoria.");
    expect((await stored()).featSpells["magic-initiate"]?.ability).toBe("wis");
  });
});
