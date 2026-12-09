// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import { visibleText } from "../../test/visible-text";

type User = ReturnType<typeof userEvent.setup>;

/** Aldric 2014 nível 5 do cenário 13: Cota de Malha + escudo + Defesa = CA 19, 44 PV. */
const aldric = () => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000c6",
  name: "Aldric",
  edition: "2014",
  classes: [
    { classId: "fighter", level: 5, subclassId: "champion", hitPointRolls: [null, null, null, null] },
  ],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
    "fighter-asi-4": ["str", "str"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  inventory: [
    {
      uid: "mail",
      itemId: "chain-mail",
      custom: null,
      quantity: 1,
      equipped: true,
      attuned: false,
      charges: null,
    },
    {
      uid: "shield",
      itemId: "shield",
      custom: null,
      quantity: 1,
      equipped: true,
      attuned: false,
      charges: null,
    },
  ],
});

async function openSheet(user: User) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, aldric());
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { stored };
}

describe("Homebrew e ajustes manuais (pela interface) — cenário 16", () => {
  it("anel caseiro +1 CA: 19 → 20, com 'Anel caseiro — Homebrew' na explicação", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user);
    expect(screen.getByRole("button", { name: /^Classe de Armadura: 19\./ })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Inventário" }));
    await user.click(screen.getByText("Item personalizado"));
    const form = screen.getByRole("form", { name: "Item personalizado" });
    await user.type(within(form).getByLabelText("Nome"), "Anel caseiro");
    await user.click(within(form).getByRole("button", { name: "Adicionar efeito" }));
    await user.selectOptions(within(form).getByLabelText("Valor afetado"), "ac");
    await user.type(within(form).getByLabelText("Bônus (negativo = penalidade)"), "1");
    await user.click(within(form).getByRole("button", { name: "Criar item" }));
    expect(await screen.findByText("Anel caseiro: adicionado.")).toBeInTheDocument();
    expect(screen.getByText(/\+1 Classe de Armadura/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Equipar Anel caseiro" }));
    await screen.findByText("Anel caseiro: equipado.");
    expect((await stored()).inventory.at(-1)?.custom?.effects).toEqual([{ target: "ac", value: 1 }]);

    await user.click(screen.getByRole("tab", { name: "Principal" }));
    await user.click(screen.getByRole("button", { name: /^Classe de Armadura: 20\./ }));
    const pop = await screen.findByRole("dialog");
    const row = within(pop).getByText("Anel caseiro — Homebrew").closest("tr")!;
    expect(row.textContent).toContain("Homebrew");
    expect(row.textContent).toContain("+1");
    expect(within(pop).getByText("As demais origens são regras oficiais (D&D 2014).")).toBeInTheDocument();
  });

  it("sobrescrever PV máximos para 50 mostra '(Ajuste manual)' e o aviso; voltar ao cálculo desfaz", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user);
    await user.click(screen.getByRole("tab", { name: "Características" }));
    await user.type(screen.getByLabelText("Novo valor de PV máximos"), "50");
    await user.click(screen.getByRole("button", { name: "Sobrescrever PV máximos" }));
    expect(await screen.findByText("PV máximos: 50 (Ajuste manual).")).toBeInTheDocument();
    expect(
      screen.getByText("PV máximos: 50 (Ajuste manual) — o valor oficial seria 44."),
    ).toBeInTheDocument();
    expect((await stored()).homebrew.overrides).toEqual({ hitPointsMax: 50 });
    await user.click(screen.getByRole("tab", { name: "Principal" }));
    const hp = screen.getByRole("button", { name: /^Pontos de vida: 50\./ });
    expect(visibleText(hp)).toBe("50 (Ajuste manual)");

    await user.click(screen.getByRole("tab", { name: "Características" }));
    await user.click(screen.getByRole("button", { name: "Voltar ao cálculo de PV máximos" }));
    expect(await screen.findByText("PV máximos: de volta ao cálculo oficial.")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Principal" }));
    expect(visibleText(screen.getByRole("button", { name: /^Pontos de vida: 44\./ }))).toBe("44");
    expect((await stored()).homebrew.overrides).toEqual({});
  });

  it("característica Homebrew com usos aparece em Recursos", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user);
    await user.click(screen.getByRole("tab", { name: "Características" }));
    await user.click(screen.getByText("Adicionar característica", { selector: "summary" }));
    const form = screen.getByRole("form", { name: "Adicionar característica" });
    await user.type(within(form).getByLabelText("Nome"), "Sopro de gelo");
    await user.type(within(form).getByLabelText("Usos (vazio = sem usos)"), "2");
    await user.click(within(form).getByRole("button", { name: "Adicionar característica" }));
    expect(await screen.findByText("Sopro de gelo: característica Homebrew adicionada.")).toBeInTheDocument();
    expect(screen.getByText(/2 usos por descanso longo \(em Recursos\)/)).toBeInTheDocument();
    expect((await stored()).homebrew.features.map((f) => [f.name, f.uses])).toEqual([
      ["Sopro de gelo", { max: 2, recovery: "long" }],
    ]);
    await user.click(screen.getByRole("tab", { name: "Principal" }));
    expect(screen.getAllByText("Sopro de gelo").length).toBeGreaterThan(0);
  });
});
