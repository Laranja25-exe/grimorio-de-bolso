import type { ArmorItem, ContentPack, Edition, Item, Name, WeaponItem } from "@dnd/content-schema";
import type { SourceRef } from "../core/contributions";
import type { CharacterState } from "./state";
import type { ValidationIssue } from "./validate";

/**
 * Inventário e equipamento (prompt mestre §12, marco M18). Regras conferidas nos dois LdJ:
 * - uma armadura e um escudo vestidos por vez; sintonia com no máximo 3 itens;
 * - 100 moedas pesam 1 kg (as duas edições);
 * - capacidade de carga como no livro de cada edição (decisão do usuário): 2014 FOR × 7,5 kg;
 *   2024 Miúdo × 3,5, Pequeno/Médio × 7, Grande × 13,5 kg.
 */
export type InventoryEntry = CharacterState["inventory"][number];

export interface ResolvedEntry {
  entry: InventoryEntry;
  item: Item | null;
  name: Name;
  weightKg: number;
  source: SourceRef;
}

export interface EquipmentSummary {
  entries: ResolvedEntry[];
  armor: (ResolvedEntry & { item: ArmorItem }) | null;
  shield: (ResolvedEntry & { item: ArmorItem }) | null;
  weapons: Array<ResolvedEntry & { item: WeaponItem }>;
  attuned: number;
  weightKg: number;
  capacityKg: number;
  issues: ValidationIssue[];
}

export const ATTUNEMENT_LIMIT = 3;

export const itemSource = (uid: string, name: Name): SourceRef => ({ kind: "item", id: uid, name });

export function carryingCapacityKg(
  edition: Edition,
  str: number,
  size: CharacterState["race"]["size"],
): number {
  if (edition === "2014") return str * 7.5;
  const factor = size === "tiny" ? 3.5 : size === "large" ? 13.5 : 7;
  return str * factor;
}

export function resolveEquipment(state: CharacterState, pack: ContentPack, str: number): EquipmentSummary {
  const issues: ValidationIssue[] = [];
  const entries: ResolvedEntry[] = state.inventory.map((entry, i) => {
    const item = entry.itemId ? (pack.items.find((x) => x.id === entry.itemId) ?? null) : null;
    if (entry.itemId && !item) {
      issues.push({
        severity: "error",
        code: "item-unknown",
        path: `inventory.${i}.itemId`,
        message: `Item desconhecido nesta edição: ${entry.itemId}.`,
      });
    }
    if (!entry.itemId && !entry.custom) {
      issues.push({
        severity: "error",
        code: "item-empty",
        path: `inventory.${i}`,
        message: "Item sem catálogo nem dados.",
      });
    }
    const name = item?.name ?? { pt: entry.custom?.name ?? "?", en: entry.custom?.name ?? "?" };
    const weightKg = (item?.weightKg ?? entry.custom?.weightKg ?? 0) * entry.quantity;
    return { entry, item, name, weightKg, source: itemSource(entry.uid, name) };
  });

  const equipped = entries.filter((e) => e.entry.equipped);
  const bodyArmor = equipped.filter(
    (e): e is ResolvedEntry & { item: ArmorItem } => e.item?.kind === "armor" && e.item.category !== "shield",
  );
  const shields = equipped.filter(
    (e): e is ResolvedEntry & { item: ArmorItem } => e.item?.kind === "armor" && e.item.category === "shield",
  );
  if (bodyArmor.length > 1) {
    issues.push({
      severity: "error",
      code: "armor-multiple",
      path: "inventory",
      message: "Só dá para vestir uma armadura por vez.",
    });
  }
  if (shields.length > 1) {
    issues.push({
      severity: "error",
      code: "shield-multiple",
      path: "inventory",
      message: "Só dá para usar um escudo por vez.",
    });
  }
  const attuned = entries.filter((e) => e.entry.attuned);
  for (const [i, e] of entries.entries()) {
    if (e.entry.attuned && !e.entry.custom?.requiresAttunement) {
      issues.push({
        severity: "error",
        code: "attunement-not-required",
        path: `inventory.${i}.attuned`,
        message: `${e.name.pt} não exige sintonia.`,
      });
    }
    if (e.entry.quantity > 1 && e.entry.equipped && e.item?.kind === "armor") {
      issues.push({
        severity: "error",
        code: "armor-quantity",
        path: `inventory.${i}`,
        message: "Separe as unidades antes de vestir.",
      });
    }
  }
  if (attuned.length > ATTUNEMENT_LIMIT) {
    issues.push({
      severity: "error",
      code: "attunement-limit",
      path: "inventory",
      message: `Sintonia com no máximo ${ATTUNEMENT_LIMIT} itens ao mesmo tempo.`,
    });
  }
  const coins = Object.values(state.coins).reduce((t, n) => t + n, 0);
  const weightKg = Math.round((entries.reduce((t, e) => t + e.weightKg, 0) + coins / 100) * 100) / 100;
  return {
    entries,
    armor: bodyArmor[0] ?? null,
    shield: shields[0] ?? null,
    weapons: equipped.filter((e): e is ResolvedEntry & { item: WeaponItem } => e.item?.kind === "weapon"),
    attuned: attuned.length,
    weightKg,
    capacityKg: carryingCapacityKg(state.edition, str, state.race.size),
    issues,
  };
}

/** Proficiência com a arma: categoria (simples/marcial), arma específica ou marcial com propriedade. */
export function weaponProficient(
  item: WeaponItem,
  profs: ReadonlyArray<{ type: string; category?: string; id?: string; anyOfProperties?: readonly string[] }>,
): boolean {
  return profs.some(
    (p) =>
      (p.type === "category" && p.category === item.category) ||
      (p.type === "weapon" && p.id === item.id) ||
      (p.type === "category-with-property" &&
        item.category === "martial" &&
        (p.anyOfProperties ?? []).some((x) => item.properties.includes(x as never))),
  );
}

export const ARMOR_PROFICIENCY: Record<ArmorItem["category"], string> = {
  light: "light-armor",
  medium: "medium-armor",
  heavy: "heavy-armor",
  shield: "shields",
};
