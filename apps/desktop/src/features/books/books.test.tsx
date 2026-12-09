// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";
import type { ExtractedBook } from "./extract";

// O pdf.js de verdade é testado em extract.test.ts (Node); aqui a leitura é simulada.
vi.mock("./reader", () => ({
  readBook: async (
    _data: Uint8Array,
    onProgress?: (p: number, t: number) => void,
  ): Promise<ExtractedBook> => {
    onProgress?.(1, 2);
    onProgress?.(2, 2);
    return {
      pageCount: 2,
      title: "Livro do Jogador 2024",
      pages: [
        {
          number: 1,
          label: "7",
          chapter: "Capítulo 1",
          text: [
            "Bola de Fogo",
            "3º Círculo, Evocação (Feiticeiro, Mago)",
            "Uma explosão de chamas.",
            // Magia INVENTADA, que não está no SRD: vira conteúdo "do seu livro" (M33).
            "Raio de Teste",
            "2º Círculo, Evocação (Mago)",
            "Tempo de Conjuração: Ação",
            "Alcance: 18 metros",
            "Componentes: V, S",
            "Duração: Instantânea",
            "Um raio inventado.",
          ].join("\n"),
        },
        { number: 2, label: "8", chapter: "Capítulo 1", text: "" },
      ],
    };
  },
  // M28: a página é "desenhada" como uma imagem de 1200 × 700 (o pdf.js de verdade precisa de canvas).
  readPageTables: async () => [
    {
      rows: [
        ["Item", "Peso", "Custo"],
        ["Ácido", "0,5 kg", "25 PO"],
        ["Mochila", "2,5 kg", "2 PO"],
      ],
    },
  ],
  renderPage: async () => ({ png: new Uint8Array([137, 80, 78, 71]), width: 10, height: 10 }),
  openForOcr: async () => ({
    pageCount: 2,
    render: async () => ({ png: new Uint8Array([137, 80, 78, 71]), width: 1200, height: 700 }),
    close: async () => undefined,
  }),
}));

const pdf = (s: string) => new TextEncoder().encode(`%PDF-1.7 ${s}`);

function setup() {
  const storage = new MemoryStorage({ dialogs: { openPdf: async () => "C:/Livros/LdJ_2024.pdf" } });
  storage.pdfFiles.set("C:/Livros/LdJ_2024.pdf", pdf("livro"));
  render(<App storage={storage} />);
  return { storage, user: userEvent.setup() };
}

describe("Biblioteca de livros (M25)", () => {
  it("importa, lê o texto, pede a edição e mostra as páginas lidas", async () => {
    const { storage, user } = setup();
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    expect(screen.getByText(/Nenhum livro ainda/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    expect(await screen.findByText(/LdJ 2024: texto lido em 1 de 2 páginas/)).toBeInTheDocument();
    expect(screen.getByText("Edição não confirmada")).toBeInTheDocument();
    const form = screen.getByRole("form", { name: "Editar LdJ 2024" });
    expect(within(form).getByText(/Sugestão do app: D&D 2024 \(o livro cita 2024\)/)).toBeInTheDocument();

    await user.clear(within(form).getByLabelText("Título"));
    await user.type(within(form).getByLabelText("Título"), "Livro do Jogador");
    await user.click(within(form).getByRole("radio", { name: "D&D 2024" }));
    await user.click(within(form).getByRole("button", { name: "Salvar" }));
    expect(
      await screen.findByText(/Livro do Jogador: dados salvos\. Texto ligado ao app: 1 magias, 0 talentos/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Do seu livro, fora do conteúdo aberto: 1 magias, já disponíveis/),
    ).toBeInTheDocument();
    expect((await storage.bookContent("2024")).map((c) => [c.kind, c.entityId, c.status])).toEqual([
      ["spell", "livro-raio-de-teste", "extracted"],
    ]);
    expect(await storage.findBookLink("2024", "spell", "fireball")).toMatchObject({
      label: "7",
      status: "extracted",
      text: expect.stringContaining("Uma explosão de chamas."),
    });
    expect(await storage.findBookLink("2014", "spell", "fireball")).toBeNull();

    await user.type(screen.getByLabelText("Buscar nos livros"), "explosao");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    expect(await screen.findByText("1 página encontrada.")).toBeInTheDocument();
    expect(screen.getByText("explosão", { selector: "mark" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Livro do Jogador · Capítulo 1 · p. 7" }));
    expect(await screen.findByText(/Página impressa: 7/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fechar páginas" }));
    expect((await storage.listBooks())[0]).toMatchObject({
      title: "Livro do Jogador",
      edition: "2024",
      pageCount: 2,
    });

    await user.click(screen.getByRole("button", { name: "Ver páginas de Livro do Jogador" }));
    expect(await screen.findByText(/Uma explosão de chamas/)).toBeInTheDocument();
    expect(screen.getByText(/Capítulo: Capítulo 1/)).toBeInTheDocument();
    expect(screen.getByText("Extraído automaticamente")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(await screen.findByText(/Esta página não tem texto/)).toBeInTheDocument();
  });

  it("M33: reconhece a edição e confirma com um clique (e já liga o conteúdo)", async () => {
    const { storage, user } = setup();
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    const box = await screen.findByRole("group", { name: "Livro reconhecido: LdJ 2024" });
    expect(within(box).getByText(/Parece ser o D&D 2024\./)).toBeInTheDocument();
    await user.click(within(box).getByRole("button", { name: "Sim, é da edição 2024" }));
    expect(
      await screen.findByText(/"LdJ 2024" confirmado\. Texto ligado ao app: 1 magias/),
    ).toBeInTheDocument();
    expect((await storage.listBooks())[0]).toMatchObject({ edition: "2024" });
    expect((await storage.bookContent("2024")).map((c) => c.entityId)).toEqual(["livro-raio-de-teste"]);
    expect(screen.queryByRole("group", { name: /Livro reconhecido/ })).not.toBeInTheDocument();
  });

  it("o mesmo PDF não entra duas vezes; remover pede confirmação", async () => {
    const { storage, user } = setup();
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    await screen.findByText(/texto lido em/);
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    expect(await screen.findByRole("alert")).toHaveTextContent('já está na biblioteca como "LdJ 2024"');

    await user.click(screen.getByRole("button", { name: "Remover LdJ 2024" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Remover" }));
    expect(await screen.findByText("LdJ 2024: removido da biblioteca.")).toBeInTheDocument();
    expect(await storage.listBooks()).toEqual([]);
  });

  it("M28: lê a página sem texto com o reconhecimento do Windows, marca 'lido de imagem' e acha na busca", async () => {
    const { storage, user } = setup();
    const received: number[] = [];
    storage.ocr = {
      status: { available: true, language: "en-US", portuguese: false, maxDimension: 10000 },
      recognize: (png) => {
        received.push(png.length);
        return {
          language: "en-US",
          words: [
            { text: "Mísseis", x: 60, y: 60, w: 160, h: 40 },
            { text: "Mágicos", x: 240, y: 60, w: 170, h: 40 },
          ],
        };
      },
    };
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    await screen.findByText(/texto lido em 1 de 2 páginas/);
    expect(screen.getByText("1 página sem texto (pode ser imagem escaneada).")).toBeInTheDocument();
    expect(
      screen.getByText(/não tem o reconhecimento em português instalado; será usado en-US/),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Ler as páginas sem texto de LdJ 2024 com o reconhecimento do Windows",
      }),
    );
    expect(await screen.findByText(/Reconhecimento terminado: texto em 1 de 1 páginas/)).toBeInTheDocument();
    expect(received).toEqual([4]);
    expect((await storage.listBooks())[0]).toMatchObject({ pagesWithText: 2 });
    expect(screen.queryByText(/página sem texto/)).not.toBeInTheDocument();

    expect(await storage.bookPage((await storage.listBooks())[0]!.id, 2)).toMatchObject({
      text: "Mísseis Mágicos",
      source: "ocr",
      status: "extracted",
    });
    await user.click(screen.getByRole("button", { name: "Ver páginas de LdJ 2024" }));
    await user.click(await screen.findByRole("button", { name: "Próxima página" }));
    expect(await screen.findByText("Mísseis Mágicos")).toBeInTheDocument();
    expect(screen.getByText(/Lido de imagem — pode ter erros de leitura/)).toBeInTheDocument();

    // Ler o PDF de novo não perde o que foi lido de imagem.
    await user.click(screen.getByRole("button", { name: "Ler o texto de LdJ 2024 de novo" }));
    await screen.findByText(/texto lido em 2 de 2 páginas/);
    expect(await storage.bookPage((await storage.listBooks())[0]!.id, 2)).toMatchObject({ source: "ocr" });
  });

  it("M28: fora do Windows explica que o reconhecimento é do Windows", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    await screen.findByText(/texto lido em 1 de 2 páginas/);
    expect(screen.getByText(/só existe no app instalado no Windows/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ler as páginas sem texto/ })).not.toBeInTheDocument();
  });

  it("M28: mostra a página como imagem e as tabelas lidas, com aviso e cópia", async () => {
    const { user } = setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await user.click(await screen.findByRole("button", { name: "Livros" }));
    await user.click(screen.getByRole("button", { name: "Importar PDF" }));
    await screen.findByText(/texto lido em 1 de 2 páginas/);
    await user.click(screen.getByRole("button", { name: "Ver páginas de LdJ 2024" }));
    await screen.findByText(/Uma explosão de chamas/);

    await user.click(screen.getByRole("button", { name: "Ver a página como imagem" }));
    expect(await screen.findByRole("img", { name: "Imagem da página 1 do PDF" })).toHaveAttribute(
      "src",
      "data:image/png;base64,iVBORw==",
    );

    await user.click(screen.getByRole("button", { name: "Tabelas desta página" }));
    const table = await screen.findByRole("table", { name: /Tabela 1 \(3 linhas, 3 colunas\)/ });
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Ácido0,5 kg25 PO");
    expect(screen.getByText(/Tabelas lidas automaticamente/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copiar a tabela 1" }));
    expect(writeText).toHaveBeenCalledWith("Item\tPeso\tCusto\nÁcido\t0,5 kg\t25 PO\nMochila\t2,5 kg\t2 PO");
    expect(await screen.findByText(/Tabela 1 copiada/)).toBeInTheDocument();

    // Página sem texto do PDF: sem botão de tabelas.
    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await screen.findByText(/Esta página não tem texto/);
    expect(screen.queryByRole("button", { name: "Tabelas desta página" })).not.toBeInTheDocument();
  });
});
