import { BackgroundSchema, FeatSchema } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { bookBackgrounds, bookFeats, parseFeatHeader } from "./origins";

// Talentos e antecedentes INVENTADOS, no formato do livro (nada copiado de livro nenhum).
const FEATS_2024 = [
  "Você aprimorou suas proezas e tem um",
  "Talento de Estilo de Luta (Pré-requisito: Característica de",
  "Estilo de Luta)",
  "",
  "Sorte Inventada",
  "Talento de Origem",
  "",
  "Seus Pontos de Vida máximos aumentam em um valor igual ao dobro do seu nível de personagem.",
  "",
  "Alerta",
  "Talento de Origem",
  "Texto inventado.",
  "",
  "Passo Inventado",
  "Talento Geral (Pré-requisito: Nível 4 ou superior, Força ou",
  "Destreza 13 ou superior)",
  "Você adquire os seguintes benefícios.",
  "Aumento no Valor de Atributo. Aumente seu valor de",
  "Força ou Destreza em 1, até no máximo 20.",
  "Repetível. Você pode adquirir este talento mais de uma vez.",
  "",
  "Firmeza Inventada",
  "Talento Geral (Pré-requisito: Nível 4 ou superior)",
  "Aumento no Valor de Atributo. Escolha um atributo. Aumente o valor de atributo escolhido em 1, até no máximo 20.",
  "Proficiência em Salvaguarda. Você adquire proficiên-",
  "FULANO DE TAL",
  "cia em salvaguardas com o atributo escolhido.",
  "",
  "Canto Inventado",
  "Talento de Origem",
  "Você adquire proficiência com três Instrumentos Musicais à sua escolha.",
].join("\n");

const BACKGROUNDS_2024 = [
  "Viajante Inventado",
  "",
  "Valores de Atributo: Força, Sabedoria, Carisma",
  "Talento: Sorte Inventada (veja o capítulo 5)",
  "Proficiência em Perícia: Furtividade, Intuição",
  "Proficiência com Ferramentas: Escolha um tipo de Kit de",
  "Jogos (veja o capítulo 6)",
  "Equipamento: Escolha A ou B: (A) coisas; ou (B) 50 PO",
  "",
  "Aprendiz Inventado",
  "",
  "Valores de Atributo: Destreza, Inteligência, Sabedoria",
  "Talento: Iniciado em Magia (Mago) (veja o capítulo 5)",
  "Proficiências em Perícias: Arcanismo, História",
  "Proficiência com Ferramentas: Suprimentos de Calígrafo",
  "Equipamento: 50 PO",
  "",
  "Acólito",
  "",
  "Valores de Atributo: Inteligência, Sabedoria, Carisma",
  "Talento: Iniciado em Magia (Clérigo) (veja o capítulo 5)",
  "Proficiências em Perícias: Intuição, Religião",
  "Equipamento: 50 PO",
].join("\n");

const BACKGROUNDS_2014 = [
  "PEREGRINO INVENTADO",
  "Você andou por terras inventadas por muito tempo.",
  "",
  "Proficiência em Perícias: Atletismo, Sobrevivência",
  "Proficiência em Ferramentas: Kit de herbalismo, um tipo de",
  "instrumento musical",
  "Idiomas: Dois à sua escolha",
  "Equipamento: Um cajado e 10 po",
  "",
  "CARACTERÍSTICA: CAMINHO INVENTADO",
  "Texto inventado.",
].join("\n");

const page = (text: string, number = 1) => [{ number, text }];

describe("talentos do livro (M33)", () => {
  it("lê categoria e pré-requisitos, mesmo quebrados em duas linhas", () => {
    expect(
      parseFeatHeader("Talento Geral (Pré-requisito: Nível 4 ou superior, Inteligência 13 ou superior)"),
    ).toEqual({
      category: "general",
      prerequisites: { minLevel: 4, abilityAtLeast: { anyOf: ["int"], value: 13 }, spellcasting: false },
    });
    expect(
      parseFeatHeader(
        "Talento de Dádiva Épica (Pré-requisito: Nível 19 ou superior, Característica de Conjuração)",
      ),
    ).toMatchObject({ category: "epic-boon", prerequisites: { minLevel: 19, spellcasting: true } });
    expect(
      parseFeatHeader("Talento Geral (Pré-requisito: Nível 4 ou superior, Treinamento com Armadura Leve)")
        ?.prerequisites.armorProficiency,
    ).toBe("light-armor");
    expect(parseFeatHeader("Talento qualquer")).toBeNull();
  });

  it("traz só os talentos que o app não tem, válidos e com a mecânica simples reconhecida", () => {
    const feats = bookFeats(page(FEATS_2024), "2024", SRD["2024"]);
    expect(feats.map((f) => f.entity.name.pt)).toEqual([
      "Sorte Inventada",
      "Passo Inventado",
      "Firmeza Inventada",
      "Canto Inventado",
    ]);
    for (const f of feats) expect(FeatSchema.safeParse(f.entity).success).toBe(true);
    const [sorte, passo, firmeza, canto] = feats.map((f) => f.entity);
    expect(sorte).toMatchObject({
      id: "livro-sorte-inventada",
      category: "origin",
      status: "from_book",
      effects: [{ type: "hp_max_per_level", value: 2 }],
      mechanics: "partial",
    });
    expect(passo).toMatchObject({
      category: "general",
      repeatable: true,
      prerequisites: { minLevel: 4, abilityAtLeast: { anyOf: ["str", "dex"], value: 13 } },
      choices: [{ type: "ability_increase", points: 1, cap: 20, from: ["str", "dex"] }],
    });
    expect(firmeza?.choices[0]).toMatchObject({ type: "ability_increase", grantsSaveProficiency: true });
    expect(firmeza?.choices[0]).toHaveProperty("from", ["str", "dex", "con", "int", "wis", "cha"]);
    expect(canto?.choices).toEqual([
      expect.objectContaining({ type: "proficiency", kind: "tool", choose: 3 }),
    ]);
    expect(bookFeats(page(FEATS_2024), "2014", SRD["2014"])).toEqual([]);
  });
});

describe("antecedentes do livro (M33)", () => {
  it("2024: atributos, talento de origem (do SRD ou do livro), perícias e ferramentas", () => {
    const feats = bookFeats(page(FEATS_2024), "2024", SRD["2024"]).map((f) => f.entity);
    const bgs = bookBackgrounds(page(BACKGROUNDS_2024), "2024", SRD["2024"], [
      ...SRD["2024"].feats,
      ...feats,
    ]);
    expect(bgs.map((b) => b.entity.name.pt)).toEqual(["Viajante Inventado", "Aprendiz Inventado"]);
    for (const b of bgs) expect(BackgroundSchema.safeParse(b.entity).success).toBe(true);
    const [viajante, aprendiz] = bgs.map((b) => b.entity);
    expect(viajante).toMatchObject({
      id: "livro-viajante-inventado",
      skills: ["stealth", "insight"],
      tools: [],
      abilityOptions: ["str", "wis", "cha"],
      originFeat: { id: "livro-sorte-inventada", variant: null },
    });
    expect(viajante?.choices).toEqual([
      expect.objectContaining({
        type: "proficiency",
        kind: "tool",
        choose: 1,
        from: expect.arrayContaining(["dice-set"]),
      }),
    ]);
    expect(aprendiz).toMatchObject({
      skills: ["arcana", "history"],
      tools: ["calligraphers-supplies"],
      originFeat: { id: "magic-initiate", variant: "wizard" },
    });
  });

  it("2014: nome no título em caixa alta, ferramentas, escolha de instrumento e idiomas", () => {
    const [b, ...rest] = bookBackgrounds(page(BACKGROUNDS_2014), "2014", SRD["2014"]);
    expect(rest).toEqual([]);
    expect(BackgroundSchema.safeParse(b?.entity).success).toBe(true);
    expect(b?.entity).toMatchObject({
      name: { pt: "Peregrino Inventado" },
      skills: ["athletics", "survival"],
      tools: ["herbalism-kit"],
      abilityOptions: null,
      originFeat: null,
    });
    expect(b?.entity.choices).toEqual([
      expect.objectContaining({ type: "proficiency", kind: "tool", from: expect.arrayContaining(["lute"]) }),
      { id: "livro-peregrino-inventado-languages", type: "language", choose: 2, from: "any" },
    ]);
  });
});
