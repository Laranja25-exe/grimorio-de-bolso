import { collect } from "./collect";
import type { ContentPack, Name } from "@dnd/content-schema";
import { deriveSheet, type DerivedSheet, type SheetResource } from "./derive";
import type { CharacterState } from "./state";

/**
 * Recursos e descansos (prompt mestre §8 e §10, marco M14). Funções puras: recebem o estado e
 * devolvem o próximo; a interface mostra a prévia (`RestPlan`) e só grava depois da confirmação.
 * Regras conferidas nos dois Livros do Jogador — ver documentation/rules-engine/recursos-e-descansos-m14.md.
 */
export class ResourceError extends Error {
  constructor(
    readonly code: "unknown-resource" | "not-enough" | "nothing-to-restore" | "invalid-amount",
    message: string,
  ) {
    super(message);
    this.name = "ResourceError";
  }
}

const resourceOf = (sheet: DerivedSheet, id: string): SheetResource => {
  const r = sheet.resources.find((x) => x.id === id);
  if (!r) throw new ResourceError("unknown-resource", `Recurso desconhecido: ${id}`);
  return r;
};
const checkAmount = (amount: number) => {
  if (!Number.isInteger(amount) || amount < 1)
    throw new ResourceError("invalid-amount", "Quantidade inválida.");
};

/** Gasta usos/pontos. Sem usos suficientes, a ação é recusada (não fica negativo). Ilimitado: nada muda. */
export function spendResource(
  state: CharacterState,
  sheet: DerivedSheet,
  id: string,
  amount = 1,
): CharacterState {
  checkAmount(amount);
  const r = resourceOf(sheet, id);
  if (r.max === null) return state;
  if (r.available! < amount) {
    throw new ResourceError("not-enough", `${r.name.pt}: só ${r.available} disponível(is).`);
  }
  return { ...state, resources: { ...state.resources, [id]: r.used + amount } };
}

/** Devolve usos/pontos manualmente (ex.: correção ou efeito de uma característica). */
export function restoreResource(
  state: CharacterState,
  sheet: DerivedSheet,
  id: string,
  amount = 1,
): CharacterState {
  checkAmount(amount);
  const r = resourceOf(sheet, id);
  if (r.max === null || r.used === 0)
    throw new ResourceError("nothing-to-restore", `${r.name.pt} já está cheio.`);
  const used = Math.max(0, r.used - amount);
  return { ...state, resources: withUsed(state.resources, id, used) };
}

const withUsed = (resources: Record<string, number>, id: string, used: number) => {
  const next = { ...resources };
  if (used === 0) delete next[id];
  else next[id] = used;
  return next;
};

export type RestKind = "short" | "long";

/** Um dado de vida gasto no descanso curto: o valor tirado e quanto curou. */
export interface HitDieSpend {
  die: number;
  roll: number;
  con: number;
  healed: number;
}

/** Prévia do descanso: cada valor no formato "antes → depois". */
export interface RestPlan {
  kind: RestKind;
  /** Motivo da recusa (ex.: 0 PV), ou `null` se o descanso pode acontecer. */
  refused: Name | null;
  hitPoints: { before: number; after: number; max: number };
  temporary: { before: number; after: number };
  /** Nível de Exaustão: o descanso longo reduz 1 (2014: desde que haja comida e água). */
  exhaustion: { before: number; after: number };
  hitDice: Array<{ die: number; before: number; after: number; count: number }>;
  spends: HitDieSpend[];
  /** Canção do Descanso: PV a mais por ter gastado Dados de Vida (só no curto, Bardo 2014). */
  song?: { die: number; roll: number; source: Name } | null;
  resources: Array<{ id: string; name: Name; before: number; after: number; max: number }>;
  /** Espaços de magia recuperados (M19): todos no longo; só os de pacto no curto. */
  spellSlots: Array<{ name: Name; before: number; after: number; max: number }>;
  next: CharacterState;
}

const ZERO_HP: Name = {
  pt: "É preciso ter pelo menos 1 PV para descansar.",
  en: "You need at least 1 Hit Point to rest.",
};

/**
 * Descanso curto: gasta dados de vida (dado + CON; mínimo 0 por dado em 2014, 1 em 2024) e recupera
 * os recursos de descanso curto (todos ou um uso, conforme a característica).
 * `rolls`: valores já tirados, na ordem, com o tamanho do dado (o jogador decide gastar um a um).
 * 2024 exige 1 PV para o descanso curto; 2014 só exige para o longo.
 */
export function planShortRest(
  state: CharacterState,
  pack: ContentPack,
  rolls: ReadonlyArray<{ die: number; roll: number }>,
  /** Canção do Descanso (Bardo 2014): o valor tirado no dado extra, se alguém gastou Dados de Vida. */
  songRoll: number | null = null,
): RestPlan {
  const sheet = deriveSheet(state, pack);
  const max = sheet.hitPointsMax.total;
  const hp = state.hitPoints.current ?? max;
  const con = sheet.abilities.con.modifier;
  // Resistente (2014): cada dado cura no mínimo 2 × CON (mínimo 2). Sem o talento: 2014 sem mínimo, 2024 mínimo 1.
  const durable = collect(state, pack).granted.some((g) => g.effect.type === "hit_die_minimum");
  const minPerDie = durable ? Math.max(2, 2 * con) : state.edition === "2024" ? 1 : 0;
  const refused = state.edition === "2024" && hp < 1 ? ZERO_HP : null;

  const available = new Map<number, number>();
  for (const h of sheet.hitDice) available.set(h.die, (available.get(h.die) ?? 0) + h.available);
  const spends: HitDieSpend[] = [];
  for (const { die, roll } of rolls) {
    if (!Number.isInteger(roll) || roll < 1 || roll > die) {
      throw new ResourceError("invalid-amount", `Valor ${roll} impossível em 1d${die}.`);
    }
    const left = available.get(die) ?? 0;
    if (left < 1) throw new ResourceError("not-enough", `Não há mais dados de vida d${die} disponíveis.`);
    available.set(die, left - 1);
    spends.push({ die, roll, con, healed: Math.max(minPerDie, roll + con) });
  }
  let song: RestPlan["song"] = null;
  if (songRoll !== null && sheet.songOfRest && spends.length > 0) {
    const die = sheet.songOfRest.die;
    if (!Number.isInteger(songRoll) || songRoll < 1 || songRoll > die)
      throw new ResourceError("invalid-amount", `Valor ${songRoll} impossível em 1d${die}.`);
    song = { die, roll: songRoll, source: sheet.songOfRest.source.name };
  }
  const healed = spends.reduce((t, s) => t + s.healed, 0) + (song?.roll ?? 0);
  const after = Math.min(max, hp + healed);

  const spent = { ...state.hitDiceSpent };
  for (const s of spends)
    spent[`d${s.die}` as keyof typeof spent] = (spent[`d${s.die}` as keyof typeof spent] ?? 0) + 1;

  let resources = { ...state.resources };
  const resourceRows: RestPlan["resources"] = [];
  for (const r of sheet.resources) {
    if (r.max === null || r.used === 0 || r.shortRest === "none") continue;
    const used = r.shortRest === "all" ? 0 : r.used - 1;
    resources = withUsed(resources, r.id, used);
    resourceRows.push({ id: r.id, name: r.name, before: r.available!, after: r.max - used, max: r.max });
  }

  // Restauração Mística (2014: 4 pontos) / Feiticeira (2024: até metade do nível, 1×/descanso longo).
  for (const { effect, classLevel } of collect(state, pack).granted) {
    if (effect.type !== "short_rest_regain") continue;
    const r = sheet.resources.find((x) => x.id === effect.resource);
    const usedNow = resources[effect.resource] ?? 0;
    if (!r || r.max === null || usedNow === 0) continue;
    const gate = effect.gate ? sheet.resources.find((x) => x.id === effect.gate) : null;
    if (effect.gate && (!gate || (gate.available ?? 0) < 1)) continue;
    const amount = effect.halfLevel ? Math.floor((classLevel ?? 1) / 2) : (effect.amount ?? 0);
    if (amount < 1) continue;
    const used = Math.max(0, usedNow - amount);
    resources = withUsed(resources, r.id, used);
    const row = resourceRows.find((x) => x.id === r.id);
    if (row) row.after = r.max - used;
    else
      resourceRows.push({ id: r.id, name: r.name, before: r.max - usedNow, after: r.max - used, max: r.max });
    if (gate) {
      const gateUsed = (resources[gate.id] ?? 0) + 1;
      resources = withUsed(resources, gate.id, gateUsed);
      resourceRows.push({
        id: gate.id,
        name: gate.name,
        before: gate.available!,
        after: gate.max! - gateUsed,
        max: gate.max!,
      });
    }
  }

  const pact = sheet.spellcasting.pact;
  const slotRows: RestPlan["spellSlots"] =
    pact && pact.spent > 0
      ? [{ name: pactName(pact.level), before: pact.available, after: pact.max, max: pact.max }]
      : [];

  const woke = hp === 0 && after > 0;
  const next: CharacterState = {
    ...state,
    hitDiceSpent: spent,
    resources,
    pactSlotsSpent: 0,
    // O descanso dura mais que a Fúria; a CD da Fúria Implacável volta a 10.
    rage: null,
    relentlessUses: 0,
    // Recuperar PV com 0 PV acorda o personagem (continua Caído) e zera os testes contra a morte.
    ...(woke
      ? {
          death: { successes: 0, failures: 0, stable: false, dead: null },
          conditions: state.conditions.some((c) => c.id === "prone")
            ? state.conditions
            : [...state.conditions, { id: "prone" as const, note: "", rounds: null }],
        }
      : {}),
    hitPoints: { ...state.hitPoints, current: after === max ? null : after },
  };
  return {
    kind: "short",
    refused,
    hitPoints: { before: hp, after, max },
    temporary: { before: state.hitPoints.temporary, after: state.hitPoints.temporary },
    exhaustion: { before: state.exhaustion, after: state.exhaustion },
    hitDice: diceRows(sheet, deriveSheet(next, pack)),
    spends,
    song,
    resources: resourceRows,
    spellSlots: slotRows,
    next,
  };
}

/**
 * Descanso longo: todos os PV; PV temporários acabam; Exaustão −1; dados de vida — 2014 recupera até a metade do
 * total (mínimo 1), 2024 recupera todos; todos os recursos voltam. Exige pelo menos 1 PV.
 * Em 2014, com dados de tamanhos diferentes (multiclasse), recupera primeiro os maiores.
 */
export function planLongRest(state: CharacterState, pack: ContentPack): RestPlan {
  const sheet = deriveSheet(state, pack);
  const max = sheet.hitPointsMax.total;
  const hp = state.hitPoints.current ?? max;
  const refused = hp < 1 ? ZERO_HP : null;

  let spent: CharacterState["hitDiceSpent"] = {};
  if (state.edition === "2014") {
    const total = sheet.hitDice.reduce((t, h) => t + h.count, 0);
    let budget = Math.max(1, Math.floor(total / 2));
    spent = { ...state.hitDiceSpent };
    const sizes = Object.keys(spent).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1))) as Array<
      keyof typeof spent
    >;
    for (const key of sizes) {
      const back = Math.min(budget, spent[key] ?? 0);
      budget -= back;
      const left = (spent[key] ?? 0) - back;
      if (left > 0) spent[key] = left;
      else delete spent[key];
    }
  }

  const resourceRows: RestPlan["resources"] = sheet.resources
    .filter((r) => r.max !== null && r.used > 0)
    .map((r) => ({ id: r.id, name: r.name, before: r.available!, after: r.max!, max: r.max! }));

  const next: CharacterState = {
    ...state,
    hitDiceSpent: spent,
    resources: {},
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
    exhaustion: Math.max(0, state.exhaustion - 1),
    hitPoints: { current: null, temporary: 0 },
    rage: null,
    relentlessUses: 0,
    // O descanso longo dura mais que a Forma Selvagem.
    wildShape: null,
  };
  return {
    kind: "long",
    refused,
    hitPoints: {
      before: hp,
      after: deriveSheet(next, pack).hitPointsMax.total,
      max: deriveSheet(next, pack).hitPointsMax.total,
    },
    temporary: { before: state.hitPoints.temporary, after: 0 },
    exhaustion: { before: state.exhaustion, after: next.exhaustion },
    hitDice: diceRows(sheet, deriveSheet(next, pack)),
    spends: [],
    resources: resourceRows,
    spellSlots: [
      ...sheet.spellcasting.slots
        .filter((r) => r.spent > 0)
        .map((r) => ({ name: slotName(r.level), before: r.available, after: r.max, max: r.max })),
      ...(sheet.spellcasting.pact && sheet.spellcasting.pact.spent > 0
        ? [
            {
              name: pactName(sheet.spellcasting.pact.level),
              before: sheet.spellcasting.pact.available,
              after: sheet.spellcasting.pact.max,
              max: sheet.spellcasting.pact.max,
            },
          ]
        : []),
    ],
    next,
  };
}

const slotName = (level: number): Name => ({
  pt: `Espaços de ${level}º círculo`,
  en: `Level ${level} spell slots`,
});
const pactName = (level: number): Name => ({
  pt: `Espaços de pacto (${level}º círculo)`,
  en: `Pact slots (level ${level})`,
});

function diceRows(before: DerivedSheet, after: DerivedSheet): RestPlan["hitDice"] {
  return before.hitDice.map((h, i) => ({
    die: h.die,
    count: h.count,
    before: h.available,
    after: after.hitDice[i]?.available ?? h.available,
  }));
}
