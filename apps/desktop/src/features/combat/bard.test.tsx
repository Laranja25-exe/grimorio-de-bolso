// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("acabaram os valores do dado de teste");
    return v;
  },
});

/** Vex, Barda 2014 nível 3 (Colégio do Conhecimento), CAR 18. */
const vex = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000c3",
  name: "Vex",
  edition: "2014",
  classes: [{ classId: "bard", level: 3, subclassId: "lore", hitPointRolls: [null, null] }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "manual", base: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 17 } },
  backgroundAbilityBonuses: null,
  choices: CHOICES,
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  ...extra,
});
const CHOICES: Record<string, string[]> = {
  "human-language": ["elvish"],
  "acolyte-languages": ["dwarvish", "celestial"],
  "bard-skills": ["performance", "persuasion", "deception"],
  "bard-instruments": ["lute", "flute", "drum"],
  "bard-expertise-3": ["performance", "persuasion"],
  "lore-bonus-proficiencies": ["arcana", "history", "investigation"],
};

async function openSheet(user: User, state: object, rng?: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(rng ? <App storage={storage} rng={rng} /> : <App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Vex Humano/ }));
  await screen.findByRole("heading", { name: "Vex" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { stored };
}

describe("Ações de classe do Bardo (pela interface)", () => {
  it("dá Inspiração de Bardo e usa Palavras de Interrupção (reação, rola o dado)", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, vex(), fixed(5));
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const panel = screen.getByRole("region", { name: "Ações de classe" });
    expect(within(panel).getByText(/Ação bônus · 4\/4 · d6/)).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Usar Dar Inspiração de Bardo" }));
    expect(await screen.findByText("Dar Inspiração de Bardo: usado.")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Usar Palavras de Interrupção" }));
    expect(await screen.findByText("Palavras de Interrupção: d6 = 5.")).toBeInTheDocument();
    expect((await stored()).resources["bardic-inspiration"]).toBe(2);
  });
});
