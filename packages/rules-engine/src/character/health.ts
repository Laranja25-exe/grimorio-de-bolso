import type { ContentPack, DamageType, Edition, Name } from "@dnd/content-schema";
import { deriveSheet, type DamageDefense, type DerivedSheet } from "./derive";
import type { SourceRef } from "../core/contributions";
import { exhaustionSource } from "./conditions";
import type { CheckContext } from "./rolls";
import type { CharacterState } from "./state";

/**
 * Dano, cura, PV temporários e morte (prompt mestre §15, marco M16). Regras iguais nas duas edições,
 * conferidas no cap. 9 do LdJ 2014 e no cap. 1 do LdJ 2024:
 * - PV temporários são perdidos primeiro e não acumulam (fica-se com o maior);
 * - dano que zera os PV e sobra ≥ PV máximos = morte instantânea; senão, Inconsciente;
 * - com 0 PV: dano = 1 falha (2 se crítico); dano ≥ PV máximos = morte; estável deixa de ser;
 * - teste contra a morte: d20 ≥ 10 sucesso; 1 natural = 2 falhas; 20 natural = 1 PV;
 *   3 sucessos = estável; 3 falhas = morte; qualquer cura zera a contagem.
 * Atenção: a tradução do LdJ 2024 diz que o crítico a 0 PV "dobra o dano"; o original (SRD 5.2)
 * diz "duas falhas", como em 2014 — o app segue o original (cenário 11 aprovado).
 */
export class HealthError extends Error {
  constructor(
    readonly code: "dead" | "invalid-amount" | "not-dying" | "not-dead",
    message: string,
  ) {
    super(message);
    this.name = "HealthError";
  }
}

export type HealthStatus = "ok" | "dying" | "stable" | "dead";

export const DEATH_REASONS: Record<"failures" | "instant" | "exhaustion", Name> = {
  failures: { pt: "três falhas em testes contra a morte", en: "three failed death saves" },
  instant: { pt: "morte instantânea por dano maciço", en: "instant death from massive damage" },
  exhaustion: { pt: "Exaustão nível 6", en: "Exhaustion level 6" },
};

const ZERO_DEATH: CharacterState["death"] = { successes: 0, failures: 0, stable: false, dead: null };

export function healthStatus(state: CharacterState): HealthStatus {
  if (state.death.dead || state.exhaustion >= 6) return "dead";
  if (state.hitPoints.current !== 0) return "ok";
  return state.death.stable ? "stable" : "dying";
}

const checkAmount = (amount: number) => {
  if (!Number.isInteger(amount) || amount < 0 || amount > 100_000) {
    throw new HealthError("invalid-amount", "Digite um número inteiro de 0 em diante.");
  }
};
const alive = (state: CharacterState) => {
  if (healthStatus(state) === "dead") throw new HealthError("dead", `${state.name} está morto.`);
};
/** Ao acordar de 0 PV o personagem continua Caído (mesma regra de removeCondition). */
const wakeUp = (state: CharacterState): CharacterState["conditions"] =>
  state.conditions.some((c) => c.id === "prone")
    ? state.conditions
    : [...state.conditions, { id: "prone", note: "", rounds: null }];

export interface DamageReport {
  amount: number;
  /** Dano antes de resistência/imunidade/vulnerabilidade (o que o jogador digitou). */
  raw: number;
  type: DamageType | null;
  /** Defesas que mudaram o dano, na ordem aplicada. */
  applied: Array<{ defense: DamageDefense["defense"]; source: SourceRef }>;
  critical: boolean;
  /** Fúria Implacável: caiu a 0 PV em Fúria; CD da resistência de Constituição para voltar. */
  relentlessDc?: number;
  /** A Fúria acabou com este dano (inconsciente ou morto). */
  rageEnded?: boolean;
  /** Forma Selvagem 2014: PV da fera antes e depois; `reverted` se voltou à forma normal. */
  wildShape?: { before: number; after: number; reverted: boolean };
  /** A Forma Selvagem acabou com este dano (2024: a 0 PV; 2014: PV da fera zerados). */
  wildShapeEnded?: boolean;
  temporaryAbsorbed: number;
  hitPoints: { before: number; after: number; max: number };
  droppedToZero: boolean;
  /** Falhas somadas por dano sofrido já com 0 PV. */
  failuresAdded: number;
  died: "instant" | "failures" | null;
  /** CD do teste de Constituição para manter a Concentração; `null` se não há Concentração (ou acabou). */
  concentrationDc: number | null;
  /** Concentração encerrada por cair a 0 PV (Inconsciente = Incapacitado). */
  concentrationEnded: boolean;
}

/**
 * Resistência, imunidade e vulnerabilidade (LdJ 2014 e 2024): imunidade zera; depois a resistência
 * divide por 2 (para baixo) e a vulnerabilidade dobra. Várias do mesmo tipo contam como uma. Sem tipo
 * de dano, nada muda. As defesas com situação (`when`, ex.: "em Fúria") só valem se marcadas em `active`.
 */
export function adjustDamage(
  defenses: readonly DamageDefense[],
  amount: number,
  type: DamageType | null,
  active: readonly string[],
): { amount: number; applied: Array<{ defense: DamageDefense["defense"]; source: SourceRef }> } {
  if (!type) return { amount, applied: [] };
  const matching = defenses.filter(
    (d) => (d.types === "all" || d.types.includes(type)) && (d.when === null || active.includes(d.key)),
  );
  const first = (kind: DamageDefense["defense"]) => matching.find((d) => d.defense === kind);
  const immune = first("immunity");
  if (immune) return { amount: 0, applied: [{ defense: "immunity", source: immune.source }] };
  const applied: Array<{ defense: DamageDefense["defense"]; source: SourceRef }> = [];
  let out = amount;
  const res = first("resistance");
  if (res) {
    out = Math.floor(out / 2);
    applied.push({ defense: "resistance", source: res.source });
  }
  const vul = first("vulnerability");
  if (vul) {
    out *= 2;
    applied.push({ defense: "vulnerability", source: vul.source });
  }
  return { amount: out, applied };
}

/** CD do teste de Concentração: 10 ou metade do dano, o maior; 2024 limita a 30. */
export function concentrationDc(edition: Edition, damage: number): number {
  const dc = Math.max(10, Math.floor(damage / 2));
  return edition === "2024" ? Math.min(30, dc) : dc;
}

export function applyDamage(
  state: CharacterState,
  pack: ContentPack,
  rawAmount: number,
  critical = false,
  options: { type?: DamageType | null; active?: readonly string[] } = {},
): { next: CharacterState; report: DamageReport } {
  checkAmount(rawAmount);
  alive(state);
  const sheet = deriveSheet(state, pack);
  const max = sheet.hitPointsMax.total;
  const adjusted = adjustDamage(sheet.damageDefenses, rawAmount, options.type ?? null, options.active ?? []);
  const amount = adjusted.amount;
  const hp = state.hitPoints.current ?? max;
  // Forma Selvagem 2014: o dano sai primeiro dos PV da fera; ao zerar, volta e o excesso passa adiante.
  let wildShape = state.wildShape;
  let toCharacter = amount;
  let formReport: DamageReport["wildShape"];
  if (wildShape && wildShape.hp !== null) {
    if (amount < wildShape.hp) {
      formReport = { before: wildShape.hp, after: wildShape.hp - amount, reverted: false };
      wildShape = { ...wildShape, hp: wildShape.hp - amount };
      toCharacter = 0;
    } else {
      formReport = { before: wildShape.hp, after: 0, reverted: true };
      toCharacter = amount - wildShape.hp;
      wildShape = null;
    }
  }
  const temporaryAbsorbed = Math.min(state.hitPoints.temporary, toCharacter);
  const rest = toCharacter - temporaryAbsorbed;
  const temporary = state.hitPoints.temporary - temporaryAbsorbed;
  const report: DamageReport = {
    amount,
    raw: rawAmount,
    type: options.type ?? null,
    applied: adjusted.applied,
    critical,
    temporaryAbsorbed,
    hitPoints: { before: hp, after: hp, max },
    droppedToZero: false,
    failuresAdded: 0,
    died: null,
    concentrationDc: state.concentration && amount > 0 ? concentrationDc(state.edition, amount) : null,
    concentrationEnded: false,
    ...(formReport ? { wildShape: formReport } : {}),
  };
  let death = state.death;

  if (hp === 0) {
    if (rest > 0) {
      if (rest >= max) {
        death = { ...death, dead: "instant" };
        report.died = "instant";
      } else {
        report.failuresAdded = critical ? 2 : 1;
        const failures = Math.min(3, death.failures + report.failuresAdded);
        death = { ...death, failures, stable: false, dead: failures >= 3 ? "failures" : null };
        report.died = death.dead;
      }
    }
  } else if (rest >= hp) {
    report.droppedToZero = true;
    report.hitPoints.after = 0;
    if (rest - hp >= max) {
      death = { ...ZERO_DEATH, dead: "instant" };
      report.died = "instant";
    } else {
      death = ZERO_DEATH;
    }
  } else {
    report.hitPoints.after = hp - rest;
  }

  const after = report.hitPoints.after;
  const losesConcentration = !!state.concentration && (after === 0 || death.dead !== null);
  if (losesConcentration) {
    report.concentrationDc = null;
    report.concentrationEnded = true;
  }
  // Fúria: a 0 PV ela acaba — a menos que a Fúria Implacável ofereça a resistência (só ao cair).
  let rage = state.rage;
  let exhaustion = state.exhaustion;
  if (rage && (after === 0 || death.dead !== null)) {
    const relentless = sheet.rage?.relentless;
    if (relentless && report.droppedToZero && death.dead === null) report.relentlessDc = relentless.dc;
    else {
      if (rage.frenzy) exhaustion = Math.min(6, exhaustion + 1);
      rage = null;
      report.rageEnded = true;
    }
  }
  // Forma Selvagem: acaba a 0 PV (inconsciente) ou ao morrer.
  if (wildShape && (after === 0 || death.dead !== null)) wildShape = null;
  if (state.wildShape && !wildShape) report.wildShapeEnded = true;
  return {
    next: {
      ...state,
      concentration: losesConcentration ? null : state.concentration,
      death,
      rage,
      wildShape,
      exhaustion,
      hitPoints: { current: after === max ? null : after, temporary },
    },
    report,
  };
}

/** Cura: até o máximo; com 0 PV o personagem acorda (continua Caído) e a contagem zera. */
export function applyHealing(
  state: CharacterState,
  pack: ContentPack,
  amount: number,
): { next: CharacterState; before: number; after: number; max: number } {
  checkAmount(amount);
  alive(state);
  const sheet = deriveSheet(state, pack);
  // Forma Selvagem 2014: a cura vai para os PV da fera (até o máximo dela).
  const form = sheet.wildShape?.active;
  if (state.wildShape && state.wildShape.hp !== null && form) {
    const before = state.wildShape.hp;
    const after = Math.min(form.beast.hp, before + amount);
    return {
      next: { ...state, wildShape: { ...state.wildShape, hp: after } },
      before,
      after,
      max: form.beast.hp,
    };
  }
  const max = sheet.hitPointsMax.total;
  const before = state.hitPoints.current ?? max;
  const after = Math.min(max, before + amount);
  const woke = before === 0 && after > 0;
  return {
    next: {
      ...state,
      death: after > 0 ? ZERO_DEATH : state.death,
      conditions: woke ? wakeUp(state) : state.conditions,
      hitPoints: { ...state.hitPoints, current: after === max ? null : after },
    },
    before,
    after,
    max,
  };
}

/** PV temporários não acumulam: fica o maior (o jogador pode trocar pelo valor menor no ajuste manual). */
export function gainTemporaryHitPoints(state: CharacterState, amount: number): CharacterState {
  checkAmount(amount);
  alive(state);
  return {
    ...state,
    hitPoints: { ...state.hitPoints, temporary: Math.max(state.hitPoints.temporary, amount) },
  };
}

/**
 * Teste contra a morte: d20 sem atributo. Entram só efeitos que mudam qualquer resistência —
 * aqui, a Exaustão (2014 nível 3+: desvantagem; 2024: −2 por nível).
 */
export function deathSaveContext(sheet: DerivedSheet): CheckContext {
  const ex = sheet.exhaustion;
  const source = exhaustionSource(ex.level);
  return {
    target: { kind: "death-save" },
    label: { pt: "Teste contra a morte", en: "Death saving throw" },
    modifier: ex.d20Penalty ? -ex.d20Penalty : 0,
    contributions: ex.d20Penalty ? [{ source, value: -ex.d20Penalty }] : [],
    advantage: [],
    disadvantage: ex.savesDisadvantage ? [source] : [],
    autoFail: [],
    notes: [],
  };
}

export type DeathSaveOutcome = "success" | "failure" | "double-failure" | "revived" | "stable" | "dead";

/** Registra um teste contra a morte. `natural`: o dado usado; `total`: com modificadores. */
export function applyDeathSave(
  state: CharacterState,
  natural: number,
  total: number,
): { next: CharacterState; outcome: DeathSaveOutcome } {
  if (healthStatus(state) !== "dying") {
    throw new HealthError("not-dying", "Só se faz teste contra a morte com 0 PV, sem estar estável.");
  }
  if (!Number.isInteger(natural) || natural < 1 || natural > 20) {
    throw new HealthError("invalid-amount", "O d20 vai de 1 a 20.");
  }
  if (natural === 20) {
    return {
      next: {
        ...state,
        death: ZERO_DEATH,
        conditions: wakeUp(state),
        hitPoints: { ...state.hitPoints, current: 1 },
      },
      outcome: "revived",
    };
  }
  const d = state.death;
  if (natural === 1 || total < 10) {
    const failures = Math.min(3, d.failures + (natural === 1 ? 2 : 1));
    const dead = failures >= 3;
    return {
      next: { ...state, death: { ...d, failures, dead: dead ? "failures" : null } },
      outcome: dead ? "dead" : natural === 1 ? "double-failure" : "failure",
    };
  }
  const successes = d.successes + 1;
  if (successes >= 3)
    return { next: { ...state, death: { ...ZERO_DEATH, stable: true } }, outcome: "stable" };
  return { next: { ...state, death: { ...d, successes } }, outcome: "success" };
}

/** Estabilizar (Medicina CD 10, magia etc.): para de rolar, continua com 0 PV e Inconsciente. */
export function stabilize(state: CharacterState): CharacterState {
  if (healthStatus(state) !== "dying")
    throw new HealthError("not-dying", "Só um personagem morrendo pode ser estabilizado.");
  return { ...state, death: { ...ZERO_DEATH, stable: true } };
}

/** Correção ou ressurreição combinada com o mestre: tira a morte por PV, mantendo 0 PV. */
export function undoDeath(state: CharacterState): CharacterState {
  if (!state.death.dead) throw new HealthError("not-dead", "O personagem não está morto por PV.");
  return { ...state, death: ZERO_DEATH, hitPoints: { ...state.hitPoints, current: 0 } };
}

/**
 * Ajuste manual dos PV (formulário da ficha). Mantém as mesmas transições do dano e da cura:
 * chegar a 0 começa os testes contra a morte; sair de 0 acorda (continua Caído) e zera a contagem.
 */
export function setHitPoints(
  state: CharacterState,
  pack: ContentPack,
  current: number,
  temporary: number,
): CharacterState {
  checkAmount(current);
  checkAmount(temporary);
  alive(state);
  const max = deriveSheet(state, pack).hitPointsMax.total;
  if (current > max) throw new HealthError("invalid-amount", `Os PV atuais vão até ${max}.`);
  const before = state.hitPoints.current ?? max;
  const next: CharacterState = {
    ...state,
    hitPoints: { current: current === max ? null : current, temporary },
  };
  if (before === 0 && current > 0) return { ...next, death: ZERO_DEATH, conditions: wakeUp(state) };
  if (before > 0 && current === 0) return { ...next, death: ZERO_DEATH };
  return next;
}
