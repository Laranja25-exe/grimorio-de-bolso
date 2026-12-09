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

/** Aldric 2014 nível 5 (cenário 4): 44 PV, 5d10, Retomar o Fôlego e Surto de Ação. */
const aldric = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000b8",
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
  ...extra,
});

async function openSheet(user: User, state: object) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  const history = async () =>
    (await storage.characterHistory(profile.id, (await stored()).id)).map((e) => e.type);
  return { stored, history };
}
async function tab(user: User, name: string) {
  await user.click(screen.getByRole("tab", { name }));
}
async function addFromCatalog(user: User, name: string) {
  await user.click(screen.getByText("Adicionar do catálogo"));
  const box = screen.getByLabelText("Buscar item");
  await user.clear(box);
  await user.type(box, name);
  await user.click(screen.getByRole("button", { name: `Adicionar ${name}` }));
  expect(await screen.findByText(`${name}: adicionado.`)).toBeInTheDocument();
}
const acText = () => visibleText(screen.getByText("CA").closest("div")!);

describe("Inventário (pela interface) — cenário 13", () => {
  it("Cota de Malha e Escudo do catálogo: CA 12 → 17 → 19; armadura nova tira a anterior", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric());
    expect(acText()).toBe("CA 12");
    await tab(user, "Inventário");
    await addFromCatalog(user, "Cota de Malha");
    await addFromCatalog(user, "Escudo");
    await user.click(screen.getByRole("button", { name: "Equipar Cota de Malha" }));
    expect(await screen.findByText("Cota de Malha: equipado.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Equipar Escudo" }));
    await screen.findByText("Escudo: equipado.");
    expect((await stored()).inventory.map((i) => [i.itemId, i.equipped])).toEqual([
      ["chain-mail", true],
      ["shield", true],
    ]);
    expect(await history()).toEqual(expect.arrayContaining(["item-added", "item-equipped"]));
    await tab(user, "Principal");
    expect(acText()).toBe("CA 19");

    await tab(user, "Inventário");
    await addFromCatalog(user, "Couro");
    await user.click(screen.getByRole("button", { name: "Equipar Couro" }));
    expect(await screen.findByText("Couro: equipado (Cota de Malha foi desequipado).")).toBeInTheDocument();
  });

  it("B-17: equipamento de aventura e ferramentas do catálogo; munição entra em pacote", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric());
    await tab(user, "Inventário");
    await addFromCatalog(user, "Flechas");
    await addFromCatalog(user, "Ferramentas de ladrão");
    expect((await stored()).inventory.map((i) => [i.itemId, i.quantity])).toEqual([
      ["arrow", 20],
      ["thieves-tools", 1],
    ]);
    expect(screen.queryByRole("button", { name: "Equipar Flechas" })).toBeNull();
    await user.selectOptions(screen.getByLabelText("Tipo"), "Ferramentas");
    await user.clear(screen.getByLabelText("Buscar item"));
    await user.type(screen.getByLabelText("Buscar item"), "alaúde");
    const lute = screen.getByRole("button", { name: "Adicionar Alaúde" }).closest("li")!;
    expect(lute.textContent).toContain("ferramenta · 1 kg · 35 po");
  });

  it("B-22: abrir o Pacote de Explorador adiciona o conteúdo, não o pacote", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric());
    await tab(user, "Inventário");
    await user.click(screen.getByText("Adicionar do catálogo"));
    await user.selectOptions(screen.getByLabelText("Tipo"), "Pacotes de equipamento");
    const row = screen
      .getByRole("button", { name: "Abrir Pacote de Explorador no inventário" })
      .closest("li")!;
    expect(row.textContent).toContain(
      "contém Mochila, Saco de dormir, Kit de refeição, Caixa de Fogo, 10× Tocha",
    );
    expect(row.textContent).toContain("10 po");
    await user.click(screen.getByRole("button", { name: "Abrir Pacote de Explorador no inventário" }));
    expect(
      await screen.findByText("Pacote de Explorador aberto: 8 itens adicionados ao inventário."),
    ).toBeInTheDocument();
    const inv = (await stored()).inventory.map((i) => [i.itemId, i.quantity]);
    expect(inv).toContainEqual(["torch", 10]);
    expect(inv).toContainEqual(["rations-1-day", 10]);
    expect(inv.some(([id]) => id === "explorers-pack")).toBe(false);
  });

  it("Espada Longa equipada vira ataque na aba Combate (+7, 1d8+4 e duas mãos)", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric());
    await tab(user, "Inventário");
    await addFromCatalog(user, "Espada Longa");
    await user.click(screen.getByRole("button", { name: "Equipar Espada Longa" }));
    await screen.findByText("Espada Longa: equipado.");
    await tab(user, "Combate");
    const attacks = screen.getByRole("region", { name: "Ataques" });
    expect(within(attacks).getByText("Dano 1d8+4 cortante")).toBeInTheDocument();
    expect(within(attacks).getByText("Espada Longa (duas mãos)")).toBeInTheDocument();
    expect(within(attacks).getByText("Dano 1d10+4 cortante")).toBeInTheDocument();
  });

  it("moedas e peso: 150 PO + 50 PL = 2 kg; item personalizado com sintonia (máx. 3) e cargas", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric());
    await tab(user, "Inventário");
    const coins = screen.getByRole("form", { name: "Moedas" });
    await user.clear(within(coins).getByLabelText("PO (ouro)"));
    await user.type(within(coins).getByLabelText("PO (ouro)"), "150");
    await user.clear(within(coins).getByLabelText("PL (platina)"));
    await user.type(within(coins).getByLabelText("PL (platina)"), "50");
    await user.click(within(coins).getByRole("button", { name: "Salvar moedas" }));
    expect(await screen.findByText("Moedas salvas.")).toBeInTheDocument();
    expect(screen.getByText("Peso carregado").closest("div")!.textContent).toContain("2 kg de 135 kg");

    for (const n of ["Anel 1", "Anel 2", "Anel 3", "Anel 4"]) {
      await user.click(screen.getByText("Item personalizado"));
      const form = screen.getByRole("form", { name: "Item personalizado" });
      await user.type(within(form).getByLabelText("Nome"), n);
      if (n === "Anel 1") await user.type(within(form).getByLabelText("Cargas máximas (opcional)"), "3");
      await user.click(within(form).getByLabelText("Exige sintonia"));
      await user.click(within(form).getByRole("button", { name: "Criar item" }));
      expect(await screen.findByText(`${n}: adicionado.`)).toBeInTheDocument();
    }
    for (const n of ["Anel 1", "Anel 2", "Anel 3"]) {
      await user.click(screen.getByRole("button", { name: `Sintonizar ${n}` }));
      await screen.findByText(`${n}: sintonizado.`);
    }
    await user.click(screen.getByRole("button", { name: "Sintonizar Anel 4" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/no máximo 3/);
    await user.click(screen.getByRole("button", { name: "Gastar carga de Anel 1" }));
    expect(await screen.findByText("Anel 1: 2/3 cargas.")).toBeInTheDocument();
    expect((await stored()).inventory[0]!.charges).toEqual({ current: 2, max: 3 });
  });

  it("equipamento inicial num personagem já criado: riqueza inicial 2014 rolada e o kit do Acólito", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric());
    await tab(user, "Inventário");
    await user.click(screen.getByRole("button", { name: "Equipamento inicial…" }));
    const dialog = await screen.findByRole("dialog", { name: "Equipamento inicial" });
    const cls = within(dialog).getByRole("region", { name: "Classe: Guerreiro" });
    await user.click(within(cls).getByRole("radio", { name: "Riqueza inicial no lugar dele (5d4 × 10 po)" }));
    await user.click(within(cls).getByRole("button", { name: "Rolar" }));
    const gp = Number((within(cls).getByLabelText("Ouro (po)") as HTMLInputElement).value);
    expect(gp).toBeGreaterThanOrEqual(50);
    expect(gp).toBeLessThanOrEqual(200);
    expect(gp % 10).toBe(0);
    await user.selectOptions(within(dialog).getByLabelText("Qual símbolo sagrado?"), "emblem");
    await user.click(within(dialog).getByRole("button", { name: "Adicionar ao inventário" }));
    expect(await screen.findByText(`Equipamento inicial adicionado, com ${gp + 15} PO.`)).toBeInTheDocument();
    const s = await stored();
    expect(s.coins.gp).toBe(gp + 15);
    expect(s.inventory.map((e) => e.itemId)).toEqual(
      expect.arrayContaining(["emblem", "book", "clothes-common", "pouch"]),
    );
    expect(s.inventory.find((e) => e.custom?.name === "Vestes")).toBeDefined();
    expect(await history()).toContain("starting-equipment");
  });
});
