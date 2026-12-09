import type { Name } from "@dnd/content-schema";

/**
 * De onde veio um valor. Toda contribuição a um número da ficha aponta para uma origem,
 * permitindo explicar o cálculo ao jogador (prompt mestre §4: "CA 17 — como foi calculada?").
 */
export type SourceKind =
  | "rule" // regra básica (ex.: valor-base, 10 da CA, bônus de proficiência)
  | "ability" // modificador de atributo
  | "race"
  | "subrace"
  | "class"
  | "subclass"
  | "class-feature"
  | "background"
  | "feat"
  | "choice"
  | "condition" // condição ativa (Envenenado, Exaustão…)
  | "item" // item do inventário (armadura, escudo, arma)
  | "homebrew" // criado pelo jogador (característica ou item Homebrew, M21)
  | "manual"; // ajuste manual ou valor sobrescrito (M21)

export interface SourceRef {
  kind: SourceKind;
  id: string;
  name: Name;
}

export interface Contribution {
  source: SourceRef;
  value: number;
}

export interface DerivedValue {
  total: number;
  contributions: Contribution[];
}

export const rule = (id: string, pt: string, en: string): SourceRef => ({
  kind: "rule",
  id,
  name: { pt, en },
});

export function sum(contributions: Contribution[]): DerivedValue {
  return { total: contributions.reduce((acc, c) => acc + c.value, 0), contributions };
}
