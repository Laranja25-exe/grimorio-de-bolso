import type { Effect, Name } from "@dnd/content-schema";
import { sum, type Contribution, type SourceRef } from "../core/contributions";
import type { AttackLine } from "./attacks";
import type { Collected } from "./collect";
import type { ActiveCondition } from "./conditions";
import type { DerivedSheet } from "./derive";
import type { CharacterState } from "./state";

/**
 * Bárbaro (0.5.8): Fúria como estado da ficha, Ataque Descuidado/Imprudente, Crítico Brutal (2014),
 * Golpe Brutal (2024), Fúria Implacável, Força Indomável e o Berserker. Regras conferidas nos Livros
 * do Jogador em português; ver documentation/rules-engine/barbaro-completo.md.
 */
export class RageError extends Error {
  constructor(
    readonly code:
      | "no-rage"
      | "already-raging"
      | "not-raging"
      | "heavy-armor"
      | "no-uses"
      | "bonus-used"
      | "incapacitated"
      | "not-in-combat"
      | "no-reckless"
      | "no-relentless"
      | "no-persistent",
    message: string,
  ) {
    super(message);
    this.name = "RageError";
  }
}

/** Textos de `when` que passam a valer sozinhos enquanto a Fúria está ativa. */
export const RAGE_WHENS: readonly string[] = ["em Fúria", "enquanto estiver em Fúria"];

type Of<T extends Effect["type"]> = Extract<Effect, { type: T }>;
interface Found<T extends Effect["type"]> {
  effect: Of<T>;
  source: SourceRef;
  level: number;
}
function find<T extends Effect["type"]>(collected: Collected, type: T): Found<T> | null {
  for (const g of collected.granted)
    if (g.effect.type === type)
      return { effect: g.effect as Of<T>, source: g.source, level: g.classLevel ?? 1 };
  return null;
}
const step = (steps: ReadonlyArray<readonly [number, number]>, level: number) =>
  steps.filter(([l]) => l <= level).at(-1)?.[1] ?? null;

export interface SheetRage {
  source: SourceRef;
  active: boolean;
  /** Rodadas restantes (Fúria ativa) e duração máxima. */
  rounds: number | null;
  maxRounds: number;
  /** Bônus de dano da Fúria neste nível. */
  damage: number;
  attacks: "melee-str" | "str";
  /** Entrou em frenesi (Berserker 2014): Exaustão quando a Fúria acabar. */
  frenzy: boolean;
  /** Pode escolher o frenesi ao entrar em Fúria (Berserker 2014). */
  canFrenzy: boolean;
  /** Condições suspensas pela Fúria Inconsciente (2014). */
  suspended: Name[];
  /** Fúria Inconsciente/Irracional: suspende (2014) ou encerra (2024) Amedrontado e Enfeitiçado. */
  mindless: "suspend" | "end" | null;
  reckless: { source: SourceRef; attacks: "melee-str" | "str"; active: boolean } | null;
  relentless: { source: SourceRef; dc: number; hp: "one" | "double-level"; level: number } | null;
  /** Fúria Persistente 2024: recupera todos os usos ao rolar iniciativa (uma vez por descanso longo). */
  persistent: { source: SourceRef; resourceId: string } | null;
  indomitable: { source: SourceRef; saves: boolean } | null;
  /** O texto de 2014 encerra a Fúria antes se o turno passar sem atacar nem sofrer dano. */
  endsEarlyNote: boolean;
}

export const PERSISTENT_RESOURCE = "persistent-rage";

/** Fúria e o resto do Bárbaro na ficha (ou `null` sem a característica Fúria). */
export function deriveRage(state: CharacterState, collected: Collected): SheetRage | null {
  const rage = find(collected, "rage");
  if (!rage) return null;
  const reckless = find(collected, "reckless_attack");
  const relentless = find(collected, "relentless_rage");
  const indomitable = find(collected, "indomitable_might");
  const frenzy = find(collected, "frenzy");
  const mindless = find(collected, "mindless_rage");
  const persistentFeature = collected.granted.find(
    (g) => g.effect.type === "resource" && g.effect.id === PERSISTENT_RESOURCE,
  );
  const persistent2014 = collected.granted.some((g) => g.source.id.endsWith("/persistent-rage"));
  const active = state.rage !== null;
  return {
    source: rage.source,
    active,
    rounds: state.rage?.rounds ?? null,
    maxRounds: rage.effect.rounds,
    damage: step(rage.effect.damage, rage.level) ?? rage.effect.damage[0]![1],
    attacks: rage.effect.attacks,
    frenzy: state.rage?.frenzy ?? false,
    canFrenzy: frenzy?.effect.mode === "bonus-attack",
    suspended: [],
    mindless: mindless?.effect.mode ?? null,
    reckless: reckless
      ? {
          source: reckless.source,
          attacks: reckless.effect.attacks,
          active: state.combat !== null && state.combat.recklessRound === state.combat.round,
        }
      : null,
    relentless: relentless
      ? {
          source: relentless.source,
          dc: 10 + 5 * state.relentlessUses,
          hp: relentless.effect.hp,
          level: relentless.level,
        }
      : null,
    persistent: persistentFeature
      ? { source: persistentFeature.source, resourceId: PERSISTENT_RESOURCE }
      : null,
    indomitable: indomitable ? { source: indomitable.source, saves: indomitable.effect.saves } : null,
    endsEarlyNote: state.edition === "2014" && !persistent2014,
  };
}

/** Fúria Inconsciente 2014: Amedrontado e Enfeitiçado ficam suspensos enquanto a Fúria dura. */
export function suspendedByRage(
  state: CharacterState,
  collected: Collected,
  conditions: ActiveCondition[],
): { conditions: ActiveCondition[]; suspended: Name[] } {
  const mindless = find(collected, "mindless_rage");
  if (!state.rage || !mindless) return { conditions, suspended: [] };
  const hit = (c: ActiveCondition) => c.rule.id === "charmed" || c.rule.id === "frightened";
  return {
    conditions: conditions.filter((c) => !hit(c)),
    suspended: conditions.filter(hit).map((c) => c.rule.name),
  };
}

/** Ataque com Força que conta para a Fúria, o Ataque Descuidado e o Golpe Brutal. */
export function strengthAttack(line: AttackLine, mode: "melee-str" | "str"): boolean {
  if (line.ability !== "str" || line.kind !== "weapon") return false;
  return mode === "str" || line.melee !== false;
}

/**
 * Soma o Dano da Fúria, marca o crítico brutal (2014) e liga as opções de Golpe Brutal e Frenesi (2024).
 */
export function barbarianAttacks(
  lines: AttackLine[],
  collected: Collected,
  rage: SheetRage | null,
): AttackLine[] {
  if (!rage) return lines;
  const brutalCrit = find(collected, "brutal_critical");
  const brutalStrike = find(collected, "brutal_strike");
  const frenzy = find(collected, "frenzy");
  const recklessOn = rage.reckless?.active ?? false;
  const rageSource: SourceRef = { ...rage.source, name: { pt: "Fúria", en: "Rage" } };
  return lines.map((line) => {
    if (!line.damage) return line;
    let out = line;
    if (rage.active && strengthAttack(line, rage.attacks)) {
      const contributions: Contribution[] = [
        ...line.damage.modifier.contributions,
        { source: rageSource, value: rage.damage },
      ];
      out = { ...out, damage: { ...out.damage!, modifier: sum(contributions) } };
    }
    if (brutalCrit && line.melee !== false && line.damage.dice) {
      const count = step(brutalCrit.effect.steps, brutalCrit.level);
      if (count)
        out = { ...out, damage: { ...out.damage!, critExtra: { count, source: brutalCrit.source } } };
    }
    if (brutalStrike && recklessOn && strengthAttack(line, rage.reckless!.attacks)) {
      const count = step(brutalStrike.effect.steps, brutalStrike.level) ?? 1;
      out = {
        ...out,
        brutal: {
          dice: `${count}d10`,
          source: brutalStrike.source,
          two: brutalStrike.level >= brutalStrike.effect.twoEffectsFrom,
          effects: brutalStrike.effect.effects
            .filter(([l]) => l <= brutalStrike.level)
            .map(([, name, summary]) => ({ name, summary })),
        },
      };
    }
    if (frenzy?.effect.mode === "extra-damage" && rage.active && recklessOn && strengthAttack(line, "str")) {
      out = { ...out, frenzy: { dice: `${rage.damage}d6`, source: frenzy.source } };
    }
    return out;
  });
}

/** Golpe Brutal: sem a vantagem do Ataque Imprudente; se acertar, soma os d10. */
export function withBrutalStrike(line: AttackLine): AttackLine {
  if (!line.brutal || !line.damage) return line;
  return {
    ...line,
    forgoReckless: true,
    damage: {
      ...line.damage,
      extra: [...(line.damage.extra ?? []), { dice: line.brutal.dice, source: line.brutal.source }],
    },
  };
}

/** Frenesi 2024: dano extra no primeiro acerto com Força do turno (o jogador marca). */
export function withFrenzy(line: AttackLine): AttackLine {
  if (!line.frenzy || !line.damage) return line;
  return {
    ...line,
    damage: {
      ...line.damage,
      extra: [...(line.damage.extra ?? []), { dice: line.frenzy.dice, source: line.frenzy.source }],
    },
  };
}

const heavyArmorOf = (sheet: DerivedSheet) =>
  sheet.equipment.armor?.item.category === "heavy" ? sheet.equipment.armor.item.name : null;

/**
 * Entra em Fúria (ação bônus): gasta um uso, encerra a Concentração e, no Berserker 2024, termina
 * Amedrontado e Enfeitiçado. Não funciona com armadura pesada.
 */
export function startRage(
  state: CharacterState,
  sheet: DerivedSheet,
  options: { frenzy?: boolean } = {},
): { next: CharacterState; concentrationEnded: boolean; conditionsEnded: Name[] } {
  const rage = sheet.rage;
  if (!rage) throw new RageError("no-rage", "Este personagem não tem Fúria.");
  if (rage.active) throw new RageError("already-raging", "A Fúria já está ativa.");
  const heavy = heavyArmorOf(sheet);
  if (heavy) throw new RageError("heavy-armor", `Com armadura pesada (${heavy.pt}) a Fúria não funciona.`);
  const by = sheet.conditions.find((c) => c.rule.id === "incapacitated");
  if (by)
    throw new RageError(
      "incapacitated",
      `${by.impliedBy[0]?.pt ?? by.rule.name.pt}: não pode usar ação bônus.`,
    );
  const resource = sheet.resources.find((r) => r.id === "rage");
  if (resource && resource.max !== null && resource.available! < 1)
    throw new RageError("no-uses", "Sem usos de Fúria até o próximo descanso.");
  if (state.combat?.used.bonus) throw new RageError("bonus-used", "Ação bônus já usada neste turno.");
  const mindlessEnd = rage.mindless === "end";
  const ended: Name[] = [];
  const conditions = mindlessEnd
    ? state.conditions.filter((c) => {
        const drop = c.id === "charmed" || c.id === "frightened";
        if (drop)
          ended.push(sheet.conditions.find((x) => x.rule.id === c.id)?.rule.name ?? { pt: c.id, en: c.id });
        return !drop;
      })
    : state.conditions;
  const used = resource && resource.max !== null ? resource.used + 1 : null;
  return {
    next: {
      ...state,
      rage: { rounds: rage.maxRounds, frenzy: rage.canFrenzy && options.frenzy === true },
      concentration: null,
      conditions,
      resources: used === null ? state.resources : { ...state.resources, rage: used },
      combat: state.combat ? { ...state.combat, used: { ...state.combat.used, bonus: true } } : null,
    },
    concentrationEnded: state.concentration !== null,
    conditionsEnded: ended,
  };
}

/** Encerra a Fúria. Frenesi 2014: 1 nível de Exaustão (até 6). */
export function endRage(state: CharacterState): { next: CharacterState; exhaustion: boolean } {
  if (!state.rage) throw new RageError("not-raging", "A Fúria não está ativa.");
  const exhaustion = state.rage.frenzy;
  return {
    next: {
      ...state,
      rage: null,
      exhaustion: exhaustion ? Math.min(6, state.exhaustion + 1) : state.exhaustion,
    },
    exhaustion,
  };
}

/** Ataque Descuidado/Imprudente no primeiro ataque do turno: vale até o seu próximo turno. */
export function attackRecklessly(state: CharacterState, sheet: DerivedSheet): CharacterState {
  if (!sheet.rage?.reckless) throw new RageError("no-reckless", "Este personagem não tem Ataque Descuidado.");
  if (!state.combat) throw new RageError("not-in-combat", "Comece o combate para atacar descuidadamente.");
  return { ...state, combat: { ...state.combat, recklessRound: state.combat.round } };
}

/**
 * Fúria Implacável: resultado da resistência de Constituição. Sucesso: volta com 1 PV (2014) ou o
 * dobro do nível de Bárbaro (2024) e a Fúria continua. Falha: fica a 0 PV e a Fúria acaba.
 */
export function resolveRelentless(
  state: CharacterState,
  sheet: DerivedSheet,
  success: boolean,
): { next: CharacterState; hp: number | null; exhaustion: boolean } {
  const r = sheet.rage?.relentless;
  if (!r) throw new RageError("no-relentless", "Este personagem não tem Fúria Implacável.");
  const counted = { ...state, relentlessUses: state.relentlessUses + 1 };
  if (!success) {
    if (!state.rage) return { next: counted, hp: null, exhaustion: false };
    const ended = endRage(counted);
    return { next: ended.next, hp: null, exhaustion: ended.exhaustion };
  }
  const hp = Math.min(sheet.hitPointsMax.total, r.hp === "one" ? 1 : r.level * 2);
  return {
    next: {
      ...counted,
      death: { successes: 0, failures: 0, stable: false, dead: null },
      hitPoints: { ...state.hitPoints, current: hp === sheet.hitPointsMax.total ? null : hp },
    },
    hp,
    exhaustion: false,
  };
}

/** Fúria Persistente 2024: ao rolar iniciativa, recupera todos os usos de Fúria (uma vez por descanso longo). */
export function persistentRestore(state: CharacterState, sheet: DerivedSheet): CharacterState {
  const p = sheet.rage?.persistent;
  if (!p) throw new RageError("no-persistent", "Este personagem não tem Fúria Persistente.");
  const r = sheet.resources.find((x) => x.id === p.resourceId);
  if (!r || (r.available ?? 0) < 1)
    throw new RageError("no-persistent", "Fúria Persistente já usada; volta no descanso longo.");
  const resources = { ...state.resources, [p.resourceId]: r.used + 1 };
  delete resources.rage;
  return { ...state, resources };
}
