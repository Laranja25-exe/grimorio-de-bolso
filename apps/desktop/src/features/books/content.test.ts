import { SpellSchema } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { bookSpellId, bookSpells, classListsFromBook, parseSpellBlock, parseSpellHeader } from "./content";

// Magias INVENTADAS no formato dos livros (nenhum texto dos livros entra no projeto).
const page2024 = [
  "Raio de Teste",
  "2º Círculo, Evocação (Feiticeiro, Mago)",
  "Tempo de Conjuração: Ação",
  "Alcance: 18 metros",
  "Componentes: V, S, M (uma lasca de",
  "cristal azul)",
  "Duração: Instantânea",
  "",
  "Um raio sai do seu dedo. O alvo faz uma salvaguarda de Destreza e sofre 3d8 pontos de dano",
  "elétrico se falhar.",
  "Usando um Espaço de Magia de Círculo Superior. O dano aumenta em 1d8 para cada círculo de",
  "espaço de magia acima do 2.",
  "",
  "Faísca Inventada",
  "Truque de Evocação (Druida)",
  "Tempo de Conjuração: Ação",
  "Alcance: 36 metros",
  "Componentes: V, S",
  "Duração: Instantânea",
  "",
  "Faça um ataque à distância com magia. Se acertar, o alvo sofre 1d10 pontos de dano ígneo.",
  "Aprimoramento de Truque. O dano aumenta em 1d10 quando você alcança os níveis 5 (2d10), 11 (3d10)",
  "e 17 (4d10).",
  "",
  "Bola de Fogo",
  "3º Círculo, Evocação (Feiticeiro, Mago)",
  "Tempo de Conjuração: Ação",
  "Alcance: 45 metros",
  "Componentes: V, S, M (texto qualquer)",
  "Duração: Instantânea",
  "Já está no SRD: fica de fora.",
].join("\n");

const page2014 = [
  "ESCUDO DE NÉVOA",
  "1° nível de abjuração (ritual)",
  "Tempo de Conjuração: 1 ação bônus",
  "Alcance: Pessoal",
  "Componentes: V",
  "Duração: Concentração, até 1 minuto",
  "",
  "Uma névoa inventada protege você.",
].join("\n");

const lists2014 = [
  "MAGIAS DE DRUIDA",
  "1° NÍVEL",
  "Escudo de Névoa (abjuração, ritual)",
  "MAGIAS DE MAGO",
  "1° NÍVEL",
  "Escudo de",
  "Névoa (abjuração, ritual)",
].join("\n");

describe("M33: magias dos livros do jogador", () => {
  it("lê o cabeçalho das duas edições", () => {
    expect(parseSpellHeader("2º Círculo, Evocação (Feiticeiro, Mago)")).toEqual({
      level: 2,
      school: "evocation",
      classes: ["sorcerer", "wizard"],
      ritual: false,
    });
    expect(parseSpellHeader("Truque de Ilusão (Bardo, Bruxo, Guardião)")?.classes).toEqual([
      "bard",
      "warlock",
      "ranger",
    ]);
    expect(parseSpellHeader("1° nível de abjuração (ritual)")).toEqual({
      level: 1,
      school: "abjuration",
      classes: [],
      ritual: true,
    });
    expect(parseSpellHeader("Talento Geral")).toBeNull();
  });

  it("2024: monta a magia (componentes em duas linhas, dano que cresce por círculo e truque por nível)", () => {
    const spells = bookSpells([{ number: 7, text: page2024 }], "2024", SRD["2024"]);
    expect(spells.map((s) => s.spell.id)).toEqual(["livro-raio-de-teste", "livro-faisca-inventada"]);
    const [raio, faisca] = spells.map((s) => s.spell);
    expect(raio).toMatchObject({
      name: { pt: "Raio de Teste" },
      level: 2,
      school: "evocation",
      castingTime: { kind: "action", pt: "Ação" },
      range: "18 m",
      components: { verbal: true, somatic: true, material: "uma lasca de cristal azul" },
      duration: "Instantânea",
      concentration: false,
      classes: ["sorcerer", "wizard"],
      save: "dex",
      attack: null,
      damage: { type: "lightning", bySlot: { "2": "3d8", "3": "4d8", "9": "10d8" } },
    });
    expect(faisca).toMatchObject({
      level: 0,
      attack: "ranged",
      damage: { type: "fire", byCharacterLevel: { "1": "1d10", "5": "2d10", "11": "3d10", "17": "4d10" } },
    });
    for (const s of spells) expect(SpellSchema.safeParse(s.spell).success).toBe(true);
    expect(spells[0]!.page).toBe(7);
    expect(spells[0]!.text).toContain("Um raio sai do seu dedo.");
  });

  it("2014: título em caixa alta, ritual, concentração e classes tiradas das listas por classe", () => {
    const lists = classListsFromBook([{ number: 2, text: lists2014 }], ["Escudo de Névoa"]);
    expect(lists.get("escudo de nevoa")).toEqual(["druid", "wizard"]);
    const [s] = bookSpells([{ number: 1, text: page2014 }], "2014", SRD["2014"], [
      { number: 2, text: lists2014 },
    ]);
    expect(s!.spell).toMatchObject({
      id: bookSpellId("Escudo de Névoa"),
      name: { pt: "Escudo de Névoa" },
      level: 1,
      ritual: true,
      concentration: true,
      castingTime: { kind: "bonus" },
      classes: ["druid", "wizard"],
    });
  });

  it("bloco sem os campos de conjuração não vira magia", () => {
    expect(
      parseSpellBlock({ name: "X", lines: ["X", "1º Círculo, Evocação (Mago)", "Texto solto"] }),
    ).toBeNull();
  });
});
