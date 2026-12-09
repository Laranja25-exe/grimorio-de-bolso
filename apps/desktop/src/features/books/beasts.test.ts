import { SRD } from "@dnd/content-srd";
import {
  assumeWildShape,
  CharacterStateSchema,
  CHARACTER_SCHEMA_VERSION,
  deriveSheet,
  emptyDetails,
  wildShapeSlotHeal,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { mergeBookContent } from "../../app/services";
import type { BookContent } from "../../data/storage";
import { bookBeasts, untriple } from "./beasts";

/*
 * Leitor de feras do livro com blocos INVENTADOS (nenhum texto de livro entra no repositório) e o
 * Círculo da Lua 2014 lido do livro (nomes e níveis como o leitor produz). Regras do Círculo da Lua
 * conferidas no Livro do Jogador 2014 em português (04/12/2026).
 */
const block = (name: string, type: string, extra = "") => `${name}
${type}
Classe de Armadura 13 (armadura natural)
Pontos de Vida 30 (4d10 + 8)
Deslocamento 12 m, natação 9 m
FOR DES CON INT SAB CAR
16 (+3) 12 (+1) 14 (+2) 2 (–4) 12 (+1) 5 (–3)
Perícias Percepção +3
Sentidos visão no escuro 18 m, Percepção passiva 13
Nível de Desafio 2 (450 XP)
Pelagem Densa. Traço inventado para o teste.
AÇÕES
Mordida. Ataque Corpo-a-Corpo com Arma: +5 para atingir, alcance 1,5 m, um alvo. Acerto: 12 (2d8 + 3) de dano perfurante.
${extra}`;

describe("feras lidas do livro", () => {
  it("lê o bloco: tamanho, CA, PV, deslocamento em pés, atributos, perícia, sentidos, ND e ataque", () => {
    const [b] = bookBeasts(
      [{ number: 7, text: block("LONTRA ABISSAL", "Besta Grande, imparcial") }],
      SRD["2014"],
    );
    expect(b).toMatchObject({ entityId: "livro-lontra-abissal", page: 7 });
    expect(b!.data).toMatchObject({
      name: { pt: "Lontra Abissal" },
      size: "large",
      ac: 13,
      hp: 30,
      hitDice: "4d10",
      cr: 2,
      speed: { walk: 40, swim: 30 },
      abilities: { str: 16, dex: 12, con: 14, int: 2, wis: 12, cha: 5 },
      skills: [["perception", 3]],
      creatureType: "beast",
    });
    expect(b!.data.attacks[0]).toMatchObject({ toHit: 5, damage: "2d8+3", damageType: "piercing" });
  });

  it("ignora feras que já estão no conteúdo aberto e elementais que não são da Forma Selvagem", () => {
    const pages = [
      { number: 1, text: block("LOBO", "Besta Média, imparcial") },
      { number: 2, text: block("ELEMENTAL DA NÉVOA", "Elemental Grande, neutro") },
      { number: 3, text: block("ELEMENTAL DO FOGO", "Elemental Grande, neutro") },
    ];
    const out = bookBeasts(pages, SRD["2014"]).map((b) => [b.data.name.pt, b.data.creatureType]);
    expect(out).toEqual([["Elemental do Fogo", "elemental"]]);
  });

  it("desfaz títulos triplicados do PDF", () => {
    expect(untriple("LLLOBOOBOOBO")).toBe("LOBO");
    expect(untriple("Lobo")).toBe("Lobo");
  });
});

const feature = (id: string, pt: string, level: number) => ({
  id: `livro-circulo-da-lua-${id}`,
  name: { pt, en: pt },
  level,
  effects: [],
  choices: [],
  mechanics: "pending" as const,
});
const moon: BookContent = {
  bookId: "b",
  bookTitle: "LdJ",
  kind: "subclass",
  entityId: "druid/livro-circulo-da-lua",
  page: 1,
  label: null,
  status: "extracted",
  data: {
    classId: "druid",
    subclass: {
      id: "livro-circulo-da-lua",
      name: { pt: "Círculo da Lua", en: "Circle of the Moon" },
      features: [
        feature("combate", "Forma Selvagem de Combate", 2),
        feature("formas", "Formas de Círculo", 2),
        feature("primordial", "Ataque Primordial", 6),
        feature("elemental", "Forma Selvagem de Elemental", 10),
        feature("mil", "Mil Formas", 14),
      ],
    },
  },
};
const fireElemental: BookContent = {
  bookId: "m",
  bookTitle: "MM",
  kind: "beast",
  entityId: "livro-elemental-do-fogo",
  page: 3,
  label: null,
  status: "extracted",
  data: {
    ...bookBeasts(
      [{ number: 3, text: block("ELEMENTAL DO FOGO", "Elemental Grande, neutro") }],
      SRD["2014"],
    )[0]!.data,
    cr: 5,
  },
};
const luna = (level: number) =>
  CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000aa",
    name: "Luna",
    edition: "2014",
    classes: [{ classId: "druid", level, subclassId: "livro-circulo-da-lua", hitPointRolls: [] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "manual", base: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 8 } },
    backgroundAbilityBonuses: null,
    choices: {},
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });

describe("Círculo da Lua do livro (2014)", () => {
  const pack = mergeBookContent("2014", [moon, fireElemental]);
  const ws = (level: number) => deriveSheet(luna(level), pack).wildShape!;

  it("Formas de Círculo: ND 1 no 2º, nível ÷ 3 a partir do 6º; voo e natação seguem a tabela", () => {
    expect([2, 5, 6, 9, 12, 18].map((l) => ws(l).maxCr)).toEqual([1, 1, 2, 3, 4, 6]);
    expect([ws(2).fly, ws(2).swim, ws(4).swim, ws(8).fly]).toEqual([false, false, true, true]);
    expect(ws(2).eligible.map((b) => b.id)).toContain("brown-bear");
    // A trilha mostra os degraus do círculo.
    expect(ws(6).tiers.find((t) => t.level === 6)).toMatchObject({ maxCr: 2, current: true });
  });

  it("Forma Selvagem de Combate: Ação Bônus e cura com espaço (1d8 por círculo)", () => {
    const w = ws(3);
    expect(w.slot).toBe("bonus");
    expect(w.slotHeal).not.toBeNull();
    const s = luna(3);
    const shaped = assumeWildShape(s, pack, deriveSheet(s, pack), "brown-bear").next;
    const { next, dice } = wildShapeSlotHeal(shaped, pack, deriveSheet(shaped, pack), 2);
    expect(dice).toBe("2d8");
    const slot2 = deriveSheet(next, pack).spellcasting.slots.find((x) => x.level === 2)!;
    expect(slot2.spent).toBe(1);
    expect(() => wildShapeSlotHeal(s, pack, deriveSheet(s, pack), 1)).toThrow(/Só na Forma Selvagem/);
  });

  it("Forma Selvagem de Elemental (10º): gasta os dois usos de uma vez", () => {
    expect(ws(9).eligible.map((b) => b.id)).not.toContain("livro-elemental-do-fogo");
    expect(ws(9).later.map((l) => [l.beast.id, l.unlockAt])).toContainEqual(["livro-elemental-do-fogo", 10]);
    const s = luna(10);
    const sheet = deriveSheet(s, pack);
    expect(sheet.wildShape!.elementalUses).toBe(2);
    const { next } = assumeWildShape(s, pack, sheet, "livro-elemental-do-fogo");
    expect(deriveSheet(next, pack).resources.find((r) => r.id === "wild-shape")!.available).toBe(0);
  });

  it("Ataque Primordial fica para a mesa; Mil Formas deixa Alterar-se sempre preparada", () => {
    const sheet = deriveSheet(luna(14), pack);
    expect(sheet.manual.map((m) => m.name.pt)).toContain("Ataque Primordial");
    expect(sheet.pending.map((p) => p.source.name.pt)).not.toContain("Forma Selvagem de Combate");
  });

  it("druida sem o Círculo da Lua não vê elementais na lista do que vem depois", () => {
    const land = CharacterStateSchema.parse({
      ...luna(10),
      classes: [{ classId: "druid", level: 10, subclassId: "land", hitPointRolls: [] }],
    });
    const w = deriveSheet(land, pack).wildShape!;
    expect(w.later.map((l) => l.beast.id)).not.toContain("livro-elemental-do-fogo");
    expect(w.elementalUses).toBeNull();
  });
});
