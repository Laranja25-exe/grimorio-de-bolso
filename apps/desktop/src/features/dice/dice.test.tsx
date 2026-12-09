// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

/** Dado controlado: devolve os valores na ordem. */
const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("acabaram os valores do dado de teste");
    return v;
  },
});

/** Aldric, cenário 1 (Atletismo +5, iniciativa +2). */
const aldric = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000c3",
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

async function openSheet(user: User, rng: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, aldric);
  render(<App storage={storage} rng={rng} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  return { storage, profile };
}
const tray = () => screen.getByRole("region", { name: "Rolagens" });
const last = () => tray().querySelector(".dice-last")!;

describe("Rolagens pela ficha", () => {
  it("🎲 ao lado da perícia rola pelo motor e grava no histórico do personagem", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, fixed(15));
    await user.click(screen.getByRole("button", { name: "Rolar Atletismo" }));
    expect(within(last() as HTMLElement).getByText("Atletismo")).toBeInTheDocument();
    expect(last().querySelector(".roll-total")!.textContent).toBe("20"); // 15 + 5
    const [entry] = await storage.listRolls(profile.id, aldric.id, 10);
    expect(entry!.data).toMatchObject({
      kind: "d20",
      total: 20,
      dice: [15],
      modifier: 5,
      character: "Aldric",
    });
  });

  it("desvantagem escolhida: dois dados, usa o menor, mostra o motivo e volta para Normal", async () => {
    const user = userEvent.setup();
    await openSheet(user, fixed(15, 4));
    await user.click(within(tray()).getByRole("radio", { name: "Desvantagem" }));
    await user.click(screen.getByRole("button", { name: "Rolar Atletismo" }));
    expect(last().querySelector(".roll-total")!.textContent).toBe("9"); // 4 + 5
    expect(last().querySelector("del")!.getAttribute("aria-label")).toBe("descartado 15");
    expect(within(last() as HTMLElement).getByText("Desvantagem: Escolha do jogador")).toBeInTheDocument();
    expect(within(tray()).getByRole("radio", { name: "Normal" })).toBeChecked();
  });

  it("resistência, teste de atributo e iniciativa também rolam", async () => {
    const user = userEvent.setup();
    await openSheet(user, fixed(10, 10, 20));
    await user.click(screen.getByRole("button", { name: "Rolar resistência de Força" }));
    expect(last().querySelector(".roll-total")!.textContent).toBe("15"); // 10 + 5
    await user.click(screen.getByRole("button", { name: "Rolar teste de Inteligência" }));
    expect(last().querySelector(".roll-total")!.textContent).toBe("9"); // 10 − 1
    await user.click(screen.getByRole("button", { name: "Rolar Iniciativa" }));
    expect(within(last() as HTMLElement).getByText(/20 natural/)).toBeInTheDocument();
  });

  it("dados rápidos e expressões livres; expressão inválida explica o erro", async () => {
    const user = userEvent.setup();
    await openSheet(user, fixed(73, 4, 6));
    await user.click(within(tray()).getByRole("button", { name: "Rolar 1d100" }));
    expect(last().querySelector(".roll-total")!.textContent).toBe("73");
    await user.type(within(tray()).getByLabelText("Expressão"), "2d6+3");
    await user.click(within(tray()).getByRole("button", { name: "Rolar" }));
    expect(last().querySelector(".roll-total")!.textContent).toBe("13");
    await user.clear(within(tray()).getByLabelText("Expressão"));
    await user.type(within(tray()).getByLabelText("Expressão"), "2d");
    await user.click(within(tray()).getByRole("button", { name: "Rolar" }));
    expect(within(tray()).getByRole("alert").textContent).toMatch(/^Expressão inválida/);
  });

  it("rolagem privada não aparece no histórico do perfil; limpar pede confirmação", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, fixed(5, 6));
    await user.click(screen.getByRole("button", { name: "Rolar Atletismo" }));
    await user.click(within(tray()).getByLabelText(/Rolagens privadas/));
    await user.click(screen.getByRole("button", { name: "Rolar Percepção" }));
    await vi_wait(async () => (await storage.listRolls(profile.id, aldric.id, 10)).length === 2);
    expect((await storage.listRolls(profile.id, null, 10)).map((r) => r.data.label)).toEqual([
      { pt: "Atletismo", en: "Athletics" },
    ]);

    await user.click(within(tray()).getByText("Histórico"));
    await user.click(within(tray()).getByRole("button", { name: "Limpar histórico" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Limpar o histórico de Aldric?" });
    await user.click(within(dialog).getByRole("button", { name: "Limpar histórico" }));
    expect(await within(tray()).findByText("2 rolagens apagadas.")).toBeInTheDocument();
    expect(await storage.listRolls(profile.id, aldric.id, 10)).toEqual([]);
  });
});

async function vi_wait(check: () => Promise<boolean>, tries = 20) {
  for (let i = 0; i < tries; i++) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("condição não atingida");
}
