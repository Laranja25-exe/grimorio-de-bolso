import type { Choice, ContentPack } from "@dnd/content-schema";
import {
  ABILITIES,
  ABILITY_SCORE_MAX,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  STANDARD_ARRAY,
  type Ability,
} from "../core/abilities";
import type { Collected } from "./collect";
import { masteryWeaponOptions } from "./mastery";
import { casterRules } from "./spellcasting";
import { characterLevel, type CharacterState } from "./state";

/**
 * Problema de regra encontrado no personagem.
 * - `error`: viola uma regra oficial — no modo estrito (ADR-001, D-04), bloqueia a gravação.
 * - `warning`: permitido, mas o jogador deve saber (ex.: pontos não gastos, valores manuais).
 */
export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  /** Onde no estado está o problema (ex.: "choices.fighter-skills"). */
  path: string;
  message: string;
}

const isTool = (p: { category: string }) => !["armor", "weapon-category", "weapon"].includes(p.category);

/** Proficiências em armadura do personagem (para pré-requisitos), sem as do talento `exceptChoice`. */
function armorProficiencies(collected: Collected, state: CharacterState, exceptChoice?: string): Set<string> {
  const out = new Set<string>();
  const own = (src: { kind: string; id: string }) =>
    exceptChoice !== undefined && src.kind === "feat" && src.id.startsWith(`${exceptChoice}:`);
  for (const g of collected.granted) {
    if (g.effect.type === "proficiency" && g.effect.kind === "armor" && !own(g.source)) out.add(g.effect.id);
  }
  for (const { choice, source } of collected.choices) {
    if (choice.type === "proficiency" && choice.kind === "armor" && !own(source)) {
      (state.choices[choice.id] ?? []).forEach((id) => out.add(id));
    }
  }
  return out;
}

/** Tipo real de uma proficiência escolhida: em "perícia ou ferramenta", decide pelo id. */
export function proficiencyKindOf(kind: string, id: string, pack: ContentPack): string {
  if (kind !== "skill_or_tool") return kind;
  return pack.skills.some((s) => s.id === id) ? "skill" : "tool";
}

/** Valida o estado contra as regras da edição. Não lança exceções: devolve a lista de problemas. */
export function validate(state: CharacterState, pack: ContentPack, collected: Collected): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const error = (code: string, path: string, message: string) =>
    issues.push({ severity: "error", code, path, message });
  const { resolved } = collected;

  // ── Edição ──
  if (state.edition !== pack.edition) {
    error(
      "edition-mismatch",
      "edition",
      `O personagem é da edição ${state.edition}, mas o conteúdo carregado é de ${pack.edition}. As edições não se misturam.`,
    );
    return issues; // Nada mais faz sentido se a edição está errada.
  }

  // ── Nível e multiclasse ──
  // Multiclasse (M20): o pré-requisito de atributos é conferido em derive.ts (precisa dos valores finais).
  {
    const seen = new Set<string>();
    state.classes.forEach((c, i) => {
      if (seen.has(c.classId))
        error("class-duplicate", `classes.${i}.classId`, "A mesma classe aparece duas vezes.");
      seen.add(c.classId);
    });
  }
  if (characterLevel(state) > 20) {
    error("level-too-high", "classes", "O nível máximo do personagem é 20.");
  }

  // ── XP: nível acima do que o XP permite é um ajuste manual — permitido, mas sempre visível ──
  {
    const table = resolved.ruleset.xpByLevel;
    const level = characterLevel(state);
    if (state.progression.mode === "xp" && level <= 20 && state.progression.xp < table[level - 1]!) {
      issues.push({
        severity: "warning",
        code: "level-above-xp",
        path: "progression.xp",
        message: `Ajuste manual: o nível ${level} exige ${table[level - 1]!.toLocaleString("pt-BR")} XP; o personagem tem ${state.progression.xp.toLocaleString("pt-BR")}.`,
      });
    }
  }

  // ── PV por nível (rolagem ou valor fixo) ──
  resolved.classes.forEach(({ cls, level }, i) => {
    if (!cls) return;
    const rolls = state.classes[i]!.hitPointRolls;
    const expected = i === 0 ? level - 1 : level;
    if (rolls.length !== expected) {
      error(
        "hp-rolls-length",
        `classes.${i}.hitPointRolls`,
        `${cls.name.pt} nível ${level}: são necessários os PV de ${expected} ${expected === 1 ? "nível" : "níveis"} (fixo ou rolado), há ${rolls.length}.`,
      );
    }
    rolls.forEach((r, j) => {
      if (r !== null && (r < 1 || r > cls.hitDie)) {
        error(
          "hp-roll-out-of-range",
          `classes.${i}.hitPointRolls.${j}`,
          `Rolagem de PV ${r} impossível num d${cls.hitDie}.`,
        );
      }
    });
  });

  // ── Raça e sub-raça ──
  if (!resolved.race) {
    error("race-unknown", "race.raceId", `Raça desconhecida nesta edição: "${state.race.raceId}".`);
  } else {
    const race = resolved.race;
    if (!race.sizeOptions.includes(state.race.size)) {
      error("size-invalid", "race.size", `Tamanho inválido para ${race.name.pt}.`);
    }
    if (race.subraces.length > 0 && !resolved.subrace) {
      const label = race.subraceLabel?.pt ?? "Sub-raça";
      error("subrace-required", "race.subraceId", `Escolha: ${label} (${race.name.pt}).`);
    }
    if (race.subraces.length === 0 && state.race.subraceId !== null) {
      error("subrace-invalid", "race.subraceId", `${race.name.pt} não tem sub-raças.`);
    }
  }

  // ── Classe e subclasse ──
  resolved.classes.forEach(({ cls, level, subclass }, i) => {
    const entry = state.classes[i]!;
    if (!cls) {
      error("class-unknown", `classes.${i}.classId`, `Classe desconhecida nesta edição: "${entry.classId}".`);
      return;
    }
    if (level >= cls.subclassLevel && !subclass) {
      error(
        "subclass-required",
        `classes.${i}.subclassId`,
        `Escolha: ${cls.subclassLabel.pt} (${cls.name.pt}).`,
      );
    }
    if (level < cls.subclassLevel && entry.subclassId !== null) {
      error(
        "subclass-too-early",
        `classes.${i}.subclassId`,
        `${cls.name.pt} só escolhe ${cls.subclassLabel.pt} no nível ${cls.subclassLevel}.`,
      );
    }
  });

  // ── Antecedente ──
  if (!resolved.background) {
    error(
      "background-unknown",
      "backgroundId",
      `Antecedente desconhecido nesta edição: "${state.backgroundId}".`,
    );
  }

  validateAbilityScores(state, issues);
  validateBackgroundBonuses(state, collected, issues);
  validateChoices(state, pack, collected, issues);
  validateIncreasesAndFeats(state, pack, collected, issues);

  // ── Valores finais ──
  const finalScore = (a: Ability) => {
    let v = state.abilityScores.base[a];
    for (const g of collected.granted)
      if (g.effect.type === "ability_bonus" && g.effect.ability === a) v += g.effect.value;
    for (const { choice } of collected.choices) {
      if (choice.type === "ability_bonus" && (state.choices[choice.id] ?? []).includes(a)) v += choice.value;
    }
    if (resolved.ruleset.backgroundGrantsAbilityBonuses) v += state.backgroundAbilityBonuses?.[a] ?? 0;
    return v;
  };
  for (const a of ABILITIES) {
    if (finalScore(a) > ABILITY_SCORE_MAX) {
      error(
        "ability-over-max",
        `abilityScores.base.${a}`,
        `${a.toUpperCase()} final acima de ${ABILITY_SCORE_MAX}.`,
      );
    }
  }

  return issues;
}

function validateAbilityScores(state: CharacterState, issues: ValidationIssue[]) {
  const { method, base } = state.abilityScores;
  const values = ABILITIES.map((a) => base[a]);
  const push = (severity: ValidationIssue["severity"], code: string, message: string) =>
    issues.push({ severity, code, path: "abilityScores", message });

  if (method === "point-buy") {
    if (values.some((v) => POINT_BUY_COSTS[v] === undefined)) {
      push("error", "point-buy-range", "Na compra de pontos, cada atributo deve ficar entre 8 e 15.");
      return;
    }
    const spent = values.reduce((acc, v) => acc + POINT_BUY_COSTS[v]!, 0);
    if (spent > POINT_BUY_BUDGET)
      push("error", "point-buy-over", `Pontos gastos: ${spent} de ${POINT_BUY_BUDGET}.`);
    else if (spent < POINT_BUY_BUDGET) {
      push("warning", "point-buy-under", `Ainda restam ${POINT_BUY_BUDGET - spent} pontos para distribuir.`);
    }
  } else if (method === "standard-array") {
    const sorted = [...values].sort((a, b) => b - a);
    if (sorted.join(",") !== [...STANDARD_ARRAY].join(",")) {
      push("error", "standard-array", "O array padrão usa exatamente os valores 15, 14, 13, 12, 10 e 8.");
    }
  } else if (method === "rolled") {
    if (values.some((v) => v < 3 || v > 18)) {
      push("error", "rolled-range", "Valores rolados (4d6, descartando o menor) ficam entre 3 e 18.");
    }
  } else {
    push("warning", "manual-scores", "Atributos definidos manualmente (Ajuste manual).");
  }
}

function validateBackgroundBonuses(state: CharacterState, collected: Collected, issues: ValidationIssue[]) {
  const path = "backgroundAbilityBonuses";
  const bonuses = state.backgroundAbilityBonuses;
  const bg = collected.resolved.background;

  if (!collected.resolved.ruleset.backgroundGrantsAbilityBonuses) {
    if (bonuses !== null) {
      issues.push({
        severity: "error",
        code: "background-bonus-edition",
        path,
        message: "Em 2014 os aumentos de atributo vêm da raça, não do antecedente.",
      });
    }
    return;
  }
  if (!bg?.abilityOptions) return;

  const entries = Object.entries(bonuses ?? {}).filter(([, v]) => v);
  const allowed = bg.abilityOptions as readonly string[];
  const values = entries.map(([, v]) => v!).sort();
  const valid =
    entries.every(([a]) => allowed.includes(a)) &&
    ((values.length === 2 && values[0] === 1 && values[1] === 2) ||
      (values.length === 3 && values.every((v) => v === 1)));

  if (!valid) {
    const names = bg.abilityOptions.map((a) => a.toUpperCase()).join(", ");
    issues.push({
      severity: "error",
      code: "background-bonus-invalid",
      path,
      message: `${bg.name.pt}: aumente um atributo em 2 e outro em 1, ou três atributos em 1 — somente entre ${names}.`,
    });
  }
}

/**
 * Opções válidas de uma escolha no estado atual (as mesmas que a validação aceita).
 * Exportada para a interface montar as listas sem duplicar regras.
 */
export function choiceOptions(
  choice: Choice,
  pack: ContentPack,
  collected: Collected,
  state: CharacterState,
  /** A validação vê todas; a tela esconde o que já foi escolhido em outra escolha e não repete. */
  opts: { includeTaken?: boolean } = {},
): string[] {
  const ruleset = collected.resolved.ruleset;
  switch (choice.type) {
    case "proficiency":
      if (Array.isArray(choice.from)) return choice.from;
      if (choice.kind === "skill") return pack.skills.map((s) => s.id);
      if (choice.kind === "skill_or_tool") {
        return [...pack.skills.map((s) => s.id), ...pack.proficiencies.filter(isTool).map((p) => p.id)];
      }
      if (choice.kind === "language") return pack.languages.map((l) => l.id);
      return pack.proficiencies.map((p) => p.id);
    case "language":
      if (Array.isArray(choice.from)) return choice.from;
      return pack.languages
        .filter((l) =>
          choice.from === "standard"
            ? l.rarity === "standard"
            : ruleset.anyLanguageRarities.includes(l.rarity),
        )
        .map((l) => l.id);
    case "ability_bonus":
    case "ability_increase":
      return choice.from;
    case "feat": {
      // Pré-requisitos de nível e de Conjuração (os de atributo são conferidos na validação).
      const level = collected.resolved.classes.reduce((acc, c) => acc + c.level, 0);
      const casts = collected.resolved.classes.some((c) => {
        // Conjuração pela classe ou pela subclasse (Cavaleiro/Trapaceiro Arcano).
        const rules = casterRules(pack, c.cls, c.subclass);
        return rules !== null && rules.startsAtLevel <= c.level;
      });
      const armor = armorProficiencies(collected, state);
      const taken = opts.includeTaken ? new Set<string>() : takenElsewhere(choice, collected, state);
      return pack.feats
        .filter((f) => !taken.has(f.id))
        .filter((f) => f.category === choice.category)
        .filter((f) => (f.prerequisites.minLevel ?? 0) <= level && (!f.prerequisites.spellcasting || casts))
        .filter((f) => !f.prerequisites.armorProficiency || armor.has(f.prerequisites.armorProficiency))
        .map((f) => f.id);
    }
    case "option": {
      // Pré-requisito de nível (M33): nível na classe da escolha (ex.: Bruxo 5 para Lâmina Sedenta).
      const classLevel = choice.classId
        ? (collected.resolved.classes.find((c) => c.cls?.id === choice.classId)?.level ?? 0)
        : Infinity;
      const taken = opts.includeTaken ? new Set<string>() : takenElsewhere(choice, collected, state);
      return choice.options
        .filter((o) => (o.prerequisite?.minLevel ?? 0) <= classLevel && !taken.has(o.id))
        .map((o) => o.id);
    }
    case "weapon_mastery":
      return masteryWeaponOptions(choice, pack, collected, state);
    case "expertise": {
      // Somente perícias/ferramentas em que o personagem já é proficiente (sem contar a própria especialização).
      const proficient = new Set<string>();
      for (const g of collected.granted) {
        if (g.effect.type === "proficiency" && (g.effect.kind === "skill" || g.effect.kind === "tool"))
          proficient.add(g.effect.id);
      }
      for (const { choice: c } of collected.choices) {
        if (
          c.type === "proficiency" &&
          (c.kind === "skill" || c.kind === "tool" || c.kind === "skill_or_tool")
        ) {
          (state.choices[c.id] ?? []).forEach((id) => proficient.add(id));
        }
      }
      const skills = pack.skills
        .map((s) => s.id)
        .filter((id) => proficient.has(id) && (!choice.skillsFrom || choice.skillsFrom.includes(id)));
      return [...skills, ...choice.extraToolIds.filter((id) => proficient.has(id))];
    }
  }
}

/**
 * O que já foi escolhido em outra escolha e não pode repetir (as mesmas regras que a validação
 * recusa): numa lista de opções igual (ex.: as manobras do 3º e do 7º nível, Estilo de Luta
 * Adicional), a opção não repetível; num talento, o talento não repetível que a ficha já tem.
 */
function takenElsewhere(choice: Choice, collected: Collected, state: CharacterState): Set<string> {
  const taken = new Set<string>();
  if (choice.type === "option") {
    const list = optionListKey(choice);
    for (const { choice: other } of collected.choices) {
      if (other.type !== "option" || other.id === choice.id || optionListKey(other) !== list) continue;
      for (const id of state.choices[other.id] ?? []) {
        if (!other.options.find((o) => o.id === id)?.repeatable) taken.add(id);
      }
    }
  } else if (choice.type === "feat") {
    for (const { feat, viaChoice } of collected.feats) {
      if (!feat.repeatable && viaChoice !== choice.id) taken.add(feat.id);
    }
  }
  return taken;
}

const optionListKey = (choice: Extract<Choice, { type: "option" }>) =>
  choice.options
    .map((o) => o.id)
    .sort()
    .join(",");

function validateChoices(
  state: CharacterState,
  pack: ContentPack,
  collected: Collected,
  issues: ValidationIssue[],
) {
  const activeIds = new Set(collected.choices.map((c) => c.choice.id));

  for (const { choice, source } of collected.choices) {
    const path = `choices.${choice.id}`;
    const answer = state.choices[choice.id] ?? [];
    const expected =
      choice.type === "option"
        ? (choice.choose ?? 1)
        : choice.type === "ability_increase"
          ? choice.points
          : choice.choose;
    const label = choice.type === "option" ? choice.label.pt : source.name.pt;

    // Maestria em Arma (2024) chegou depois de muitas fichas existirem: faltar a escolha é aviso, não
    // erro — a ficha continua salvando, e a aba Características pede a escolha.
    if (choice.type === "weapon_mastery" && answer.length < expected) {
      issues.push({
        severity: "warning",
        code: "weapon-mastery-missing",
        path,
        message: `${label}: escolha ${expected} tipos de arma (escolhido: ${answer.length}). Sem isso, a ficha não mostra os efeitos de maestria.`,
      });
      if (answer.length === 0) continue;
    } else if (answer.length !== expected) {
      issues.push({
        severity: "error",
        code: "choice-count",
        path,
        message: `${label}: escolha ${expected} (escolhido: ${answer.length}).`,
      });
      continue;
    }
    if (choice.type === "ability_increase") {
      for (const a of new Set(answer)) {
        if (answer.filter((x) => x === a).length > choice.maxPerAbility) {
          issues.push({
            severity: "error",
            code: "ability-increase-per-ability",
            path,
            message: `${label}: no máximo +${choice.maxPerAbility} no mesmo atributo.`,
          });
        }
      }
    } else if (new Set(answer).size !== answer.length) {
      issues.push({
        severity: "error",
        code: "choice-duplicate",
        path,
        message: `${label}: opções repetidas.`,
      });
    }
    const allowed = new Set(choiceOptions(choice, pack, collected, state, { includeTaken: true }));
    const invalid = answer.filter((a) => !allowed.has(a));
    if (invalid.length > 0) {
      issues.push({
        severity: "error",
        code: "choice-not-allowed",
        path,
        message: `${label}: opção não permitida (${invalid.join(", ")}).`,
      });
    }
  }

  // Especialização repetida entre escolhas diferentes (ex.: Bardo nível 3 e nível 10) não acumula.
  const expertiseSeen = new Map<string, string>();
  for (const { choice, source } of collected.choices) {
    if (choice.type !== "expertise") continue;
    for (const id of state.choices[choice.id] ?? []) {
      const other = expertiseSeen.get(id);
      if (other) {
        issues.push({
          severity: "error",
          code: "expertise-duplicate",
          path: `choices.${choice.id}`,
          message: `Especialização em "${id}" já vem de ${other}. Escolha outra.`,
        });
      }
      expertiseSeen.set(id, source.name.pt);
    }
  }
  // A mesma opção não pode ser escolhida duas vezes em listas iguais (ex.: Estilo de Luta Adicional).
  const optionSeen = new Map<string, string>();
  for (const { choice } of collected.choices) {
    if (choice.type !== "option") continue;
    const list = optionListKey(choice);
    for (const id of state.choices[choice.id] ?? []) {
      if (choice.options.find((o) => o.id === id)?.repeatable) continue;
      const key = `${list}|${id}`;
      if (optionSeen.has(key)) {
        issues.push({
          severity: "error",
          code: "option-repeated",
          path: `choices.${choice.id}`,
          message: `${choice.label.pt}: esta opção já foi escolhida em ${optionSeen.get(key)}.`,
        });
      }
      optionSeen.set(key, choice.label.pt);
    }
  }

  // Proficiência repetida: escolher algo que já se tem por outra fonte desperdiça a escolha.
  const fixed = fixedProficiencies(collected);
  const chosen = new Map<string, string>();
  for (const { choice, source } of collected.choices) {
    const kind = choice.type === "proficiency" ? choice.kind : choice.type === "language" ? "language" : null;
    if (!kind) continue;
    for (const id of state.choices[choice.id] ?? []) {
      const key = `${proficiencyKindOf(kind, id, pack)}:${id}`;
      const other = fixed.get(key) ?? chosen.get(key);
      if (other) {
        issues.push({
          severity: "error",
          code: "proficiency-duplicate",
          path: `choices.${choice.id}`,
          message: `"${id}" já vem de ${other}. Escolha outra opção.`,
        });
      }
      chosen.set(key, source.name.pt);
    }
  }

  // Respostas para escolhas que não existem (ex.: mudou a classe e sobrou a escolha antiga).
  for (const id of Object.keys(state.choices)) {
    if (!activeIds.has(id)) {
      issues.push({
        severity: "warning",
        code: "choice-orphan",
        path: `choices.${id}`,
        message: `Resposta sem escolha correspondente ("${id}") — será descartada ao salvar.`,
      });
    }
  }
}

/**
 * Proficiências concedidas por fontes fixas (não por escolhas), no formato "tipo:id" → nome da origem.
 * A interface usa para desativar opções que o personagem já tem.
 */
export function fixedProficiencies(collected: Collected): Map<string, string> {
  const fixed = new Map<string, string>();
  for (const g of collected.granted) {
    if (g.effect.type === "proficiency") fixed.set(`${g.effect.kind}:${g.effect.id}`, g.source.name.pt);
  }
  return fixed;
}

/**
 * Limites dos aumentos de atributo e pré-requisitos dos talentos escolhidos.
 * Cada aumento respeita o próprio teto (20 ou 30): o valor do atributo contando tudo, menos os
 * aumentos de teto MAIOR (ex.: Dádiva Épica até 30), não pode passar do teto.
 */
function validateIncreasesAndFeats(
  state: CharacterState,
  pack: ContentPack,
  collected: Collected,
  issues: ValidationIssue[],
) {
  const { resolved } = collected;
  const answers = (id: string) => state.choices[id] ?? [];
  const increases = collected.choices.flatMap(({ choice, source }) =>
    choice.type === "ability_increase" ? [{ choice, source }] : [],
  );
  const score = (a: Ability, maxCap: number, excludeChoiceIds: ReadonlySet<string> = new Set()) => {
    let v = state.abilityScores.base[a];
    for (const g of collected.granted) {
      if (
        g.effect.type === "ability_bonus" &&
        g.effect.ability === a &&
        (g.effect.raisesMaxTo ?? 0) <= maxCap
      ) {
        v += g.effect.value;
      }
    }
    for (const { choice } of collected.choices) {
      if (choice.type === "ability_bonus" && answers(choice.id).includes(a)) v += choice.value;
    }
    if (resolved.ruleset.backgroundGrantsAbilityBonuses) v += state.backgroundAbilityBonuses?.[a] ?? 0;
    for (const { choice } of increases) {
      if (choice.cap <= maxCap && !excludeChoiceIds.has(choice.id)) {
        v += answers(choice.id).filter((x) => x === a).length;
      }
    }
    return v;
  };

  for (const { choice, source } of increases) {
    for (const a of new Set(answers(choice.id))) {
      const v = score(a as Ability, choice.cap);
      if (v > choice.cap) {
        issues.push({
          severity: "error",
          code: "ability-increase-cap",
          path: `choices.${choice.id}`,
          message: `${source.name.pt}: ${a.toUpperCase()} ficaria em ${v}; o máximo é ${choice.cap}.`,
        });
      }
    }
  }

  const level = resolved.classes.reduce((acc, c) => acc + c.level, 0);
  const seen = new Map<string, number>();
  for (const { feat, viaChoice } of collected.feats) {
    seen.set(feat.id, (seen.get(feat.id) ?? 0) + 1);
    if (!viaChoice) continue;
    const path = `choices.${viaChoice}`;
    const req = feat.prerequisites;
    if (req.minLevel !== null && level < req.minLevel) {
      issues.push({
        severity: "error",
        code: "feat-prerequisite",
        path,
        message: `${feat.name.pt} exige nível ${req.minLevel} ou superior.`,
      });
    }
    if (req.armorProficiency) {
      // A proficiência dada pelo próprio talento não conta (Proteção Moderada exige a leve ANTES).
      const armor = armorProficiencies(collected, state, viaChoice);
      if (!armor.has(req.armorProficiency)) {
        const label =
          pack.proficiencies.find((p) => p.id === req.armorProficiency)?.name.pt ?? req.armorProficiency;
        issues.push({
          severity: "error",
          code: "feat-prerequisite",
          path,
          message: `${feat.name.pt} exige proficiência em ${label.toLowerCase()}.`,
        });
      }
    }
    if (req.abilityAtLeast) {
      // O próprio aumento do talento não conta para o pré-requisito.
      const own = new Set(feat.choices.map((c) => `${viaChoice}-${c.id}`));
      const ok = req.abilityAtLeast.anyOf.some((a) => score(a, 30, own) >= req.abilityAtLeast!.value);
      if (!ok) {
        const names = req.abilityAtLeast.anyOf.map((a) => a.toUpperCase()).join(" ou ");
        issues.push({
          severity: "error",
          code: "feat-prerequisite",
          path,
          message: `${feat.name.pt} exige ${names} ${req.abilityAtLeast.value} ou superior.`,
        });
      }
    }
  }
  for (const { feat, viaChoice } of collected.feats) {
    if (!feat.repeatable && (seen.get(feat.id) ?? 0) > 1 && viaChoice) {
      issues.push({
        severity: "error",
        code: "feat-repeated",
        path: `choices.${viaChoice}`,
        message: `${feat.name.pt} só pode ser adquirido uma vez.`,
      });
    }
  }
}
