import type { Ability, Name, WeaponProficiency } from "@dnd/content-schema";
import { abilityModifier } from "../core/abilities";
import { rule, sum, type Contribution, type DerivedValue, type SourceRef } from "../core/contributions";
import { parseDice, DiceExpressionError, type Rng } from "../dice";
import type { ExhaustionEffects } from "../rulesets/conditions";
import type { Collected } from "./collect";
import { weaponProficient, type EquipmentSummary } from "./equipment";
import { masteredWeapons, masteryInfo, type MasteryInfo } from "./mastery";
import type { CharacterState } from "./state";
import { rollFree, type D20RollResult, type ExpressionRollResult } from "./rolls";

/**
 * Ataques da ficha (prompt mestre §9, marco M17). Até o inventário (v0.4): o ataque desarmado das
 * regras e ataques personalizados ("Ajuste manual"). Regras conferidas nos dois livros:
 * - desarmado: FOR + bônus de proficiência para acertar; dano 1 + FOR (Contundente), nas duas edições;
 * - Artes Marciais (Monge): FOR ou DES e o dado da tabela no lugar do 1;
 * - crítico: 20 natural (ou a margem do Crítico Aprimorado/Superior nos ataques com arma);
 *   "jogue todos os dados de dano duas vezes" e some os modificadores uma vez.
 */
export interface AttackLine {
  id: string;
  name: Name;
  /** "unarmed" = das regras; "weapon" = arma equipada; "custom" = ajuste manual; "beast" = Forma Selvagem. */
  origin: "unarmed" | "weapon" | "custom" | "beast";
  kind: "weapon" | "spell" | "other";
  /** Atributo do ataque (armadura sem proficiência afeta ataques de FOR/DES). */
  ability: Ability | null;
  toHit: DerivedValue;
  damage: {
    /** Dados de dano (vazio quando o dano é fixo ou inexistente). */
    dice: string;
    /** Parte fixa (ex.: o 1 do desarmado sem Artes Marciais). */
    fixed: number;
    modifier: DerivedValue;
    type: string;
    /** Combate com Armas Grandes: 1 e 2 nos dados da arma rolam de novo (2014) ou valem 3 (2024). */
    lowDice?: { mode: "reroll" | "min3"; source: SourceRef };
    /** Crítico Brutal (2014): dados de arma a mais no crítico. */
    critExtra?: { count: number; source: SourceRef };
    /** Dados extras ligados pelo jogador (Golpe Brutal, Frenesi): dobram no crítico. */
    extra?: Array<{ dice: string; source: SourceRef }>;
  } | null;
  /** Golpe poderoso (Mestre de Armas Grandes 2014): −5 no ataque e +10 no dano, se o jogador quiser. */
  power?: { toHit: number; damage: number; source: SourceRef };
  /** Ataque de ação bônus (mão inábil com duas armas leves). */
  bonusAction?: boolean;
  /** Corpo a corpo (desarmado e armas sem "à distância"): serve para ataque de oportunidade. */
  melee?: boolean;
  /** Arma de acuidade (Ataque Furtivo). */
  finesse?: boolean;
  /** Golpe Brutal (Bárbaro 2024) disponível neste ataque: abre mão da vantagem e soma d10s. */
  brutal?: {
    dice: string;
    source: SourceRef;
    two: boolean;
    effects: Array<{ name: Name; summary: string }>;
  };
  /** Frenesi (Berserker 2024) disponível: d6s extras no primeiro acerto com Força do turno. */
  frenzy?: { dice: string; source: SourceRef };
  /** Golpe Brutal ligado: a rolagem não recebe a vantagem do Ataque Imprudente. */
  forgoReckless?: boolean;
  /** Dano extra opcional de características, uma vez por turno (Golpe Divino do Clérigo). */
  extras?: Array<{ id: string; name: Name; dice: string; damageType: string; source: SourceRef }>;
  /** Menor resultado natural do d20 que é crítico (20, ou 19/18 com Crítico Aprimorado/Superior). */
  critMin: number;
  critSource: SourceRef | null;
  note: string;
  /** Item do inventário que gera o ataque (armas equipadas). */
  sourceRef?: SourceRef;
  /**
   * Maestria da arma (só 2024), quando o personagem a liberou com Maestria em Arma. Armas cuja
   * maestria o personagem não tem não trazem nada aqui.
   */
  mastery?: MasteryInfo;
}

/** Tipos de dano em português, com os nomes de cada livro (2014: "concussão", "frio", "fogo"…). */
const DAMAGE_PT: Record<"2014" | "2024", Record<string, string>> = {
  "2014": {
    acid: "ácido",
    bludgeoning: "concussão",
    cold: "frio",
    fire: "fogo",
    force: "energia",
    lightning: "elétrico",
    necrotic: "necrótico",
    piercing: "perfurante",
    poison: "veneno",
    psychic: "psíquico",
    radiant: "radiante",
    slashing: "cortante",
    thunder: "trovejante",
  },
  "2024": {
    acid: "Ácido",
    bludgeoning: "Contundente",
    cold: "Gélido",
    fire: "Ígneo",
    force: "Energético",
    lightning: "Elétrico",
    necrotic: "Necrótico",
    piercing: "Perfurante",
    poison: "Venenoso",
    psychic: "Psíquico",
    radiant: "Radiante",
    slashing: "Cortante",
    thunder: "Trovejante",
  },
};
export const damageTypeName = (edition: "2014" | "2024", type: string): string =>
  DAMAGE_PT[edition][type] ?? type;
/** Pés → metros como nos livros em português (1,5 m a cada 5 pés). */
const feetText = (ft: number) => `${((ft / 5) * 1.5).toLocaleString("pt-BR")} m`;

const MANUAL: SourceRef = rule("manual-adjustment", "Ajuste manual", "Manual adjustment");
const PB_SOURCE = rule("proficiency-bonus", "Bônus de proficiência", "Proficiency bonus");
const ABILITY_NAMES: Record<Ability, Name> = {
  str: { pt: "Força", en: "Strength" },
  dex: { pt: "Destreza", en: "Dexterity" },
  con: { pt: "Constituição", en: "Constitution" },
  int: { pt: "Inteligência", en: "Intelligence" },
  wis: { pt: "Sabedoria", en: "Wisdom" },
  cha: { pt: "Carisma", en: "Charisma" },
};
const abilitySource = (a: Ability): SourceRef => ({ kind: "ability", id: a, name: ABILITY_NAMES[a] });

/** Expressão de dano válida: só dados (sem "manter maiores") e números. Lança DiceExpressionError. */
export function checkDamageDice(expr: string): void {
  if (!expr.trim()) return;
  for (const t of parseDice(expr)) {
    if (t.type === "dice" && t.keep) throw new DiceExpressionError("Dano não usa “manter maiores/menores”.");
  }
}

export function deriveAttacks(
  state: CharacterState,
  collected: Collected,
  scores: Record<Ability, number>,
  pb: number,
  exhaustion: ExhaustionEffects,
  exhaustionSource: SourceRef,
  gear: { equipment: EquipmentSummary; weaponProficiencies: WeaponProficiency[] },
): AttackLine[] {
  const mod = (a: Ability) => abilityModifier(scores[a]);
  const penalty: Contribution[] = exhaustion.d20Penalty
    ? [{ source: exhaustionSource, value: -exhaustion.d20Penalty }]
    : [];

  let crit: { min: number; source: SourceRef } | null = null;
  let martial: { abilities: Ability[]; die: number; source: SourceRef } | null = null;
  for (const { effect, source, classLevel } of collected.granted) {
    if (effect.type === "crit_range" && (!crit || effect.min < crit.min)) crit = { min: effect.min, source };
    if (effect.type === "unarmed_strike") {
      const level = classLevel ?? 1;
      const step = effect.die.filter(([l]) => l <= level).at(-1);
      if (step) martial = { abilities: effect.abilities, die: step[1], source };
    }
  }
  const weaponCrit = { critMin: crit?.min ?? 20, critSource: crit?.source ?? null };
  const mastered =
    state.edition === "2024" ? masteredWeapons(collected, state) : new Map<string, SourceRef>();

  const unarmedAbility: Ability = martial
    ? martial.abilities.reduce((best, a) => (mod(a) > mod(best) ? a : best), martial.abilities[0]!)
    : "str";
  const unarmed: AttackLine = {
    id: "unarmed-strike",
    name: { pt: "Ataque desarmado", en: "Unarmed Strike" },
    origin: "unarmed",
    kind: "weapon",
    ability: unarmedAbility,
    toHit: sum([
      { source: abilitySource(unarmedAbility), value: mod(unarmedAbility) },
      { source: PB_SOURCE, value: pb },
      ...penalty,
    ]),
    damage: {
      dice: martial ? `1d${martial.die}` : "",
      fixed: martial ? 0 : 1,
      modifier: sum([{ source: abilitySource(unarmedAbility), value: mod(unarmedAbility) }]),
      type: damageTypeName(state.edition, "bludgeoning"),
    },
    ...weaponCrit,
    melee: true,
    note: martial ? `${martial.source.name.pt}: d${martial.die}` : "",
  };

  // ── Armas equipadas (M18) ──
  const archery = collected.granted.filter((g) => g.effect.type === "ranged_weapon_attack_bonus");
  const dueling = collected.granted.filter((g) => g.effect.type === "one_handed_melee_damage_bonus");
  const gwf = collected.granted.find((g) => g.effect.type === "great_weapon_fighting");
  const twf = collected.granted.find((g) => g.effect.type === "two_weapon_fighting");
  const power = collected.granted.find((g) => g.effect.type === "heavy_weapon_power");
  const onlyWeapon = gear.equipment.weapons.length === 1;
  const hasShield = gear.equipment.shield !== null;
  // Artes Marciais do Monge (B-18): só a da classe (não o Especialista em Briga), sem armadura nem escudo.
  const monk =
    martial && martial.source.id.endsWith("/martial-arts") && !gear.equipment.armor && !hasShield
      ? martial
      : null;
  // Duas armas leves corpo a corpo equipadas: dá para atacar com a outra como ação bônus.
  const dualLight =
    gear.equipment.weapons.length === 2 &&
    gear.equipment.weapons.every((w) => !w.item.ranged && w.item.properties.includes("light"));
  const weaponLines = gear.equipment.weapons.flatMap(({ entry, item, name, source }): AttackLine[] => {
    const thrownOrMelee = !item.ranged;
    const finesse = item.properties.includes("finesse");
    const monkWeapon = monk !== null && isMonkWeapon(item, state.edition);
    // Distância (que não seja arremesso) usa DES; acuidade e arma de monge escolhem o melhor; o resto, FOR.
    const ability: Ability = item.ranged
      ? "dex"
      : (finesse || monkWeapon) && mod("dex") > mod("str")
        ? "dex"
        : "str";
    const proficient = weaponProficient(item, gear.weaponProficiencies);
    const toHit: Contribution[] = [{ source: abilitySource(ability), value: mod(ability) }];
    if (proficient) toHit.push({ source: PB_SOURCE, value: pb });
    if (item.ranged)
      for (const g of archery)
        if (g.effect.type === "ranged_weapon_attack_bonus")
          toHit.push({ source: g.source, value: g.effect.value });
    toHit.push(...penalty);
    const twoHanded = item.properties.includes("two-handed");
    const heavy = item.properties.includes("heavy");
    const line = (suffix: string, dice: string, oneHanded: boolean, offHand = false): AttackLine => {
      // Mão inábil (duas armas leves): o modificador de atributo só entra no dano se for negativo,
      // a não ser com o estilo Combate com Duas Armas.
      const abilityDamage = offHand && !twf ? Math.min(0, mod(ability)) : mod(ability);
      const dmg: Contribution[] = [{ source: abilitySource(ability), value: abilityDamage }];
      if (thrownOrMelee && oneHanded && onlyWeapon) {
        for (const g of dueling)
          if (g.effect.type === "one_handed_melee_damage_bonus")
            dmg.push({ source: g.source, value: g.effect.value });
      }
      // Combate com Armas Grandes: arma corpo a corpo empunhada com as duas mãos.
      const bothHands = thrownOrMelee && !oneHanded && !offHand;
      const lowDice =
        bothHands && gwf?.effect.type === "great_weapon_fighting"
          ? { mode: gwf.effect.mode, source: gwf.source }
          : undefined;
      const names: Record<string, Name> = {
        "-2h": { pt: `${name.pt} (duas mãos)`, en: `${name.en} (two-handed)` },
        "-off": { pt: `${name.pt} (mão inábil)`, en: `${name.en} (off-hand)` },
      };
      return {
        id: `item-${entry.uid}${suffix}`,
        name: names[suffix] ?? name,
        ...(offHand ? { bonusAction: true } : {}),
        ...(power && heavy && thrownOrMelee && proficient && !offHand
          ? { power: { toHit: -5, damage: 10, source: power.source } }
          : {}),
        origin: "weapon",
        kind: "weapon",
        melee: !item.ranged,
        finesse,
        ability,
        toHit: sum(toHit),
        damage: item.damage
          ? {
              dice,
              fixed: 0,
              modifier: sum(dmg),
              type: damageTypeName(state.edition, item.damage.type),
              ...(lowDice ? { lowDice } : {}),
            }
          : null,
        ...weaponCrit,
        note: [
          proficient ? "" : "sem proficiência",
          item.rangeFt
            ? `alcance ${feetText(item.rangeFt.normal)}${item.rangeFt.long ? `/${feetText(item.rangeFt.long)}` : ""}`
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
        sourceRef: source,
        ...(item.mastery && mastered.has(item.id)
          ? { mastery: masteryInfo(item.mastery, mod(ability), pb, mastered.get(item.id)!) }
          : {}),
      };
    };
    if (!item.damage) return [line("", "", !twoHanded)];
    // Arma de monge: usa o dado de Artes Marciais quando ele é maior que o da arma.
    const dice =
      monkWeapon && monk && averageOf(`1d${monk.die}`) > averageOf(item.damage.dice)
        ? `1d${monk.die}`
        : item.damage.dice;
    const lines = [line("", dice, !twoHanded)];
    if (monkWeapon && monk)
      lines[0]!.note = [lines[0]!.note, `${monk.source.name.pt}: arma de monge`].filter(Boolean).join(" · ");
    if (item.versatileDice && !hasShield) lines.push(line("-2h", item.versatileDice, false));
    // Duas armas leves corpo a corpo: o ataque extra da mão inábil, como ação bônus.
    if (dualLight) lines.push(line("-off", dice, true, true));
    return lines;
  });

  const custom = state.attacks.map((a): AttackLine => {
    const toHit: Contribution[] = [];
    if (a.ability) toHit.push({ source: abilitySource(a.ability), value: mod(a.ability) });
    if (a.proficient) toHit.push({ source: PB_SOURCE, value: pb });
    if (a.bonus) toHit.push({ source: MANUAL, value: a.bonus });
    toHit.push(...penalty);
    const dmgMod: Contribution[] =
      a.damageAbility && a.ability ? [{ source: abilitySource(a.ability), value: mod(a.ability) }] : [];
    return {
      id: a.id,
      name: { pt: a.name, en: a.name },
      origin: "custom",
      kind: a.kind,
      ability: a.ability,
      toHit: sum(toHit),
      damage: a.damage.trim()
        ? { dice: a.damage.trim(), fixed: 0, modifier: sum(dmgMod), type: a.damageType }
        : null,
      ...(a.kind === "weapon" ? weaponCrit : { critMin: 20, critSource: null }),
      note: a.note,
    };
  });
  return [...weaponLines, unarmed, ...custom];
}

/** Marca o acerto crítico (margem do ataque) e a falha automática do 1 natural. */
export function attackOutcome(
  roll: D20RollResult,
  attack: AttackLine,
): { critical: boolean; fumble: boolean } {
  const natural = roll.dice[roll.keptIndex]!;
  return { critical: natural >= attack.critMin, fumble: natural === 1 };
}

/** Expressão do dano: no crítico, cada termo de dados é jogado duas vezes; modificadores uma vez. */
export function damageExpression(attack: AttackLine, critical: boolean): string | null {
  const d = attack.damage;
  if (!d) return null;
  const parts: string[] = [];
  let firstDie: number | null = null;
  if (d.dice) {
    for (const t of parseDice(d.dice)) {
      const sign = t.sign < 0 ? "-" : "+";
      if (t.type === "dice" && firstDie === null && t.sign > 0) firstDie = t.sides;
      parts.push(
        t.type === "dice" ? `${sign}${critical ? t.count * 2 : t.count}d${t.sides}` : `${sign}${t.value}`,
      );
    }
  }
  // Crítico Brutal: dados de arma a mais (o dado da arma), só no crítico.
  if (critical && d.critExtra && firstDie !== null) parts.push(`+${d.critExtra.count}d${firstDie}`);
  for (const x of d.extra ?? []) {
    for (const t of parseDice(x.dice)) {
      if (t.type === "dice") parts.push(`+${critical ? t.count * 2 : t.count}d${t.sides}`);
    }
  }
  const constant = d.fixed + d.modifier.total;
  if (constant) parts.push(`${constant < 0 ? "-" : "+"}${Math.abs(constant)}`);
  const expr = parts.join("").replace(/^\+/, "");
  return expr || "0";
}

/** Rola o dano (mínimo 0). */
export function rollDamage(attack: AttackLine, critical: boolean, rng: Rng): ExpressionRollResult | null {
  const expression = damageExpression(attack, critical);
  if (expression === null) return null;
  const label: Name = {
    pt: `Dano: ${attack.name.pt}${critical ? " (crítico)" : ""}${attack.damage!.type ? ` — ${attack.damage!.type}` : ""}`,
    en: `Damage: ${attack.name.en}${critical ? " (critical)" : ""}`,
  };
  const r = rollFree(expression, rng, label);
  const low = attack.damage!.lowDice;
  if (low) {
    // Combate com Armas Grandes: só os dados da arma (nem modificadores nem dados extras).
    const d = attack.damage!;
    const weaponTerms =
      parseDice(d.dice).filter((t) => t.type === "dice").length + (critical && d.critExtra ? 1 : 0);
    let total = 0;
    let seen = 0;
    const terms = r.terms.map((t) => {
      const isDice = /d/.test(t.text) && !t.text.startsWith("−");
      if (isDice) seen++;
      if (!isDice || seen > weaponTerms) {
        total += t.subtotal;
        return t;
      }
      const sides = Number(t.text.split("d")[1]);
      const rolls = t.rolls.map((v) => (v > 2 ? v : low.mode === "min3" ? 3 : rng.roll(sides)));
      const subtotal = rolls.reduce((a, b) => a + b, 0);
      total += subtotal;
      return { ...t, rolls, subtotal };
    });
    return { ...r, terms, total: Math.max(0, total) };
  }
  return { ...r, total: Math.max(0, r.total) };
}

/**
 * Armas de monge. 2014 (LdJ cap. 3): espada curta e armas simples corpo a corpo sem Duas Mãos nem
 * Pesada. 2024 (LdJ cap. 3): armas simples corpo a corpo e armas marciais corpo a corpo com Leve.
 */
export function isMonkWeapon(
  item: { id: string; category: string; ranged: boolean; properties: string[] },
  edition: "2014" | "2024",
): boolean {
  if (item.ranged) return false;
  if (edition === "2014") {
    return (
      item.id === "shortsword" ||
      (item.category === "simple" &&
        !item.properties.includes("two-handed") &&
        !item.properties.includes("heavy"))
    );
  }
  return item.category === "simple" || (item.category === "martial" && item.properties.includes("light"));
}

/** Média de uma expressão de dados simples ("1d8" → 4,5; "2d6" → 7). */
function averageOf(expr: string): number {
  const m = /^(\d+)d(\d+)$/.exec(expr);
  return m ? (Number(m[1]) * (Number(m[2]) + 1)) / 2 : 0;
}

/**
 * O ataque com o golpe poderoso ligado (Mestre de Armas Grandes 2014): −5 no ataque e +10 no dano,
 * com a origem nas contas. Ataque sem `power` volta igual.
 */
export function withPowerAttack(attack: AttackLine): AttackLine {
  const p = attack.power;
  if (!p || !attack.damage) return attack;
  return {
    ...attack,
    toHit: sum([...attack.toHit.contributions, { source: p.source, value: p.toHit }]),
    damage: {
      ...attack.damage,
      modifier: sum([...attack.damage.modifier.contributions, { source: p.source, value: p.damage }]),
    },
  };
}

/**
 * Dano extra opcional em ataques com arma (`weapon_extra_damage`, ex.: Golpe Divino): vira uma opção
 * em cada linha com arma. 2014 conta o desarmado como ataque com arma; 2024 não.
 */
export function featureAttackExtras(
  lines: AttackLine[],
  collected: Collected,
  edition: CharacterState["edition"],
): AttackLine[] {
  const extras = collected.granted.flatMap(({ effect, source, classLevel }) => {
    if (effect.type !== "weapon_extra_damage") return [];
    const count = effect.steps.filter(([l]) => l <= (classLevel ?? 1)).at(-1)?.[1];
    return count
      ? [
          {
            id: effect.id,
            name: effect.name,
            dice: `${count}d${effect.sides}`,
            damageType: effect.damageType,
            source,
            melee: effect.melee ?? false,
            unarmed: effect.unarmed ?? false,
            always: effect.always ?? false,
            finesseOrRanged: effect.finesseOrRanged ?? false,
          },
        ]
      : [];
  });
  if (!extras.length) return lines;
  return lines.map((line) => {
    if (line.kind !== "weapon" || !line.damage) return line;
    const fits = extras.filter(
      (x) =>
        (!x.melee || line.melee === true) &&
        (!x.finesseOrRanged || line.finesse === true || line.melee === false) &&
        (line.origin !== "unarmed" || edition === "2014" || x.unarmed),
    );
    if (!fits.length) return line;
    const plain = (x: (typeof fits)[number]) => ({
      id: x.id,
      name: x.name,
      dice: x.dice,
      damageType: x.damageType,
      source: x.source,
    });
    // Sempre ligados: já entram no dano da linha; os outros viram botões.
    let out: AttackLine = { ...line, extras: [...(line.extras ?? []), ...fits.map(plain)] };
    for (const x of fits.filter((f) => f.always)) out = withFeatureExtra(out, x.id);
    const toggles = [...(line.extras ?? []), ...fits.filter((x) => !x.always).map(plain)];
    const { extras: _all, ...rest } = out;
    return toggles.length ? { ...rest, extras: toggles } : rest;
  });
}

/** Liga um dano extra de característica no ataque (o jogador marca no acerto). */
export function withFeatureExtra(line: AttackLine, id: string): AttackLine {
  const x = line.extras?.find((e) => e.id === id);
  if (!x || !line.damage) return line;
  return {
    ...line,
    damage: { ...line.damage, extra: [...(line.damage.extra ?? []), { dice: x.dice, source: x.source }] },
  };
}
