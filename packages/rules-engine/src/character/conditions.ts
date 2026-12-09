import type { ContentPack, Name } from "@dnd/content-schema";
import { deriveSheet } from "./derive";
import type { SourceRef } from "../core/contributions";
import {
  CONDITIONS,
  exhaustionEffects,
  type ConditionId,
  type ConditionRule,
  type ExhaustionEffects,
} from "../rulesets/conditions";
import type { CharacterState } from "./state";

/**
 * Condições ativas de um personagem (marco M15): as marcadas pelo jogador e as que vêm junto
 * (ex.: Inconsciente → Caído e Incapacitado). Uma condição não acumula consigo mesma.
 */
export interface ActiveCondition {
  rule: ConditionRule;
  /** Marcada pelo jogador (`true`) ou trazida por outra condição. */
  explicit: boolean;
  /** Condições que a trazem (ex.: ["Paralisado"]). */
  impliedBy: Name[];
  note: string;
  /** Rodadas restantes (só condições marcadas com duração). */
  rounds: number | null;
  source: SourceRef;
}

export class ConditionError extends Error {
  constructor(
    readonly code: "already-active" | "not-active" | "implied" | "exhaustion-range" | "rounds-range",
    message: string,
  ) {
    super(message);
    this.name = "ConditionError";
  }
}

export const conditionSource = (rule: ConditionRule): SourceRef => ({
  kind: "condition",
  id: rule.id,
  name: rule.name,
});
export const exhaustionSource = (level: number): SourceRef => ({
  kind: "condition",
  id: "exhaustion",
  name: { pt: `Exaustão (nível ${level})`, en: `Exhaustion (level ${level})` },
});

export function activeConditions(state: CharacterState): ActiveCondition[] {
  const rules = CONDITIONS[state.edition];
  const out = new Map<ConditionId, ActiveCondition>();
  for (const c of state.conditions) {
    const rule = rules[c.id];
    out.set(c.id, {
      rule,
      explicit: true,
      impliedBy: [],
      note: c.note,
      rounds: c.rounds,
      source: conditionSource(rule),
    });
  }
  // Com 0 PV (vivo), o personagem está Inconsciente até recuperar PV (as duas edições).
  const zeroHp = state.hitPoints.current === 0 && !state.death.dead && state.exhaustion < 6;
  const sources = [...state.conditions.map((c) => ({ id: c.id, by: rules[c.id].name }))];
  if (zeroHp) {
    const rule = rules.unconscious;
    const by: Name = { pt: "0 PV", en: "0 HP" };
    const entry = out.get("unconscious") ?? {
      rule,
      explicit: false,
      rounds: null,
      impliedBy: [],
      note: "",
      source: conditionSource(rule),
    };
    if (!entry.explicit) entry.impliedBy.push(by);
    out.set("unconscious", entry);
    if (!state.conditions.some((c) => c.id === "unconscious"))
      sources.push({ id: "unconscious", by: rule.name });
  }
  for (const c of sources) {
    for (const id of rules[c.id].implies) {
      const rule = rules[id];
      const entry = out.get(id) ?? {
        rule,
        explicit: false,
        rounds: null,
        impliedBy: [],
        note: "",
        source: conditionSource(rule),
      };
      entry.impliedBy.push(c.by);
      out.set(id, entry);
    }
  }
  return [...out.values()];
}

export const exhaustionOf = (state: CharacterState): ExhaustionEffects =>
  exhaustionEffects(state.edition, state.exhaustion);

export function addCondition(
  state: CharacterState,
  id: ConditionId,
  note = "",
  rounds: number | null = null,
): CharacterState {
  if (rounds !== null && (!Number.isInteger(rounds) || rounds < 1 || rounds > 1000)) {
    throw new ConditionError("rounds-range", "A duração vai de 1 a 1000 rodadas.");
  }
  if (state.conditions.some((c) => c.id === id)) {
    throw new ConditionError("already-active", `${CONDITIONS[state.edition][id].name.pt} já está ativa.`);
  }
  const rule = CONDITIONS[state.edition][id];
  // Incapacitado (ou condição que o traz) encerra a Concentração (as duas edições).
  const incapacitates = id === "incapacitated" || rule.implies.includes("incapacitated");
  // Fúria: 2024 acaba com Incapacitado; 2014, ao ficar inconsciente.
  const endsRage =
    state.rage !== null &&
    (state.edition === "2024" ? incapacitates : id === "unconscious" || rule.implies.includes("unconscious"));
  return {
    ...state,
    conditions: [...state.conditions, { id, note: note.trim().slice(0, 200), rounds }],
    concentration: incapacitates ? null : state.concentration,
    ...(endsRage
      ? { rage: null, exhaustion: state.rage!.frenzy ? Math.min(6, state.exhaustion + 1) : state.exhaustion }
      : {}),
    // Forma Selvagem: 2024 acaba com Incapacitado; 2014, ao ficar inconsciente.
    ...(state.wildShape &&
    (state.edition === "2024" ? incapacitates : id === "unconscious" || rule.implies.includes("unconscious"))
      ? { wildShape: null }
      : {}),
  };
}

/**
 * Remove uma condição marcada. Uma condição só trazida por outra não sai sozinha (remova a de origem).
 * Ao sair de Inconsciente, o personagem continua Caído (LdJ 2024; em 2014 ele "fica caído" e só
 * levantar encerra a condição).
 */
export function removeCondition(state: CharacterState, id: ConditionId): CharacterState {
  const rules = CONDITIONS[state.edition];
  if (!state.conditions.some((c) => c.id === id)) {
    const by = activeConditions(state).find((c) => c.rule.id === id);
    if (by) {
      throw new ConditionError(
        "implied",
        `${rules[id].name.pt} vem de ${by.impliedBy.map((x) => x.pt).join(", ")}: remova a condição de origem.`,
      );
    }
    throw new ConditionError("not-active", `${rules[id].name.pt} não está ativa.`);
  }
  let conditions = state.conditions.filter((c) => c.id !== id);
  if (id === "unconscious" && !conditions.some((c) => c.id === "prone")) {
    conditions = [...conditions, { id: "prone", note: "", rounds: null }];
  }
  return { ...state, conditions };
}

/**
 * Muda o nível de Exaustão. Se o máximo de PV cair (2014, nível 4), os PV atuais acompanham
 * (`null` = cheio continua valendo o novo máximo).
 */
export function setExhaustion(state: CharacterState, pack: ContentPack, level: number): CharacterState {
  if (!Number.isInteger(level) || level < 0 || level > 6) {
    throw new ConditionError("exhaustion-range", "A Exaustão vai do nível 0 ao 6.");
  }
  const next = { ...state, exhaustion: level };
  const max = deriveSheet(next, pack).hitPointsMax.total;
  const current = state.hitPoints.current;
  if (current !== null && current > max) return { ...next, hitPoints: { ...next.hitPoints, current: max } };
  return next;
}
