import type { Beast, ContentPack, Name } from "@dnd/content-schema";
import { sum, type SourceRef } from "../core/contributions";
import { damageTypeName, type AttackLine } from "./attacks";
import type { Collected } from "./collect";
import { spendTurnSlot } from "./combat";
import type { DerivedSheet } from "./derive";
import { spendResource } from "./rest";
import { adjustSlot } from "./spells";
import type { CharacterState } from "./state";

/**
 * Forma Selvagem do Druida (0.5.11). Regras conferidas nos Livros do Jogador em português:
 * - 2014: ação; ND máx. 1/4 sem voo nem natação (2º), 1/2 sem voo (4º), 1 (8º); dura metade do nível
 *   em horas; os PV da fera são um reservatório próprio e o excesso de dano passa para você ao voltar.
 * - 2024: Ação Bônus; formas conhecidas 4/6/8 (2º/4º/8º) com ND 1/4, 1/2 e 1; voo a partir do 8º;
 *   PV temporários iguais ao nível de Druida; acaba com Incapacitado.
 * - Nas duas: atributos físicos, CA, deslocamento e ataques da fera; mantém Int/Sab/Car e as
 *   proficiências (vale o bônus maior entre o seu e o do bloco); não conjura (até Magias da Besta).
 */
export class WildShapeError extends Error {
  constructor(
    readonly code:
      | "no-feature"
      | "unknown-beast"
      | "too-strong"
      | "no-fly"
      | "no-swim"
      | "not-known"
      | "no-uses"
      | "incapacitated"
      | "not-shaped"
      | "too-many",
    message: string,
  ) {
    super(message);
    this.name = "WildShapeError";
  }
}

export interface SheetWildShape {
  source: SourceRef;
  level: number;
  maxCr: number;
  fly: boolean;
  swim: boolean;
  /** Duração máxima em horas (metade do nível de Druida). */
  hours: number;
  slot: "action" | "bonus";
  hp: "beast" | "temp";
  /** Formas conhecidas (2024): limite e escolhidas; `null` em 2014 (qualquer fera no limite). */
  knownMax: number | null;
  known: string[];
  /** Feras que pode assumir agora. */
  eligible: Beast[];
  active: { beast: Beast; hp: number | null; source: SourceRef } | null;
  /** Magias da Besta: pode conjurar na forma. */
  canCast: boolean;
  /** Trilha de formas: o que cada degrau libera (nível, ND, voo, natação, formas conhecidas). */
  tiers: Array<{
    level: number;
    maxCr: number;
    fly: boolean;
    swim: boolean;
    known: number | null;
    current: boolean;
  }>;
  /** Forma Selvagem de Elemental (Círculo da Lua 10º): usos gastos para virar elemental. */
  elementalUses: number | null;
  /** Forma Selvagem de Combate: Ação Bônus + espaço de magia cura 1d8 por círculo na forma. */
  slotHeal: SourceRef | null;
  /** Feras que ainda não dá para assumir, com o nível em que liberam (`null` = não liberam). */
  later: Array<{ beast: Beast; unlockAt: number | null; reason: string }>;
}

const crText = (cr: number) => (cr === 0.125 ? "1/8" : cr === 0.25 ? "1/4" : cr === 0.5 ? "1/2" : String(cr));
export { crText };

export function beastById(pack: ContentPack, id: string): Beast | undefined {
  return pack.beasts?.find((b) => b.id === id);
}

/** Por que a fera não serve neste nível (ou `null` se serve). */
export function beastProblem(
  ws: Pick<SheetWildShape, "maxCr" | "fly" | "swim"> & {
    elementals?: boolean;
    elementalUses?: number | null;
  },
  beast: Beast,
): string | null {
  // Forma Selvagem de Elemental: os quatro elementais, sem olhar ND nem voo/natação.
  if (beast.creatureType === "elemental")
    return ws.elementals || (ws.elementalUses ?? null) !== null
      ? null
      : `${beast.name.pt} é um elemental; só no Círculo da Lua, a partir do 10º nível.`;
  if (beast.cr > ws.maxCr)
    return `${beast.name.pt} tem ND ${crText(beast.cr)}; o máximo agora é ${crText(ws.maxCr)}.`;
  if (!ws.fly && beast.speed.fly) return `${beast.name.pt} voa; ainda não pode assumir formas com voo.`;
  if (!ws.swim && beast.speed.swim)
    return `${beast.name.pt} nada; ainda não pode assumir formas com natação.`;
  return null;
}

export function deriveWildShape(
  state: CharacterState,
  pack: ContentPack,
  collected: Collected,
): SheetWildShape | null {
  const g = collected.granted.find((x) => x.effect.type === "wild_shape");
  if (!g || g.effect.type !== "wild_shape") return null;
  const eff = g.effect;
  const level = g.classLevel ?? 1;
  type Upgrade = Extract<Collected["granted"][number]["effect"], { type: "wild_shape_upgrade" }>;
  // Melhorias da subclasse em todos os níveis (para a trilha e o "vem depois"); as já ganhas valem agora.
  const ups: Array<{ level: number; e: Upgrade; source: SourceRef }> = collected.granted
    .filter((x) => x.effect.type === "wild_shape_upgrade")
    .map((x) => ({ level: 0, e: x.effect as Upgrade, source: x.source }));
  for (const c of state.classes) {
    const sub = pack.classes.find((k) => k.id === c.classId)?.subclasses.find((x) => x.id === c.subclassId);
    for (const f of sub?.features ?? [])
      for (const e of f.effects)
        if (e.type === "wild_shape_upgrade" && f.level > level)
          ups.push({ level: f.level, e, source: ups[0]?.source ?? g.source });
  }
  const at = (l: number) => ups.filter((u) => u.level <= l).map((u) => u.e);
  const up = (fn: (e: Upgrade) => unknown) =>
    at(level)
      .map(fn)
      .find((v) => v !== undefined && v !== null);
  // Formas de Círculo: o maior ND entre a tabela, o degrau da subclasse e nível ÷ 3.
  const upCr = (l: number) =>
    Math.max(
      0,
      ...at(l).flatMap((e) => {
        const step = e.cr?.filter(([a]) => a <= l).at(-1)?.[1] ?? 0;
        const div = e.crDivisor && l >= e.crDivisor.from ? Math.floor(l / e.crDivisor.by) : 0;
        return [step, div];
      }),
    );
  // A partir de quando vira elemental (mesmo que a característica ainda não tenha chegado).
  const elementalsFrom = ups.map((u) => u.e.elementals).find((x) => x !== undefined);
  const limit = g.effect.limits.filter(([l]) => l <= level).at(-1) ?? g.effect.limits[0]!;
  const [, tableCr, fly, swim] = limit;
  const maxCr = Math.max(tableCr, upCr(level));
  const elementals = elementalsFrom !== undefined && level >= elementalsFrom.from;
  const knownMax = g.effect.known.length
    ? (g.effect.known.filter(([l]) => l <= level).at(-1)?.[1] ?? 0)
    : null;
  const base = { maxCr, fly, swim, elementals };
  const all = (pack.beasts ?? []).filter((b) => !beastProblem(base, b));
  const known = state.knownForms.filter((id) => all.some((b) => b.id === id));
  const eligible = knownMax === null ? all : all.filter((b) => known.includes(b.id));
  const beast = state.wildShape ? beastById(pack, state.wildShape.beastId) : undefined;
  const upLevels = ups.flatMap(({ e }) => {
    const div = e.crDivisor
      ? [...Array(21).keys()].filter((l) => l >= e.crDivisor!.from && l % e.crDivisor!.by === 0)
      : [];
    return [...(e.cr ?? []).map(([l]) => l), ...div, ...(e.elementals ? [e.elementals.from] : [])];
  });
  const levels = [
    ...new Set([...eff.limits.map(([l]) => l), ...eff.known.map(([l]) => l), ...upLevels]),
  ].sort((a, b) => a - b);
  const tierAt = (l: number) => {
    const lim = eff.limits.filter(([x]) => x <= l).at(-1) ?? eff.limits[0]!;
    const k = eff.known.length ? (eff.known.filter(([x]) => x <= l).at(-1)?.[1] ?? 0) : null;
    const el = elementalsFrom !== undefined && l >= elementalsFrom.from;
    return { maxCr: Math.max(lim[1], upCr(l)), fly: lim[2], swim: lim[3], known: k, elementals: el };
  };
  const tiers = levels.map((l, i) => ({
    level: l,
    ...tierAt(l),
    current: l <= level && (levels[i + 1] === undefined || levels[i + 1]! > level),
  }));
  const later = (pack.beasts ?? [])
    // Elementais só aparecem para quem um dia vai poder virar um (Círculo da Lua).
    .filter((b) => b.creatureType !== "elemental" || elementalsFrom !== undefined)
    .filter((b) => beastProblem(base, b))
    .map((b) => {
      const unlockAt = levels.find((l) => l > level && !beastProblem(tierAt(l), b)) ?? null;
      return { beast: b, unlockAt, reason: beastProblem(base, b)! };
    })
    .sort((a, b) => (a.unlockAt ?? 99) - (b.unlockAt ?? 99) || a.beast.cr - b.beast.cr);
  return {
    source: g.source,
    level,
    maxCr,
    fly,
    swim,
    hours: Math.max(1, Math.floor(level / 2)),
    slot: (up((e) => e.slot) as "action" | "bonus" | undefined) ?? g.effect.slot,
    hp: g.effect.hp,
    knownMax,
    known,
    eligible,
    active: beast
      ? {
          beast,
          hp: state.wildShape!.hp,
          source: {
            ...g.source,
            name: { pt: `Forma Selvagem (${beast.name.pt})`, en: `Wild Shape (${beast.name.en})` },
          },
        }
      : null,
    canCast: collected.granted.some((x) => x.effect.type === "beast_spells"),
    tiers,
    later,
    elementalUses: elementals ? elementalsFrom!.uses : null,
    slotHeal: ups.find((u) => u.level <= level && u.e.slotHeal)?.source ?? null,
  };
}

/** Ataques da fera (os números do bloco de estatísticas). */
export function beastAttacks(
  beast: Beast,
  source: SourceRef,
  edition: CharacterState["edition"],
): AttackLine[] {
  return beast.attacks.map((a) => {
    const m = a.damage?.match(/^(\d*d\d+)([+-]\d+)?$/);
    const dice = m ? m[1]! : (a.damage ?? "");
    const flat = m?.[2] ? Number(m[2]) : 0;
    return {
      id: `beast-${a.id}`,
      name: a.name,
      origin: "beast",
      kind: "weapon",
      ability: null,
      toHit: sum([{ source, value: a.toHit }]),
      damage: a.damage
        ? {
            dice,
            fixed: 0,
            modifier: sum(flat ? [{ source, value: flat }] : []),
            type: a.damageType ? damageTypeName(edition, a.damageType) : "",
          }
        : null,
      melee: a.kind === "melee",
      critMin: 20,
      critSource: null,
      note: a.text,
    } satisfies AttackLine;
  });
}

/** Escolhe as formas conhecidas (2024). */
export function setKnownForms(
  state: CharacterState,
  sheet: DerivedSheet,
  pack: ContentPack,
  ids: string[],
): CharacterState {
  const ws = sheet.wildShape;
  if (!ws) throw new WildShapeError("no-feature", "Este personagem não tem Forma Selvagem.");
  const unique = [...new Set(ids)];
  if (ws.knownMax !== null && unique.length > ws.knownMax)
    throw new WildShapeError("too-many", `Você conhece no máximo ${ws.knownMax} formas neste nível.`);
  for (const id of unique) {
    const b = beastById(pack, id);
    if (!b) throw new WildShapeError("unknown-beast", "Fera desconhecida.");
    const problem = beastProblem(ws, b);
    if (problem) throw new WildShapeError("too-strong", problem);
  }
  return { ...state, knownForms: unique };
}

/**
 * Assume a forma: gasta um uso (e a ação ou Ação Bônus em combate). 2014: os PV da fera; 2024: PV
 * temporários iguais ao nível de Druida (fica o maior). Trocar de forma conta como um novo uso.
 */
export function assumeWildShape(
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  beastId: string,
): { next: CharacterState; tempHp: number | null } {
  const ws = sheet.wildShape;
  if (!ws) throw new WildShapeError("no-feature", "Este personagem não tem Forma Selvagem.");
  const beast = beastById(pack, beastId);
  if (!beast) throw new WildShapeError("unknown-beast", "Fera desconhecida.");
  const problem = beastProblem(ws, beast);
  if (problem)
    throw new WildShapeError(
      beast.speed.fly && !ws.fly ? "no-fly" : beast.speed.swim && !ws.swim ? "no-swim" : "too-strong",
      problem,
    );
  if (ws.knownMax !== null && !ws.known.includes(beastId))
    throw new WildShapeError("not-known", `${beast.name.pt} não está entre as suas formas conhecidas.`);
  const by = sheet.conditions.find((c) => c.rule.id === "incapacitated");
  if (by) throw new WildShapeError("incapacitated", `${by.rule.name.pt}: não pode usar a Forma Selvagem.`);
  const r = sheet.resources.find((x) => x.id === "wild-shape");
  // Forma Selvagem de Elemental: gasta dois usos de uma vez.
  const cost = beast.creatureType === "elemental" ? (ws.elementalUses ?? 2) : 1;
  if (r && r.max !== null && (r.available ?? 0) < cost)
    throw new WildShapeError(
      "no-uses",
      cost > 1
        ? `Virar elemental gasta ${cost} usos de Forma Selvagem.`
        : "Sem usos de Forma Selvagem até o próximo descanso.",
    );
  let next = r ? spendResource(state, sheet, "wild-shape", cost) : state;
  if (state.combat) next = spendTurnSlot(next, sheet, ws.slot);
  const tempHp = ws.hp === "temp" ? ws.level : null;
  return {
    next: {
      ...next,
      wildShape: { beastId, hp: ws.hp === "beast" ? beast.hp : null },
      hitPoints:
        tempHp !== null
          ? { ...next.hitPoints, temporary: Math.max(next.hitPoints.temporary, tempHp) }
          : next.hitPoints,
    },
    tempHp,
  };
}

/** Volta à forma normal (2014: Ação Bônus; 2024: Ação Bônus). Não gasta nada além disso. */
export function revertWildShape(state: CharacterState): CharacterState {
  if (!state.wildShape) throw new WildShapeError("not-shaped", "Você não está em Forma Selvagem.");
  return { ...state, wildShape: null };
}

/** Nome da fera ativa, para mensagens. */
export function activeBeastName(state: CharacterState, pack: ContentPack): Name | null {
  return state.wildShape ? (beastById(pack, state.wildShape.beastId)?.name ?? null) : null;
}

/**
 * Forma Selvagem de Combate (Círculo da Lua 2014): na forma, Ação Bônus + um espaço de magia →
 * 1d8 PV por círculo. Devolve o estado com o espaço gasto e a expressão a rolar; a cura entra com
 * `applyHealing` (vai para os PV da fera).
 */
export function wildShapeSlotHeal(
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
  slotLevel: number,
): { next: CharacterState; dice: string } {
  if (!sheet.wildShape?.slotHeal || !state.wildShape)
    throw new WildShapeError("not-shaped", "Só na Forma Selvagem, com a Forma Selvagem de Combate.");
  const row = sheet.spellcasting.slots.find((s) => s.level === slotLevel);
  if (!row || row.spent >= row.max)
    throw new WildShapeError("no-uses", `Sem espaço de ${slotLevel}º círculo.`);
  let next = adjustSlot(state, pack, "shared", slotLevel, 1);
  if (state.combat) next = spendTurnSlot(next, sheet, "bonus");
  return { next, dice: `${slotLevel}d8` };
}
