import { BookOptionListSchema } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";
import { bookSubclasses } from "./classes";
import { bookOptionLists } from "./options";

// Listas INVENTADAS no formato dos livros (nada copiado de livro nenhum).
const INVOCATIONS_2024 = [
  "Opções de Invocações Místicas",
  "As opções de Invocações Místicas aparecem em ordem",
  "alfabética.",
  "Brilho Inventado",
  "Você brilha de um jeito inventado.",
  "",
  "Eco Inventado",
  "Pré-requisitos: Bruxo Nível 5 ou superior, Pacto do",
  "Teste",
  "Você ecoa.",
  "Repetível. Você pode adquirir esta invocação mais de uma vez.",
  "Zumbido Inventado",
  "Pré-requisito: Bruxo Nível 9 ou superior",
  "Você zumbe.",
  "Lista de Magias de Bruxo",
  "Truques",
].join("\n");

const FIGHTER_2014 = [
  "GUERREIRO",
  "Texto.",
  "ARQUÉTIPO MARCIAL",
  "No 3° nível, você escolhe um arquétipo.",
  "ARQUÉTIPOS MARCIAIS",
  "Arquétipos inventados.",
  "MESTRE INVENTADO",
  "Um mestre inventado.",
  "GOLPE INVENTADO",
  "Quando você escolhe este arquétipo no 3° nível, ganha dados de superioridade.",
  "GOLPE MELHOR",
  "A partir do 7° nível, golpeia melhor.",
  "GOLPE FINAL",
  "No 15° nível, o último golpe.",
  "MANOBRAS",
  "As manobras são apresentadas em ordem alfabética.",
  "Avanço Inventado. Você gasta um dado de superioridade",
  "para avançar. O alvo faz um teste de",
  "Sabedoria. Se falhar, recua.",
  "FULANO DE TAL",
  "Bloqueio Inventado. Você gasta um dado de superioridade",
  "para bloquear.",
  "Correr. Um pedaço de texto que fala de superioridade.",
  "Bloqueio Total. Você gasta um dado de superioridade para bloquear tudo.",
  "Zague. Você gasta um dado de superioridade para zaguear.",
  "",
  "OUTRO ARQUÉTIPO",
  "Texto sem nada a ver.",
].join("\n");

const page = (text: string) => [{ number: 1, text }];

describe("listas de opções do livro (M33)", () => {
  it("2024: invocações com pré-requisito (nível e texto, quebrado em duas linhas) e repetível", () => {
    const [l, ...rest] = bookOptionLists(page(INVOCATIONS_2024), "2024", SRD["2024"]);
    expect(rest).toEqual([]);
    expect(BookOptionListSchema.safeParse(l?.data).success).toBe(true);
    expect(l?.data).toMatchObject({ kind: "invocations", classId: "warlock", subclassId: null });
    expect(l?.data.options.map((o) => [o.name.pt, o.prerequisite ?? null, o.repeatable ?? false])).toEqual([
      ["Brilho Inventado", null, false],
      ["Eco Inventado", { minLevel: 5, text: "Pacto do Teste" }, true],
      ["Zumbido Inventado", { minLevel: 9, text: null }, false],
    ]);
    expect(l?.texts[1]?.key).toBe("warlock/livro-invocacoes-misticas-eco-inventado");
  });

  it("2014: manobras presas à subclasse, sem crédito de ilustração nem pedaço de frase como opção", () => {
    const subs = bookSubclasses(page(FIGHTER_2014), "2014", SRD["2014"]);
    expect(subs.map((s) => s.data.subclass.name.pt)).toEqual(["Mestre Inventado"]);
    const [l] = bookOptionLists(page(FIGHTER_2014), "2014", SRD["2014"], subs);
    expect(l?.data.subclassId).toBe("livro-mestre-inventado");
    expect(l?.data.options.map((o) => o.name.pt)).toEqual([
      "Avanço Inventado",
      "Bloqueio Inventado",
      "Bloqueio Total",
      "Zague",
    ]);
    // Sem a subclasse do livro, a lista não tem onde entrar.
    expect(bookOptionLists(page(FIGHTER_2014), "2014", SRD["2014"], [])).toEqual([]);
  });

  it("viram escolhas nos níveis das regras, sem mudar o SRD", () => {
    const [l] = bookOptionLists(page(INVOCATIONS_2024), "2024", SRD["2024"]);
    const items: BookContent[] = [
      {
        bookId: "b",
        bookTitle: "LdJ",
        kind: "options",
        entityId: l!.entityId,
        page: 1,
        label: null,
        data: l!.data,
        status: "extracted",
      },
    ];
    const warlock = mergeBookContent("2024", items).classes.find((c) => c.id === "warlock")!;
    const added = warlock.features.filter((f) => f.id.startsWith("livro-invocacoes-misticas-escolha-"));
    expect(added.map((f) => [f.level, f.choices[0]?.type === "option" ? f.choices[0].choose : 0])).toEqual([
      [1, 1],
      [2, 2],
      [5, 2],
      [7, 1],
      [9, 1],
      [12, 1],
      [15, 1],
      [18, 1],
    ]);
    expect(
      SRD["2024"].classes.find((c) => c.id === "warlock")!.features.some((f) => f.id.startsWith("livro-")),
    ).toBe(false);
  });
});
