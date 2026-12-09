import { describe, expect, it } from "vitest";
import type { CharacterSummary } from "../../data/storage";
import { classFilterOptions, raceLabel } from "./catalog";
import { applyFilters, DEFAULT_FILTERS } from "./filter";

const ch = (
  name: string,
  edition: "2014" | "2024",
  raceId: string,
  subraceId: string | null,
  classId: string,
  updatedAt: number,
): CharacterSummary => ({
  id: name,
  name,
  edition,
  summary: { raceId, subraceId, classes: [{ classId, level: 1, subclassId: null }], level: 1 },
  revision: 1,
  createdAt: 0,
  updatedAt,
  archivedAt: null,
});

const all = [
  ch("Thorin", "2014", "dwarf", "hill-dwarf", "fighter", 3),
  ch("Élora", "2024", "elf", "wood-elf", "druid", 5),
  ch("Bram", "2024", "dwarf", null, "ranger", 1),
  ch("aria", "2014", "human", null, "ranger", 4),
];
const names = (list: CharacterSummary[]) => list.map((c) => c.name);

describe("applyFilters", () => {
  it("ordena por nome (sem diferenciar maiúsculas e acentos) por padrão", () => {
    expect(names(applyFilters(all, DEFAULT_FILTERS))).toEqual(["aria", "Bram", "Élora", "Thorin"]);
  });

  it("ordena por alteração mais recente", () => {
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, sort: "recent" }))).toEqual([
      "Élora",
      "aria",
      "Thorin",
      "Bram",
    ]);
  });

  it("busca por nome, raça e classe, ignorando acentos", () => {
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, query: "elora" }))).toEqual(["Élora"]);
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, query: "anao" }))).toEqual(["Bram", "Thorin"]);
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, query: "silvestre druida" }))).toEqual(["Élora"]);
  });

  it("busca usa o nome da classe na edição do personagem (Patrulheiro 2014, Guardião 2024)", () => {
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, query: "guardião" }))).toEqual(["Bram"]);
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, query: "patrulheiro" }))).toEqual(["aria"]);
  });

  it("filtra por edição e por classe (mesmo ID nas duas edições)", () => {
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, edition: "2024" }))).toEqual(["Bram", "Élora"]);
    expect(names(applyFilters(all, { ...DEFAULT_FILTERS, classId: "ranger" }))).toEqual(["aria", "Bram"]);
  });
});

describe("rótulos", () => {
  it("sub-raças de 2014 já trazem a raça; linhagens de 2024 vêm entre parênteses", () => {
    expect(raceLabel("2014", "dwarf", "hill-dwarf")).toBe("Anão da Colina");
    expect(raceLabel("2024", "elf", "wood-elf")).toBe("Elfo (Elfo Silvestre)");
    expect(raceLabel("2024", "dwarf", null)).toBe("Anão");
  });

  it("filtro de classe mostra os dois nomes quando diferem entre edições", () => {
    expect(classFilterOptions()).toContainEqual({ id: "ranger", label: "Patrulheiro / Guardião" });
    expect(classFilterOptions()).toContainEqual({ id: "fighter", label: "Guerreiro" });
  });
});
