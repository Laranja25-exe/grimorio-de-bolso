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

/** Grog, Bárbaro 2014 nível 11 (Furioso), FOR 20. */
const grog = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000b1",
  name: "Grog",
  edition: "2014",
  classes: [
    {
      classId: "barbarian",
      level: 11,
      subclassId: "berserker",
      hitPointRolls: [null, null, null, null, null, null, null, null, null, null],
    },
  ],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "manual", base: { str: 17, dex: 14, con: 16, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "barbarian-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "barbarian-asi-4": ["str", "str"],
    "barbarian-asi-8": ["con", "con"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  ...extra,
});

async function openSheet(user: User, state: object, rng?: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(rng ? <App storage={storage} rng={rng} /> : <App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Grog Humano/ }));
  await screen.findByRole("heading", { name: "Grog" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { stored };
}
const lastTotal = () =>
  screen.getByRole("region", { name: "Rolagens" }).querySelector(".dice-last .roll-total")!.textContent;
const inCombat = {
  combat: { round: 1, initiative: 12, used: { action: false, bonus: false, reaction: false }, movedFt: 0 },
};

describe("Fúria do Bárbaro (pela interface)", () => {
  it("entra em Fúria, ataca descuidadamente com vantagem e encerra", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, grog(inCombat), fixed(4, 15));
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const rage = screen.getByRole("region", { name: "Fúria" });
    await user.click(within(rage).getByRole("button", { name: "Entrar em Fúria" }));
    expect(await screen.findByText("Entrou em Fúria.")).toBeInTheDocument();
    expect(within(rage).getByText("Em Fúria: 10 rodadas restantes.")).toBeInTheDocument();
    const s = await stored();
    expect(s.rage).toEqual({ rounds: 10, frenzy: false });
    expect(s.combat!.used.bonus).toBe(true);

    await user.click(within(rage).getByRole("button", { name: "Ataque Descuidado" }));
    expect(await within(rage).findByText(/vantagem nos seus ataques com Força/)).toBeInTheDocument();
    const attacks = screen.getByRole("region", { name: "Ataques" });
    await user.click(
      within(attacks).getByRole("button", { name: "Rolar acerto do ataque: Ataque desarmado" }),
    );
    expect(lastTotal()).toBe("24"); // vantagem: 4 e 15, fica 15; +5 FOR +4 proficiência

    await user.click(within(rage).getByRole("button", { name: "Encerrar Fúria" }));
    expect(await screen.findByText("A Fúria terminou.")).toBeInTheDocument();
    expect((await stored()).rage).toBeNull();
  });

  it("Fúria Implacável: cai a 0 PV em Fúria, passa no teste e volta com 1 PV", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(
      user,
      grog({ rage: { rounds: 5, frenzy: false }, hitPoints: { current: 6, temporary: 0 } }),
    );
    const health = screen.getByRole("region", { name: "Dano e cura" });
    await user.type(within(health).getByLabelText("Quantidade"), "20");
    await user.click(within(health).getByRole("button", { name: "Sofrer dano" }));
    const prompt = await within(health).findByRole("group", { name: "Fúria Implacável" });
    await user.click(within(prompt).getByRole("button", { name: "Passei no teste" }));
    expect(await screen.findByText("Fúria Implacável: voltou com 1 PV.")).toBeInTheDocument();
    const s = await stored();
    expect(s.hitPoints.current).toBe(1);
    expect(s.relentlessUses).toBe(1);
    expect(s.rage).not.toBeNull();
  });
});
