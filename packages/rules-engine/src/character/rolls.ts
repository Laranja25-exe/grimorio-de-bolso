import type { Ability, ContentPack, Name } from "@dnd/content-schema";
import type { Contribution, SourceRef } from "../core/contributions";
import { rollD20, rollExpression, type Rng, type TermResult } from "../dice";
import type { DerivedSheet } from "./derive";
import { collect } from "./collect";
import { exhaustionSource } from "./conditions";
import { strengthAttack } from "./barbarian";
import { deathSaveContext } from "./health";
import type { RollScope } from "../rulesets/conditions";
import type { CharacterState } from "./state";

/**
 * Rolagens da ficha (prompt mestre §14). O motor decide o modificador e o modo (vantagem/
 * desvantagem) com as fontes de cada um; a interface só mostra e grava. A animação, se houver,
 * acontece DEPOIS do resultado e nunca o decide.
 */
export type RollMode = "normal" | "advantage" | "disadvantage";

export type CheckTarget =
  | { kind: "skill"; id: string }
  | { kind: "save"; ability: Ability }
  | { kind: "ability"; ability: Ability }
  | { kind: "initiative" }
  | { kind: "death-save" }
  | { kind: "attack"; id: string }
  | { kind: "spell-attack"; classId: string };

export interface CheckContext {
  target: CheckTarget;
  label: Name;
  modifier: number;
  contributions: Contribution[];
  /** Fontes de vantagem e de desvantagem (condições, características — e a escolha manual). */
  advantage: SourceRef[];
  disadvantage: SourceRef[];
  /** Fontes de falha automática (ex.: Paralisado em resistência de Força). */
  autoFail: SourceRef[];
  /** Vantagens/desvantagens situacionais (B-12): lembretes, o jogador decide se valem agora. */
  notes: Array<{ source: SourceRef; mode: "advantage" | "disadvantage"; when: string }>;
  /** Força Indomável (total mínimo = Força) ou Talento Confiável (d20 mínimo 10). */
  floor?: { value: number; source: SourceRef };
}

const ABILITY_LABEL: Record<Ability, Name> = {
  str: { pt: "Força", en: "Strength" },
  dex: { pt: "Destreza", en: "Dexterity" },
  con: { pt: "Constituição", en: "Constitution" },
  int: { pt: "Inteligência", en: "Intelligence" },
  wis: { pt: "Sabedoria", en: "Wisdom" },
  cha: { pt: "Carisma", en: "Charisma" },
};

/** Modificador e fontes de vantagem/desvantagem de um teste da ficha. */
export function checkContext(
  _state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  target: CheckTarget,
): CheckContext {
  const advantage: SourceRef[] = [];
  const disadvantage: SourceRef[] = [];
  const autoFail: SourceRef[] = [];
  const isAttack = target.kind === "attack" || target.kind === "spell-attack";
  const isCheck = target.kind !== "save" && !isAttack && target.kind !== "death-save";
  const applies = (scope: RollScope) =>
    (scope.kind === "check" && isCheck) ||
    (scope.kind === "initiative" && target.kind === "initiative") ||
    (scope.kind === "save" && target.kind === "save" && scope.abilities.includes(target.ability)) ||
    (scope.kind === "attack" && isAttack);
  for (const c of sheet.conditions) {
    for (const m of c.rule.modes) {
      if (!applies(m.scope)) continue;
      const source = m.while
        ? {
            ...c.source,
            name: { pt: `${c.rule.name.pt} (${m.while.pt})`, en: `${c.rule.name.en} (${m.while.en})` },
          }
        : c.source;
      (m.mode === "advantage" ? advantage : disadvantage).push(source);
    }
    if (target.kind === "save" && c.rule.autoFailSaves.includes(target.ability)) autoFail.push(c.source);
  }
  // Equipamento (M18): Furtividade com armadura que atrapalha; armadura/escudo sem proficiência
  // dá desvantagem em qualquer teste, resistência ou ataque de FOR ou DES.
  if (target.kind === "skill" && target.id === "stealth" && sheet.equipment.stealthDisadvantage) {
    disadvantage.push(sheet.equipment.stealthDisadvantage);
  }
  if (sheet.equipment.untrained) {
    const involved: Ability | null =
      target.kind === "skill"
        ? (pack.skills.find((x) => x.id === target.id)?.ability ?? null)
        : target.kind === "save" || target.kind === "ability"
          ? target.ability
          : target.kind === "initiative"
            ? "dex"
            : target.kind === "attack"
              ? (sheet.attacks.find((x) => x.id === target.id)?.ability ?? null)
              : null;
    if (involved === "str" || involved === "dex") {
      disadvantage.push({
        ...sheet.equipment.untrained,
        name: {
          pt: `${sheet.equipment.untrained.name.pt} sem proficiência`,
          en: `${sheet.equipment.untrained.name.en} without proficiency`,
        },
      });
    }
  }
  // Características com vantagem que não é número (B-12): sempre valem ou viram lembrete.
  const notes: CheckContext["notes"] = [];
  const keys = rollKeys(target, pack);
  if (keys.length) {
    const incapacitated = sheet.conditions.some(
      (c) => c.rule.id === "incapacitated" || c.rule.implies.includes("incapacitated"),
    );
    for (const { effect, source } of collect(_state, pack).granted) {
      if (effect.type !== "roll_mode" || !effect.targets.some((t) => keys.includes(t))) continue;
      if (effect.unlessIncapacitated && incapacitated) continue;
      if (effect.when) notes.push({ source, mode: effect.mode, when: effect.when });
      else (effect.mode === "advantage" ? advantage : disadvantage).push(source);
    }
  }
  const ex = sheet.exhaustion;
  if (
    (ex.checksDisadvantage && isCheck) ||
    (ex.savesDisadvantage && target.kind === "save") ||
    (ex.attacksDisadvantage && isAttack)
  ) {
    disadvantage.push(exhaustionSource(ex.level));
  }
  // Força Indomável: testes de Força (e resistências de Força em 2024) valem no mínimo o valor de Força.
  const might = sheet.rage?.indomitable;
  const strCheck =
    (target.kind === "ability" && target.ability === "str") ||
    (target.kind === "skill" && pack.skills.find((x) => x.id === target.id)?.ability === "str") ||
    (target.kind === "save" && target.ability === "str" && might?.saves === true);
  let floor = might && strCheck ? { value: sheet.abilities.str.total, source: might.source } : undefined;
  // Talento Confiável: perícia proficiente → o d20 vale no mínimo 10 (total mínimo = 10 + modificador).
  const reliable = sheet.reliableTalent;
  if (reliable && target.kind === "skill" && sheet.skills[target.id]?.proficient) {
    const value = reliable.value + sheet.skills[target.id]!.total;
    if (!floor || value > floor.value) floor = { value, source: reliable.source };
  }
  // Ataque Descuidado/Imprudente: vantagem nos ataques com Força até o seu próximo turno.
  if (target.kind === "attack") {
    const line = sheet.attacks.find((x) => x.id === target.id);
    const r = sheet.rage?.reckless;
    if (line && r?.active && !line.forgoReckless && strengthAttack(line, r.attacks)) advantage.push(r.source);
  }
  const base = (label: Name, v: { total: number; contributions: Contribution[] }): CheckContext => ({
    target,
    label,
    modifier: v.total,
    contributions: v.contributions,
    advantage,
    disadvantage,
    autoFail,
    notes,
    ...(floor ? { floor } : {}),
  });
  switch (target.kind) {
    case "skill": {
      const skill = pack.skills.find((s) => s.id === target.id);
      const v = sheet.skills[target.id];
      if (!skill || !v) throw new Error(`Perícia desconhecida: ${target.id}`);
      return base(skill.name, v);
    }
    case "save": {
      const a = ABILITY_LABEL[target.ability];
      return base(
        { pt: `Resistência de ${a.pt}`, en: `${a.en} saving throw` },
        sheet.savingThrows[target.ability],
      );
    }
    case "ability": {
      const a = ABILITY_LABEL[target.ability];
      return base({ pt: `Teste de ${a.pt}`, en: `${a.en} check` }, sheet.abilityChecks[target.ability]);
    }
    case "initiative":
      return base({ pt: "Iniciativa", en: "Initiative" }, sheet.initiative);
    case "death-save":
      return deathSaveContext(sheet);
    case "attack": {
      const a = sheet.attacks.find((x) => x.id === target.id);
      if (!a) throw new Error(`Ataque desconhecido: ${target.id}`);
      return base({ pt: `Ataque: ${a.name.pt}`, en: `Attack: ${a.name.en}` }, a.toHit);
    }
    case "spell-attack": {
      const c = sheet.spellcasting.classes.find((x) => x.classId === target.classId);
      if (!c) throw new Error(`Classe sem conjuração: ${target.classId}`);
      return base({ pt: `Ataque de magia (${c.name.pt})`, en: `Spell attack (${c.name.en})` }, c.attack);
    }
  }
}

/** Qualquer vantagem + qualquer desvantagem se anulam (as duas edições); não acumulam. */
export function resolveMode(hasAdvantage: boolean, hasDisadvantage: boolean): RollMode {
  if (hasAdvantage && hasDisadvantage) return "normal";
  return hasAdvantage ? "advantage" : hasDisadvantage ? "disadvantage" : "normal";
}

export const MANUAL_SOURCE: SourceRef = {
  kind: "rule",
  id: "manual-roll-mode",
  name: { pt: "Escolha do jogador", en: "Player's choice" },
};

export interface D20RollResult {
  kind: "d20";
  label: Name;
  mode: RollMode;
  /** Um dado (normal) ou dois (vantagem/desvantagem). */
  dice: number[];
  /** Índice do dado usado. */
  keptIndex: number;
  modifier: number;
  total: number;
  /** 20 ou 1 natural no dado usado. */
  natural: 20 | 1 | null;
  advantage: Name[];
  disadvantage: Name[];
  /** Falha automática (o dado é rolado e mostrado, mas o teste falha). Ausente em históricos antigos. */
  autoFail?: Name[];
  /** Lembretes de vantagem/desvantagem situacional (B-12). Ausente em históricos antigos. */
  reminders?: Array<{ name: Name; mode: "advantage" | "disadvantage"; when: string }>;
  /** Total subiu para o mínimo de uma característica (Força Indomável): de quanto e por quê. */
  floor?: { name: Name; rolled: number };
}

export interface ExpressionRollResult {
  kind: "expression";
  label: Name;
  expression: string;
  terms: Array<Pick<TermResult, "rolls" | "kept" | "subtotal"> & { text: string }>;
  total: number;
}

export type SheetRollResult = D20RollResult | ExpressionRollResult;

/** Rola um teste da ficha. `manual`: vantagem/desvantagem escolhida pelo jogador. */
export function rollCheck(ctx: CheckContext, manual: RollMode, rng: Rng): D20RollResult {
  const advantage = [...ctx.advantage, ...(manual === "advantage" ? [MANUAL_SOURCE] : [])];
  const disadvantage = [...ctx.disadvantage, ...(manual === "disadvantage" ? [MANUAL_SOURCE] : [])];
  const mode = resolveMode(advantage.length > 0, disadvantage.length > 0);
  const r = rollD20(ctx.modifier, mode, rng);
  const keptIndex = r.rolls.indexOf(r.chosen);
  const floored = ctx.floor && r.total < ctx.floor.value ? ctx.floor : null;
  return {
    kind: "d20",
    label: ctx.label,
    mode,
    dice: r.rolls,
    keptIndex,
    modifier: ctx.modifier,
    total: floored ? floored.value : r.total,
    ...(floored ? { floor: { name: floored.source.name, rolled: r.total } } : {}),
    natural: r.chosen === 20 ? 20 : r.chosen === 1 ? 1 : null,
    advantage: advantage.map((s) => s.name),
    disadvantage: disadvantage.map((s) => s.name),
    autoFail: ctx.autoFail.map((s) => s.name),
    reminders: ctx.notes.map((n) => ({ name: n.source.name, mode: n.mode, when: n.when })),
  };
}

/** Rola uma expressão livre ("2d6+3", "1d100", "4d6kh3"). Lança `DiceExpressionError` se inválida. */
export function rollFree(expression: string, rng: Rng, label?: Name): ExpressionRollResult {
  const r = rollExpression(expression, rng);
  return {
    kind: "expression",
    label: label ?? { pt: expression, en: expression },
    expression: r.expression,
    terms: r.terms.map((t) => ({
      text:
        t.term.type === "constant"
          ? `${t.term.sign < 0 ? "−" : "+"}${t.term.value}`
          : `${t.term.sign < 0 ? "−" : ""}${t.term.count}d${t.term.sides}`,
      rolls: t.rolls,
      kept: t.kept,
      subtotal: t.subtotal,
    })),
    total: r.total,
  };
}

/** Chaves de `roll_mode` que valem para esta rolagem ("check:dex" vale para Acrobacia, por exemplo). */
function rollKeys(target: CheckTarget, pack: ContentPack): string[] {
  switch (target.kind) {
    case "initiative":
      return ["initiative", "check:dex"];
    case "save":
      return ["save:all", `save:${target.ability}`];
    case "ability":
      return [`check:${target.ability}`];
    case "skill": {
      const ability = pack.skills.find((s) => s.id === target.id)?.ability;
      return [`skill:${target.id}`, ...(ability ? [`check:${ability}`] : [])];
    }
    default:
      return [];
  }
}
