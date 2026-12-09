import type { Name } from "@dnd/content-schema";
import { z } from "zod";
import { ABILITIES, type Ability } from "../core/abilities";
import type { Contribution, DerivedValue, SourceRef } from "../core/contributions";
import type { CharacterState } from "./state";

/**
 * Homebrew e ajustes manuais (prompt mestre §16, marco M21). Três peças, todas identificadas na
 * explicação de cada valor e nunca misturadas às regras oficiais:
 * - **Homebrew**: características e itens criados pelo jogador, com efeitos numéricos e usos;
 * - **Ajuste manual**: bônus ou penalidade avulsa num valor da ficha, com anotação;
 * - **Sobrescrita**: troca um valor calculado por outro. O valor oficial continua calculado e aparece
 *   no aviso ("o valor oficial seria 44").
 */
export const SKILL_IDS = [
  "acrobatics",
  "animal-handling",
  "arcana",
  "athletics",
  "deception",
  "history",
  "insight",
  "intimidation",
  "investigation",
  "medicine",
  "nature",
  "perception",
  "performance",
  "persuasion",
  "religion",
  "sleight-of-hand",
  "stealth",
  "survival",
] as const;

export const HOMEBREW_TARGETS = [
  "ac",
  "initiative",
  "speed",
  "hp-max",
  ...ABILITIES.map((a) => `ability:${a}` as const),
  "save:all",
  ...ABILITIES.map((a) => `save:${a}` as const),
  ...SKILL_IDS.map((s) => `skill:${s}` as const),
  "attack",
  "damage",
  "spell-dc",
  "spell-attack",
] as const;
export const HomebrewTargetSchema = z.enum(HOMEBREW_TARGETS);
export type HomebrewTarget = z.infer<typeof HomebrewTargetSchema>;

export const HomebrewEffectSchema = z.strictObject({
  target: HomebrewTargetSchema,
  /** Bônus (positivo) ou penalidade (negativo). Velocidade em pés, como o resto do motor. */
  value: z.int().min(-99).max(99),
});
export type HomebrewEffect = z.infer<typeof HomebrewEffectSchema>;

export const OVERRIDE_KEYS = ["hitPointsMax", "armorClass", "initiative", "speedFt"] as const;
export type OverrideKey = (typeof OVERRIDE_KEYS)[number];

const HomebrewFeatureSchema = z.strictObject({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(80),
  description: z.string().max(4000).default(""),
  /** Usos que se recuperam no descanso curto ou só no longo (aparece em Recursos). */
  uses: z
    .strictObject({ max: z.int().min(1).max(99), recovery: z.enum(["short", "long"]) })
    .nullable()
    .default(null),
  effects: z.array(HomebrewEffectSchema).max(20).default([]),
});
const AdjustmentSchema = z.strictObject({
  id: z.string().min(1).max(64),
  target: HomebrewTargetSchema,
  value: z.int().min(-99).max(99),
  note: z.string().max(200).default(""),
});

export const HomebrewStateSchema = z.strictObject({
  features: z.array(HomebrewFeatureSchema).max(100).default([]),
  adjustments: z.array(AdjustmentSchema).max(100).default([]),
  overrides: z.partialRecord(z.enum(OVERRIDE_KEYS), z.int().min(0).max(999)).default({}),
});
export type HomebrewState = z.infer<typeof HomebrewStateSchema>;

export class HomebrewError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HomebrewError";
  }
}

const homebrewSource = (id: string, name: string): SourceRef => ({
  kind: "homebrew",
  id,
  name: { pt: `${name} — Homebrew`, en: `${name} — Homebrew` },
});
const MANUAL_REF: SourceRef = {
  kind: "manual",
  id: "manual",
  name: { pt: "Ajuste manual", en: "Manual adjustment" },
};
const manualSource = (id: string, note: string): SourceRef => ({
  kind: "manual",
  id,
  name: note.trim()
    ? { pt: `Ajuste manual: ${note.trim()}`, en: `Manual adjustment: ${note.trim()}` }
    : MANUAL_REF.name,
});

/** Todos os modificadores Homebrew e manuais em vigor, com a origem de cada um. */
export function homebrewModifiers(
  state: CharacterState,
): Array<{ target: HomebrewTarget; value: number; source: SourceRef }> {
  const out: Array<{ target: HomebrewTarget; value: number; source: SourceRef }> = [];
  for (const f of state.homebrew.features) {
    for (const e of f.effects) out.push({ ...e, source: homebrewSource(`feature:${f.id}`, f.name) });
  }
  for (const item of state.inventory) {
    if (!item.custom || !item.equipped) continue;
    if (item.custom.requiresAttunement && !item.attuned) continue;
    for (const e of item.custom.effects) {
      out.push({ ...e, source: homebrewSource(`item:${item.uid}`, item.custom.name) });
    }
  }
  for (const a of state.homebrew.adjustments) {
    out.push({ target: a.target, value: a.value, source: manualSource(`adjustment:${a.id}`, a.note) });
  }
  return out;
}

export const contributionsFor = (
  mods: ReturnType<typeof homebrewModifiers>,
  target: HomebrewTarget,
): Contribution[] =>
  mods.filter((m) => m.target === target).map((m) => ({ source: m.source, value: m.value }));

/** Valor sobrescrito: o total passa a ser o do jogador, e o oficial fica guardado para o aviso. */
export interface OverriddenValue extends DerivedValue {
  official?: DerivedValue;
}
export function applyOverride<T extends DerivedValue>(
  value: T,
  override: number | undefined,
): T & OverriddenValue {
  if (override === undefined) return value;
  return {
    ...value,
    total: override,
    contributions: [{ source: MANUAL_REF, value: override }],
    official: { total: value.total, contributions: value.contributions },
  };
}

export const OVERRIDE_LABELS: Record<OverrideKey, Name> = {
  hitPointsMax: { pt: "PV máximos", en: "Max HP" },
  armorClass: { pt: "Classe de Armadura", en: "Armor Class" },
  initiative: { pt: "Iniciativa", en: "Initiative" },
  speedFt: { pt: "Deslocamento", en: "Speed" },
};

// ───────────────────────────── Ações ─────────────────────────────

type Feature = HomebrewState["features"][number];

export function addHomebrewFeature(
  state: CharacterState,
  feature: Omit<Feature, "description" | "uses" | "effects"> & Partial<Feature>,
): CharacterState {
  const parsed = HomebrewFeatureSchema.safeParse({
    description: "",
    uses: null,
    effects: [],
    ...feature,
  });
  if (!parsed.success) throw new HomebrewError("Característica inválida: confira nome, usos e efeitos.");
  if (state.homebrew.features.some((f) => f.id === parsed.data.id)) {
    throw new HomebrewError("Já existe uma característica com esse identificador.");
  }
  return { ...state, homebrew: { ...state.homebrew, features: [...state.homebrew.features, parsed.data] } };
}

export function removeHomebrewFeature(state: CharacterState, id: string): CharacterState {
  if (!state.homebrew.features.some((f) => f.id === id))
    throw new HomebrewError("Característica não encontrada.");
  const { [resourceIdOf(id)]: _gone, ...resources } = state.resources;
  return {
    ...state,
    resources,
    homebrew: { ...state.homebrew, features: state.homebrew.features.filter((f) => f.id !== id) },
  };
}

export function addAdjustment(
  state: CharacterState,
  adjustment: { id: string; target: HomebrewTarget; value: number; note?: string },
): CharacterState {
  const parsed = AdjustmentSchema.safeParse({ note: "", ...adjustment });
  if (!parsed.success || parsed.data.value === 0) {
    throw new HomebrewError("Ajuste inválido: use um número de −99 a 99, diferente de zero.");
  }
  return {
    ...state,
    homebrew: { ...state.homebrew, adjustments: [...state.homebrew.adjustments, parsed.data] },
  };
}

export function removeAdjustment(state: CharacterState, id: string): CharacterState {
  if (!state.homebrew.adjustments.some((a) => a.id === id)) throw new HomebrewError("Ajuste não encontrado.");
  return {
    ...state,
    homebrew: { ...state.homebrew, adjustments: state.homebrew.adjustments.filter((a) => a.id !== id) },
  };
}

/** Sobrescreve (número) ou volta ao cálculo (`null`). */
export function setOverride(state: CharacterState, key: OverrideKey, value: number | null): CharacterState {
  const overrides = { ...state.homebrew.overrides };
  if (value === null) delete overrides[key];
  else {
    if (!Number.isInteger(value) || value < 0 || value > 999) {
      throw new HomebrewError("Valor inválido: use um número inteiro de 0 a 999.");
    }
    overrides[key] = value;
  }
  return { ...state, homebrew: { ...state.homebrew, overrides } };
}

/** Efeitos de um item personalizado do inventário (ex.: "+1 na CA"), que valem com ele equipado. */
export function setCustomItemEffects(
  state: CharacterState,
  uid: string,
  effects: HomebrewEffect[],
): CharacterState {
  const item = state.inventory.find((i) => i.uid === uid);
  if (!item?.custom) throw new HomebrewError("Só itens personalizados aceitam efeitos Homebrew.");
  const parsed = z.array(HomebrewEffectSchema).max(20).safeParse(effects);
  if (!parsed.success) throw new HomebrewError("Efeito inválido.");
  return {
    ...state,
    inventory: state.inventory.map((i) =>
      i.uid === uid ? { ...i, custom: { ...i.custom!, effects: parsed.data } } : i,
    ),
  };
}

/** Id do recurso de uma característica Homebrew com usos. */
export const resourceIdOf = (featureId: string) => `homebrew-${featureId}`;

/** Efeitos de recurso das características Homebrew com usos (entram no painel de Recursos). */
export function homebrewResourceEffects(state: CharacterState) {
  return state.homebrew.features.flatMap((f) =>
    f.uses
      ? [
          {
            effect: {
              type: "resource" as const,
              id: resourceIdOf(f.id),
              name: { pt: f.name, en: f.name },
              unit: "uses" as const,
              max: { kind: "table" as const, steps: [[1, f.uses.max]] as Array<[number, number | null]> },
              shortRest: f.uses.recovery === "short" ? ("all" as const) : ("none" as const),
            },
            source: homebrewSource(`feature:${f.id}`, f.name),
          },
        ]
      : [],
  );
}

export const isAbilityTarget = (t: HomebrewTarget): t is `ability:${Ability}` => t.startsWith("ability:");
