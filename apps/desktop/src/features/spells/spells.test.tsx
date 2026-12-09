// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

/** Druida Elfo 5 (2024) do cenário 14: SAB 18, CON 16, CD 15, espaços 4/3/2. */
const lia = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d5",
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
  ...extra,
});

async function openSheet(user: User, state: object, prepare?: (s: MemoryStorage) => Promise<void>) {
  const storage = new MemoryStorage({ dialogs: { openPdf: async () => "C:/livro.pdf" } });
  await prepare?.(storage);
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Lia / }));
  await screen.findByRole("heading", { name: "Lia" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { stored, storage };
}
async function add(user: User, name: string) {
  const box = screen.getByRole("searchbox");
  await user.clear(box);
  await user.type(box, name);
  await user.click(screen.getByRole("button", { name: `Adicionar ${name}` }));
  expect(await screen.findByText(`${name}: adicionada.`)).toBeInTheDocument();
}
async function cast(user: User, name: string) {
  await user.click(screen.getAllByRole("button", { name: `Conjurar ${name}` })[0]!);
  return screen.getByRole("group", { name: `Conjurar ${name}` });
}

describe("Magias (pela interface) — cenário 14", () => {
  it("catálogo, Concentração com aviso, favoritas na aba Combate e teste de Concentração", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, lia());
    await user.click(screen.getByRole("tab", { name: "Magias" }));
    expect(screen.getByRole("button", { name: /^CD de magia \(Druida\): 15/ })).toBeInTheDocument();
    expect(screen.getByText(/Preparadas: 0 de 9/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Gastar um espaço de 2º círculo" }).closest("li")!.textContent,
    ).toContain("3 de 3");

    await add(user, "Raio Lunar");
    await add(user, "Fogo das Fadas");
    await add(user, "Curar Ferimentos");
    expect(screen.getByText(/Preparadas: 3 de 9/)).toBeInTheDocument();

    // Raio Lunar: espaço de 2º círculo 3 → 2, Concentração
    const form = await cast(user, "Raio Lunar");
    await user.click(within(form).getByRole("button", { name: "Conjurar" }));
    expect(await screen.findByText("Raio Lunar conjurada com espaço de 2º círculo.")).toBeInTheDocument();
    expect((await stored()).spellSlotsSpent).toEqual({ "2": 1 });
    expect(screen.getAllByText(/Concentrado em Raio Lunar/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Rolar dano 2d10 Radiante" })).toBeInTheDocument();

    // Outra magia de Concentração: o app avisa que a primeira termina
    const second = await cast(user, "Fogo das Fadas");
    expect(within(second).getByText(/a Concentração em Raio Lunar termina/)).toBeInTheDocument();
    await user.click(within(second).getByRole("button", { name: "Cancelar" }));

    // Favorita na aba Combate; Curar Ferimentos no 2º círculo cura 4d8 + 4
    await user.click(screen.getByRole("button", { name: "Favoritar Curar Ferimentos" }));
    await screen.findByText("Curar Ferimentos: favorita.");
    await user.click(screen.getByRole("tab", { name: "Combate" }));
    const favs = screen.getByRole("region", { name: "Magias favoritas" });
    const heal = await cast(user, "Curar Ferimentos");
    expect(favs).toContainElement(heal);
    await user.selectOptions(within(heal).getByLabelText("Espaço"), "2");
    await user.click(within(heal).getByRole("button", { name: "Conjurar" }));
    expect(await screen.findByRole("button", { name: "Rolar cura 4d8+4" })).toBeInTheDocument();

    // 22 de dano concentrado: CD 11; falhou, a Concentração acaba
    await user.type(screen.getByLabelText("Quantidade"), "22");
    await user.click(screen.getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText(/Concentração: resistência de Constituição CD 11/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Falhei no teste" }));
    expect(await screen.findByText("Concentração em Raio Lunar perdida.")).toBeInTheDocument();
    expect((await stored()).concentration).toBeNull();
  });

  it("armadura sem treinamento bloqueia a conjuração e o motor recusa", async () => {
    const user = userEvent.setup();
    await openSheet(
      user,
      lia({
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
        ],
        spells: [{ spellId: "cure-wounds", classId: "druid", prepared: true, favorite: false, note: "" }],
      }),
    );
    await user.click(screen.getByRole("tab", { name: "Magias" }));
    expect(screen.getByText(/Cota de Malha sem treinamento/)).toBeInTheDocument();
    const form = await cast(user, "Curar Ferimentos");
    await user.click(within(form).getByRole("button", { name: "Conjurar" }));
    expect(await screen.findByText(/não é possível conjurar magias\.$/)).toBeInTheDocument();
  });

  it("B-19: magias do Círculo da Terra sempre preparadas, terreno trocável e favorita sem gastar limite", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, lia());
    await user.click(screen.getByRole("tab", { name: "Magias" }));
    const row = (name: string) => screen.getByRole("button", { name: `Conjurar ${name}` }).closest("li")!;
    expect(row("Passo Nebuloso").textContent).toContain("sempre preparada — Círculo da Terra");
    expect(row("Relâmpago")).toBeInTheDocument();
    expect(screen.getByText(/Preparadas: 0 de 9/)).toBeInTheDocument();
    expect(within(row("Passo Nebuloso")).queryByRole("button", { name: /^Remover/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Favoritar Passo Nebuloso" }));
    await screen.findByRole("button", { name: "Tirar Passo Nebuloso das favoritas" });
    expect((await stored()).spells).toEqual([
      expect.objectContaining({ spellId: "misty-step", favorite: true }),
    ]);
    expect(screen.getByText(/Preparadas: 0 de 9/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Terreno do círculo/), "Polar");
    expect(await screen.findByText("Terreno do círculo: Polar.")).toBeInTheDocument();
    expect(row("Nevasca").textContent).toContain("sempre preparada");
    expect(screen.queryByRole("button", { name: "Conjurar Relâmpago" })).toBeNull();
    expect((await stored()).choices["druid-land-terrain"]).toEqual(["polar"]);
  });

  it("M33: magia lida do livro do jogador aparece com o selo, entra na ficha e pode ser marcada como conferida", async () => {
    const user = userEvent.setup();
    // Magia INVENTADA, como se tivesse sido lida de um livro 2024 com a edição confirmada.
    const spell = {
      id: "livro-raio-de-teste",
      name: { pt: "Raio de Teste", en: "Raio de Teste" },
      level: 2,
      school: "evocation",
      castingTime: { kind: "action", pt: "Ação" },
      ritual: false,
      range: "18 m",
      components: { verbal: true, somatic: true, material: null },
      duration: "Instantânea",
      concentration: false,
      classes: ["druid"],
      attack: null,
      save: "dex",
      damage: {
        type: "lightning",
        bySlot: { "2": "3d8", "3": "4d8" },
        byCharacterLevel: null,
        addModifier: false,
        extra: [],
      },
      heal: null,
      description: { en: "", higherLevels: null },
    };
    const { stored, storage } = await openSheet(user, lia(), async (s) => {
      s.pdfFiles.set("C:/livro.pdf", new TextEncoder().encode("%PDF-1.7 livro"));
      const book = (await s.importBook())!;
      await s.saveBookPages(book.id, 1, [{ number: 1, label: "250", chapter: null, text: "Raio de Teste" }]);
      await s.updateBook(book.id, { title: "LdJ", edition: "2024", origin: "" });
      await s.saveBookContent(book.id, [{ kind: "spell", entityId: spell.id, page: 1, data: spell }]);
    });
    await user.click(screen.getByRole("tab", { name: "Magias" }));
    await add(user, "Raio de Teste");
    expect((await stored()).spells.map((x) => x.spellId)).toContain("livro-raio-de-teste");
    const row = screen.getAllByText("Raio de Teste")[0]!.closest("li")!;
    expect(within(row).getByText("Do seu livro")).toBeInTheDocument();
    await user.click(within(row).getByRole("button", { name: "Detalhes de Raio de Teste" }));
    expect(await screen.findByText(/Do seu livro \(LdJ, p\. 250\) — não revisada/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mostrar texto do SRD/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Marcar Raio de Teste como conferida" }));
    expect(await screen.findByText(/Do seu livro \(LdJ, p\. 250\) — conferida por você/)).toBeInTheDocument();
    expect((await storage.bookContent("2024"))[0]!.status).toBe("reviewed");
  });
});
