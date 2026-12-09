// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Maga 20 (2014, Escola de Evocação) com o grimório de teste; nome de mentira. */
const mira = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-00000000a020",
  name: "Mira",
  edition: "2014",
  classes: [{ classId: "wizard", level: 20, subclassId: "evocation", hitPointRolls: Array(19).fill(null) }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "manual", base: { str: 8, dex: 14, con: 14, int: 16, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "wizard-skills": ["arcana", "history"],
    "wizard-asi-4": ["int", "int"],
    "wizard-asi-8": ["con", "con"],
    "wizard-asi-12": ["dex", "dex"],
    "wizard-asi-16": ["wis", "wis"],
    "wizard-asi-19": ["cha", "cha"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  spells: ["fire-bolt", "magic-missile", "scorching-ray", "fireball", "lightning-bolt"].map((spellId) => ({
    spellId,
    classId: "wizard",
    prepared: spellId === "scorching-ray",
    favorite: false,
    note: "",
  })),
};

async function openSheet(user: ReturnType<typeof userEvent.setup>) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, mira);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Mira / }));
  await screen.findByRole("heading", { name: "Mira" });
  await user.click(screen.getByRole("tab", { name: "Magias" }));
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { stored };
}

describe("Mago pela interface", () => {
  it("marca Assinatura Mágica, conjura sem espaço e a Sobrecarga cobra no 2º uso", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user);
    await user.selectOptions(screen.getAllByLabelText("Magia de 3º círculo")[0]!, "Bola de Fogo");
    expect(await screen.findByText("Assinatura Mágica: Bola de Fogo.")).toBeInTheDocument();
    expect((await stored()).spells.find((s) => s.spellId === "fireball")!.mark).toBe("signature-spells");

    await user.click(screen.getAllByRole("button", { name: "Conjurar Bola de Fogo" })[0]!);
    expect(screen.getByLabelText("Sem espaço (Assinatura Mágica)")).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Conjurar" }));
    expect(
      await screen.findByText(/Bola de Fogo conjurada sem espaço \(Assinatura Mágica\)/),
    ).toBeInTheDocument();
    expect((await stored()).spellSlotsSpent).toEqual({});

    // Sobrecarga: Raio Ardente (preparada) com espaço de 2º — o primeiro uso é livre, o segundo custa.
    for (const cost of [null, "4d12"]) {
      await user.click(screen.getAllByRole("button", { name: "Conjurar Raio Ardente" })[0]!);
      await user.click(screen.getByLabelText("Sobrecarga: dano máximo"));
      await user.click(screen.getByRole("button", { name: "Conjurar" }));
      await screen.findAllByText(/Sobrecarga: dano máximo/);
      if (cost) expect(screen.getByText(new RegExp(`você sofre ${cost} Necrótico`))).toBeInTheDocument();
      else expect(screen.queryByText(/você sofre/)).toBeNull();
    }
  });
});
