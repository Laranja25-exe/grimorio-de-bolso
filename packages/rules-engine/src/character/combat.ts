import type { Name } from "@dnd/content-schema";
import { CONDITIONS } from "../rulesets/conditions";
import type { DerivedSheet } from "./derive";
import type { CharacterState } from "./state";

/**
 * Combate do personagem (prompt mestre §9, marco M17), sem mapa nem grade: iniciativa, rodadas,
 * ação/ação bônus/reação e movimento do turno, e a contagem de rodadas das condições.
 * A ordem entre os combatentes é do mestre; o app acompanha o turno DESTE personagem.
 */
export class CombatError extends Error {
  constructor(
    readonly code:
      | "not-in-combat"
      | "already-in-combat"
      | "used"
      | "incapacitated"
      | "no-movement"
      | "invalid-amount"
      | "too-many"
      | "duplicate",
    message: string,
  ) {
    super(message);
    this.name = "CombatError";
  }
}

export type TurnSlot = "action" | "bonus" | "reaction";
export const TURN_SLOT_NAMES: Record<TurnSlot, Name> = {
  action: { pt: "Ação", en: "Action" },
  bonus: { pt: "Ação bônus", en: "Bonus action" },
  reaction: { pt: "Reação", en: "Reaction" },
};

const FRESH = { action: false, bonus: false, reaction: false };

export function startCombat(state: CharacterState, initiative: number): CharacterState {
  if (state.combat) throw new CombatError("already-in-combat", "O combate já começou.");
  if (!Number.isInteger(initiative)) throw new CombatError("invalid-amount", "Iniciativa inválida.");
  return { ...state, combat: { round: 1, initiative, used: FRESH, movedFt: 0, recklessRound: null } };
}

export function endCombat(state: CharacterState): CharacterState {
  if (!state.combat) throw new CombatError("not-in-combat", "Não há combate em andamento.");
  // A cobertura é do momento: termina com o combate.
  return { ...state, combat: null, cover: "none" };
}

/** Cobertura atual (meia +2, três quartos +5 na CA e na resistência de Destreza; total: não pode ser alvo). */
export function setCover(state: CharacterState, cover: CharacterState["cover"]): CharacterState {
  return { ...state, cover };
}

type ManualDefense = CharacterState["damageDefenses"][number];

/** Anota uma resistência, imunidade ou vulnerabilidade (magia, item, bênção). Repetida é recusada. */
export function addDamageDefense(
  state: CharacterState,
  defense: Omit<ManualDefense, "id">,
  id: string,
): CharacterState {
  if (state.damageDefenses.length >= 40) throw new CombatError("too-many", "Limite de 40 defesas anotadas.");
  if (state.damageDefenses.some((d) => d.defense === defense.defense && d.type === defense.type))
    throw new CombatError("duplicate", "Essa defesa já está anotada.");
  return {
    ...state,
    damageDefenses: [...state.damageDefenses, { ...defense, note: defense.note.trim(), id }],
  };
}

export function removeDamageDefense(state: CharacterState, id: string): CharacterState {
  return { ...state, damageDefenses: state.damageDefenses.filter((d) => d.id !== id) };
}

/** Quem está Incapacitado (inclusive trazido por outra condição) não age nem reage. */
export function incapacitatedBy(sheet: DerivedSheet): Name | null {
  const c = sheet.conditions.find((x) => x.rule.id === "incapacitated");
  if (!c) return null;
  return c.explicit ? c.rule.name : (c.impliedBy[0] ?? c.rule.name);
}

export function spendTurnSlot(state: CharacterState, sheet: DerivedSheet, slot: TurnSlot): CharacterState {
  const combat = state.combat;
  if (!combat) throw new CombatError("not-in-combat", "Não há combate em andamento.");
  const by = incapacitatedBy(sheet);
  if (by)
    throw new CombatError(
      "incapacitated",
      `${by.pt}: não pode usar ${TURN_SLOT_NAMES[slot].pt.toLowerCase()}.`,
    );
  if (combat.used[slot]) throw new CombatError("used", `${TURN_SLOT_NAMES[slot].pt} já usada neste turno.`);
  return { ...state, combat: { ...combat, used: { ...combat.used, [slot]: true } } };
}

/** Desmarca um uso (correção). */
export function freeSlot(state: CharacterState, slot: TurnSlot): CharacterState {
  const combat = state.combat;
  if (!combat) throw new CombatError("not-in-combat", "Não há combate em andamento.");
  return { ...state, combat: { ...combat, used: { ...combat.used, [slot]: false } } };
}

/** Movimento do turno, em pés (a ficha mostra em metros). Não passa do deslocamento atual. */
export function move(state: CharacterState, sheet: DerivedSheet, ft: number): CharacterState {
  const combat = state.combat;
  if (!combat) throw new CombatError("not-in-combat", "Não há combate em andamento.");
  if (!Number.isInteger(ft) || ft === 0) throw new CombatError("invalid-amount", "Distância inválida.");
  const speed = sheet.speedFt.total;
  const moved = combat.movedFt + ft;
  if (ft > 0 && speed === 0) throw new CombatError("no-movement", "Deslocamento 0: não pode se mover.");
  if (moved > speed) throw new CombatError("no-movement", "Movimento maior que o deslocamento que resta.");
  return { ...state, combat: { ...combat, movedFt: Math.max(0, moved) } };
}

/**
 * Fim do turno: próxima rodada, ação/ação bônus/reação e movimento renovados, e cada condição com
 * duração perde 1 rodada (as que chegam a 0 terminam). Devolve as que terminaram.
 */
export function endTurn(state: CharacterState): { next: CharacterState; expired: Name[] } {
  const combat = state.combat;
  if (!combat) throw new CombatError("not-in-combat", "Não há combate em andamento.");
  const rules = CONDITIONS[state.edition];
  const expired: Name[] = [];
  const conditions = state.conditions.flatMap((c) => {
    if (c.rounds === null) return [c];
    if (c.rounds <= 1) {
      expired.push(rules[c.id].name);
      return [];
    }
    return [{ ...c, rounds: c.rounds - 1 }];
  });
  // Fúria: conta as rodadas; ao acabar, o frenesi (Berserker 2014) traz 1 nível de Exaustão.
  let rage = state.rage;
  let exhaustion = state.exhaustion;
  if (rage) {
    if (rage.rounds <= 1) {
      expired.push({ pt: "Fúria", en: "Rage" });
      if (rage.frenzy) exhaustion = Math.min(6, exhaustion + 1);
      rage = null;
    } else rage = { ...rage, rounds: rage.rounds - 1 };
  }
  return {
    next: {
      ...state,
      conditions,
      rage,
      exhaustion,
      combat: { ...combat, round: combat.round + 1, used: FRESH, movedFt: 0 },
    },
    expired,
  };
}
