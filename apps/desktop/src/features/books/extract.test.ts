import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { sampleBookPdf } from "../../test/sample-book";
import {
  chaptersByPage,
  dehyphenate,
  extractPdf,
  fillLabels,
  detectTables,
  ocrPageText,
  orderPageText,
  splitPrintedNumber,
  suggestEdition,
  type TextItem,
} from "./extract";

const item = (str: string, x: number, y: number, width = str.length * 5, height = 10): TextItem => ({
  str,
  x,
  y,
  width,
  height,
});

describe("Leitura do texto dos livros (M25)", () => {
  it("duas colunas: esquerda inteira, depois a direita; título largo fica antes", () => {
    const text = orderPageText(
      [
        item("TÍTULO QUE ATRAVESSA A PÁGINA", 100, 800, 300, 20),
        item("esquerda 1", 40, 760),
        item("direita 1", 320, 760),
        item("esquerda 2", 40, 748),
        item("direita 2", 320, 748),
      ],
      600,
    );
    expect(text).toBe("TÍTULO QUE ATRAVESSA A PÁGINA\n\nesquerda 1\nesquerda 2\n\ndireita 1\ndireita 2");
  });

  it("uma coluna só, trechos da mesma linha juntos e parágrafo pelo espaço vertical", () => {
    const text = orderPageText(
      [item("Bola", 40, 700, 20), item("de Fogo", 64, 700), item("Texto", 40, 650)],
      600,
    );
    expect(text).toBe("Bola de Fogo\n\nTexto");
  });

  it("junta palavras quebradas e separa o número impresso da página", () => {
    expect(dehyphenate("tem Desvan-\ntagem e salva-\nguarda; Ataque-\nBônus")).toBe(
      "tem Desvantagem e salvaguarda; Ataque-\nBônus",
    );
    expect(splitPrintedNumber("texto\nmais\n223")).toEqual({ text: "texto\nmais", label: "223" });
    expect(splitPrintedNumber("12\ntexto")).toEqual({ text: "texto", label: "12" });
    expect(splitPrintedNumber("texto 12")).toEqual({ text: "texto 12", label: null });
    const filled = fillLabels([
      { label: "22", text: "a" },
      { label: null, text: "b\n23\nc" },
      { label: "24", text: "d" },
      { label: null, text: "e" },
    ]);
    expect(filled.map((p) => [p.label, p.text])).toEqual([
      ["22", "a"],
      ["23", "b\nc"],
      ["24", "d"],
      ["25", "e"],
    ]);
  });

  it("capítulos pelos marcadores", () => {
    expect(
      chaptersByPage(5, [
        { title: "Cap. 2", page: 3 },
        { title: "Cap. 1", page: 1 },
      ]),
    ).toEqual(["Cap. 1", "Cap. 1", "Cap. 2", "Cap. 2", "Cap. 2"]);
    expect(chaptersByPage(2, [])).toEqual([null, null]);
  });

  it("sugestão de edição (o jogador confirma)", () => {
    expect(suggestEdition("Livro do Jogador 2024", "").edition).toBe("2024");
    expect(suggestEdition("LdJ", "Raça Raça Raça raças").edition).toBe("2014");
    expect(suggestEdition("LdJ", "Espécie espécies Espécie").edition).toBe("2024");
    expect(suggestEdition("Livro", "texto").edition).toBeNull();
  });

  it("PDF de verdade: colunas, capítulos, página sem texto e título", async () => {
    const progress: number[] = [];
    const book = await extractPdf(pdfjs, await sampleBookPdf(), (p) => progress.push(p));
    expect(book.pageCount).toBe(4);
    expect(progress).toEqual([1, 2, 3, 4]);
    expect(book.title).toBe("Livro de Teste 2024");
    const [p1, p2, p3, p4] = book.pages;
    expect(p1!.chapter).toBe("Capítulo 1: Começo");
    expect(p1!.text.indexOf("Segunda linha da esquerda")).toBeLessThan(
      p1!.text.indexOf("Primeira linha da direita"),
    );
    expect(p1!.text.indexOf("Capítulo 1: Começo da jornada")).toBe(0);
    expect(p1!.text).toContain("Bola de Fogo");
    expect(p2!.text).toContain("atravessa o meio da folha");
    expect(p2!.chapter).toBe("Capítulo 1: Começo");
    expect(p3!.text).toBe("");
    expect(p4!.chapter).toBe("Capítulo 2: Magias");
  });

  it("M28: palavras lidas de imagem (origem em cima) saem em ordem, coluna da esquerda antes da direita", () => {
    // Mesma disposição da imagem de teste do Rust (tests/fixtures/ocr-amostra.png), 1200 × 700 px.
    const w = (text: string, x: number, y: number, width: number) => ({ text, x, y, w: width, h: 40 });
    const words = [
      w("Coluna", 660, 160, 150),
      w("Direita", 820, 160, 140),
      w("D&D", 60, 60, 90),
      w("Companion", 160, 60, 240),
      w("Bola", 60, 160, 90),
      w("de", 160, 160, 45),
      w("Fogo", 215, 160, 100),
      w("8d6", 330, 160, 80),
      w("depois", 660, 260, 130),
      w("esta", 800, 260, 90),
      w("Esquerda", 60, 260, 190),
      w("primeiro", 260, 260, 180),
    ];
    expect(ocrPageText(words, 1200, 700)).toBe(
      "D&D Companion\n\nBola de Fogo 8d6\n\nEsquerda primeiro\n\nColuna Direita\n\ndepois esta",
    );
    expect(ocrPageText([], 1200, 700)).toBe("");
  });

  describe("M28: tabelas pelas posições do texto", () => {
    const it2 = (str: string, x: number, y: number, width = str.length * 5) => ({
      str,
      x,
      y,
      width,
      height: 10,
    });
    // Página de 600 pt de largura, duas colunas de texto (meio em 300).
    const prose = (y: number) => [
      it2("Texto corrido da coluna da esquerda com frases longas", 40, y, 240),
      it2("Texto corrido da coluna da direita também bem longo", 320, y, 240),
    ];

    it("acha uma tabela larga (atravessa as duas colunas) e junta a unidade solta ao número", () => {
      const rows: Array<[string, string, string, string]> = [
        ["Arma", "Preço", "Dano", "Peso"],
        ["Adaga", "2 po", "1d4 perfurante", "0,5"],
        ["Bordão", "2 pp", "1d6 concussão", "2"],
        ["Clava", "1 pp", "1d4 concussão", "1"],
      ];
      const items = rows.flatMap((r, i) => {
        const y = 700 - i * 14;
        return [
          it2(r[0], 40, y),
          it2(r[1], 180, y),
          it2(r[2], 330, y),
          it2(r[3], 500, y, 15),
          ...(i ? [it2("kg", 530, y, 10)] : []),
        ];
      });
      const tables = detectTables(
        [...prose(760), ...prose(746), ...items, ...prose(600), ...prose(586)],
        600,
      );
      expect(tables).toEqual([
        {
          rows: [
            ["Arma", "Preço", "Dano", "Peso"],
            ["Adaga", "2 po", "1d4 perfurante", "0,5 kg"],
            ["Bordão", "2 pp", "1d6 concussão", "2 kg"],
            ["Clava", "1 pp", "1d4 concussão", "1 kg"],
          ],
        },
      ]);
    });

    it("texto corrido em duas colunas não vira tabela; tabela pequena dentro de uma coluna sim", () => {
      const prosePage = [0, 1, 2, 3, 4, 5].flatMap((i) => prose(700 - i * 14));
      expect(detectTables(prosePage, 600)).toEqual([]);
      const small = [
        ["Categoria", "Vestir"],
        ["Leve", "1 minuto"],
        ["Média", "5 minutos"],
        ["Pesada", "10 minutos"],
      ].flatMap(([a, b], i) => [it2(a!, 320, 500 - i * 14), it2(b!, 450, 500 - i * 14)]);
      const left = [0, 1, 2, 3].map((i) =>
        it2("Texto corrido da coluna da esquerda com frases longas", 40, 500 - i * 14, 240),
      );
      expect(detectTables([...left, ...small], 600)).toEqual([
        {
          rows: [
            ["Categoria", "Vestir"],
            ["Leve", "1 minuto"],
            ["Média", "5 minutos"],
            ["Pesada", "10 minutos"],
          ],
        },
      ]);
    });
  });
});
