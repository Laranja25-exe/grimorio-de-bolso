import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { identifyBook } from "./identify";

// Texto INVENTADO só com as marcas que o reconhecimento procura (nada copiado de livro nenhum).
const classes = SRD["2024"].classes.map((c) => c.name.pt);
const book = (spellLine: (i: number) => string, extra: string[]) => [
  { text: classes.join("\n") },
  { text: Array.from({ length: 120 }, (_, i) => `Magia Inventada ${i}\n${spellLine(i)}\nTexto.`).join("\n") },
  { text: extra.join("\n") },
];

describe("reconhecer o livro (M33)", () => {
  it("Livro do Jogador 2024: classes, magias por círculo e as marcas de 2024", () => {
    const id = identifyBook(
      book(
        (i) => `${(i % 9) + 1}º Círculo, Evocação`,
        Array(5).fill("Talento de Origem. Valores de Atributo: Força. Tipo de Criatura: Humanoide. Espécie."),
      ),
    );
    expect(id).toMatchObject({ kind: "players-handbook", edition: "2024", title: "Livro do Jogador (2024)" });
  });

  it("Livro do Jogador 2014: magias por nível, Raça e Incremento", () => {
    const id = identifyBook(
      book(
        (i) => `${(i % 9) + 1}° nível, evocação\nmagia de ${(i % 9) + 1}° nível`,
        Array(20).fill("Raça. Incremento no Valor de Habilidade."),
      ),
    );
    expect(id).toMatchObject({ kind: "players-handbook", edition: "2014", title: "Livro do Jogador (2014)" });
  });

  it("pouco texto: só a pista do título; nada: não sugere", () => {
    expect(identifyBook([{ text: "Um texto qualquer." }], "Meu livro 2024")).toMatchObject({
      kind: null,
      edition: "2024",
      title: null,
    });
    expect(identifyBook([{ text: "Um texto qualquer." }])).toMatchObject({ kind: null, edition: null });
  });
});
