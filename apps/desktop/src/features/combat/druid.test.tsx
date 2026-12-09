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

/** Vex, Druida 2014 nível 2 (Círculo da Terra), SAB 18. */
const vex = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000c5",
  name: "Vex",
  edition: "2014",
  classes: [{ classId: "druid", level: 2, subclassId: "land", hitPointRolls: [null] }],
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
  "druid-skills": ["nature", "perception"],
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

describe("Forma Selvagem (pela interface)", () => {
  it("procura a fera, assume a forma, os ataques mudam e o dano sai dos PV da forma", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, vex());
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const panel = screen.getByRole("region", { name: "Forma Selvagem" });
    expect(
      within(panel).getByText(/ND máx. 1\/4 · sem voo · sem natação · até 1 hora · ação · 2\/2 usos/),
    ).toBeInTheDocument();
    await user.type(within(panel).getByLabelText("Procurar fera"), "lobo");
    await user.click(within(panel).getByRole("button", { name: "Assumir a forma de Lobo" }));
    expect(await screen.findByText("Forma Selvagem: Lobo.")).toBeInTheDocument();
    expect(within(panel).getByText("PV da forma: 11/11")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Ataques" })).getByText("Mordida")).toBeInTheDocument();
    expect((await stored()).wildShape).toEqual({ beastId: "wolf", hp: 11 });

    await user.click(screen.getByRole("tab", { name: "Principal" }));
    const health = screen.getByRole("region", { name: "Dano e cura" });
    await user.type(within(health).getByLabelText("Quantidade"), "5");
    await user.click(within(health).getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText(/PV da Forma Selvagem: 11 → 6\./)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Combate" }));
    await user.click(screen.getByRole("button", { name: "Voltar à forma normal" }));
    expect(await screen.findByText("Voltou à forma normal.")).toBeInTheDocument();
    expect((await stored()).wildShape).toBeNull();
  });
});
