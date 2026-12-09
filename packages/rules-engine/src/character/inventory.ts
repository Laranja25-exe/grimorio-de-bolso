import type { ContentPack, Name } from "@dnd/content-schema";
import { ATTUNEMENT_LIMIT, type InventoryEntry } from "./equipment";
import type { CharacterState } from "./state";

/**
 * Operações do inventário (marco M18). Funções puras; o `uid` de um item novo vem de quem chama
 * (a interface usa um UUID), para que o motor continue determinístico nos testes.
 */
export class InventoryError extends Error {
  constructor(
    readonly code:
      | "unknown-item"
      | "not-found"
      | "invalid-amount"
      | "attunement-limit"
      | "not-attunable"
      | "duplicate-uid",
    message: string,
  ) {
    super(message);
    this.name = "InventoryError";
  }
}

const find = (state: CharacterState, uid: string) => {
  const entry = state.inventory.find((e) => e.uid === uid);
  if (!entry) throw new InventoryError("not-found", "Item não encontrado no inventário.");
  return entry;
};
const update = (
  state: CharacterState,
  uid: string,
  fn: (e: InventoryEntry) => InventoryEntry,
): CharacterState => ({
  ...state,
  inventory: state.inventory.map((e) => (e.uid === uid ? fn(e) : e)),
});
const checkQty = (n: number) => {
  if (!Number.isInteger(n) || n < 1 || n > 99_999)
    throw new InventoryError("invalid-amount", "Quantidade inválida.");
};
const checkUid = (state: CharacterState, uid: string) => {
  if (state.inventory.some((e) => e.uid === uid))
    throw new InventoryError("duplicate-uid", "Identificador repetido.");
};

export function addItem(
  state: CharacterState,
  pack: ContentPack,
  uid: string,
  itemId: string,
  quantity = 1,
): CharacterState {
  checkQty(quantity);
  checkUid(state, uid);
  if (!pack.items.some((i) => i.id === itemId))
    throw new InventoryError("unknown-item", `Item desconhecido: ${itemId}.`);
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { uid, itemId, custom: null, quantity, equipped: false, attuned: false, charges: null },
    ],
  };
}

export function addCustomItem(
  state: CharacterState,
  uid: string,
  custom: Omit<NonNullable<InventoryEntry["custom"]>, "effects"> & {
    effects?: NonNullable<InventoryEntry["custom"]>["effects"];
  },
  quantity = 1,
  charges: InventoryEntry["charges"] = null,
): CharacterState {
  checkQty(quantity);
  checkUid(state, uid);
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        uid,
        itemId: null,
        custom: { ...custom, effects: custom.effects ?? [] },
        quantity,
        equipped: false,
        attuned: false,
        charges,
      },
    ],
  };
}

/**
 * Abre um pacote de equipamento (B-22): adiciona o conteúdo em vez do pacote. Itens do catálogo
 * que já estão no inventário (sem equipar e sem cargas) só aumentam a quantidade; os que não são
 * vendidos à parte entram como itens personalizados sem peso. `newUid` dá um uid por item novo.
 * Devolve o estado e quantos itens diferentes o pacote tinha.
 */
export function addPack(
  state: CharacterState,
  pack: ContentPack,
  packId: string,
  newUid: () => string,
): { state: CharacterState; added: number } {
  const item = pack.items.find((i) => i.id === packId);
  if (!item || item.kind !== "gear" || !item.contents)
    throw new InventoryError("unknown-item", `Pacote desconhecido: ${packId}.`);
  let next = state;
  for (const c of item.contents) {
    if ("itemId" in c) {
      const existing = next.inventory.find(
        (e) => e.itemId === c.itemId && !e.custom && !e.equipped && !e.charges,
      );
      next = existing
        ? setQuantity(next, existing.uid, Math.min(99_999, existing.quantity + c.quantity))
        : addItem(next, pack, newUid(), c.itemId, c.quantity);
    } else {
      next = addCustomItem(
        next,
        newUid(),
        { name: c.name.pt, weightKg: 0, requiresAttunement: false, note: item.name.pt },
        c.quantity,
      );
    }
  }
  return { state: next, added: item.contents.length };
}

export function removeItem(state: CharacterState, uid: string): CharacterState {
  find(state, uid);
  return { ...state, inventory: state.inventory.filter((e) => e.uid !== uid) };
}

export function setQuantity(state: CharacterState, uid: string, quantity: number): CharacterState {
  checkQty(quantity);
  find(state, uid);
  return update(state, uid, (e) => ({ ...e, quantity }));
}

/**
 * Equipar/desequipar. Vestir uma armadura tira a outra (o mesmo para escudo), como na mesa;
 * devolve o nome do item tirado para a interface avisar.
 */
export function setEquipped(
  state: CharacterState,
  pack: ContentPack,
  uid: string,
  equipped: boolean,
): { next: CharacterState; unequipped: Name | null } {
  const entry = find(state, uid);
  const item = entry.itemId ? pack.items.find((i) => i.id === entry.itemId) : undefined;
  let unequipped: Name | null = null;
  let inventory = state.inventory;
  if (equipped && item?.kind === "armor") {
    const isShield = item.category === "shield";
    inventory = inventory.map((e) => {
      if (e.uid === uid || !e.equipped || !e.itemId) return e;
      const other = pack.items.find((i) => i.id === e.itemId);
      if (other?.kind === "armor" && (other.category === "shield") === isShield) {
        unequipped = other.name;
        return { ...e, equipped: false };
      }
      return e;
    });
  }
  inventory = inventory.map((e) => (e.uid === uid ? { ...e, equipped } : e));
  // Vestir armadura pesada encerra a Fúria.
  if (equipped && state.rage && item?.kind === "armor" && item.category === "heavy") {
    const exhaustion = state.rage.frenzy ? Math.min(6, state.exhaustion + 1) : state.exhaustion;
    return { next: { ...state, inventory, rage: null, exhaustion }, unequipped };
  }
  return { next: { ...state, inventory }, unequipped };
}

export function setAttuned(state: CharacterState, uid: string, attuned: boolean): CharacterState {
  const entry = find(state, uid);
  if (attuned && !entry.custom?.requiresAttunement) {
    throw new InventoryError("not-attunable", "Este item não exige sintonia.");
  }
  if (attuned && !entry.attuned && state.inventory.filter((e) => e.attuned).length >= ATTUNEMENT_LIMIT) {
    throw new InventoryError(
      "attunement-limit",
      `Sintonia com no máximo ${ATTUNEMENT_LIMIT} itens: desfaça uma antes.`,
    );
  }
  return update(state, uid, (e) => ({ ...e, attuned }));
}

/** Gasta (negativo) ou recupera (positivo) cargas, entre 0 e o máximo. */
export function changeCharges(state: CharacterState, uid: string, delta: number): CharacterState {
  const entry = find(state, uid);
  if (!entry.charges) throw new InventoryError("invalid-amount", "Este item não tem cargas.");
  const current = entry.charges.current + delta;
  if (!Number.isInteger(delta) || current < 0 || current > entry.charges.max) {
    throw new InventoryError("invalid-amount", `Cargas vão de 0 a ${entry.charges.max}.`);
  }
  return update(state, uid, (e) => ({ ...e, charges: { ...e.charges!, current } }));
}

export function setCoins(state: CharacterState, coins: CharacterState["coins"]): CharacterState {
  for (const v of Object.values(coins)) {
    if (!Number.isInteger(v) || v < 0 || v > 10_000_000)
      throw new InventoryError("invalid-amount", "Valor de moedas inválido.");
  }
  return { ...state, coins };
}
