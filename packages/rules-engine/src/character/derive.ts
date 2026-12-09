import type { SheetFontOfMagic } from "./sorcerer";
import { beastAttacks, deriveWildShape, type SheetWildShape } from "./wild-shape";
import {
  deriveClassActions,
  initiativeRestoresOf,
  slotRecoverable,
  songOfRestOf,
  type SheetClassAction,
} from "./class-actions";
import { featureAttackExtras } from "./attacks";
import { barbarianAttacks, deriveRage, suspendedByRage, type SheetRage } from "./barbarian";
import type {
  Ability as ContentAbility,
  ContentPack,
  DamageType,
  Name,
  WeaponProficiency,
} from "@dnd/content-schema";
import { ABILITIES, abilityModifier, proficiencyBonus, type Ability } from "../core/abilities";
import { rule, sum, type Contribution, type DerivedValue, type SourceRef } from "../core/contributions";
import { collect, type Collected, type PendingMechanic } from "./collect";
import { activeConditions, exhaustionOf, exhaustionSource, type ActiveCondition } from "./conditions";
import type { ExhaustionEffects } from "../rulesets/conditions";
import { deriveAttacks, type AttackLine } from "./attacks";
import { ARMOR_PROFICIENCY, resolveEquipment, type EquipmentSummary } from "./equipment";
import { DEATH_REASONS, healthStatus, type HealthStatus } from "./health";
import { characterLevel, type CharacterState } from "./state";
import { proficiencyKindOf, validate, type ValidationIssue } from "./validate";
import { deriveSpellcasting, type SheetSpellcasting } from "./spellcasting";
import { multiclassChecks, prerequisiteMessage } from "./multiclass";
import {
  applyOverride,
  contributionsFor,
  homebrewModifiers,
  OVERRIDE_LABELS,
  type OverriddenValue,
  type OverrideKey,
} from "./homebrew";

export interface AbilityScore extends DerivedValue {
  base: number;
  modifier: number;
}

export interface CheckValue extends DerivedValue {
  proficient: boolean;
}

export interface SkillValue extends CheckValue {
  ability: Ability;
  expertise: boolean;
}

export interface Granting {
  id: string;
  sources: SourceRef[];
}

export interface DerivedSheet {
  edition: CharacterState["edition"];
  level: number;
  abilities: Record<Ability, AbilityScore>;
  proficiencyBonus: DerivedValue;
  savingThrows: Record<Ability, CheckValue>;
  /** Teste de atributo sem perícia (mod. + meia proficiência, se houver — ex.: Versatilidade). */
  abilityChecks: Record<Ability, DerivedValue>;
  skills: Record<string, SkillValue>;
  passive: { perception: DerivedValue; investigation: DerivedValue; insight: DerivedValue };
  hitPointsMax: OverriddenValue;
  /** `spent`: gastos (descanso curto); `available` = count − spent. */
  hitDice: Array<{ classId: string; die: number; count: number; spent: number; available: number }>;
  /** Recursos de classe com usos limitados (marco M14). `max: null` = ilimitado. */
  resources: SheetResource[];
  /** Inventário resolvido, peso, carga e efeitos do equipamento (marco M18). */
  equipment: EquipmentSummary & {
    /** Armadura que dá desvantagem em Furtividade. */
    stealthDisadvantage: SourceRef | null;
    /** Armadura ou escudo sem proficiência: desvantagem em FOR/DES e não conjura magias. */
    untrained: SourceRef | null;
  };
  /** Conjuração: CD, ataque, limites de magias, espaços e Concentração (marco M19). */
  spellcasting: SheetSpellcasting;
  /** Ataques: desarmado das regras + personalizados (marco M17). */
  attacks: AttackLine[];
  /** Condições ativas, incluindo as trazidas por outras (marco M15). */
  conditions: ActiveCondition[];
  exhaustion: ExhaustionEffects;
  /** Motivo da morte (Exaustão 6, três falhas, dano maciço), ou `null`. */
  dead: Name | null;
  /** Situação de vida (M16): bem, morrendo (0 PV), estável ou morto, com os testes contra a morte. */
  health: { status: HealthStatus; successes: number; failures: number };
  armorClass: OverriddenValue & { formula: Name };
  initiative: OverriddenValue;
  speedFt: OverriddenValue;
  darkvisionFt: number | null;
  proficiencies: {
    armor: Granting[];
    weapons: Array<{ weapon: WeaponProficiency; sources: SourceRef[] }>;
    tools: Granting[];
    languages: Granting[];
  };
  feats: Array<{ id: string; variant: string | null; name: Name; source: SourceRef }>;
  /** Características obtidas cujo efeito ainda não está (todo) aplicado — exibidas como aviso. */
  pending: PendingMechanic[];
  /** Características que o jogador aplica na mesa (dependem do mestre ou da cena). */
  manual: SourceRef[];
  /** Resistências, imunidades e vulnerabilidades a tipos de dano, com a origem (regras, condição, manual). */
  damageDefenses: DamageDefense[];
  /** Ataques por ação de Ataque (Ataque Extra; não acumula, vale o maior). */
  attacksPerAction: { count: number; source: SourceRef | null };
  /** CDs de características (ex.: manobras do Mestre da Batalha): 8 + proficiência + atributo. */
  featureDcs: Array<{ id: string; name: Name; value: DerivedValue; source: SourceRef }>;
  /** Manobras escolhidas (cada uma gasta um Dado de Superioridade). */
  maneuvers: Array<{ id: string; name: Name; source: SourceRef }>;
  /** Fúria e características do Bárbaro (ou `null`). */
  rage: SheetRage | null;
  /** Forma Selvagem do Druida (ou `null`). */
  wildShape: SheetWildShape | null;
  /** Condições a que o personagem é imune (Proteção Natural). */
  conditionImmunities: Array<{ id: string; source: SourceRef }>;
  /** Conjuração Flexível (Fonte de Magia). */
  fontOfMagic: SheetFontOfMagic | null;
  /** Evasão: muda a resistência de Destreza para metade do dano. */
  evasion: SourceRef | null;
  /** Talento Confiável: d20 mínimo em testes de perícia proficiente. */
  reliableTalent: { value: number; source: SourceRef } | null;
  /** Ações de classe que gastam recurso (Inspiração de Bardo, Palavras de Interrupção…). */
  classActions: SheetClassAction[];
  /** Recursos que voltam ao rolar iniciativa (Inspiração Superior). */
  initiativeRestores: Array<{ resourceId: string; upTo: number; whenEmpty: boolean; source: SourceRef }>;
  /** Canção do Descanso (2014): dado extra no descanso curto. */
  songOfRest: { die: number; source: SourceRef } | null;
  /** Recursos recuperáveis com um espaço de magia (Fonte de Inspiração 2024). */
  slotRecovery: Array<{ resourceId: string; source: SourceRef }>;
  /** Problemas de regra (modo estrito: erros bloqueiam a criação/edição). */
  issues: ValidationIssue[];
}

export interface SheetResource {
  id: string;
  name: Name;
  unit: "uses" | "points";
  /** `null` = ilimitado (ex.: Fúria do Bárbaro 2014 no 20º nível). */
  max: number | null;
  /** Como o máximo foi calculado. */
  maxContributions: Contribution[];
  used: number;
  available: number | null;
  /** O que cada descanso recupera, já resolvido pelo nível (ex.: Fonte de Inspiração). */
  shortRest: "none" | "one" | "all";
  longRest: "all";
  source: SourceRef;
  /** Recurso que é um dado (Dados de Superioridade): lados no nível atual da classe. */
  die?: number;
}

const ABILITY_NAMES: Record<Ability, Name> = {
  str: { pt: "Força", en: "Strength" },
  dex: { pt: "Destreza", en: "Dexterity" },
  con: { pt: "Constituição", en: "Constitution" },
  int: { pt: "Inteligência", en: "Intelligence" },
  wis: { pt: "Sabedoria", en: "Wisdom" },
  cha: { pt: "Carisma", en: "Charisma" },
};
const abilitySource = (a: Ability): SourceRef => ({ kind: "ability", id: a, name: ABILITY_NAMES[a] });

/** Agrupa IDs concedidos, guardando todas as origens de cada um. */
function grantMap() {
  const map = new Map<string, SourceRef[]>();
  return {
    add(id: string, source: SourceRef) {
      const list = map.get(id) ?? [];
      if (!list.some((s) => s.kind === source.kind && s.id === source.id)) list.push(source);
      map.set(id, list);
    },
    has: (id: string) => map.has(id),
    list: (): Granting[] => [...map.entries()].map(([id, sources]) => ({ id, sources })),
  };
}

/**
 * Calcula a ficha a partir do estado (função pura: mesmo estado + mesmo conteúdo = mesma ficha).
 * Cada número traz suas contribuições, com origem.
 */
export function deriveSheet(state: CharacterState, pack: ContentPack): DerivedSheet {
  const collected = collect(state, pack);
  const level = characterLevel(state);
  const answers = (id: string) => state.choices[id] ?? [];

  // ── Atributos ──────────────────────────────────────────────────────────
  const abilityContribs = Object.fromEntries(
    ABILITIES.map((a) => [
      a,
      [{ source: rule("base", "Valor-base", "Base score"), value: state.abilityScores.base[a] }],
    ]),
  ) as Record<Ability, Contribution[]>;

  for (const { effect, source } of collected.granted) {
    if (effect.type === "ability_bonus")
      abilityContribs[effect.ability].push({ source, value: effect.value });
  }
  for (const { choice, source } of collected.choices) {
    if (choice.type === "ability_bonus") {
      for (const a of answers(choice.id)) {
        if ((ABILITIES as readonly string[]).includes(a)) {
          abilityContribs[a as Ability].push({ source, value: choice.value });
        }
      }
    }
    if (choice.type === "ability_increase") {
      // "str","str" = +2 FOR; "str","con" = +1 FOR e +1 CON.
      for (const a of ABILITIES) {
        const count = answers(choice.id).filter((x) => x === a).length;
        if (count > 0) abilityContribs[a].push({ source, value: count });
      }
    }
  }
  if (collected.resolved.ruleset.backgroundGrantsAbilityBonuses && collected.resolved.background) {
    const bg = collected.resolved.background;
    const source: SourceRef = { kind: "background", id: bg.id, name: bg.name };
    for (const [a, v] of Object.entries(state.backgroundAbilityBonuses ?? {})) {
      if (v) abilityContribs[a as Ability].push({ source, value: v });
    }
  }

  // Homebrew e ajustes manuais (M21): atributos entram aqui, para os modificadores refletirem.
  const hb = homebrewModifiers(state);
  for (const a of ABILITIES) abilityContribs[a].push(...contributionsFor(hb, `ability:${a}`));

  // Forma Selvagem: Força, Destreza e Constituição da fera (Int, Sab e Car continuam os seus).
  const wild = deriveWildShape(state, pack, collected);
  const form = wild?.active ?? null;
  if (form)
    for (const a of ["str", "dex", "con"] as const)
      abilityContribs[a] = [{ source: form.source, value: form.beast.abilities[a] }];

  const abilities = Object.fromEntries(
    ABILITIES.map((a) => {
      const value = sum(abilityContribs[a]);
      return [a, { ...value, base: state.abilityScores.base[a], modifier: abilityModifier(value.total) }];
    }),
  ) as Record<Ability, AbilityScore>;
  const mod = (a: Ability | ContentAbility) => abilities[a].modifier;

  // ── Bônus de proficiência ──────────────────────────────────────────────
  const pb = proficiencyBonus(level);
  const pbValue = sum([{ source: rule("level", `Nível ${level}`, `Level ${level}`), value: pb }]);
  const pbSource = rule("proficiency-bonus", "Bônus de proficiência", "Proficiency bonus");

  // ── Proficiências ──────────────────────────────────────────────────────
  const skillProfs = grantMap();
  const armor = grantMap();
  const tools = grantMap();
  const languages = grantMap();
  const weapons: DerivedSheet["proficiencies"]["weapons"] = [];
  const addWeapon = (weapon: WeaponProficiency, source: SourceRef) => {
    const key = JSON.stringify(weapon);
    const existing = weapons.find((w) => JSON.stringify(w.weapon) === key);
    if (existing) existing.sources.push(source);
    else weapons.push({ weapon, sources: [source] });
  };

  const firstClass = collected.resolved.classes[0];
  collected.resolved.classes.forEach(({ cls }, i) => {
    if (!cls) return;
    const src: SourceRef =
      i === 0
        ? { kind: "class", id: cls.id, name: cls.name }
        : {
            kind: "class",
            id: cls.id,
            name: { pt: `${cls.name.pt} (multiclasse)`, en: `${cls.name.en} (multiclass)` },
          };
    (i === 0 ? cls.weapons : cls.multiclass.weapons).forEach((w) => addWeapon(w, src));
  });

  const grantProficiency = (kind: string, id: string, source: SourceRef) => {
    if (kind === "skill") skillProfs.add(id, source);
    else if (kind === "armor") armor.add(id, source);
    else if (kind === "tool") tools.add(id, source);
    else if (kind === "language") languages.add(id, source);
    else if (kind === "weapon") {
      if (id === "simple-weapons") addWeapon({ type: "category", category: "simple" }, source);
      else if (id === "martial-weapons") addWeapon({ type: "category", category: "martial" }, source);
      else addWeapon({ type: "weapon", id }, source);
    }
  };

  for (const { effect, source } of collected.granted) {
    if (effect.type === "proficiency") grantProficiency(effect.kind, effect.id, source);
  }
  for (const { choice, source } of collected.choices) {
    if (choice.type === "proficiency")
      answers(choice.id).forEach((id) =>
        grantProficiency(proficiencyKindOf(choice.kind, id, pack), id, source),
      );
    if (choice.type === "language") answers(choice.id).forEach((id) => languages.add(id, source));
  }

  // Especialização: só vale para perícias em que o personagem é proficiente (validado em validate.ts).
  const expertise = new Map<string, SourceRef>();
  for (const { choice, source } of collected.choices) {
    if (choice.type === "expertise") answers(choice.id).forEach((id) => expertise.set(id, source));
  }

  // ── Testes de resistência (proficiência pela classe inicial) ───────────
  const saveProfs = new Set<string>(firstClass?.cls?.savingThrows ?? []);
  for (const { effect } of collected.granted) {
    if (effect.type === "proficiency" && effect.kind === "saving_throw") saveProfs.add(effect.id);
  }
  // Resiliente (2014): o atributo aumentado também ganha proficiência na resistência.
  for (const { choice } of collected.choices) {
    if (choice.type === "ability_increase" && choice.grantsSaveProficiency) {
      answers(choice.id).forEach((a) => saveProfs.add(a));
    }
  }
  const saveBonuses: Contribution[] = [];
  for (const { effect, source } of collected.granted) {
    if (effect.type === "save_ability_bonus") {
      saveBonuses.push({ source, value: Math.max(effect.min, mod(effect.ability)) });
    }
  }
  const savingThrows = Object.fromEntries(
    ABILITIES.map((a) => {
      const contribs: Contribution[] = [{ source: abilitySource(a), value: mod(a) }];
      const proficient = saveProfs.has(a);
      if (proficient) contribs.push({ source: pbSource, value: pb });
      contribs.push(...saveBonuses);
      return [a, { ...sum(contribs), proficient }];
    }),
  ) as Record<Ability, CheckValue>;

  // Metade da proficiência em testes sem proficiência (Versatilidade, Atletismo Extraordinário): vale o maior.
  const halfProficiency = (ability: Ability, forInitiative = false): Contribution | null => {
    let best: Contribution | null = null;
    for (const { effect, source } of collected.granted) {
      if (effect.type !== "half_proficiency") continue;
      if (effect.abilities && !effect.abilities.includes(ability)) continue;
      if (forInitiative && !effect.includesInitiative) continue;
      const value = effect.rounding === "up" ? Math.ceil(pb / 2) : Math.floor(pb / 2);
      if (!best || value > best.value) best = { source, value };
    }
    return best;
  };

  // ── Perícias ───────────────────────────────────────────────────────────
  const skills: Record<string, SkillValue> = {};
  for (const skill of pack.skills) {
    const contribs: Contribution[] = [{ source: abilitySource(skill.ability), value: mod(skill.ability) }];
    const proficient = skillProfs.has(skill.id);
    const isExpert = proficient && expertise.has(skill.id);
    if (proficient) contribs.push({ source: pbSource, value: pb });
    if (isExpert) contribs.push({ source: expertise.get(skill.id)!, value: pb });
    const half = proficient ? null : halfProficiency(skill.ability);
    if (half) contribs.push(half);
    for (const { effect, source } of collected.granted) {
      if (effect.type === "skill_ability_bonus" && effect.skills.includes(skill.id)) {
        contribs.push({ source, value: Math.max(effect.min, mod(effect.ability)) });
      }
    }
    skills[skill.id] = { ...sum(contribs), proficient, expertise: isExpert, ability: skill.ability };
  }

  const passive = (skillId: string): DerivedValue => {
    const s = skills[skillId];
    const bonuses: Contribution[] = [];
    for (const { effect, source } of collected.granted) {
      if (effect.type === "passive_bonus" && effect.skills.includes(skillId))
        bonuses.push({ source, value: effect.value });
    }
    return sum([
      { source: rule("passive-base", "Base passiva", "Passive base"), value: 10 },
      ...(s?.contributions ?? []),
      ...bonuses,
    ]);
  };

  // ── Pontos de vida ──
  // Nível 1 do personagem: máximo do dado de vida da classe inicial. Demais níveis: rolagem registrada
  // ou valor fixo (média arredondada para cima: d6→4, d8→5, d10→6, d12→7), nas duas edições.
  // A Constituição entra como mod × nível com o valor ATUAL, o que aplica a regra retroativa dos livros.
  const hpContribs: Contribution[] = [];
  collected.resolved.classes.forEach(({ cls, level: classLevel }, i) => {
    if (!cls) return;
    const rolls = state.classes[i]?.hitPointRolls ?? [];
    for (let l = 1; l <= classLevel; l++) {
      const first = i === 0 && l === 1;
      const roll = first ? null : (rolls[i === 0 ? l - 2 : l - 1] ?? null);
      const fixed = cls.hitDie / 2 + 1;
      const [pt, en, value] = first
        ? [
            `${cls.name.pt} nível 1: máximo do d${cls.hitDie}`,
            `${cls.name.en} level 1: max d${cls.hitDie}`,
            cls.hitDie,
          ]
        : roll === null
          ? [`${cls.name.pt} nível ${l}: valor fixo`, `${cls.name.en} level ${l}: fixed value`, fixed]
          : [
              `${cls.name.pt} nível ${l}: rolagem no d${cls.hitDie}`,
              `${cls.name.en} level ${l}: d${cls.hitDie} roll`,
              roll,
            ];
      hpContribs.push({ source: rule(`hp-${cls.id}-${l}`, pt, en), value });
    }
  });
  hpContribs.push({ source: abilitySource("con"), value: mod("con") * level });
  for (const { effect, source } of collected.granted) {
    if (effect.type === "hp_max_per_level") hpContribs.push({ source, value: effect.value * level });
  }

  // ── Equipamento (M18) ──────────────────────────────────────────────────
  const equipment = resolveEquipment(state, pack, abilities.str.total);
  const armorProfs = new Set(armor.list().map((a) => a.id));
  const untrained =
    [equipment.armor, equipment.shield].find(
      (e) => e && !armorProfs.has(ARMOR_PROFICIENCY[e.item.category]),
    ) ?? null;
  const mediumMastery = collected.granted.some((g) => g.effect.type === "medium_armor_mastery");
  const stealthArmor =
    equipment.armor?.item.stealthDisadvantage &&
    !(mediumMastery && equipment.armor.item.category === "medium")
      ? equipment.armor
      : null;

  // ── Classe de Armadura ─────────────────────────────────────────────────
  const unarmored = {
    formula: { pt: "Sem armadura: 10 + DES", en: "Unarmored: 10 + DEX" },
    contribs: [
      { source: rule("ac-base", "Base sem armadura", "Unarmored base"), value: 10 },
      { source: abilitySource("dex"), value: mod("dex") },
    ] as Contribution[],
  };
  const candidates = [unarmored];
  for (const { effect, source } of collected.granted) {
    if (effect.type !== "ac_base_formula") continue;
    // Fórmulas "sem armadura" (Defesa sem Armadura etc.) só valem sem armadura; algumas sem escudo.
    if (equipment.armor || (equipment.shield && !effect.allowsShield)) continue;
    const label = effect.abilities.map((a) => a.toUpperCase()).join(" + ");
    candidates.push({
      formula: {
        pt: `${source.name.pt}: ${effect.base} + ${label}`,
        en: `${source.name.en}: ${effect.base} + ${label}`,
      },
      contribs: [
        { source, value: effect.base },
        ...effect.abilities.map((a) => ({ source: abilitySource(a), value: mod(a) })),
      ],
    });
  }
  let bestAc = candidates.reduce((best, c) => (sum(c.contribs).total > sum(best.contribs).total ? c : best));
  if (equipment.armor) {
    const a = equipment.armor.item;
    // Maestria em Armadura Média (2014): DES até +3 com armadura média.
    const maxDex = a.maxDex !== null && mediumMastery && a.category === "medium" ? 3 : a.maxDex;
    const dex = a.dexBonus ? (maxDex === null ? mod("dex") : Math.min(mod("dex"), maxDex)) : null;
    const contribs: Contribution[] = [{ source: equipment.armor.source, value: a.baseAc }];
    if (dex !== null) contribs.push({ source: abilitySource("dex"), value: dex });
    for (const { effect, source } of collected.granted) {
      if (effect.type === "armor_ac_bonus") contribs.push({ source, value: effect.value });
    }
    const dexLabel = dex === null ? "" : maxDex === null ? " + DES" : ` + DES (máx. ${maxDex})`;
    const dexLabelEn = dex === null ? "" : maxDex === null ? " + DEX" : ` + DEX (max ${maxDex})`;
    bestAc = {
      formula: {
        pt: `${equipment.armor.name.pt}: ${a.baseAc}${dexLabel}`,
        en: `${equipment.armor.name.en}: ${a.baseAc}${dexLabelEn}`,
      },
      contribs,
    };
  }
  if (equipment.shield) {
    bestAc = {
      formula: { pt: `${bestAc.formula.pt} + escudo`, en: `${bestAc.formula.en} + shield` },
      contribs: [
        ...bestAc.contribs,
        { source: equipment.shield.source, value: equipment.shield.item.baseAc },
      ],
    };
  }

  // ── Iniciativa, deslocamento, sentidos ─────────────────────────────────
  const abilityChecks = Object.fromEntries(
    ABILITIES.map((a) => {
      const half = halfProficiency(a);
      return [a, sum([{ source: abilitySource(a), value: mod(a) }, ...(half ? [half] : [])])];
    }),
  ) as Record<Ability, DerivedValue>;
  const initiativeHalf = halfProficiency("dex", true);
  const initiative = sum([
    { source: abilitySource("dex"), value: mod("dex") },
    ...(initiativeHalf ? [initiativeHalf] : []),
    ...collected.granted.flatMap(({ effect, source }) =>
      effect.type === "initiative_bonus" ? [{ source, value: effect.value }] : [],
    ),
  ]);

  const race = collected.resolved.race;
  let speed = sum(
    race ? [{ source: { kind: "race", id: race.id, name: race.name }, value: race.speedFt }] : [],
  );
  for (const { effect, source } of collected.granted) {
    if (effect.type === "speed_set") speed = sum([{ source, value: effect.valueFt }]);
  }
  const CONDITION: Record<string, Name> = {
    "no-heavy-armor": { pt: "sem armadura pesada", en: "no heavy armor" },
    "unarmored-no-shield": { pt: "sem armadura e sem escudo", en: "no armor or shield" },
  };
  const speedBonuses: Contribution[] = [];
  const heavy = equipment.armor?.item.category === "heavy";
  for (const { effect, source } of collected.granted) {
    if (effect.type !== "speed_bonus") continue;
    // Desde o M18 a condição de equipamento é verificada de verdade (inventário).
    if (effect.condition === "no-heavy-armor" && heavy) continue;
    if (effect.condition === "unarmored-no-shield" && (equipment.armor || equipment.shield)) continue;
    const cond = effect.condition ? CONDITION[effect.condition]! : null;
    const name = cond
      ? { pt: `${source.name.pt} (${cond.pt})`, en: `${source.name.en} (${cond.en})` }
      : source.name;
    speedBonuses.push({ source: { ...source, name }, value: effect.steps[0]![1] });
  }
  // Armadura pesada sem a Força mínima: −3 m (as duas edições), exceto Anão de 2014.
  if (
    equipment.armor &&
    equipment.armor.item.strMin > abilities.str.total &&
    !collected.granted.some((g) => g.effect.type === "ignore_heavy_armor_speed_penalty")
  ) {
    speedBonuses.push({
      source: {
        ...equipment.armor.source,
        name: {
          pt: `${equipment.armor.name.pt} (exige FOR ${equipment.armor.item.strMin})`,
          en: `${equipment.armor.name.en} (requires STR ${equipment.armor.item.strMin})`,
        },
      },
      value: -10,
    });
  }
  speed = sum([...speed.contributions, ...speedBonuses]);

  let darkvisionFt: number | null = null;
  for (const { effect } of collected.granted) {
    if (effect.type === "sense" && effect.sense === "darkvision")
      darkvisionFt = Math.max(darkvisionFt ?? 0, effect.rangeFt);
  }

  const resources = deriveResources(state, collected, abilities);

  // ── Condições e Exaustão (M15) ──────────────────────────────────────────
  const rage = deriveRage(state, collected);
  const suspended = suspendedByRage(state, collected, activeConditions(state));
  const conditionImmunities = collected.granted.flatMap(({ effect, source }) =>
    effect.type === "condition_immunity" ? effect.conditions.map((id) => ({ id, source })) : [],
  );
  const conditions = suspended.conditions.filter((c) => !conditionImmunities.some((i) => i.id === c.rule.id));
  if (rage) rage.suspended = suspended.suspended;
  const exhaustion = exhaustionOf(state);
  const exSource = exhaustionSource(exhaustion.level);
  // Valores passivos: os dois livros mandam somar 5 com vantagem e subtrair 5 com desvantagem nesses
  // testes. A penalidade de Exaustão de 2024 reduz o RESULTADO de um Teste de D20 (rolado) e por isso
  // não entra no passivo — decisão documentada em condicoes-m15.md.
  const checkAdv: SourceRef[] = [];
  const checkDis: SourceRef[] = [];
  for (const c of conditions) {
    for (const m of c.rule.modes)
      if (m.scope.kind === "check") (m.mode === "advantage" ? checkAdv : checkDis).push(c.source);
  }
  if (exhaustion.checksDisadvantage) checkDis.push(exSource);
  const passiveShift: Contribution[] =
    checkAdv.length && !checkDis.length
      ? [{ source: checkAdv[0]!, value: 5 }]
      : checkDis.length && !checkAdv.length
        ? [{ source: checkDis[0]!, value: -5 }]
        : [];
  const passives = {
    perception: sum([...passive("perception").contributions, ...passiveShift]),
    investigation: sum([...passive("investigation").contributions, ...passiveShift]),
    insight: sum([...passive("insight").contributions, ...passiveShift]),
  };
  const penalize = <T extends DerivedValue>(v: T): T =>
    exhaustion.d20Penalty
      ? { ...v, ...sum([...v.contributions, { source: exSource, value: -exhaustion.d20Penalty }]) }
      : v;
  for (const id of Object.keys(skills)) skills[id] = penalize(skills[id]!);
  for (const a of ABILITIES) {
    savingThrows[a] = penalize(savingThrows[a]);
    abilityChecks[a] = penalize(abilityChecks[a]);
  }
  const initiativeFinal = penalize(initiative);

  if (exhaustion.speed.kind === "half") {
    speed = sum([
      ...speed.contributions,
      { source: exSource, value: -(speed.total - Math.floor(speed.total / 2)) },
    ]);
  } else if (exhaustion.speed.kind === "minus") {
    speed = sum([
      ...speed.contributions,
      { source: exSource, value: -Math.min(speed.total, exhaustion.speed.ft) },
    ]);
  }
  const stopped = conditions.find((c) => c.rule.speedZero);
  const zeroSource = stopped?.source ?? (exhaustion.speed.kind === "zero" ? exSource : null);
  if (zeroSource && speed.total > 0)
    speed = sum([...speed.contributions, { source: zeroSource, value: -speed.total }]);

  let hitPointsMax = sum(hpContribs);
  if (exhaustion.hpMaxHalved) {
    hitPointsMax = sum([
      ...hpContribs,
      { source: exSource, value: -(hitPointsMax.total - Math.floor(hitPointsMax.total / 2)) },
    ]);
  }

  // ── Homebrew e ajustes manuais (M21): bônus nos valores finais, depois as sobrescritas ──
  const plus = <T extends DerivedValue>(v: T, ...targets: Parameters<typeof contributionsFor>[1][]): T => {
    const extra = targets.flatMap((t) => contributionsFor(hb, t));
    return extra.length ? { ...v, ...sum([...v.contributions, ...extra]) } : v;
  };
  const overrides = state.homebrew.overrides;
  const hpFinal = applyOverride(plus(hitPointsMax, "hp-max"), overrides.hitPointsMax);
  const acBase = { ...sum(bestAc.contribs), formula: bestAc.formula };
  // Cobertura (§9): meia +2, três quartos +5 na CA e na resistência de Destreza (as duas edições).
  const coverBonus = COVER_BONUS[state.cover];
  const coverSource = rule(`cover-${state.cover}`, COVER_NAMES[state.cover], COVER_NAMES[state.cover]);
  const withCover = <T extends DerivedValue>(v: T): T =>
    coverBonus ? { ...v, ...sum([...v.contributions, { source: coverSource, value: coverBonus }]) } : v;
  const acFinal = form
    ? withCover({
        ...applyOverride(sum([{ source: form.source, value: form.beast.ac }]), undefined),
        formula: { pt: `CA da forma (${form.beast.name.pt})`, en: `Form AC (${form.beast.name.en})` },
      })
    : withCover(applyOverride(plus(acBase, "ac"), overrides.armorClass));
  const initiativeOut = applyOverride(plus(initiativeFinal, "initiative"), overrides.initiative);
  // Deslocamento zerado por condição continua zero: o bônus Homebrew não "solta" o personagem.
  const speedOut = form
    ? applyOverride(sum([{ source: form.source, value: form.beast.speed.walk }]), undefined)
    : applyOverride(speed.total > 0 ? plus(speed, "speed") : speed, overrides.speedFt);
  for (const a of ABILITIES) savingThrows[a] = plus(savingThrows[a], "save:all", `save:${a}`);
  // Forma Selvagem: se o bloco da fera tiver um bônus maior de perícia ou salvaguarda, vale o da fera.
  if (form) {
    for (const [id, bonus] of form.beast.skills)
      if (skills[id] && bonus > skills[id]!.total)
        skills[id] = { ...skills[id]!, ...sum([{ source: form.source, value: bonus }]) };
    for (const [a, bonus] of form.beast.saves)
      if (bonus > savingThrows[a].total)
        savingThrows[a] = { ...savingThrows[a], ...sum([{ source: form.source, value: bonus }]) };
  }
  savingThrows.dex = withCover(savingThrows.dex);
  for (const id of Object.keys(skills)) {
    skills[id] = plus(skills[id]!, `skill:${id}` as Parameters<typeof contributionsFor>[1]);
  }
  passives.perception = plus(passives.perception, "skill:perception");
  passives.investigation = plus(passives.investigation, "skill:investigation");
  passives.insight = plus(passives.insight, "skill:insight");

  const spellcasting = deriveSpellcasting(
    state,
    pack,
    collected,
    abilities,
    pb,
    exhaustion,
    exSource,
    untrained?.source ?? null,
  );
  spellcasting.classes = spellcasting.classes.map((c) => ({
    ...c,
    saveDc: plus(c.saveDc, "spell-dc"),
    attack: plus(c.attack, "spell-attack"),
  }));
  const attacks = deriveAttacks(
    state,
    collected,
    Object.fromEntries(ABILITIES.map((a) => [a, abilities[a].total])) as Record<Ability, number>,
    pb,
    exhaustion,
    exSource,
    { equipment, weaponProficiencies: weapons.map((w) => w.weapon) },
  ).map((line) => ({
    ...line,
    toHit: plus(line.toHit, "attack"),
    damage: line.damage && { ...line.damage, modifier: plus(line.damage.modifier, "damage") },
  }));
  const attacksOut = featureAttackExtras(
    form ? beastAttacks(form.beast, form.source, state.edition) : barbarianAttacks(attacks, collected, rage),
    collected,
    state.edition,
  );
  const overridden: Array<[OverrideKey, OverriddenValue]> = [
    ["hitPointsMax", hpFinal],
    ["armorClass", acFinal],
    ["initiative", initiativeOut],
    ["speedFt", speedOut],
  ];
  const homebrewIssues: ValidationIssue[] = [
    ...overridden.flatMap(([key, v]): ValidationIssue[] =>
      v.official
        ? [
            {
              severity: "warning",
              code: "manual-override",
              path: `homebrew.overrides.${key}`,
              message: `${OVERRIDE_LABELS[key].pt}: ${key === "speedFt" ? `${v.total} pés` : v.total} (Ajuste manual) — o valor oficial seria ${key === "speedFt" ? `${v.official.total} pés` : v.official.total}.`,
            },
          ]
        : [],
    ),
    ...(hb.length
      ? [
          {
            severity: "warning" as const,
            code: "homebrew-in-use",
            path: "homebrew",
            message: `Fora das regras oficiais: ${[...new Set(hb.map((m) => m.source.name.pt))].join("; ")}.`,
          },
        ]
      : []),
  ];

  return {
    edition: state.edition,
    level,
    abilities,
    proficiencyBonus: pbValue,
    savingThrows,
    abilityChecks,
    skills,
    passive: passives,
    hitPointsMax: hpFinal,
    hitDice: hitDiceOf(state, collected),
    resources,
    equipment: {
      ...equipment,
      stealthDisadvantage: stealthArmor?.source ?? null,
      untrained: untrained?.source ?? null,
    },
    spellcasting,
    attacks: attacksOut,
    conditions,
    exhaustion,
    dead: exhaustion.dead
      ? DEATH_REASONS.exhaustion
      : state.death.dead
        ? DEATH_REASONS[state.death.dead]
        : null,
    health: { status: healthStatus(state), successes: state.death.successes, failures: state.death.failures },
    armorClass: acFinal,
    initiative: initiativeOut,
    speedFt: speedOut,
    darkvisionFt,
    proficiencies: { armor: armor.list(), weapons, tools: tools.list(), languages: languages.list() },
    feats: collected.feats.map(({ feat, variant, source }) => ({
      id: feat.id,
      variant,
      name: feat.name,
      source,
    })),
    pending: collected.pending,
    manual: collected.manual,
    damageDefenses: damageDefenses(state, collected, conditions),
    attacksPerAction: attacksPerAction(collected),
    rage,
    wildShape: wild,
    conditionImmunities,
    evasion: collected.granted.find((g) => g.effect.type === "evasion")?.source ?? null,
    fontOfMagic: (() => {
      const g = collected.granted.find((x) => x.effect.type === "font_of_magic");
      if (!g || g.effect.type !== "font_of_magic") return null;
      const e = g.effect;
      return {
        resourceId: e.resource,
        costs: e.costs,
        minLevel: e.minLevel ?? null,
        createSlot: e.createSlot,
        convertSlot: e.convertSlot,
        classLevel: g.classLevel ?? 1,
        source: g.source,
      };
    })(),
    reliableTalent: (() => {
      const g = collected.granted.find((x) => x.effect.type === "reliable_talent");
      return g && g.effect.type === "reliable_talent" ? { value: g.effect.value, source: g.source } : null;
    })(),
    classActions: deriveClassActions(
      collected,
      resources,
      abilities,
      spellcasting.classes,
      featureDcs(collected, abilities, pb),
    ),
    initiativeRestores: initiativeRestoresOf(collected),
    songOfRest: songOfRestOf(collected),
    slotRecovery: slotRecoverable(collected),
    featureDcs: featureDcs(collected, abilities, pb),
    maneuvers: collected.granted
      .filter((g) => g.effect.type === "maneuver")
      .map((g) => ({ id: g.source.id, name: g.source.name, source: g.source })),
    issues: [
      ...validate(state, pack, collected),
      ...hitPointIssues(state, hpFinal.total),
      // Iniciado em Magia chegou depois de muitas fichas existirem: faltar a lista ou o atributo é
      // aviso (como na Maestria em Arma) — a ficha salva e a aba Magias pede a escolha.
      ...spellcasting.featSetup
        .filter((f) => !f.ready && state.edition === pack.edition)
        .map((f): ValidationIssue => ({
          severity: "warning",
          code: "feat-spells-missing",
          path: `featSpells.${f.key}`,
          message: `${f.name.pt}: escolha ${f.list === null ? "a lista de magias" : "o atributo de conjuração"} para usar as magias do talento.`,
        })),
      ...homebrewIssues,
      ...equipment.issues,
      ...multiclassChecks(state, pack, abilities)
        .filter((c) => !c.ok)
        .map((c): ValidationIssue => ({
          severity: "error",
          code: "multiclass-prerequisite",
          path: "classes",
          message: prerequisiteMessage(c),
        })),
    ],
  };
}

const COVER_BONUS = { none: 0, half: 2, "three-quarters": 5, total: 0 } as const;
const COVER_NAMES = {
  none: "Sem cobertura",
  half: "Meia cobertura",
  "three-quarters": "Cobertura de três quartos",
  total: "Cobertura total",
} as const;

export interface DamageDefense {
  defense: "resistance" | "immunity" | "vulnerability";
  types: DamageType[] | "all";
  /** Só vale nesta situação (ex.: "em Fúria"): o jogador marca na hora do dano. */
  when: string | null;
  source: SourceRef;
  /** Chave estável (para marcar as que dependem da situação). */
  key: string;
}

/** Defesas a dano: das características (efeitos), da condição Petrificado e as anotadas à mão. */
function damageDefenses(
  state: CharacterState,
  collected: Collected,
  conditions: ActiveCondition[],
): DamageDefense[] {
  const out: DamageDefense[] = [];
  collected.granted.forEach(({ effect, source }, i) => {
    if (effect.type !== "damage_defense") return;
    out.push({
      defense: effect.defense,
      types: effect.types,
      when: effect.when,
      source,
      key: `${source.id}#${i}`,
    });
  });
  // Resistência pela opção de outra escolha (Proteção Natural 2024: pelo terreno).
  collected.granted.forEach(({ effect, source }, i) => {
    if (effect.type !== "damage_defense_by_choice") return;
    const picked = state.choices[effect.choiceId]?.[0];
    const type = picked ? effect.map[picked] : undefined;
    if (type)
      out.push({ defense: effect.defense, types: [type], when: null, source, key: `${source.id}#${i}` });
  });
  // Petrificado: "resistência a todo dano" (LdJ 2014 e 2024).
  const petrified = conditions.find((c) => c.rule.id === "petrified");
  if (petrified)
    out.push({
      defense: "resistance",
      types: "all",
      when: null,
      source: { kind: "condition", id: "petrified", name: { pt: "Petrificado", en: "Petrified" } },
      key: "condition/petrified",
    });
  for (const d of state.damageDefenses)
    out.push({
      defense: d.defense,
      types: d.type === "all" ? "all" : [d.type],
      when: null,
      source: {
        kind: "manual",
        id: `manual-defense-${d.id}`,
        name: { pt: d.note ? `Ajuste manual: ${d.note}` : "Ajuste manual", en: "Manual adjustment" },
      },
      key: `manual/${d.id}`,
    });
  return out;
}

/** Ataque Extra: vale o maior (as características de Ataque Extra de classes diferentes não somam). */
function attacksPerAction(collected: Collected): DerivedSheet["attacksPerAction"] {
  let best: DerivedSheet["attacksPerAction"] = { count: 1, source: null };
  for (const { effect, source } of collected.granted)
    if (effect.type === "extra_attack" && effect.attacks > best.count)
      best = { count: effect.attacks, source };
  return best;
}

/** CD de característica: 8 + bônus de proficiência + o melhor dos atributos listados. */
function featureDcs(
  collected: Collected,
  abilities: Record<Ability, AbilityScore>,
  pb: number,
): DerivedSheet["featureDcs"] {
  const out: DerivedSheet["featureDcs"] = [];
  for (const { effect, source } of collected.granted) {
    if (effect.type !== "feature_dc" || out.some((d) => d.id === effect.id)) continue;
    const best = effect.abilities.reduce((a, b) => (abilities[b].modifier > abilities[a].modifier ? b : a));
    out.push({
      id: effect.id,
      name: effect.name,
      source,
      value: sum([
        { source: rule("dc-base", "Base", "Base"), value: 8 },
        { source: rule("proficiency-bonus", "Bônus de proficiência", "Proficiency bonus"), value: pb },
        { source: abilitySource(best), value: abilities[best].modifier },
      ]),
    });
  }
  return out;
}

/** Dados de vida por classe, com os gastos (por tamanho de dado, nunca acima do total). */
function hitDiceOf(state: CharacterState, collected: Collected): DerivedSheet["hitDice"] {
  const left = new Map(Object.entries(state.hitDiceSpent));
  return collected.resolved.classes.flatMap(({ cls, level: count }) => {
    if (!cls) return [];
    const key = `d${cls.hitDie}`;
    const spent = Math.min(count, left.get(key) ?? 0);
    left.set(key, (left.get(key) ?? 0) - spent);
    return [{ classId: cls.id, die: cls.hitDie, count, spent, available: count - spent }];
  });
}

/**
 * Recursos: o máximo vem da tabela (pelo nível da classe), de um modificador ou do nível × fator.
 * O mesmo recurso concedido duas vezes (multiclasse, v0.4) fica com o maior máximo.
 */
function deriveResources(
  state: CharacterState,
  collected: Collected,
  abilities: Record<Ability, AbilityScore>,
): SheetResource[] {
  const byId = new Map<string, SheetResource>();
  for (const { effect, source, classLevel } of collected.granted) {
    if (effect.type !== "resource") continue;
    const level = classLevel ?? characterLevel(state);
    let max: number | null;
    let contributions: Contribution[];
    const m = effect.max;
    if (m.kind === "table") {
      const step = m.steps.filter(([l]) => l <= level).at(-1);
      if (!step) continue; // ainda não liberado neste nível
      max = step[1];
      contributions = max === null ? [] : [{ source, value: max }];
    } else if (m.kind === "ability") {
      const mod = abilities[m.ability].modifier;
      const raw = mod + m.plus;
      max = Math.max(m.min, raw);
      contributions = [
        ...(m.plus ? [{ source, value: m.plus }] : []),
        { source: abilitySource(m.ability), value: mod },
        ...(raw < m.min
          ? [{ source: rule("resource-minimum", "Mínimo", "Minimum"), value: m.min - raw }]
          : []),
      ];
    } else if (m.kind === "proficiency") {
      max = proficiencyBonus(characterLevel(state));
      contributions = [
        { source: rule("proficiency-bonus", "Bônus de proficiência", "Proficiency bonus"), value: max },
      ];
    } else {
      max = level * m.multiplier;
      contributions = [{ source, value: max }];
    }
    const shortRest =
      effect.shortRestAllFromLevel !== undefined && level >= effect.shortRestAllFromLevel
        ? "all"
        : effect.shortRest;
    const used = max === null ? 0 : Math.min(max, state.resources[effect.id] ?? 0);
    const die = effect.die?.filter(([l]) => l <= level).at(-1)?.[1];
    const entry: SheetResource = {
      id: effect.id,
      name: effect.name,
      unit: effect.unit,
      max,
      maxContributions: contributions,
      used,
      available: max === null ? null : max - used,
      shortRest,
      longRest: "all",
      source,
      ...(die ? { die } : {}),
    };
    const prev = byId.get(effect.id);
    if (!prev || (prev.max !== null && (max === null || max > prev.max))) byId.set(effect.id, entry);
  }
  return [...byId.values()];
}

/** PV atuais devem ficar entre 0 e o máximo calculado; PV temporários não somam ao máximo (SRD). */
function hitPointIssues(state: CharacterState, max: number): ValidationIssue[] {
  const current = state.hitPoints.current;
  if (current === null || (current >= 0 && current <= max)) return [];
  return [
    {
      severity: "error",
      code: "hp-out-of-range",
      path: "hitPoints.current",
      message: `PV atuais devem ficar entre 0 e ${max} (máximo).`,
    },
  ];
}

export type { Collected };
