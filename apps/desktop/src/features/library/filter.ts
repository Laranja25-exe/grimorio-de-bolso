import type { CharacterSummary } from "../../data/storage";
import { classesLabel, raceLabel } from "./catalog";

export type View = "cards" | "list" | "grid";
export const VIEWS: readonly View[] = ["cards", "list", "grid"];

export interface LibraryFilters {
  query: string;
  edition: "all" | "2014" | "2024";
  classId: "all" | string;
  sort: "name" | "recent";
}

export const DEFAULT_FILTERS: LibraryFilters = { query: "", edition: "all", classId: "all", sort: "name" };

/** Remove acentos e caixa para a busca ("anao" encontra "Anão"). */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");

/** Filtra e ordena a biblioteca. Função pura — testada em `filter.test.ts`. */
export function applyFilters(characters: CharacterSummary[], f: LibraryFilters): CharacterSummary[] {
  const terms = fold(f.query).split(/\s+/).filter(Boolean);
  const result = characters.filter((c) => {
    if (f.edition !== "all" && c.edition !== f.edition) return false;
    if (f.classId !== "all" && !c.summary.classes.some((k) => k.classId === f.classId)) return false;
    if (terms.length === 0) return true;
    const haystack = fold(
      `${c.name} ${raceLabel(c.edition, c.summary.raceId, c.summary.subraceId)} ${classesLabel(c)}`,
    );
    return terms.every((t) => haystack.includes(t));
  });
  return result.sort((a, b) =>
    f.sort === "recent"
      ? b.updatedAt - a.updatedAt
      : a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }),
  );
}

export const isView = (v: unknown): v is View =>
  typeof v === "string" && (VIEWS as readonly string[]).includes(v);
