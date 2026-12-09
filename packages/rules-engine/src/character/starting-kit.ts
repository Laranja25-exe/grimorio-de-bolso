import type { ContentPack, Item, KitCategory, KitEntry, StartingEquipment } from "@dnd/content-schema";
import { addCustomItem, addItem, addPack, InventoryError, setQuantity } from "./inventory";
import type { CharacterState } from "./state";

/**
 * Equipamento inicial de classe e antecedente (Livro do Jogador de cada edição). Funções puras: a
 * interface escolhe as opções e o motor confere e coloca os itens e o ouro na ficha.
 */

/** A escolha de um grupo: qual opção e, para cada "à sua escolha" dela, o item escolhido. */
export interface KitChoice {
  option: number;
  /** Um item por vaga, na ordem de `kitSlots` (duas armas marciais = duas vagas). */
  picks: string[];
}

/** Itens do kit, ou (2014, só classe) a riqueza inicial em ouro no lugar deles. */
export type KitSelection = { mode: "items"; groups: KitChoice[] } | { mode: "wealth"; gp: number };

const TOOL_GROUP: Partial<Record<KitCategory, string[]>> = {
  "musical-instrument": ["musical-instrument"],
  "artisans-tool": ["artisans-tools"],
  "artisans-tool-or-instrument": ["artisans-tools", "musical-instrument"],
  "gaming-set": ["gaming-set"],
};
const FOCUS: Partial<Record<KitCategory, string>> = {
  "arcane-focus": "arcane-focus",
  "druidic-focus": "druidic-focus",
  "holy-symbol": "holy-symbol",
};

/** Os itens do catálogo que valem para um "à sua escolha" (ex.: todas as armas marciais corpo a corpo). */
export function kitCandidates(pack: ContentPack, category: KitCategory): Item[] {
  const tools = TOOL_GROUP[category];
  if (tools) {
    const ids = new Set(pack.proficiencies.filter((p) => tools.includes(p.category)).map((p) => p.id));
    return pack.items.filter((i) => i.kind === "gear" && i.category === "tool" && ids.has(i.id));
  }
  const focus = FOCUS[category];
  if (focus) return pack.items.filter((i) => i.kind === "gear" && i.category === focus);
  return pack.items.filter((i) => {
    if (i.kind !== "weapon") return false;
    switch (category) {
      case "simple-weapon":
        return i.category === "simple";
      case "simple-melee-weapon":
        return i.category === "simple" && !i.ranged;
      case "martial-weapon":
        return i.category === "martial";
      case "martial-melee-weapon":
        return i.category === "martial" && !i.ranged;
      default:
        return false;
    }
  });
}

/** As vagas "à sua escolha" de uma opção, uma por item (quantidade 2 = duas vagas). */
export function kitSlots(items: KitEntry[]): KitCategory[] {
  return items.flatMap((e) => ("any" in e ? Array<KitCategory>(e.quantity).fill(e.any) : []));
}

/** Ouro da escolha (para mostrar antes de aplicar). */
export function kitGold(kit: StartingEquipment, selection: KitSelection): number {
  if (selection.mode === "wealth") return selection.gp;
  return selection.groups.reduce((acc, c, i) => acc + (kit.groups[i]?.options[c.option]?.gp ?? 0), 0);
}

/** O que falta escolher (ou está fora das opções); `null` quando a escolha está completa. */
export function kitProblem(
  pack: ContentPack,
  kit: StartingEquipment,
  selection: KitSelection,
): string | null {
  if (selection.mode === "wealth") {
    const w = kit.wealth;
    if (!w) return "Esta origem não tem riqueza inicial no lugar do equipamento.";
    const max = w.count * w.sides * w.multiplier;
    if (!Number.isInteger(selection.gp) || selection.gp < w.count * w.multiplier || selection.gp > max)
      return `A riqueza inicial vai de ${w.count * w.multiplier} a ${max} po.`;
    return null;
  }
  if (selection.groups.length !== kit.groups.length) return "Escolha uma opção em cada grupo.";
  for (const [i, c] of selection.groups.entries()) {
    const option = kit.groups[i]?.options[c.option];
    if (!option) return "Escolha uma opção em cada grupo.";
    const slots = kitSlots(option.items);
    if (c.picks.length !== slots.length) return "Escolha os itens à sua escolha.";
    for (const [k, cat] of slots.entries())
      if (!kitCandidates(pack, cat).some((it) => it.id === c.picks[k]))
        return "Escolha os itens à sua escolha.";
  }
  return null;
}

/**
 * Coloca o kit escolhido na ficha: itens no inventário (pacotes já abertos, iguais somados) e o ouro
 * nas moedas. Nada é equipado: o jogador equipa armadura e armas no inventário.
 */
export function applyStartingKit(
  state: CharacterState,
  pack: ContentPack,
  kit: StartingEquipment,
  selection: KitSelection,
  newUid: () => string,
): CharacterState {
  const problem = kitProblem(pack, kit, selection);
  if (problem) throw new InventoryError("invalid-amount", problem);
  let next = state;
  const put = (itemId: string, quantity: number) => {
    const item = pack.items.find((i) => i.id === itemId);
    if (!item) throw new InventoryError("unknown-item", `Item desconhecido: ${itemId}.`);
    if (item.kind === "gear" && item.category === "pack") {
      for (let n = 0; n < quantity; n++) next = addPack(next, pack, itemId, newUid).state;
      return;
    }
    const same = next.inventory.find((e) => e.itemId === itemId && !e.custom && !e.equipped && !e.charges);
    next = same
      ? setQuantity(next, same.uid, Math.min(99_999, same.quantity + quantity))
      : addItem(next, pack, newUid(), itemId, quantity);
  };
  if (selection.mode === "items") {
    for (const [i, c] of selection.groups.entries()) {
      const option = kit.groups[i]!.options[c.option]!;
      let k = 0;
      for (const e of option.items) {
        if ("item" in e) put(e.item, e.quantity);
        else if ("any" in e) for (let n = 0; n < e.quantity; n++) put(c.picks[k++]!, 1);
        else
          next = addCustomItem(
            next,
            newUid(),
            { name: e.name.pt, weightKg: 0, requiresAttunement: false, note: "" },
            e.quantity,
          );
      }
    }
  }
  const gp = kitGold(kit, selection);
  return gp ? { ...next, coins: { ...next.coins, gp: Math.min(10_000_000, next.coins.gp + gp) } } : next;
}
