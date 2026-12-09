import { SRD } from "@dnd/content-srd";
import { describe, expect, it } from "vitest";
import { featureKey, findLinks, linkEntities, normalize, spellDivergences, type LinkEntity } from "./link";

// Textos inventados no formato de cada livro (nenhum texto real dos livros entra nos testes).
const pages2024 = [
  {
    number: 10,
    text: [
      "Lista de magias",
      "Bola de Fogo", // menção numa lista: a linha de baixo não é o cabeçalho de magia
      "Escudo",
      "",
      "Bola de Fogo",
      "3º Círculo, Evocação (Feiticeiro, Mago)",
      "Tempo de Conjuração: Ação",
      "Duração: Instantânea",
      "Texto inventado da explosão.",
      "Escudo",
      "1º Círculo, Abjuração (Feiticeiro, Mago)",
      "Tempo de Conjuração: Reação",
      "Duração: 1 rodada",
      "Texto inventado do escudo.",
    ].join("\n"),
  },
  {
    number: 11,
    text: [
      "Alerta",
      "Talento de Origem",
      "Benefício inventado.",
      "Artesão Imaginário",
      "Talento de Origem",
      "Outro.",
    ].join("\n"),
  },
  {
    number: 12,
    text: [
      "Nível 1: Conjuração",
      "Texto inventado da conjuração do mago.",
      "Nível 2: Recuperação Arcana",
      "Texto inventado da recuperação.",
      "CAPÍTULO 3 | CLASSES DE PERSONAGEM 137",
      "Mais texto da recuperação.",
      "Características de Mago",
      "2 +2 Recuperação Arcana",
    ].join("\n"),
  },
];

describe("Ligação do livro com o conteúdo do app (M26)", () => {
  it("normaliza nomes: acento, maiúsculas, 'Nível N:' e o parêntese final", () => {
    expect(normalize("BOLA DE FOGO")).toBe("bola de fogo");
    expect(normalize("Nível 2: Ação Ardilosa")).toBe("acao ardilosa");
    expect(normalize("Crítico Brutal (+1 dado)")).toBe("critico brutal");
  });

  it("magia: acha o título com o cabeçalho logo abaixo, não a menção na lista; corta no próximo título", () => {
    const ents: LinkEntity[] = [
      { kind: "spell", key: "fireball", name: "Bola de Fogo", group: null },
      { kind: "spell", key: "shield", name: "Escudo", group: null },
    ];
    const [fire, shield] = findLinks(pages2024, ents);
    expect(fire).toMatchObject({ key: "fireball", page: 10 });
    expect(fire!.text.split("\n")[1]).toBe("3º Círculo, Evocação (Feiticeiro, Mago)");
    expect(fire!.text).not.toContain("escudo");
    expect(shield!.text.endsWith("Texto inventado do escudo.")).toBe(true);
  });

  it("talento 2024 termina no próximo talento, mesmo que o app não o conheça", () => {
    const [alert] = findLinks(pages2024, [{ kind: "feat", key: "alert", name: "Alerta", group: null }]);
    expect(alert!.text).toBe("Alerta\nTalento de Origem\nBenefício inventado.");
  });

  it("característica: ignora a linha da tabela da classe e o cabeçalho corrido do livro", () => {
    const ents: LinkEntity[] = [
      { kind: "feature", key: featureKey("wizard", "spellcasting"), name: "Conjuração", group: "wizard" },
      {
        kind: "feature",
        key: featureKey("wizard", "arcane-recovery"),
        name: "Recuperação Arcana",
        group: "wizard",
      },
      { kind: "feature", key: featureKey("druid", "spellcasting"), name: "Conjuração", group: "druid" },
    ];
    const links = findLinks(pages2024, ents);
    const rec = links.find((l) => l.key === "wizard/arcane-recovery")!;
    expect(rec.text).toBe(
      "Nível 2: Recuperação Arcana\nTexto inventado da recuperação.\nMais texto da recuperação.",
    );
    // "Conjuração" existe em duas classes: fica com a do mago (região onde a classe aparece)
    expect(links.find((l) => l.key === "wizard/spellcasting")?.page).toBe(12);
    expect(links.find((l) => l.key === "druid/spellcasting")).toBeUndefined();
  });

  it("formato 2014: títulos em maiúsculas, talento sem 'Talento de' (vale estar entre outros talentos)", () => {
    const pages = [
      { number: 1, text: "Você pode estar alerta.\nALERTA\nmencionado à toa" },
      {
        number: 170,
        text: [
          "ALERTA",
          "Benefício inventado 1.",
          "ATLETA",
          "Benefício inventado 2.",
          "SORTUDO",
          "Benefício inventado 3.",
          "AÇÃO ARDILOSA",
          "A partir do 2º nível, texto inventado.",
          "ESQUIVA SOBRENATURAL",
          "A partir do 5º nível, outro texto.",
        ].join("\n"),
      },
    ];
    const ents: LinkEntity[] = [
      { kind: "feat", key: "alert", name: "Alerta", group: null },
      { kind: "feat", key: "athlete", name: "Atleta", group: null },
      { kind: "feat", key: "lucky", name: "Sortudo", group: null },
      { kind: "feature", key: "rogue/cunning-action", name: "Ação Ardilosa", group: "rogue" },
    ];
    const links = findLinks(pages, ents);
    expect(links.find((l) => l.key === "alert")).toMatchObject({
      page: 170,
      text: "ALERTA\nBenefício inventado 1.",
    });
    expect(links.find((l) => l.key === "rogue/cunning-action")!.text).toBe(
      "AÇÃO ARDILOSA\nA partir do 2º nível, texto inventado.",
    );
  });

  it("entidades vêm do pacote da edição (sem o 'Incremento' genérico)", () => {
    const e24 = linkEntities(SRD["2024"]);
    expect(e24.some((e) => e.kind === "spell" && e.key === "fireball")).toBe(true);
    expect(e24.some((e) => e.key === "ability-score-improvement")).toBe(false);
    expect(e24.some((e) => e.key === "wizard/arcane-recovery")).toBe(true);
    const e14 = linkEntities(SRD["2014"]);
    expect(e14.filter((e) => e.kind === "feat")).toHaveLength(42);
  });

  it("divergências da magia: círculo, Concentração e Ritual", () => {
    const text =
      "Luz\n2º Círculo, Evocação\nTempo de Conjuração: Ação ou Ritual\nDuração: Concentração, até 1 hora";
    expect(spellDivergences({ level: 0, concentration: false, ritual: false }, text)).toEqual([
      { fact: "círculo", book: "2º círculo", app: "truque" },
      { fact: "Concentração", book: "sim", app: "não" },
      { fact: "Ritual", book: "sim", app: "não" },
    ]);
    expect(
      spellDivergences(
        { level: 3, concentration: false, ritual: false },
        "Bola\n3° nível de evocação\nTempo de Conjuração: 1 ação\nDuração: Instantânea",
      ),
    ).toEqual([]);
  });
});
