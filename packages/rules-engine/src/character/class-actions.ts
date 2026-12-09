import type { Ability, ContentPack, Name } from "@dnd/content-schema";
import type { SourceRef } from "../core/contributions";
import type { Collected } from "./collect";
import { incapacitatedBy, spendTurnSlot } from "./combat";
import type { DerivedSheet, SheetResource } from "./derive";
import { spendResource } from "./rest";
import { adjustSlot } from "./spells";
import type { CharacterState } from "./state";

/**
 * Ações de classe que gastam um recurso (0.5.9, Bardo): dar Inspiração de Bardo, Palavras de
 * Interrupção, Perícia Inigualável… O efeito sobre o alvo é da mesa; a ficha cuida do gasto, do turno
 * (ação, ação bônus, reação) e do dado. Também: Inspiração Superior ao rolar iniciativa, Canção do
 * Descanso e Fonte de Inspiração 2024 (espaço de magia → um uso).
 */
export class ClassActionError extends Error {
  constructor(
    readonly code: "unknown" | "no-uses" | "no-slot" | "full" | "incapacitated",
    message: string,
  ) {
    super(message);
    this.name = "ClassActionError";
  }
}

export interface SheetClassAction {
  id: string;
  name: Name;
  resourceId: string;
  /** Lados do dado do recurso (Inspiração de Bardo: 6, 8, 10 ou 12), quando rola. */
  die: number | null;
  slot: "action" | "bonus" | "reaction" | "none";
  roll: boolean;
  spend: "always" | "on-success";
  summary: string;
  source: SourceRef;
  /** Expressão própria a rolar ("2d8+3"), em vez do dado do recurso. */
  expr: string | null;
  /** Total a dividir (Preservar a Vida: 5 × nível) ou PV temporários (Entidade Simbiótica). */
  pool: number | null;
  poolKind: "split" | "temp-hp" | "self-temp-hp" | "each" | "reduce" | "self-heal";
  /** Pontos gastos por uso. */
  cost: number;
  /** O resultado vale para você: cura ou PV temporários (a ficha aplica). */
  selfRoll: "heal" | "temp-hp" | null;
  /** Recurso que volta inteiro ao usar. */
  restores: string | null;
  /** Gasta um espaço de magia à escolha: dados = base + (círculo − 1), até max (+1 no bônus). */
  slotDice: { sides: number; base: number; max: number; bonus: string | null } | null;
  /** Você escolhe quantos pontos gastar (Cura pelas Mãos). */
  spendPoints: boolean;
  /** Você escolhe quantos pontos gastar, sem cura (Magia Duplicada 2014). */
  choosePoints: boolean;
  /** Gasta um espaço de magia à escolha (Destruição Divina, Consciência Primitiva). */
  spendSlot: boolean;
  /** Dados à escolha (Bálsamo da Corte de Verão): lados, quantos no máximo por vez, PV temp. por dado. */
  variable: { sides: number; max: number; tempPerDie: boolean } | null;
  /** CD da salvaguarda (CD de magia da classe). */
  dc: number | null;
  /** Sucesso se o resultado for até este valor (Intervenção Divina 2014: nível de Clérigo). */
  successAtMost: number | null;
}

/**
 * Ações de classe da ficha. A mesma ação dada de novo num nível maior substitui a anterior (ex.:
 * Expulsar Mortos-Vivos → Destruir Mortos-Vivos com o ND do nível).
 */
export function deriveClassActions(
  collected: Collected,
  resources: SheetResource[],
  abilities: Record<Ability, { modifier: number }>,
  spellClasses: ReadonlyArray<{ classId: string; saveDc: { total: number } }>,
  featureDcs: ReadonlyArray<{ id: string; value: { total: number } }> = [],
): SheetClassAction[] {
  const out: SheetClassAction[] = [];
  for (const { effect, source, classLevel } of collected.granted) {
    if (effect.type !== "resource_action") continue;
    // "none": sem limite de usos (não gasta nada).
    const r = effect.resource === "none" ? null : resources.find((x) => x.id === effect.resource);
    if (r === undefined) continue;
    const level = classLevel ?? 1;
    let expr: string | null = null;
    if (effect.expr) {
      const e = effect.expr;
      const count = e.countAbility
        ? Math.max(1, abilities[e.countAbility].modifier)
        : (e.steps?.filter(([l]) => l <= level).at(-1)?.[1] ?? 1);
      const plus = (e.plusAbility ? abilities[e.plusAbility].modifier : 0) + (e.plusLevel ? level : 0);
      const sides = e.sidesSteps?.filter(([l]) => l <= level).at(-1)?.[1] ?? e.sides;
      expr = `${count}d${sides}${plus ? `${plus > 0 ? "+" : ""}${plus}` : ""}`;
    }
    const action: SheetClassAction = {
      id: effect.id,
      name: effect.name,
      resourceId: effect.resource,
      die: effect.roll && !expr ? (r?.die ?? null) : null,
      slot: effect.slot,
      roll: effect.roll,
      spend: effect.spend,
      summary: effect.summary,
      source,
      expr,
      pool: effect.pool
        ? effect.pool.perLevel * level +
          (effect.pool.plus ?? 0) +
          (effect.pool.plusAbility ? abilities[effect.pool.plusAbility].modifier : 0)
        : null,
      poolKind: effect.pool?.kind ?? "split",
      variable: effect.variable
        ? {
            sides: effect.variable.sides,
            max: Math.max(1, Math.floor(level / effect.variable.perLevelDivisor)),
            tempPerDie: effect.variable.tempPerDie ?? false,
          }
        : null,
      dc: effect.dcFrom
        ? (spellClasses.find((c) => c.classId === effect.dcFrom)?.saveDc.total ?? null)
        : effect.dcFeature
          ? (featureDcs.find((d) => d.id === effect.dcFeature)?.value.total ?? null)
          : null,
      cost: effect.cost ?? 1,
      selfRoll: effect.selfRoll ?? null,
      restores: effect.restores ?? null,
      slotDice: effect.slotDice ? { ...effect.slotDice, bonus: effect.slotDice.bonus ?? null } : null,
      spendPoints: effect.spendPoints ?? false,
      choosePoints: effect.choosePoints ?? false,
      spendSlot: (effect.spendSlot ?? false) || effect.slotDice !== undefined,
      successAtMost: effect.expr?.successAtMostLevel ? level : null,
    };
    const at = out.findIndex((a) => a.id === effect.id);
    if (at >= 0) out[at] = action;
    else out.push(action);
  }
  return out;
}

/** Canção do Descanso (2014): o dado extra no descanso curto, pelo nível de Bardo. */
export function songOfRestOf(collected: Collected): { die: number; source: SourceRef } | null {
  for (const { effect, source, classLevel } of collected.granted) {
    if (effect.type !== "song_of_rest") continue;
    const die = effect.die.filter(([l]) => l <= (classLevel ?? 1)).at(-1)?.[1];
    if (die) return { die, source };
  }
  return null;
}

/** Recursos que podem ser recuperados gastando um espaço de magia (Fonte de Inspiração 2024). */
export function slotRecoverable(collected: Collected): Array<{ resourceId: string; source: SourceRef }> {
  return collected.granted.flatMap(({ effect, source }) =>
    effect.type === "slot_to_resource" ? [{ resourceId: effect.resource, source }] : [],
  );
}

const SLOT_NAMES = { action: "Ação", bonus: "Ação bônus", reaction: "Reação" } as const;

/**
 * Usa uma ação de classe: gasta o recurso (se `spent`, padrão sim) e, em combate, o espaço do turno.
 * Fora de combate o turno não é contado. Devolve o dado a rolar (a interface rola e grava).
 */
export function performClassAction(
  state: CharacterState,
  sheet: DerivedSheet,
  id: string,
  options: { spent?: boolean; amount?: number; slotLevel?: number; pack?: ContentPack } = {},
): { next: CharacterState; action: SheetClassAction } {
  const action = sheet.classActions.find((a) => a.id === id);
  if (!action) throw new ClassActionError("unknown", "Ação desconhecida.");
  const by = incapacitatedBy(sheet);
  if (by && action.slot !== "none")
    throw new ClassActionError(
      "incapacitated",
      `${by.pt}: não pode usar ${SLOT_NAMES[action.slot].toLowerCase()}.`,
    );
  const r = sheet.resources.find((x) => x.id === action.resourceId);
  const spend = options.spent !== false && action.resourceId !== "none";
  // Dados à escolha: entre 1 e o máximo por vez.
  const amount =
    action.spendPoints || action.choosePoints
      ? Math.max(1, Math.floor(options.amount ?? 1))
      : action.variable
        ? Math.min(action.variable.max, Math.max(1, Math.floor(options.amount ?? 1)))
        : action.cost;
  if (spend && r && r.max !== null && (r.available ?? 0) < amount)
    throw new ClassActionError(
      "no-uses",
      amount > 1
        ? `${r.name.pt}: só ${r.available} disponível(is).`
        : `${r.name.pt}: sem usos até o próximo descanso.`,
    );
  let next = spend && r ? spendResource(state, sheet, action.resourceId, amount) : state;
  if (state.combat && action.slot !== "none") next = spendTurnSlot(next, sheet, action.slot);
  // Destruição Divina: gasta o espaço escolhido.
  if (action.spendSlot) {
    const level = options.slotLevel ?? 1;
    const row = sheet.spellcasting.slots.find((x) => x.level === level);
    if (!row || row.spent >= row.max)
      throw new ClassActionError("no-slot", `Sem espaço de ${level}º círculo livre.`);
    if (!options.pack) throw new ClassActionError("no-slot", "Faltou o conteúdo para gastar o espaço.");
    next = adjustSlot(next, options.pack, "shared", level, 1);
  }
  // Metabolismo Incomum: o recurso volta inteiro.
  // Astúcia Mágica / Mestre Místico: espaços de Pacto de volta (metade, para cima, ou todos).
  if (action.restores === "pact-slots" || action.restores === "pact-slots-half") {
    const pact = sheet.spellcasting.pact;
    if (!pact) throw new ClassActionError("no-slot", "Sem espaços de Pacto.");
    const back =
      action.restores === "pact-slots" ? pact.spent : Math.min(pact.spent, Math.ceil(pact.max / 2));
    next = { ...next, pactSlotsSpent: pact.spent - back };
  } else if (action.restores && action.restores in next.resources) {
    const resources = { ...next.resources };
    delete resources[action.restores];
    next = { ...next, resources };
  }
  return { next, action };
}

/** Inspiração Superior: ao rolar iniciativa, o recurso volta até o mínimo da característica. */
export function initiativeRestoresOf(
  collected: Collected,
): Array<{ resourceId: string; upTo: number; whenEmpty: boolean; source: SourceRef }> {
  return collected.granted.flatMap(({ effect, source }) =>
    effect.type === "initiative_restore"
      ? [{ resourceId: effect.resource, upTo: effect.upTo, whenEmpty: effect.whenEmpty ?? false, source }]
      : [],
  );
}

export function initiativeRefresh(
  state: CharacterState,
  sheet: DerivedSheet,
): { next: CharacterState; restored: Array<{ name: Name; amount: number; source: SourceRef }> } {
  let next = state;
  const restored: Array<{ name: Name; amount: number; source: SourceRef }> = [];
  for (const effect of sheet.initiativeRestores) {
    const source = effect.source;
    const r = sheet.resources.find((x) => x.id === effect.resourceId);
    if (!r || r.max === null) continue;
    const target = Math.min(effect.upTo, r.max);
    const available = r.max - (next.resources[r.id] ?? 0);
    if (available >= target) continue;
    if (effect.whenEmpty && available > 0) continue;
    const used = r.max - target;
    const resources = { ...next.resources };
    if (used === 0) delete resources[r.id];
    else resources[r.id] = used;
    next = { ...next, resources };
    restored.push({ name: r.name, amount: target - available, source });
  }
  return { next, restored };
}

/** Fonte de Inspiração 2024: gasta um espaço de magia (sem ação) e recupera um uso do recurso. */
export function slotToResource(
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  resourceId: string,
  slotLevel: number,
): CharacterState {
  const r = sheet.resources.find((x) => x.id === resourceId);
  if (!r || r.max === null) throw new ClassActionError("unknown", "Recurso desconhecido.");
  if (r.used === 0) throw new ClassActionError("full", `${r.name.pt} já está cheio.`);
  const row = sheet.spellcasting.slots.find((s) => s.level === slotLevel);
  const pact = sheet.spellcasting.pact?.level === slotLevel ? sheet.spellcasting.pact : null;
  if ((!row || row.spent >= row.max) && (!pact || pact.spent >= pact.max))
    throw new ClassActionError("no-slot", `Sem espaço de ${slotLevel}º círculo disponível.`);
  const spentSlot =
    row && row.spent < row.max
      ? adjustSlot(state, pack, "shared", slotLevel, 1)
      : adjustSlot(state, pack, "pact", slotLevel, 1);
  const resources = { ...spentSlot.resources };
  if (r.used - 1 === 0) delete resources[resourceId];
  else resources[resourceId] = r.used - 1;
  return { ...spentSlot, resources };
}

/** Dados da Destruição Divina (2014) para o círculo do espaço: base + (círculo − 1), até o máximo. */
export function slotDiceExpr(
  slotDice: NonNullable<SheetClassAction["slotDice"]>,
  slotLevel: number,
  withBonus: boolean,
): string {
  const n = Math.min(slotDice.max, slotDice.base + Math.max(0, slotLevel - 1)) + (withBonus ? 1 : 0);
  return `${n}d${slotDice.sides}`;
}
