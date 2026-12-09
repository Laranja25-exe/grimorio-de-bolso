import type { ContentPack } from "@dnd/content-schema";
import type { CharacterState } from "./state";
import { ClassActionError } from "./class-actions";
import type { DerivedSheet } from "./derive";
import type { SourceRef } from "../core/contributions";
import { spendTurnSlot } from "./combat";
import { adjustSlot } from "./spells";

/**
 * Conjuração Flexível (Fonte de Magia, Feiticeiro 2014 e 2024).
 * - Espaço → pontos: gasta um espaço e ganha pontos iguais ao círculo, sem passar do máximo.
 * - Pontos → espaço: custo da tabela (1º 2, 2º 3, 3º 5, 4º 6, 5º 7), no máximo 5º círculo; em 2024 há
 *   nível mínimo de Feiticeiro por círculo.
 * O espaço criado recupera um espaço gasto daquele círculo (a ficha não guarda espaços extras acima do
 * máximo; com todos cheios, a criação é recusada com o motivo).
 */
export interface SheetFontOfMagic {
  resourceId: string;
  costs: number[];
  minLevel: number[] | null;
  createSlot: "bonus" | "none";
  convertSlot: "bonus" | "none";
  classLevel: number;
  source: SourceRef;
}

const points = (sheet: DerivedSheet, id: string) => {
  const r = sheet.resources.find((x) => x.id === id);
  if (!r || r.max === null) throw new ClassActionError("unknown", "Sem Pontos de Feitiçaria.");
  return r;
};

/** Gasta um espaço de magia e ganha Pontos de Feitiçaria iguais ao círculo. */
export function slotToPoints(
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  slotLevel: number,
): { next: CharacterState; gained: number } {
  const f = sheet.fontOfMagic;
  if (!f) throw new ClassActionError("unknown", "Sem Fonte de Magia.");
  const r = points(sheet, f.resourceId);
  if (r.used === 0) throw new ClassActionError("full", `${r.name.pt} já estão no máximo.`);
  const row = sheet.spellcasting.slots.find((s) => s.level === slotLevel);
  const pact = sheet.spellcasting.pact?.level === slotLevel ? sheet.spellcasting.pact : null;
  const useShared = row !== undefined && row.spent < row.max;
  if (!useShared && (!pact || pact.spent >= pact.max))
    throw new ClassActionError("no-slot", `Sem espaço de ${slotLevel}º círculo disponível.`);
  let next = adjustSlot(state, pack, useShared ? "shared" : "pact", slotLevel, 1);
  const gained = Math.min(slotLevel, r.used);
  const used = r.used - gained;
  const resources = { ...next.resources };
  if (used === 0) delete resources[f.resourceId];
  else resources[f.resourceId] = used;
  next = { ...next, resources };
  if (state.combat && f.convertSlot === "bonus") next = spendTurnSlot(next, sheet, "bonus");
  return { next, gained };
}

/** Custo em pontos para criar um espaço do círculo, ou o motivo de não poder. */
export function slotCost(sheet: DerivedSheet, slotLevel: number): { cost: number } | { reason: string } {
  const f = sheet.fontOfMagic;
  if (!f) return { reason: "Sem Fonte de Magia." };
  const cost = f.costs[slotLevel - 1];
  if (cost === undefined) return { reason: `Não dá para criar espaço de ${slotLevel}º círculo.` };
  const min = f.minLevel?.[slotLevel - 1];
  if (min !== undefined && f.classLevel < min)
    return { reason: `Criar espaço de ${slotLevel}º círculo pede Feiticeiro de nível ${min}.` };
  return { cost };
}

/** Transforma Pontos de Feitiçaria num espaço de magia (recupera um espaço gasto daquele círculo). */
export function pointsToSlot(
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  slotLevel: number,
): { next: CharacterState; cost: number } {
  const f = sheet.fontOfMagic;
  if (!f) throw new ClassActionError("unknown", "Sem Fonte de Magia.");
  const c = slotCost(sheet, slotLevel);
  if ("reason" in c) throw new ClassActionError("no-slot", c.reason);
  const r = points(sheet, f.resourceId);
  if ((r.available ?? 0) < c.cost)
    throw new ClassActionError("no-uses", `Faltam pontos: precisa de ${c.cost}, tem ${r.available}.`);
  const row = sheet.spellcasting.slots.find((s) => s.level === slotLevel);
  if (!row || row.spent === 0)
    throw new ClassActionError(
      "no-slot",
      `Nenhum espaço de ${slotLevel}º círculo gasto para recriar (a ficha não guarda espaços acima do máximo).`,
    );
  let next = adjustSlot(state, pack, "shared", slotLevel, -1);
  next = { ...next, resources: { ...next.resources, [f.resourceId]: r.used + c.cost } };
  if (state.combat && f.createSlot === "bonus") next = spendTurnSlot(next, sheet, "bonus");
  return { next, cost: c.cost };
}
