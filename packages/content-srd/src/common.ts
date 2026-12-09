import type { Ability, Choice, Edition, Effect, Feature, Name, Trait } from "@dnd/content-schema";

/** Nome exibido (pt) + nome original (en). Os termos em pt seguem os livros de referência (ADR-001, D-02/D-03). */
export const n = (pt: string, en: string): Name => ({ pt, en });

export const SOURCES = {
  "2014": { document: "SRD 5.1", license: "CC-BY-4.0" },
  "2024": { document: "SRD 5.2.1", license: "CC-BY-4.0" },
} as const;

export const meta = (edition: Edition) => ({
  edition,
  source: SOURCES[edition],
  status: "official_srd" as const,
});

export const ABILITY_IDS: readonly Ability[] = ["str", "dex", "con", "int", "wis", "cha"];

// Atalhos para efeitos
export const bonus = (ability: Ability, value: number): Effect => ({ type: "ability_bonus", ability, value });
export const lang = (id: string): Effect => ({ type: "proficiency", kind: "language", id });
export const prof = (kind: "skill" | "weapon" | "armor" | "tool", id: string): Effect => ({
  type: "proficiency",
  kind,
  id,
});
export const darkvision = (rangeFt: number): Effect => ({ type: "sense", sense: "darkvision", rangeFt });

/** Traço cujos efeitos ainda não foram modelados — a interface mostra "efeito ainda não aplicado". */
export const pendingTrait = (id: string, name: Name): Trait => ({
  id,
  name,
  effects: [],
  choices: [],
  mechanics: "pending",
});

/** Vantagem ou desvantagem que não é número (B-12); `when` = lembrete situacional, `null` = sempre. */
export const rollMode = (
  targets: string[],
  when: string | null,
  mode: "advantage" | "disadvantage" = "advantage",
  unlessIncapacitated = false,
) => ({
  type: "roll_mode" as const,
  mode,
  targets,
  when,
  ...(unlessIncapacitated ? { unlessIncapacitated: true } : {}),
});

/** Traço com vantagem/desvantagem descrita (B-12): `partial` quando há outra parte só no texto. */
export const advantageTrait = (
  id: string,
  name: Name,
  effects: Trait["effects"],
  mechanics: Trait["mechanics"] = "complete",
): Trait => ({ id, name, effects, choices: [], mechanics });

/** Traço sem efeito mecânico na ficha (descritivo). */
export const descriptiveTrait = (id: string, name: Name): Trait => ({
  id,
  name,
  effects: [],
  choices: [],
  mechanics: "none",
});

/** Característica de classe/subclasse. */
export const feature = (
  id: string,
  name: Name,
  level: number,
  mechanics: Feature["mechanics"],
  effects: Effect[] = [],
  choices: Choice[] = [],
): Feature => ({ id, name, level, mechanics, effects, choices });

/** Opção de uma escolha nomeada. */
export const opt = (
  id: string,
  name: Name,
  effects: Effect[] = [],
  mechanics: Feature["mechanics"] = effects.length ? "complete" : "pending",
) => ({ id, name, effects, mechanics });

export const unarmoredDefense = (abilities: Ability[], allowsShield: boolean): Effect => ({
  type: "ac_base_formula",
  base: 10,
  abilities,
  allowsShield,
});
