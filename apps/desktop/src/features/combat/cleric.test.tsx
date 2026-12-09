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

/** Vex, Clériga 2014 nível 2 (Domínio da Vida), SAB 18. */
const vex = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000c4",
  name: "Vex",
  edition: "2014",
  classes: [{ classId: "cleric", level: 2, subclassId: "life-domain", hitPointRolls: [null] }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "manual", base: { str: 14, dex: 10, con: 14, int: 10, wis: 17, cha: 8 } },
  backgroundAbilityBonuses: null,
  choices: CHOICES,
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  ...extra,
});
const CHOICES: Record<string, string[]> = {
  "human-language": ["elvish"],
  "acolyte-languages": ["dwarvish", "celestial"],
  "cleric-skills": ["medicine", "persuasion"],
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

describe("Canalizar Divindade do Clérigo (pela interface)", () => {
  it("mostra a CD e o total de Preservar a Vida, e gasta o Canalizar Divindade", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, vex());
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const panel = screen.getByRole("region", { name: "Ações de classe" });
    expect(within(panel).getByText(/Ação · 1\/1 · CD 14/)).toBeInTheDocument();
    expect(within(panel).getByText(/10 PV para dividir/)).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Usar Preservar a Vida" }));
    expect(await screen.findByText("Preservar a Vida: usado.")).toBeInTheDocument();
    expect((await stored()).resources["channel-divinity"]).toBe(1);
    expect(within(panel).getByRole("button", { name: "Usar Expulsar Mortos-Vivos" })).toBeDisabled();
  });
});
