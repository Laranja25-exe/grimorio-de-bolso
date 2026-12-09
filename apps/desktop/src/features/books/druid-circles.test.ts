import { SRD } from "@dnd/content-srd";
import {
  CharacterStateSchema,
  CHARACTER_SCHEMA_VERSION,
  deriveSheet,
  emptyDetails,
  performClassAction,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";
import { linesOf } from "./origins";
import { fixWords, respace, supplementSubclasses } from "./supplements";
import { identifyBook } from "./identify";

/*
 * Círculos de druida do Guia de Xanathar e do Caldeirão de Tasha (0.5.13). Nomes e níveis como o
 * leitor produz; nenhum texto de livro. Regras conferidas nos livros em 04/12/2026.
 */
const circle = (id: string, pt: string, features: Array<[string, number]>): BookContent => ({
  bookId: "b",
  bookTitle: "Suplemento",
  kind: "subclass",
  entityId: `druid/livro-${id}`,
  page: 1,
  label: null,
  status: "extracted",
  data: {
    classId: "druid",
    subclass: {
      id: `livro-${id}`,
      name: { pt, en: pt },
      features: features.map(([name, level], i) => ({
        id: `livro-${id}-${i}`,
        name: { pt: name, en: name },
        level,
        effects: [],
        choices: [],
        mechanics: "pending" as const,
      })),
    },
  },
});
const CIRCLES = [
  circle("circulo-dos-sonhos", "Círculo dos Sonhos", [
    ["Bálsamo da Corte de Verão", 2],
    ["Lareira de Sombra e Luar", 6],
    ["Caminhos Ocultos", 10],
    ["Caminhante dos Sonhos", 14],
  ]),
  circle("circulo-do-pastor", "Círculo do Pastor", [
    ["Voz da Natureza", 2],
    ["Espírito Totêmico", 2],
    ["Invocador Poderoso", 6],
    ["Espírito Guardião", 10],
    ["Chamado de Fidelidade", 14],
  ]),
  circle("circulo-dos-esporos", "Círculo dos Esporos", [
    ["Magias de Círculo", 2],
    ["Aura de Esporos", 2],
    ["Entidade simbiótica", 2],
    ["Infestação fúngica", 6],
    ["Expansão de Esporos", 10],
    ["Corpo fúngico", 14],
  ]),
  circle("circulo-das-estrelas", "Círculo das Estrelas", [
    ["Mapa Estelar", 2],
    ["Forma Estelar", 2],
    ["Presságio Cósmico", 6],
    ["Constelações Cintilantes", 10],
    ["Totalmente Estrelado", 14],
  ]),
  circle("circulo-do-fogo-selvagem", "Círculo do Fogo Selvagem", [
    ["Magias de Círculo", 2],
    ["Invocar Espírito do Fogo Selvagem", 2],
    ["Vínculo aprimorado", 6],
    ["Cauterizar chamas", 10],
    ["Renovação ardente", 14],
  ]),
];
const pack = mergeBookContent("2014", CIRCLES);
const druid = (sub: string, level: number) =>
  CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000dd",
    name: "Sálvia",
    edition: "2014",
    classes: [{ classId: "druid", level, subclassId: `livro-${sub}`, hitPointRolls: [] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    // Sabedoria 16 + 1 (Humano) = 17 → +3.
    abilityScores: { method: "manual", base: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 8 } },
    backgroundAbilityBonuses: null,
    choices: {},
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });
const sheetOf = (sub: string, level: number) => deriveSheet(druid(sub, level), pack);
const action = (sub: string, level: number, id: string) =>
  sheetOf(sub, level).classActions.find((a) => a.id === id);

describe("Círculo dos Sonhos", () => {
  it("Bálsamo: d6 igual ao nível, até metade do nível por vez, gasta os dados escolhidos", () => {
    const s = druid("circulo-dos-sonhos", 6);
    const sheet = deriveSheet(s, pack);
    expect(sheet.resources.find((r) => r.id === "balm-of-the-summer-court")).toMatchObject({ max: 6 });
    expect(action("circulo-dos-sonhos", 6, "balm-heal")?.variable).toEqual({
      sides: 6,
      max: 3,
      tempPerDie: true,
    });
    const { next } = performClassAction(s, sheet, "balm-heal", { amount: 3 });
    expect(
      deriveSheet(next, pack).resources.find((r) => r.id === "balm-of-the-summer-court")!.available,
    ).toBe(3);
    // Pedir mais que o máximo por vez gasta só o máximo.
    const more = performClassAction(s, sheet, "balm-heal", { amount: 9 }).next;
    expect(
      deriveSheet(more, pack).resources.find((r) => r.id === "balm-of-the-summer-court")!.available,
    ).toBe(3);
  });

  it("Caminhos Ocultos: usos pela Sabedoria, duas ações com o mesmo recurso", () => {
    const sheet = sheetOf("circulo-dos-sonhos", 10);
    expect(sheet.resources.find((r) => r.id === "hidden-paths")!.max).toBe(3);
    expect(sheet.classActions.filter((a) => a.resourceId === "hidden-paths").map((a) => a.slot)).toEqual([
      "bonus",
      "action",
    ]);
    expect(sheet.manual.map((m) => m.name.pt)).toContain("Lareira de Sombra e Luar");
  });
});

describe("Círculo do Pastor", () => {
  it("Silvestre, Espírito Totêmico (Urso: 5 + nível de PV temporários) e um uso por descanso curto", () => {
    const sheet = sheetOf("circulo-do-pastor", 4);
    expect(sheet.proficiencies.languages.map((l) => l.id)).toContain("sylvan");
    const totem = sheet.resources.find((r) => r.id === "spirit-totem")!;
    expect([totem.max, totem.shortRest]).toEqual([1, "all"]);
    expect(action("circulo-do-pastor", 4, "spirit-totem-bear")).toMatchObject({
      pool: 9,
      poolKind: "temp-hp",
    });
    expect(action("circulo-do-pastor", 4, "spirit-totem-unicorn")).toMatchObject({
      pool: 4,
      poolKind: "each",
    });
  });
});

describe("Círculo dos Esporos", () => {
  it("Aura de Esporos sem limite de usos: d4, d6 no 6º, d8 no 10º, d10 no 14º, com a CD de magia", () => {
    expect([2, 6, 10, 14].map((l) => action("circulo-dos-esporos", l, "halo-of-spores")?.expr)).toEqual([
      "1d4",
      "1d6",
      "1d8",
      "1d10",
    ]);
    expect(action("circulo-dos-esporos", 2, "halo-of-spores")).toMatchObject({ slot: "reaction", dc: 13 });
  });

  it("Entidade Simbiótica gasta Forma Selvagem e dá 4 PV temporários por nível", () => {
    const s = druid("circulo-dos-esporos", 3);
    const sheet = deriveSheet(s, pack);
    expect(sheet.classActions.find((a) => a.id === "symbiotic-entity")).toMatchObject({
      resourceId: "wild-shape",
      pool: 12,
      poolKind: "self-temp-hp",
    });
    const { next } = performClassAction(s, sheet, "symbiotic-entity");
    expect(deriveSheet(next, pack).resources.find((r) => r.id === "wild-shape")!.available).toBe(1);
  });

  it("magias de círculo conferidas (Toque Arrepiante no 2º) e imunidades do Corpo Fúngico", () => {
    const sheet = sheetOf("circulo-dos-esporos", 14);
    const ids = sheet.spellcasting.alwaysPrepared.map((a) => a.spellId);
    expect(ids).toEqual(expect.arrayContaining(["chill-touch", "blindness-deafness", "contagion"]));
    expect(sheet.conditionImmunities.map((c) => c.id)).toEqual(
      expect.arrayContaining(["blinded", "deafened", "frightened", "poisoned"]),
    );
  });
});

describe("Círculo das Estrelas e do Fogo Selvagem", () => {
  it("Mapa Estelar e Presságio Cósmico: usos iguais ao bônus de proficiência", () => {
    expect(sheetOf("circulo-das-estrelas", 4).resources.find((r) => r.id === "star-map")!.max).toBe(2);
    expect(sheetOf("circulo-das-estrelas", 9).resources.find((r) => r.id === "cosmic-omen")!.max).toBe(4);
  });

  it("Arqueiro: 1d8 + Sabedoria, 2d8 no 10º", () => {
    expect(action("circulo-das-estrelas", 2, "starry-archer")?.expr).toBe("1d8+3");
    expect(action("circulo-das-estrelas", 10, "starry-archer")?.expr).toBe("2d8+3");
  });

  it("Espírito do Fogo Selvagem: 2d6 de fogo com a CD de magia; Cauterizar Chamas 2d10 + Sabedoria", () => {
    expect(action("circulo-do-fogo-selvagem", 2, "summon-wildfire-spirit")).toMatchObject({
      expr: "2d6",
      resourceId: "wild-shape",
    });
    expect(action("circulo-do-fogo-selvagem", 10, "cauterizing-flames-use")?.expr).toBe("2d10+3");
  });
});

describe("leitor de suplementos (texto inventado)", () => {
  const vocab = new Set(["manto", "da", "inspiração", "colégio", "do", "trovão", "bálsamo"]);
  it("junta palavras partidas e títulos com espaços quebrados", () => {
    expect(fixWords("Manto da Inspi ração", new Set([...vocab, "inspiração"]))).toBe("Manto da Inspiração");
    expect(fixWords("Q Manto da Inspiração", vocab)).toBe("Manto da Inspiração");
    expect(respace("C OLÉ G I O D O TRO V ÃO", vocab)).toBe("COLÉGIO DO TROVÃO");
  });

  it("tabela de características: o º vira algarismo e a sequência decide o nível", () => {
    const text = [
      "CÍRCULO DO ORVALHO",
      "CARACTERÍSTICAS DO CÍRCULO DO ORVALHO",
      "Nível de Druida Característica",
      "22 Gota Inventada, Névoa Inventada",
      "62 Orvalho Inventado",
      "102 Chuva Inventada",
      "",
      "GOTA INVENTADA",
      "Traço inventado para o teste. Gota inventada, névoa inventada, orvalho inventado, chuva inventada.",
    ].join("\n");
    const [sub] = supplementSubclasses(linesOf([{ number: 3, text }]), SRD["2014"]);
    expect(sub!.data.subclass.name.pt).toBe("Círculo do Orvalho");
    expect(sub!.data.subclass.features.map((f) => [f.level, f.name.pt])).toEqual([
      [2, "Gota Inventada"],
      [2, "Névoa Inventada"],
      [6, "Orvalho Inventado"],
      [10, "Chuva Inventada"],
    ]);
  });

  it("etiquetas por característica, com a classe do capítulo", () => {
    const pages = [
      { number: 1, text: "Druida\nTexto inventado." },
      {
        number: 2,
        text: [
          "Gota Inventada",
          "Característica de 2º nível do Círculo do Orvalho",
          "Texto inventado.",
          "Chuva Inventada",
          "Característica de 6º nível do Círculo do Orvalho",
          "Texto inventado.",
        ].join("\n"),
      },
    ];
    const [sub] = supplementSubclasses(linesOf(pages), SRD["2014"]);
    expect(sub).toMatchObject({
      data: { classId: "druid", subclass: { name: { pt: "Círculo do Orvalho" } } },
    });
    expect(sub!.data.subclass.features.map((f) => f.level)).toEqual([2, 6]);
  });

  it("suplementos de 2014 pelo nome, mesmo com termos de 2024 na tradução", () => {
    const pages = [{ text: "Caldeirão de Tasha para Tudo\nEspécie, talento de origem" }];
    expect(identifyBook(pages, "caldeirao-de-tasha")).toMatchObject({ edition: "2014" });
  });
});
