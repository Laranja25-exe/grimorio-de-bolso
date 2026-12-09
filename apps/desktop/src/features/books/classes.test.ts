import { RaceSchema, SubclassSchema, SubraceSchema } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";
import { bookRaces, bookSubclasses, spellTable } from "./classes";

// Espécies e subclasses INVENTADAS, no formato dos livros (nada copiado de livro nenhum).
const RACE_2024 = [
  "Traços de Anão",
  "Tipo de Criatura: Humanoide",
  "Tamanho: Médio",
  "Deslocamento: 9 metros",
  "",
  "Lumenino",
  "Lumeninos são uma espécie inventada para este teste.",
  "",
  "Traços de Lumenino",
  "Tipo de Criatura: Humanoide",
  "Tamanho: Médio (cerca de 1,50 metro) ou",
  "Pequeno (cerca de 0,90 metro), escolhido ao selecionar esta espécie",
  "Deslocamento: 10,5 metros",
  "Brilho Inventado. Você emite uma luz fraca inventada.",
  "Visão no Escuro. Você tem Visão no Escuro com um",
  "alcance de 18 metros.",
  "Forma Inventada. Você pode escolher uma das opções:",
  "Opção Um. Texto inventado.",
  "Opção Dois. Texto inventado.",
].join("\n");

const SUBRACE_2014 = [
  "TRAÇOS RACIAIS DOS ANÕES",
  "Aumento no Valor de Habilidade. Seu valor de Constituição aumenta em 2.",
  "",
  "ANÃO DA CAVERNA",
  "Um anão inventado das cavernas inventadas.",
  "Aumento no Valor de Habilidade. Seu valor de",
  "Força aumenta em 1.",
  "Visão Profunda. Sua visão no escuro tem alcance de 36 metros de raio.",
  "Couro Inventado. Você adquire proficiência em armaduras leves e médias.",
  "",
  "NOMES INVENTADOS",
  "Texto.",
].join("\n");

const SUBCLASS_2024 = [
  "Subclasses de Bardo",
  "Uma subclasse de Bardo é uma especialização. Esta seção apresenta as subclasses Colégio do",
  "Eco e Colégio do Silêncio.",
  "Colégio do Eco",
  "Repita os Ecos de Eras Inventadas",
  "Bardos inventados repetem tudo.",
  "Nível 3: Eco Inventado",
  "Texto inventado.",
  "Nível 6: Eco Duplo do",
  "Vale Inventado",
  "Mais texto.",
  "Magias do Colégio do Eco",
  "Nível de Bardo Magias",
  "3 Escudo da Fé, Proteção Contra o Bem e o",
  "Mal",
  "5 Bola de",
  "Fogo",
  "Nível 14: Eco Final",
  "Fim.",
].join("\n");

const SUBCLASS_2014 = [
  "BARDO",
  "Texto de abertura.",
  "COLÉGIO DE BARDO",
  "No 3° nível, você escolhe um colégio.",
  "INSPIRAÇÃO SUPERIOR",
  "No 20° nível, algo.",
  "COLÉGIOS DE BARDO",
  "Os colégios inventados.",
  "COLÉGIO DO ECO",
  "Os bardos do eco inventado.",
  "ECO INVENTADO",
  "Quando você se junta a este colégio no 3° nível, ganha o eco.",
  "ECO DUPLO",
  "A partir do 6° nível, o eco dobra.",
  "ECO FINAL",
  "No 14° nível, o eco acaba.",
  "QUADRO SEM NÍVEL",
  "Um quadro qualquer.",
].join("\n");

const page = (text: string) => [{ number: 1, text }];

describe("espécies do livro (M33)", () => {
  it("2024: espécie nova com tamanho, deslocamento e traços (as opções de um traço não viram traços)", () => {
    const [r, ...rest] = bookRaces(page(RACE_2024), "2024", SRD["2024"]);
    expect(rest).toEqual([]);
    expect(RaceSchema.safeParse(r?.data).success).toBe(true);
    expect(r?.data).toMatchObject({
      id: "livro-lumenino",
      kind: "race",
      sizeOptions: ["medium", "small"],
      speedFt: 35,
      status: "from_book",
    });
    const race = r!.data as { traits: Array<{ name: { pt: string }; effects: unknown[] }> };
    expect(race.traits.map((t) => t.name.pt)).toEqual([
      "Brilho Inventado",
      "Visão no Escuro",
      "Forma Inventada",
    ]);
    expect(race.traits[1]!.effects).toEqual([{ type: "sense", sense: "darkvision", rangeFt: 60 }]);
    expect(r?.texts[0]).toMatchObject({ key: "raca/livro-lumenino-brilho-inventado" });
  });

  it("2014: sub-raça nova da raça certa, com o aumento de atributo e mecânicas simples", () => {
    const [r, ...rest] = bookRaces(page(SUBRACE_2014), "2014", SRD["2014"]);
    expect(rest).toEqual([]);
    expect(r?.entityId).toBe("dwarf/livro-anao-da-caverna");
    const data = r!.data as { raceId: string; subrace: unknown };
    expect(data.raceId).toBe("dwarf");
    expect(SubraceSchema.safeParse(data.subrace).success).toBe(true);
    expect(data.subrace).toMatchObject({
      name: { pt: "Anão da Caverna" },
      effects: [{ type: "ability_bonus", ability: "str", value: 1 }],
      traits: [
        { name: { pt: "Visão Profunda" }, effects: [{ type: "sense", sense: "darkvision", rangeFt: 120 }] },
        {
          name: { pt: "Couro Inventado" },
          effects: [
            { type: "proficiency", kind: "armor", id: "light-armor" },
            { type: "proficiency", kind: "armor", id: "medium-armor" },
          ],
        },
      ],
    });
  });
});

describe("subclasses do livro (M33)", () => {
  it("2024: só as listadas no livro, cada característica no nível certo (nome quebrado em duas linhas)", () => {
    const [s, ...rest] = bookSubclasses(page(SUBCLASS_2024), "2024", SRD["2024"]);
    expect(rest).toEqual([]);
    expect(s?.data.classId).toBe("bard");
    expect(SubclassSchema.safeParse(s?.data.subclass).success).toBe(true);
    expect(s?.data.subclass.name.pt).toBe("Colégio do Eco");
    expect(s?.data.subclass.features.map((f) => [f.level, f.name.pt])).toEqual([
      [3, "Eco Inventado"],
      [6, "Eco Duplo do Vale Inventado"],
      [14, "Eco Final"],
    ]);
    expect(s?.texts[0]?.key).toBe("bard/livro-colegio-do-eco-eco-inventado");
  });

  it("2014: depois do título do grupo, nível pela frase do texto; o quadro sem nível fica de fora", () => {
    const [s, ...rest] = bookSubclasses(page(SUBCLASS_2014), "2014", SRD["2014"]);
    expect(rest).toEqual([]);
    expect(s?.data.subclass.name.pt).toBe("Colégio do Eco");
    expect(s?.data.subclass.features.map((f) => [f.level, f.name.pt])).toEqual([
      [3, "Eco Inventado"],
      [6, "Eco Duplo"],
      [14, "Eco Final"],
    ]);
  });

  it("tabela de magias: nomes quebrados em duas linhas, nomes que não existem no app ficam de fora", () => {
    const t = spellTable(
      [
        "Nível de Clérigo Magias",
        "1° escudo da fé, magia inventada",
        "3° arma espiritual, ajuda",
        "Nível 3: Outra coisa",
      ],
      "cleric",
      "livro-x",
      SRD["2014"].spells,
    );
    expect(t.missing).toEqual(["magia inventada"]);
    expect(t.spells).toEqual({
      classId: "cleric",
      subclassId: "livro-x",
      mode: "prepared",
      choiceId: null,
      lists: {
        all: [
          [1, ["shield-of-faith"]],
          [3, ["spiritual-weapon", "aid"]],
        ],
      },
    });
    // "Nível de Magia" (Magias Expandidas do bruxo 2014): por círculo → nível de bruxo 2n − 1.
    const exp = spellTable(
      ["Nível de Magia Magias", "1° sono", "2° arma espiritual"],
      "warlock",
      "livro-y",
      SRD["2014"].spells,
    );
    expect(exp.spells?.mode).toBe("expanded");
    expect(exp.spells?.lists.all).toEqual([
      [1, ["sleep"]],
      [3, ["spiritual-weapon"]],
    ]);
  });

  it("entram no conteúdo da edição e a ficha mostra a característica no nível certo", () => {
    const [s] = bookSubclasses(page(SUBCLASS_2024), "2024", SRD["2024"]);
    const items: BookContent[] = [
      {
        bookId: "b",
        bookTitle: "LdJ",
        kind: "subclass",
        entityId: s!.entityId,
        page: 1,
        label: null,
        data: s!.data,
        status: "extracted",
      },
    ];
    const pack = mergeBookContent("2024", items);
    const bard = pack.classes.find((c) => c.id === "bard")!;
    expect(bard.subclasses.map((x) => x.id)).toContain("livro-colegio-do-eco");
    expect(SRD["2024"].classes.find((c) => c.id === "bard")!.subclasses).toHaveLength(1); // o SRD não muda
    expect(bard.subclasses.find((x) => x.id === "livro-colegio-do-eco")?.features[1]?.level).toBe(6);
    // A tabela de magias da subclasse vira magias sempre preparadas.
    expect(s!.data.spells?.lists.all).toEqual([
      [3, ["shield-of-faith", "protection-from-evil-and-good"]],
      [5, ["fireball"]],
    ]);
    expect(pack.subclassSpells.find((x) => x.subclassId === "livro-colegio-do-eco")?.mode).toBe("prepared");
    // Sem nada dos livros, o pacote é o próprio SRD.
    expect(mergeBookContent("2024", [])).toBe(SRD["2024"]);
  });
});
