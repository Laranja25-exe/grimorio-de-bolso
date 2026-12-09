import { describe, expect, it } from "vitest";
import type { Edition } from "@dnd/content-schema";
import { SRD } from "../src";

/*
 * Testes de regra: valores conferidos manualmente com duas fontes independentes —
 * (1) os Livros do Jogador 2014 e 2024 do usuário e (2) a base 5e-bits/5e-database (SRD em JSON).
 * Relatório: documentation/content/verificacao-srd-m1.md
 */

const cls = (ed: Edition, id: string) => SRD[ed].classes.find((c) => c.id === id)!;
const race = (ed: Edition, id: string) => SRD[ed].races.find((r) => r.id === id)!;

describe("Dados de vida e testes de resistência (iguais nas duas edições)", () => {
  const table: Array<[string, number, [string, string]]> = [
    ["barbarian", 12, ["str", "con"]],
    ["bard", 8, ["dex", "cha"]],
    ["cleric", 8, ["wis", "cha"]],
    ["druid", 8, ["int", "wis"]],
    ["fighter", 10, ["str", "con"]],
    ["monk", 8, ["str", "dex"]],
    ["paladin", 10, ["wis", "cha"]],
    ["ranger", 10, ["str", "dex"]],
    ["rogue", 8, ["dex", "int"]],
    ["sorcerer", 6, ["con", "cha"]],
    ["warlock", 8, ["wis", "cha"]],
    ["wizard", 6, ["int", "wis"]],
  ];
  it.each(table)("%s: d%i, resistências %j", (id, hd, saves) => {
    for (const ed of ["2014", "2024"] as const) {
      expect(cls(ed, id).hitDie).toBe(hd);
      expect(cls(ed, id).savingThrows).toEqual(saves);
    }
  });
});

describe("Diferenças entre edições que a ficha precisa respeitar", () => {
  it("Druida: armadura média em 2014, não em 2024", () => {
    expect(cls("2014", "druid").armor).toContain("medium-armor");
    expect(cls("2024", "druid").armor).not.toContain("medium-armor");
  });

  it("Paladino e Patrulheiro/Guardião: conjuram no nível 2 em 2014 e no nível 1 em 2024", () => {
    for (const id of ["paladin", "ranger"]) {
      expect(cls("2014", id).spellcasting?.startsAtLevel).toBe(2);
      expect(cls("2024", id).spellcasting?.startsAtLevel).toBe(1);
    }
  });

  it("Subclasse: níveis variados em 2014; nível 3 para todas em 2024", () => {
    expect(cls("2014", "cleric").subclassLevel).toBe(1);
    expect(cls("2014", "sorcerer").subclassLevel).toBe(1);
    expect(cls("2014", "warlock").subclassLevel).toBe(1);
    expect(cls("2014", "druid").subclassLevel).toBe(2);
    expect(cls("2014", "wizard").subclassLevel).toBe(2);
    for (const c of SRD["2024"].classes) expect(c.subclassLevel, c.id).toBe(3);
  });

  it("Nome do Ranger: Patrulheiro (2014) e Guardião (2024)", () => {
    expect(cls("2014", "ranger").name.pt).toBe("Patrulheiro");
    expect(cls("2024", "ranger").name.pt).toBe("Guardião");
  });

  it("Perícia Animal Handling: Adestrar Animais (2014) e Lidar com Animais (2024)", () => {
    const name = (ed: Edition) => SRD[ed].skills.find((s) => s.id === "animal-handling")!.name.pt;
    expect(name("2014")).toBe("Adestrar Animais");
    expect(name("2024")).toBe("Lidar com Animais");
  });

  it("Deslocamento do Anão: 25 pés (7,5 m) em 2014 e 30 pés (9 m) em 2024", () => {
    expect(race("2014", "dwarf").speedFt).toBe(25);
    expect(race("2024", "dwarf").speedFt).toBe(30);
  });

  it("Visão no Escuro do Anão: 60 pés em 2014 e 120 pés em 2024", () => {
    const range = (ed: Edition) =>
      race(ed, "dwarf")
        .traits.flatMap((t) => t.effects)
        .find((e) => e.type === "sense")!;
    expect(range("2014")).toMatchObject({ rangeFt: 60 });
    expect(range("2024")).toMatchObject({ rangeFt: 120 });
  });

  it("Golias (2024) tem deslocamento 35 pés (10,5 m)", () => {
    expect(race("2024", "goliath").speedFt).toBe(35);
  });
});

describe("Correções em relação à base comunitária (prevalece o Livro do Jogador 2024)", () => {
  const from = (id: string) => {
    const ch = cls("2024", id).choices.find((c) => c.type === "proficiency" && c.kind === "skill");
    return ch && ch.type === "proficiency" ? ch.from : [];
  };
  it("Guerreiro 2024 pode escolher Persuasão (LdJ 2024, p. 127)", () => {
    expect(from("fighter")).toContain("persuasion");
  });
  it("Ladino 2024 NÃO pode escolher Atuação (LdJ 2024, p. 137)", () => {
    expect(from("rogue")).not.toContain("performance");
    expect(from("rogue")).toHaveLength(10);
  });
  it("Mago 2024 pode escolher Natureza (LdJ 2024, p. 147)", () => {
    expect(from("wizard")).toContain("nature");
  });
});

describe("Aumentos de atributo raciais de 2014 (SRD 5.1)", () => {
  const sum = (id: string) =>
    Object.fromEntries(
      race("2014", id)
        .effects.filter((e) => e.type === "ability_bonus")
        .map((e) => [e.ability, e.value]),
    );
  it.each([
    ["dwarf", { con: 2 }],
    ["elf", { dex: 2 }],
    ["halfling", { dex: 2 }],
    ["human", { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }],
    ["dragonborn", { str: 2, cha: 1 }],
    ["gnome", { int: 2 }],
    ["half-elf", { cha: 2 }],
    ["half-orc", { str: 2, con: 1 }],
    ["tiefling", { int: 1, cha: 2 }],
  ])("%s → %j", (id, expected) => {
    expect(sum(id)).toEqual(expected);
  });
});

describe("progressão (M9) — fatos conferidos nas tabelas dos livros", () => {
  const cls = (ed: "2014" | "2024", id: string) => SRD[ed].classes.find((c) => c.id === id)!;
  const at = (ed: "2014" | "2024", id: string, level: number) =>
    [...cls(ed, id).features, ...cls(ed, id).subclasses[0]!.features]
      .filter((f) => f.level === level)
      .map((f) => f.name.pt)
      .sort();

  it("nível da subclasse: Druida e Mago no 2 em 2014; todas no 3 em 2024", () => {
    expect(cls("2014", "druid").subclassLevel).toBe(2);
    expect(cls("2014", "wizard").subclassLevel).toBe(2);
    expect(cls("2014", "cleric").subclassLevel).toBe(1);
    for (const c of SRD["2024"].classes) expect(c.subclassLevel, c.id).toBe(3);
  });

  it("Guerreiro 2014, níveis 2–5 (cenário 4)", () => {
    expect(at("2014", "fighter", 2)).toEqual(["Surto de Ação (um uso)"]);
    expect(at("2014", "fighter", 3)).toEqual(["Crítico Aprimorado"]);
    expect(at("2014", "fighter", 5)).toEqual(["Ataque Extra"]);
  });

  it("Druida 2024, níveis 2–5 (cenário 5)", () => {
    expect(at("2024", "druid", 2)).toEqual(["Companheiro Selvagem", "Forma Selvagem"]);
    expect(at("2024", "druid", 3)).toEqual(["Auxílio da Terra", "Magias do Círculo da Terra"]);
    expect(at("2024", "druid", 5)).toEqual(["Ressurgimento Selvagem"]);
  });

  it("as edições não se misturam: Berserker troca a ordem de Retaliação e Presença Intimidante", () => {
    expect(at("2014", "barbarian", 10)).toEqual(["Presença Intimidante"]);
    expect(at("2014", "barbarian", 14)).toEqual(["Retaliação"]);
    expect(at("2024", "barbarian", 10)).toEqual(["Retaliação"]);
    expect(at("2024", "barbarian", 14)).toEqual(["Presença Intimidante"]);
  });
});

describe("Equipamento de aventura e ferramentas (M22 / B-17) — tabelas dos LdJ", () => {
  const item = (ed: Edition, id: string) => SRD[ed].items.find((i) => i.id === id)!;
  it("ids únicos e todas as ferramentas do catálogo têm item", () => {
    for (const ed of ["2014", "2024"] as const) {
      const ids = SRD[ed].items.map((i) => i.id);
      expect(new Set(ids).size, ed).toBe(ids.length);
      const tools = SRD[ed].proficiencies.filter((p) =>
        ["artisans-tools", "musical-instrument", "gaming-set", "other-tool"].includes(p.category),
      );
      for (const p of tools)
        expect(item(ed, p.id), `${ed} ${p.id}`).toMatchObject({ kind: "gear", name: p.name });
    }
  });
  it("nomes de cada edição", () => {
    expect(item("2014", "healers-kit").name.pt).toBe("Kit de primeiros-socorros");
    expect(item("2024", "healers-kit").name.pt).toBe("Kit de Curandeiro");
    expect(item("2024", "weavers-tools").name.pt).toBe("Ferramentas de Tecelão");
    expect(item("2014", "weavers-tools").name.pt).toBe("Ferramentas de costureiro");
  });
  it("peso e preço", () => {
    expect(item("2014", "ram-portable")).toMatchObject({ weightKg: 17.5, costCp: 400 });
    expect(item("2024", "portable-ram")).toMatchObject({ weightKg: 16.5, costCp: 400 });
    expect(item("2014", "pouch").costCp).toBe(50); // 5 PP no original (a tradução diz 5 po)
    expect(item("2024", "spyglass").costCp).toBe(100_000);
    expect(item("2024", "thieves-tools")).toMatchObject({ weightKg: 0.5, costCp: 2500 });
  });
  it("munição: peso por unidade, preço do pacote", () => {
    expect(item("2014", "arrow")).toMatchObject({ bundle: 20, weightKg: 0.025, costCp: 100 });
    expect(item("2024", "firearm-bullets")).toMatchObject({ bundle: 10, weightKg: 0.1, costCp: 300 });
    expect(SRD["2014"].items.some((i) => i.id === "firearm-bullets")).toBe(false);
  });
});
