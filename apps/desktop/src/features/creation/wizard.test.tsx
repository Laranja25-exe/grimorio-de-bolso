// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SRD } from "@dnd/content-srd";
import { deriveSheet, CharacterStateSchema } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

async function startWizard(user: User, prepare?: (s: MemoryStorage) => Promise<void>) {
  const storage = new MemoryStorage({ dialogs: { openPdf: async () => "C:/livro.pdf" } });
  await prepare?.(storage);
  const profile = await storage.createProfile("Rafa", null);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click((await screen.findAllByRole("button", { name: "Novo personagem" }))[0]!);
  await screen.findByRole("heading", { name: "Novo personagem" });
  return { storage, profile };
}

const next = (user: User) => user.click(screen.getByRole("button", { name: "Próximo" }));
const group = (name: string) => screen.getByRole("group", { name });
async function pick(user: User, groupName: string, ...labels: string[]) {
  for (const l of labels) await user.click(within(group(groupName)).getByLabelText(new RegExp(`^${l}`)));
}
async function increase(user: User, ability: string, times: number) {
  for (let i = 0; i < times; i++)
    await user.click(screen.getByRole("button", { name: `Aumentar ${ability}` }));
}

describe("Assistente de criação (pela interface)", () => {
  it("cria o cenário 1 (Guerreiro Humano 2014, compra de pontos) e ele aparece na biblioteca", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await startWizard(user);

    // 1. Edição
    await user.click(screen.getByRole("radio", { name: /D&D 2014/ }));
    await next(user);
    // 2. Raça
    await user.selectOptions(screen.getByRole("combobox", { name: "Raça" }), "human");
    await pick(user, "Humano", "Élfico");
    await next(user);
    // 3. Antecedente
    await user.selectOptions(screen.getByRole("combobox", { name: "Antecedente" }), "acolyte");
    await pick(user, "Acólito", "Anão", "Celestial");
    await next(user);
    // 4. Classe — Intuição aparece desativada: já vem do Acólito
    await user.selectOptions(screen.getByRole("combobox", { name: "Classe" }), "fighter");
    const skills = group("Guerreiro");
    expect(within(skills).getByLabelText(/^Intuição/)).toBeDisabled();
    expect(within(skills).getByText("(já tem: Acólito)")).toBeInTheDocument();
    await pick(user, "Guerreiro", "Atletismo", "Percepção");
    await pick(user, "Estilo de Luta", "Defesa");
    await next(user);
    // 5. Atributos — compra de pontos: FOR 15, DES 13, CON 14, INT 8, SAB 12, CAR 10
    await increase(user, "Força", 7);
    await increase(user, "Destreza", 5);
    await increase(user, "Constituição", 6);
    await increase(user, "Sabedoria", 4);
    await increase(user, "Carisma", 2);
    expect(screen.getByText("Pontos restantes: 0 de 27")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aumentar Inteligência" })).toBeDisabled(); // orçamento esgotado
    await next(user);
    // 6. Magias: o Guerreiro não conjura
    expect(screen.getByText("Neste nível, o personagem ainda não conjura magias.")).toBeInTheDocument();
    await next(user);
    // 7. Equipamento inicial: Guerreiro (a) cota de malha; arma marcial + escudo; besta; masmorras.
    // Acólito: símbolo sagrado à escolha, 15 po. Faltando escolher, avisa.
    expect(screen.getByRole("status")).toHaveTextContent(/Guerreiro: Escolha os itens à sua escolha\./);
    await user.selectOptions(screen.getByLabelText("Qual arma marcial?"), "longsword");
    await user.selectOptions(screen.getByLabelText("Qual símbolo sagrado?"), "amulet");
    expect(screen.queryByRole("status")).toBeNull();
    await next(user);
    // 8. Detalhes
    await user.type(screen.getByLabelText("Nome do personagem"), "Aldric");
    await next(user);
    // 9. Revisão
    expect(screen.getByText("Tudo certo. O personagem pode ser criado.")).toBeInTheDocument();
    const panel = screen.getByRole("complementary", { name: "Ficha em tempo real" });
    const stat = (label: string) => within(panel).getByText(label).nextElementSibling?.textContent;
    expect(stat("CA")).toBe("12");
    expect(stat("PV")).toBe("12");
    expect(stat("Percepção passiva")).toBe("13");

    await user.click(screen.getByRole("button", { name: "Criar personagem" }));
    expect(await screen.findByText("Aldric foi criado.")).toBeInTheDocument();
    expect(screen.getByText("Humano, Guerreiro 1")).toBeInTheDocument();

    // O que foi gravado reproduz exatamente os valores aprovados do cenário 1.
    const [saved] = await storage.listCharacters(profile.id, false);
    const state = CharacterStateSchema.parse((await storage.getCharacter(profile.id, saved!.id)).state);
    const sheet = deriveSheet(state, SRD["2014"]);
    expect(Object.fromEntries(Object.entries(sheet.abilities).map(([a, s]) => [a, s.total]))).toEqual({
      str: 16,
      dex: 14,
      con: 15,
      int: 9,
      wis: 13,
      cha: 11,
    });
    expect(sheet.skills.athletics!.total).toBe(5);
    expect(sheet.issues.filter((i) => i.severity === "error")).toEqual([]);
    // O equipamento inicial entrou no inventário (sem equipar) e o ouro do Acólito nas moedas.
    const ids = state.inventory.map((e) => e.itemId);
    for (const id of ["chain-mail", "longsword", "shield", "light-crossbow", "amulet", "crowbar"])
      expect(ids).toContain(id);
    expect(state.inventory.every((e) => !e.equipped)).toBe(true);
    expect(state.coins.gp).toBe(15);
  });

  it("cria o cenário 2 (Druida Elfo Silvestre 2024, array padrão, Sábio +2 SAB/+1 CON)", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await startWizard(user);

    await user.click(screen.getByRole("radio", { name: /D&D 2024/ }));
    await next(user);
    await user.selectOptions(screen.getByRole("combobox", { name: "Raça" }), "elf");
    await user.selectOptions(screen.getByRole("combobox", { name: "Linhagem Élfica" }), "wood-elf");
    await pick(user, "Sentidos Aguçados", "Percepção");
    await next(user);
    await user.selectOptions(screen.getByRole("combobox", { name: "Antecedente" }), "sage");
    await pick(user, "Criação de personagem", "Élfico", "Pequenino");
    await next(user);
    await user.selectOptions(screen.getByRole("combobox", { name: "Classe" }), "druid");
    expect(within(group("Druida")).getByLabelText(/^Arcanismo/)).toBeDisabled(); // vem do Sábio
    await pick(user, "Druida", "Intuição", "Natureza");
    await pick(user, "Ordem Primal", "Protetor");
    await next(user);

    await user.click(screen.getByRole("radio", { name: /Array padrão/ }));
    const assign = (ability: string, v: string) =>
      user.selectOptions(screen.getByRole("combobox", { name: ability }), v);
    await assign("Sabedoria", "15");
    await assign("Constituição", "14");
    await assign("Destreza", "13");
    await assign("Inteligência", "12");
    await assign("Carisma", "10");
    // valores já usados somem das outras listas
    expect(
      within(screen.getByRole("combobox", { name: "Força" }))
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["—", "8"]);
    await assign("Força", "8");
    const bonus = group("Aumentos do antecedente (Sábio)");
    await user.selectOptions(within(bonus).getByLabelText("+2"), "wis");
    await user.selectOptions(within(bonus).getByLabelText("+1"), "con");
    await next(user);
    // Magias: o app já fez a conta do Druida 1 (2024): 2 truques e 4 magias preparadas.
    expect(screen.getByText("Truques: 0 de 2 — faltam 2")).toBeInTheDocument();
    expect(screen.getByText("Magias preparadas: 0 de 4 — faltam 4")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Bordão Místico" }));
    expect(screen.getByText("Truques: 1 de 2 — faltam 1")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Bordão Místico" }));
    await next(user);
    // Equipamento: Druida (B) 50 PO; Sábio (A) com cajado e 8 PO.
    const druidKit = screen.getByRole("region", { name: "Classe: Druida" });
    await user.click(within(druidKit).getByRole("radio", { name: "(B) 50 PO" }));
    await next(user);
    await user.type(screen.getByLabelText("Nome do personagem"), "Élora");
    await next(user);

    expect(screen.getByText("Tudo certo. O personagem pode ser criado.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Criar personagem" }));
    expect(await screen.findByText("Élora foi criado.")).toBeInTheDocument();

    const [saved] = await storage.listCharacters(profile.id, false);
    const state = CharacterStateSchema.parse((await storage.getCharacter(profile.id, saved!.id)).state);
    const sheet = deriveSheet(state, SRD["2024"]);
    expect([sheet.hitPointsMax.total, sheet.armorClass.total, sheet.speedFt.total]).toEqual([10, 11, 35]);
    expect(sheet.abilities.wis.total).toBe(17);
    expect(sheet.passive.insight.total).toBe(15);
    expect(state.coins.gp).toBe(58);
    expect(state.inventory.map((e) => e.itemId)).toContain("quarterstaff");
    expect(state.inventory.map((e) => e.itemId)).not.toContain("leather-armor");
  });

  it("M33: antecedente e talento lidos do livro do jogador aparecem marcados e entram na ficha", async () => {
    const user = userEvent.setup();
    // Conteúdo INVENTADO, como se tivesse vindo do livro (a leitura em si é testada em origins.test.ts).
    const meta = {
      edition: "2024",
      source: { document: "user-book", license: "personal-copy" },
      status: "from_book",
    };
    const feat = {
      id: "livro-sorte-inventada",
      ...meta,
      kind: "feat",
      name: { pt: "Sorte Inventada", en: "Sorte Inventada" },
      category: "origin",
      repeatable: false,
      variants: [],
      prerequisites: { minLevel: null, abilityAtLeast: null, spellcasting: false },
      choices: [],
      effects: [{ type: "hp_max_per_level", value: 2 }],
      mechanics: "partial",
    };
    const background = {
      id: "livro-viajante-inventado",
      ...meta,
      kind: "background",
      name: { pt: "Viajante Inventado", en: "Viajante Inventado" },
      skills: ["stealth", "insight"],
      tools: ["thieves-tools"],
      choices: [],
      abilityOptions: ["dex", "wis", "cha"],
      originFeat: { id: feat.id, variant: null },
    };
    await startWizard(user, async (s) => {
      s.pdfFiles.set("C:/livro.pdf", new TextEncoder().encode("%PDF-1.7 livro"));
      const book = (await s.importBook())!;
      await s.updateBook(book.id, { title: "LdJ", edition: "2024", origin: "" });
      await s.saveBookContent(book.id, [
        { kind: "feat", entityId: feat.id, page: 1, data: feat },
        { kind: "background", entityId: background.id, page: 2, data: background },
      ]);
    });
    await user.click(screen.getByRole("radio", { name: /D&D 2024/ }));
    await next(user);
    await next(user);
    const select = await screen.findByRole("combobox", { name: "Antecedente" });
    expect(
      within(select).getByRole("option", { name: "Viajante Inventado (do seu livro)" }),
    ).toBeInTheDocument();
    await user.selectOptions(select, background.id);
    expect(screen.getByText(/Sorte Inventada \(do seu livro\)/)).toBeInTheDocument();
    expect(screen.getByText("Furtividade, Intuição")).toBeInTheDocument();
  });

  it("modo estrito: não deixa criar com pendências e mostra onde resolver", async () => {
    const user = userEvent.setup();
    await startWizard(user);
    await user.click(screen.getByRole("radio", { name: /D&D 2014/ }));
    await user.click(screen.getByRole("button", { name: /Revisão/ }));

    expect(screen.getByRole("button", { name: "Criar personagem" })).toBeDisabled();
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText(/Dê um nome ao personagem/)).toBeInTheDocument();
    await user.click(within(alert).getAllByRole("button", { name: "Ir para Raça" })[0]!);
    await waitFor(() => expect(screen.getByRole("heading", { level: 2, name: "Raça" })).toHaveFocus());
  });

  it("cancelar pede confirmação e não grava nada", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await startWizard(user);
    await user.click(screen.getByRole("radio", { name: /D&D 2024/ }));
    await user.click(screen.getByRole("button", { name: "Cancelar criação" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Descartar" }),
    );
    expect(await screen.findByRole("heading", { name: "Nenhum personagem ainda" })).toBeInTheDocument();
    expect(await storage.listCharacters(profile.id, true)).toEqual([]);
  });
});
