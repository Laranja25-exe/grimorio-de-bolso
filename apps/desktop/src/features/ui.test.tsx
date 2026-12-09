// @vitest-environment jsdom
import "../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";
import { CharacterService } from "../application/characters";
import { MemoryStorage } from "../data/memory-storage";

/*
 * Testes de interface: o usuário usa o app pelo teclado/mouse, com a camada de dados em memória
 * (mesmas regras do SQLite — ver storage.contract.test.ts).
 */

const base = (id: string, name: string) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id,
  name,
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
});

/** Cenários aprovados (documentation/tests/cenarios-v0.1.md). */
const aldric = {
  ...base("00000000-0000-4000-8000-00000000000a", "Aldric"),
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
};
const elora = {
  ...base("00000000-0000-4000-8000-00000000000b", "Élora"),
  edition: "2024",
  classes: [{ classId: "druid", level: 1, subclassId: null, hitPointRolls: [] }],
  race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
  backgroundId: "sage",
  abilityScores: { method: "standard-array", base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 } },
  backgroundAbilityBonuses: { wis: 2, con: 1 },
  choices: {
    "elf-keen-senses": ["perception"],
    "druid-skills": ["insight", "nature"],
    "creation-languages": ["elvish", "halfling"],
    "druid-primal-order": ["warden"],
  },
};

async function seeded() {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  const service = new CharacterService(storage);
  await service.create(profile.id, aldric);
  await service.create(profile.id, elora);
  return { storage, profile };
}

async function openProfile(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole("button", { name: `Abrir o perfil ${name}` }));
  await screen.findByRole("heading", { name: "Personagens" });
}

describe("Perfis", () => {
  it("primeiro uso: estado vazio → criar perfil → abre a biblioteca vazia", async () => {
    const user = userEvent.setup();
    render(<App storage={new MemoryStorage()} />);

    expect(await screen.findByRole("heading", { name: "Crie o seu primeiro perfil" })).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Criar perfil" })[0]!);

    const dialog = await screen.findByRole("dialog", { name: "Novo perfil" });
    const submit = within(dialog).getByRole("button", { name: "Criar perfil" });
    await user.type(within(dialog).getByLabelText("Nome do perfil"), "   ");
    expect(submit).toBeDisabled();
    await user.clear(within(dialog).getByLabelText("Nome do perfil"));
    await user.type(within(dialog).getByLabelText("Nome do perfil"), "Rafa");
    await user.click(submit);

    expect(await screen.findByRole("heading", { name: "Nenhum personagem ainda" })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent("Rafa");
  });

  it("perfil arquivado não abre; só pode ser excluído depois de arquivado, com confirmação", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    await storage.createProfile("Ana", null);
    render(<App storage={storage} />);

    await user.click(await screen.findByRole("button", { name: "Ações do perfil Ana" }));
    expect(screen.queryByRole("menuitem", { name: "Excluir definitivamente" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Arquivar" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Abrir o perfil Ana" })).not.toBeInTheDocument(),
    );

    await user.click(screen.getByLabelText("Mostrar perfis arquivados"));
    expect(await screen.findByRole("button", { name: "Abrir o perfil Ana arquivado" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Ações do perfil Ana" }));
    await user.click(screen.getByRole("menuitem", { name: "Excluir definitivamente" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Excluir o perfil Ana?" });
    await user.click(within(confirm).getByRole("button", { name: "Excluir definitivamente" }));
    await waitFor(async () => expect(await storage.listProfiles(true)).toEqual([]));
  });
});

describe("Biblioteca", () => {
  it("mostra os personagens com raça, classe e edição na terminologia de cada edição", async () => {
    const user = userEvent.setup();
    const { storage } = await seeded();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");

    expect(await screen.findByText("2 personagens")).toBeInTheDocument();
    expect(screen.getByText("Humano, Guerreiro 1")).toBeInTheDocument();
    expect(screen.getByText("Elfo (Elfo Silvestre), Druida 1")).toBeInTheDocument();
    const cards = within(screen.getByRole("list"));
    expect(cards.getByText("D&D 2014")).toBeInTheDocument();
    expect(cards.getByText("D&D 2024")).toBeInTheDocument();
  });

  it("busca e filtros; estado 'nenhum encontrado' com botão para limpar", async () => {
    const user = userEvent.setup();
    const { storage } = await seeded();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");

    await user.type(await screen.findByLabelText("Buscar"), "elora");
    expect(screen.getByText("1 de 2 personagens")).toBeInTheDocument();
    expect(screen.queryByText("Aldric")).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Buscar"));
    await user.selectOptions(screen.getByLabelText("Edição"), "2014");
    expect(screen.getByText("Aldric")).toBeInTheDocument();
    expect(screen.queryByText("Élora")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Classe"), "druid");
    expect(screen.getByRole("heading", { name: "Nenhum personagem encontrado" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("2 personagens")).toBeInTheDocument();
  });

  it("alterna cards / lista / grade e lembra a escolha no perfil", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await seeded();
    const { unmount } = render(<App storage={storage} />);
    await openProfile(user, "Rafa");

    await user.click(await screen.findByRole("radio", { name: "Lista" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(3); // cabeçalho + 2
    await waitFor(async () => expect(await storage.getPreference(profile.id, "library.view")).toBe("list"));

    unmount();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");
    expect(await screen.findByRole("table")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Grade" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("clicar no personagem abre a ficha", async () => {
    const user = userEvent.setup();
    const { storage } = await seeded();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");
    await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "Aldric" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Principal" })).toHaveAttribute("aria-selected", "true");
  });

  it("duplicar, arquivar e excluir (só depois de arquivar, com confirmação)", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await seeded();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");

    await user.click(await screen.findByRole("button", { name: "Ações de Aldric" }));
    await user.click(screen.getByRole("menuitem", { name: "Duplicar" }));
    expect(await screen.findByText("Cópia criada: Aldric (cópia)")).toBeInTheDocument();
    expect(await screen.findByText("3 personagens")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ações de Aldric (cópia)" }));
    expect(screen.queryByRole("menuitem", { name: "Excluir definitivamente" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Arquivar" }));
    expect(await screen.findByText("2 personagens")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Mostrar arquivados"));
    await user.click(await screen.findByRole("button", { name: "Ações de Aldric (cópia)" }));
    await user.click(screen.getByRole("menuitem", { name: "Excluir definitivamente" }));
    const confirm = await screen.findByRole("alertdialog", {
      name: "Excluir Aldric (cópia) definitivamente?",
    });
    expect(within(confirm).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.click(within(confirm).getByRole("button", { name: "Excluir definitivamente" }));

    expect(await screen.findByText("Aldric (cópia) foi excluído.")).toBeInTheDocument();
    expect(await storage.listCharacters(profile.id, true)).toHaveLength(2);
  });

  it("o botão Novo personagem abre o assistente de criação", async () => {
    const user = userEvent.setup();
    const { storage } = await seeded();
    render(<App storage={storage} />);
    await openProfile(user, "Rafa");
    await user.click(screen.getByRole("button", { name: "Novo personagem" }));
    expect(await screen.findByRole("navigation", { name: "Passos da criação" })).toBeInTheDocument();
  });
});
