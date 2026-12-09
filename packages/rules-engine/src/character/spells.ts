import type { Choice, ContentPack, Name, Spell } from "@dnd/content-schema";
import type { Ability } from "../core/abilities";
import type { SourceRef } from "../core/contributions";
import { collect } from "./collect";
import { damageTypeName } from "./attacks";
import { incapacitatedBy } from "./combat";
import { deriveSheet, type DerivedSheet } from "./derive";
import { healthStatus } from "./health";
import { isArcanum, spellById, type CastingClass, type SlotLevel } from "./spellcasting";
import { characterLevel, type CharacterState } from "./state";

/**
 * Magias do personagem (prompt mestre §11, marco M19): aprender/preparar, conjurar (com espaço maior,
 * Ritual ou espaço de pacto), Concentração e Recuperação Arcana. Funções puras com erros tipados.
 * Regras conferidas nos dois LdJ (cap. 10 de 2014, cap. 7 de 2024) — ver magias-m19.md.
 */
export class SpellError extends Error {
  constructor(
    readonly code:
      | "not-caster"
      | "unknown-spell"
      | "not-on-list"
      | "school"
      | "too-high"
      | "limit"
      | "duplicate"
      | "not-known"
      | "not-ready"
      | "not-ritual"
      | "no-slot"
      | "slot-too-low"
      | "blocked"
      | "incapacitated"
      | "raging"
      | "wild-shape"
      | "dead"
      | "not-concentrating"
      | "invalid",
    message: string,
  ) {
    super(message);
    this.name = "SpellError";
  }
}

const casterOf = (sheet: DerivedSheet, classId: string): CastingClass => {
  const c = sheet.spellcasting.classes.find((x) => x.classId === classId);
  if (!c) throw new SpellError("not-caster", "Esta classe ainda não conjura magias.");
  return c;
};
const spellOf = (pack: ContentPack, id: string): Spell => {
  const s = spellById(pack, id);
  if (!s) throw new SpellError("unknown-spell", `Magia desconhecida: ${id}`);
  return s;
};
const entryOf = (state: CharacterState, classId: string, spellId: string) =>
  state.spells.find((s) => s.classId === classId && s.spellId === spellId);
const ordinal = (n: number) => `${n}º círculo`;

/** Adiciona uma magia à lista da classe (conhecida, preparada ou só no grimório do Mago). */
export function learnSpell(
  state: CharacterState,
  pack: ContentPack,
  classId: string,
  spellId: string,
  prepared = true,
  /** Pega a magia por uma característica (Segredos Mágicos, Descobertas Mágicas) — `CastingClass.grants`. */
  grantId?: string,
): CharacterState {
  const sheet = deriveSheet(state, pack);
  const caster = casterOf(sheet, classId);
  const spell = spellOf(pack, spellId);
  if (sheet.spellcasting.alwaysPrepared.some((a) => a.classId === classId && a.spellId === spellId)) {
    throw new SpellError("duplicate", `${spell.name.pt} já está sempre preparada pela subclasse.`);
  }
  const grant = grantId ? caster.grants.find((g) => g.id === grantId) : undefined;
  if (grantId && !grant) {
    throw new SpellError(
      "not-on-list",
      `${caster.name.pt} ${caster.classLevel} ainda não tem essa característica.`,
    );
  }
  if (grant) {
    if (grant.used >= grant.max) {
      throw new SpellError("limit", `${grant.name.pt}: ${grant.max} magias já escolhidas.`);
    }
    if (grant.from !== "any" && !grant.from.some((l) => spell.classes.includes(l))) {
      throw new SpellError("not-on-list", `${spell.name.pt} não está nas listas de ${grant.name.pt}.`);
    }
  } else if (
    !spell.classes.includes(caster.spellList) &&
    !caster.extraLists.some((l) => spell.classes.includes(l)) &&
    !caster.expanded.includes(spellId)
  ) {
    throw new SpellError("not-on-list", `${spell.name.pt} não está na lista de magias de ${caster.name.pt}.`);
  }
  if (entryOf(state, classId, spellId))
    throw new SpellError("duplicate", `${spell.name.pt} já está na lista.`);
  if (isArcanum(classId, spell.level)) {
    // Arcana Mística: uma magia por círculo liberado; não conta nas magias conhecidas.
    const slot = caster.arcanum.find((a) => a.level === spell.level);
    if (!slot) {
      throw new SpellError(
        "too-high",
        `${spell.name.pt} é de ${ordinal(spell.level)}: a Arcana Mística desse círculo ainda não foi liberada.`,
      );
    }
    if (slot.spellId) {
      throw new SpellError("limit", `A Arcana Mística de ${ordinal(spell.level)} já é outra magia.`);
    }
  } else if (grant && !grant.counts) {
    // Fora da conta (Segredos Mágicos Adicionais, Descobertas Mágicas): só o círculo vale.
    if (spell.level > caster.maxSpellLevel) {
      throw new SpellError(
        "too-high",
        `${spell.name.pt} é de ${ordinal(spell.level)}; ${caster.name.pt} ${caster.classLevel} conjura até o ${ordinal(caster.maxSpellLevel)}.`,
      );
    }
  } else if (spell.level === 0) {
    if (caster.cantrips.chosen >= caster.cantrips.max) {
      throw new SpellError("limit", `Limite de truques de ${caster.name.pt}: ${caster.cantrips.max}.`);
    }
  } else {
    if (spell.level > caster.maxSpellLevel) {
      throw new SpellError(
        "too-high",
        `${spell.name.pt} é de ${ordinal(spell.level)}; ${caster.name.pt} ${caster.classLevel} conjura até o ${ordinal(caster.maxSpellLevel)}.`,
      );
    }
    // 2014 Cavaleiro/Trapaceiro Arcano: escola obrigatória, salvo as vagas de "qualquer escola".
    if (caster.schools && !caster.schools.schools.includes(spell.school)) {
      if (caster.schools.anySchoolUsed >= caster.schools.anySchool) {
        throw new SpellError(
          "school",
          `${caster.name.pt} só aprende magias de outras escolas nos níveis 3, 8, 14 e 20 (vagas usadas: ${caster.schools.anySchoolUsed} de ${caster.schools.anySchool}).`,
        );
      }
    }
    const counts = caster.mode === "known" || prepared;
    if (counts && caster.spells.chosen >= caster.spells.max) {
      throw new SpellError("limit", limitText(caster));
    }
  }
  const free = grant && !grant.counts;
  const isPrepared = spell.level === 0 || caster.mode === "known" || free ? false : prepared;
  return {
    ...state,
    spells: [
      ...state.spells,
      {
        spellId,
        classId,
        prepared: isPrepared,
        favorite: false,
        note: "",
        ...(grant ? { grant: grant.id } : {}),
      },
    ],
  };
}

const limitText = (c: CastingClass) =>
  c.mode === "known"
    ? `Limite de magias conhecidas de ${c.name.pt}: ${c.spells.max}.`
    : `Limite de magias preparadas de ${c.name.pt}: ${c.spells.max}.`;

export function forgetSpell(state: CharacterState, classId: string, spellId: string): CharacterState {
  if (!entryOf(state, classId, spellId)) throw new SpellError("not-known", "A magia não está na lista.");
  return {
    ...state,
    spells: state.spells.filter((s) => !(s.classId === classId && s.spellId === spellId)),
    concentration: state.concentration?.spellId === spellId ? null : state.concentration,
  };
}

/** Prepara ou despreparar uma magia (classes que preparam; truques e magias conhecidas não mudam). */
export function setPrepared(
  state: CharacterState,
  pack: ContentPack,
  classId: string,
  spellId: string,
  prepared: boolean,
): CharacterState {
  const sheet = deriveSheet(state, pack);
  const caster = casterOf(sheet, classId);
  const spell = spellOf(pack, spellId);
  const entry = entryOf(state, classId, spellId);
  if (!entry) throw new SpellError("not-known", `${spell.name.pt} não está na lista.`);
  const free = entry.grant && caster.grants.some((g) => g.id === entry.grant && !g.counts);
  if (
    spell.level === 0 ||
    caster.mode === "known" ||
    free ||
    isArcanum(classId, spell.level) ||
    markedAlways(caster, spellId)
  ) {
    throw new SpellError("invalid", `${spell.name.pt} está sempre pronta: não se prepara.`);
  }
  if (prepared && !entry.prepared && caster.spells.chosen >= caster.spells.max) {
    throw new SpellError("limit", limitText(caster));
  }
  return update(state, classId, spellId, { prepared });
}

/** Garante uma entrada para guardar favorita/nota; magia sempre preparada pela subclasse ganha uma sem preparar. */
function withEntry(
  state: CharacterState,
  classId: string,
  spellId: string,
  pack?: ContentPack,
): CharacterState {
  if (entryOf(state, classId, spellId)) return state;
  const always =
    pack &&
    deriveSheet(state, pack).spellcasting.alwaysPrepared.some(
      (a) => a.classId === classId && a.spellId === spellId,
    );
  if (!always) throw new SpellError("not-known", "A magia não está na lista.");
  return {
    ...state,
    spells: [...state.spells, { spellId, classId, prepared: false, favorite: false, note: "" }],
  };
}

export function setFavorite(
  state: CharacterState,
  classId: string,
  spellId: string,
  favorite: boolean,
  pack?: ContentPack,
) {
  return update(withEntry(state, classId, spellId, pack), classId, spellId, { favorite });
}

export function setSpellNote(
  state: CharacterState,
  classId: string,
  spellId: string,
  note: string,
  pack?: ContentPack,
) {
  return update(withEntry(state, classId, spellId, pack), classId, spellId, { note: note.slice(0, 2000) });
}

function update(
  state: CharacterState,
  classId: string,
  spellId: string,
  patch: Partial<CharacterState["spells"][number]>,
): CharacterState {
  return {
    ...state,
    spells: state.spells.map((s) =>
      s.classId === classId && s.spellId === spellId ? { ...s, ...patch } : s,
    ),
  };
}

/** Vaga de Maestria de Magias ou Assinatura Mágica ocupada por esta magia, se houver. */
export function markOf(caster: CastingClass, spellId: string) {
  for (const m of caster.marks) {
    const i = m.slots.findIndex((x) => x.spellId === spellId);
    if (i >= 0) return { ...m, slot: m.slots[i]! };
  }
  return null;
}

const markedAlways = (caster: CastingClass, spellId: string) => !!markOf(caster, spellId)?.alwaysPrepared;

/**
 * Marca (ou desmarca, com `null`) uma magia do grimório como Maestria de Magias ou Assinatura Mágica.
 * Precisa de vaga livre do mesmo círculo; 2024 Maestria só aceita magias de uma ação.
 */
export function setSpellMark(
  state: CharacterState,
  pack: ContentPack,
  classId: string,
  spellId: string,
  mark: "spell-mastery" | "signature-spells" | null,
): CharacterState {
  const caster = casterOf(deriveSheet(state, pack), classId);
  const spell = spellOf(pack, spellId);
  const entry = entryOf(state, classId, spellId);
  if (!entry) throw new SpellError("not-known", `${spell.name.pt} não está no grimório.`);
  if (mark === null) {
    const { mark: _old, ...rest } = entry;
    return update(
      { ...state, spells: state.spells.map((x) => (x === entry ? rest : x)) },
      classId,
      spellId,
      {},
    );
  }
  const def = caster.marks.find((m) => m.mark === mark);
  if (!def) throw new SpellError("invalid", `${caster.name.pt} ainda não tem essa característica.`);
  if (entry.mark === mark) return state;
  if (!def.slots.some((x) => x.level === spell.level)) {
    const levels = [...new Set(def.slots.map((x) => ordinal(x.level)))].join(" e ");
    throw new SpellError("invalid", `${def.source.pt}: só magias de ${levels}.`);
  }
  if (!def.slots.some((x) => x.level === spell.level && x.spellId === null)) {
    throw new SpellError("limit", `${def.source.pt}: a vaga de ${ordinal(spell.level)} já é de outra magia.`);
  }
  if (def.actionOnly && spell.castingTime.kind !== "action") {
    throw new SpellError("invalid", `${def.source.pt}: só magias com tempo de conjuração de uma ação.`);
  }
  // Sai da conta das preparadas quando a marca já deixa sempre preparada.
  return update(state, classId, spellId, { mark, ...(def.alwaysPrepared ? { prepared: false } : {}) });
}

/** A magia está pronta para ser conjurada por esta classe? */
export function isReady(
  caster: CastingClass,
  spell: Spell,
  entry: CharacterState["spells"][number] | undefined,
  always = false,
) {
  if (always) return true;
  if (!entry) return false;
  // Assinatura Mágica (e Maestria 2024): sempre preparadas.
  if (markedAlways(caster, spell.id)) return true;
  // Arcana Mística e magias fora da conta (Descobertas Mágicas…): sempre prontas (não se preparam).
  if (entry.grant && caster.grants.some((g) => g.id === entry.grant && !g.counts)) return true;
  return (
    spell.level === 0 || caster.mode === "known" || entry.prepared || isArcanum(caster.classId, spell.level)
  );
}

// ───────────────────────────── Efeito (dano/cura) ─────────────────────────────

export interface SpellEffect {
  damage: {
    dice: string;
    modifier: number;
    type: string;
    typeName: string;
    /** O que entrou no modificador além do básico (Conjuração Poderosa). */
    notes?: string[];
  } | null;
  heal: {
    dice: string;
    modifier: number;
    /** Expressão pronta para rolar (com Cura Suprema vira o valor máximo). */
    expression?: string;
    /** Por que a cura mudou (Discípulo da Vida, Cura Suprema). */
    notes?: string[];
  } | null;
  /** Outros tipos de dano da mesma magia (B-20), rolados à parte. */
  extraDamage: Array<{ dice: string; type: string; typeName: string }>;
}

/** Valor da tabela no nível pedido, ou no maior nível listado abaixo dele. */
const atLevel = (table: Record<string, string>, level: number) => {
  const keys = Object.keys(table)
    .map(Number)
    .filter((k) => k <= level)
    .sort((a, b) => b - a);
  return keys.length ? table[String(keys[0])]! : null;
};

/**
 * Dados de dano e cura da magia: truques pelo nível do personagem; magias pelo círculo do espaço usado
 * (conjurar com espaço maior soma os dados "em níveis superiores").
 */
export function spellEffect(
  spell: Spell,
  slotLevel: number,
  charLevel: number,
  modifier: number,
  edition: CharacterState["edition"],
): SpellEffect {
  let damage: SpellEffect["damage"] = null;
  if (spell.damage) {
    const table = spell.level === 0 ? spell.damage.byCharacterLevel : spell.damage.bySlot;
    const dice = table && atLevel(table, spell.level === 0 ? charLevel : slotLevel);
    if (dice) {
      damage = {
        dice,
        modifier: spell.damage.addModifier ? modifier : 0,
        type: spell.damage.type,
        typeName: damageTypeName(edition, spell.damage.type),
      };
    }
  }
  let heal: SpellEffect["heal"] = null;
  if (spell.heal) {
    const dice = atLevel(spell.heal.bySlot, slotLevel);
    if (dice) heal = { dice, modifier: spell.heal.addModifier ? modifier : 0 };
  }
  const extraDamage = (spell.level > 0 ? (spell.damage?.extra ?? []) : []).flatMap((e) => {
    const dice = atLevel(e.bySlot, slotLevel);
    return dice ? [{ dice, type: e.type, typeName: damageTypeName(edition, e.type) }] : [];
  });
  return { damage, heal, extraDamage };
}

/** Maior resultado possível de uma expressão de dados ("2d8+1" → 17). */
function maxOf(expr: string): number {
  let total = 0;
  for (const m of expr.replace(/\s/g, "").matchAll(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g)) {
    if (m[3]) total += (m[1] === "-" ? -1 : 1) * Number(m[2] || 1) * Number(m[3]);
    else if (m[5]) total += (m[4] === "-" ? -1 : 1) * Number(m[5]);
  }
  return total;
}

/**
 * Características que mudam o efeito de uma magia da classe: Discípulo da Vida (+2 + círculo),
 * Cura Suprema (dados no máximo), Curandeiro Abençoado (você também cura) e Conjuração Poderosa
 * (atributo no dano de truque).
 */
function classSpellBonuses(
  base: SpellEffect,
  spell: Spell,
  classId: string,
  slotLevel: number,
  withSlot: boolean,
  state: CharacterState,
  pack: ContentPack,
  sheet: DerivedSheet,
): { effect: SpellEffect; selfHeal: { amount: number; source: Name } | null } {
  const granted = collect(state, pack).granted;
  let { heal, damage } = base;
  let selfHeal: { amount: number; source: Name } | null = null;
  if (heal) {
    const notes: string[] = [];
    let modifier = heal.modifier;
    for (const { effect, source } of granted) {
      if (effect.type === "heal_bonus" && withSlot) {
        modifier += effect.base + slotLevel;
        notes.push(`${source.name.pt}: +${effect.base + slotLevel}`);
      }
      if (effect.type === "self_heal_on_heal" && withSlot)
        selfHeal = { amount: effect.base + slotLevel, source: source.name };
    }
    const maximize = granted.find((g) => g.effect.type === "heal_maximize");
    const rolled = modifier ? `${heal.dice}${modifier > 0 ? "+" : ""}${modifier}` : heal.dice;
    let expression = rolled;
    if (maximize) {
      expression = String(maxOf(heal.dice) + modifier);
      notes.push(`${maximize.source.name.pt}: dados no máximo`);
    }
    heal = { ...heal, modifier, expression, notes };
  }
  if (damage && spell.level === 0) {
    for (const { effect, source } of granted) {
      if (effect.type !== "cantrip_damage_ability" || effect.classId !== classId) continue;
      if (effect.spellId && effect.spellId !== spell.id) continue;
      const v = sheet.abilities[effect.ability].modifier;
      damage = {
        ...damage,
        modifier: damage.modifier + v,
        notes: [...(damage.notes ?? []), `${source.name.pt}: ${v >= 0 ? "+" : ""}${v}`],
      };
    }
  }
  if (damage) {
    for (const { effect, source } of granted) {
      if (
        effect.type === "spell_damage_ability" &&
        effect.classId === classId &&
        spell.school === effect.school
      ) {
        const v = sheet.abilities[effect.ability].modifier;
        damage = {
          ...damage,
          modifier: damage.modifier + v,
          notes: [...(damage.notes ?? []), `${source.name.pt}: ${v >= 0 ? "+" : ""}${v}`],
        };
      }
      if (
        effect.type === "cantrip_half_damage" &&
        effect.classId === classId &&
        spell.level === 0 &&
        (spell.save || (effect.onMiss && spell.attack))
      ) {
        const when = [
          spell.save ? "passar na salvaguarda" : "",
          effect.onMiss && spell.attack ? "o ataque errar" : "",
        ]
          .filter(Boolean)
          .join(" ou ");
        damage = {
          ...damage,
          notes: [
            ...(damage.notes ?? []),
            `${source.name.pt}: se ${when}, metade do dano, sem efeitos extras`,
          ],
        };
      }
    }
  }
  return { effect: { ...base, heal, damage }, selfHeal };
}

// ───────────────────────────── Conjurar ─────────────────────────────

export interface CastOptions {
  classId: string;
  spellId: string;
  /** Círculo do espaço (≥ círculo da magia). Ignorado em truques e Rituais; no pacto, é o do pacto. */
  slotLevel?: number;
  /** De onde sai o espaço: Conjuração ("shared") ou Magia de Pacto ("pact"). Padrão: o da classe. */
  slot?: "shared" | "pact";
  /** Conjurar como Ritual: +10 minutos, sem gastar espaço. */
  ritual?: boolean;
  /**
   * Magia de talento (B-21): `true` = a conjuração sem espaço (uma por descanso longo); `false` = com
   * espaço (2024). Sem valor: sem espaço, se ainda não usou ou se não pode usar espaços.
   */
  free?: boolean;
  /** Mago Evocador, Sobrecarga: dano máximo (o primeiro uso é livre; os seguintes custam PV). */
  overchannel?: boolean;
}

export interface CastReport {
  spell: Spell;
  classId: string;
  /** 0 = truque; Ritual = círculo da própria magia. */
  slotLevel: number;
  slot: "shared" | "pact" | null;
  ritual: boolean;
  /** Saiu sem espaço por uma característica ou talento (Arcana Mística, Iniciado em Magia). */
  free: boolean;
  /** Concentração anterior encerrada por esta magia. */
  endedConcentration: Name | null;
  effect: SpellEffect;
  saveDc: number;
  attackBonus: number;
  /** Curandeiro Abençoado: PV que você recupera se a cura foi em outra criatura. */
  selfHeal?: { amount: number; source: Name } | null;
  /** Sobrecarga depois do primeiro uso: dano Necrótico em você, que ignora Resistência e Imunidade. */
  selfDamage?: { expression: string; type: string; typeName: string; source: Name } | null;
}

export function castSpell(
  state: CharacterState,
  pack: ContentPack,
  options: CastOptions,
): { next: CharacterState; report: CastReport } {
  const sheet = deriveSheet(state, pack);
  if (healthStatus(state) === "dead") throw new SpellError("dead", `${state.name} está morto.`);
  const by = incapacitatedBy(sheet);
  if (by) throw new SpellError("incapacitated", `${by.pt}: não pode conjurar magias.`);
  if (state.rage) throw new SpellError("raging", "Em Fúria: não pode conjurar magias.");
  if (state.wildShape && !sheet.wildShape?.canCast)
    throw new SpellError("wild-shape", "Em Forma Selvagem: não pode conjurar magias.");
  if (sheet.spellcasting.blockedBy) {
    throw new SpellError(
      "blocked",
      `${sheet.spellcasting.blockedBy.name.pt} sem treinamento: não é possível conjurar magias.`,
    );
  }
  const caster = casterOf(sheet, options.classId);
  const spell = spellOf(pack, options.spellId);
  const entry = entryOf(state, options.classId, options.spellId);
  const always = sheet.spellcasting.alwaysPrepared.some(
    (a) => a.classId === options.classId && a.spellId === options.spellId,
  );
  const ritual = options.ritual === true;

  if (ritual) {
    if (!spell.ritual) throw new SpellError("not-ritual", `${spell.name.pt} não é um Ritual.`);
    if (!caster.ritual)
      throw new SpellError("not-ritual", `${caster.name.pt} não conjura Rituais nesta edição.`);
    const ok = caster.ritual === "book" ? !!entry || always : isReady(caster, spell, entry, always);
    if (!ok) throw new SpellError("not-ready", `${spell.name.pt} precisa estar preparada para o Ritual.`);
  } else if (!isReady(caster, spell, entry, always)) {
    throw new SpellError(
      "not-ready",
      entry
        ? `${spell.name.pt} não está preparada.`
        : `${spell.name.pt} não está na lista de ${caster.name.pt}.`,
    );
  }

  let next = state;
  let slotLevel = spell.level;
  let slot: CastReport["slot"] = null;
  const arcanum = isArcanum(options.classId, spell.level) && !ritual;
  const feat = caster.feat;
  // Maestria de Magias (à vontade, no círculo da magia) e Assinatura Mágica (uma vez por descanso).
  const marked = spell.level > 0 && !ritual && !feat ? markOf(caster, spell.id) : null;
  const markFree = !!marked && options.free === true;
  if (options.free !== undefined && !feat && !marked) {
    throw new SpellError("invalid", `${caster.name.pt} não tem conjuração sem espaço.`);
  }
  // Talento (B-21): sem espaço uma vez por descanso longo; com espaço só se o talento deixa (2024).
  const featFree =
    !!feat && spell.level > 0 && !ritual && (options.free ?? (!feat.freeUsed || !feat.slotCasting));
  if (feat && spell.level > 0 && !ritual && !featFree && !feat.slotCasting) {
    throw new SpellError("no-slot", `${spell.name.pt} só sai pelo talento, sem espaço.`);
  }
  if (featFree) {
    if (feat.freeUsed) {
      throw new SpellError(
        "no-slot",
        `${caster.name.pt}: a conjuração sem espaço já foi usada — volta no descanso longo.`,
      );
    }
    next = {
      ...next,
      resources: { ...next.resources, [feat.resourceId]: (next.resources[feat.resourceId] ?? 0) + 1 },
    };
  } else if (markFree && marked) {
    if (options.slotLevel !== undefined && options.slotLevel !== spell.level) {
      throw new SpellError(
        "invalid",
        `${marked.source.pt}: sem espaço, só no ${ordinal(spell.level)}; para subir, gaste um espaço.`,
      );
    }
    const res = marked.slot.resource;
    if (res) {
      if ((state.resources[res] ?? 0) >= 1) {
        throw new SpellError(
          "no-slot",
          `${marked.source.pt}: ${spell.name.pt} já saiu sem espaço — volta no descanso curto ou longo.`,
        );
      }
      next = { ...next, resources: { ...next.resources, [res]: (next.resources[res] ?? 0) + 1 } };
    }
  } else if (arcanum) {
    // Arcana Mística: sem espaço de magia, uma vez até o próximo descanso longo.
    const id = `mystic-arcanum-${spell.level}`;
    if ((state.resources[id] ?? 0) >= 1) {
      throw new SpellError(
        "no-slot",
        `A Arcana Mística de ${ordinal(spell.level)} já foi usada: volta no descanso longo.`,
      );
    }
    next = { ...next, resources: { ...next.resources, [id]: (next.resources[id] ?? 0) + 1 } };
  } else if (spell.level > 0 && !ritual) {
    const pactRow = sheet.spellcasting.pact;
    // Talento: os espaços que o personagem tiver (os de Conjuração primeiro; senão, os de pacto).
    const defaultSlot = feat ? (sheet.spellcasting.slots.length ? "shared" : "pact") : caster.slotKind;
    const usePact = (options.slot ?? defaultSlot) === "pact";
    if (usePact) {
      if (!pactRow) throw new SpellError("no-slot", "Sem espaços de Magia de Pacto.");
      if (pactRow.level < spell.level) {
        throw new SpellError("slot-too-low", `O espaço de pacto é de ${ordinal(pactRow.level)}.`);
      }
      if (pactRow.available < 1) throw new SpellError("no-slot", "Os espaços de pacto acabaram.");
      slotLevel = pactRow.level;
      slot = "pact";
      next = { ...next, pactSlotsSpent: pactRow.spent + 1 };
    } else {
      slotLevel = options.slotLevel ?? spell.level;
      if (slotLevel < spell.level) {
        throw new SpellError(
          "slot-too-low",
          `${spell.name.pt} exige espaço de ${ordinal(spell.level)} ou maior.`,
        );
      }
      const row = sheet.spellcasting.slots.find((r) => r.level === slotLevel);
      if (!row || row.available < 1) {
        throw new SpellError("no-slot", `Não há espaço de ${ordinal(slotLevel)} disponível.`);
      }
      slot = "shared";
      next = {
        ...next,
        spellSlotsSpent: { ...next.spellSlotsSpent, [String(slotLevel) as `${SlotLevel}`]: row.spent + 1 },
      };
    }
  }

  // Sobrecarga: magia de dano desta classe, com espaço do 1º ao limite.
  let selfDamage: CastReport["selfDamage"] = null;
  let overchannel: { source: Name } | null = null;
  if (options.overchannel) {
    const oc = collect(state, pack).granted.find(
      (g) => g.effect.type === "overchannel" && g.effect.classId === options.classId,
    );
    if (!oc || oc.effect.type !== "overchannel") {
      throw new SpellError("invalid", `${caster.name.pt} não tem Sobrecarga.`);
    }
    if (!spell.damage) throw new SpellError("invalid", `${spell.name.pt} não causa dano.`);
    if (slot !== "shared" || slotLevel < 1 || slotLevel > oc.effect.maxSlot) {
      throw new SpellError(
        "invalid",
        `${oc.source.name.pt}: só com espaço de magia do 1º ao ${ordinal(oc.effect.maxSlot)}.`,
      );
    }
    const before = state.resources[oc.effect.resource] ?? 0;
    if (before >= 1) {
      selfDamage = {
        expression: `${(1 + before) * slotLevel}d12`,
        type: "necrotic",
        typeName: damageTypeName(state.edition, "necrotic"),
        source: oc.source.name,
      };
    }
    next = { ...next, resources: { ...next.resources, [oc.effect.resource]: before + 1 } };
    overchannel = { source: oc.source.name };
  }

  let endedConcentration: Name | null = null;
  if (spell.concentration) {
    if (state.concentration) endedConcentration = spellById(pack, state.concentration.spellId)?.name ?? null;
    next = { ...next, concentration: { spellId: spell.id, slotLevel } };
  }
  const mod = sheet.abilities[caster.ability].modifier;
  const effect = classSpellBonuses(
    spellEffect(spell, slotLevel, characterLevel(state), mod, state.edition),
    spell,
    options.classId,
    slotLevel,
    // "com um espaço de magia": não vale em Ritual nem conjuração gratuita.
    spell.level > 0 && !ritual && !featFree && !arcanum && !markFree,
    state,
    pack,
    sheet,
  );
  if (overchannel && effect.effect.damage) {
    const d = effect.effect.damage;
    effect.effect = {
      ...effect.effect,
      damage: {
        ...d,
        dice: String(maxOf(d.dice)),
        notes: [...(d.notes ?? []), `${overchannel.source.pt}: dano máximo`],
      },
      extraDamage: effect.effect.extraDamage.map((x) => ({ ...x, dice: String(maxOf(x.dice)) })),
    };
  }
  return {
    next,
    report: {
      spell,
      classId: options.classId,
      slotLevel,
      slot,
      ritual,
      free: featFree || arcanum || markFree,
      endedConcentration,
      effect: effect.effect,
      saveDc: caster.saveDc.total,
      attackBonus: caster.attack.total,
      selfHeal: effect.selfHeal,
      selfDamage,
    },
  };
}

// ───────────────────────────── Concentração ─────────────────────────────

export function endConcentration(state: CharacterState): CharacterState {
  if (!state.concentration) throw new SpellError("not-concentrating", "Não há magia em Concentração.");
  return { ...state, concentration: null };
}

/** Resultado do teste de Constituição para manter a Concentração depois de sofrer dano. */
export function resolveConcentrationSave(
  state: CharacterState,
  dc: number,
  total: number,
): { next: CharacterState; kept: boolean } {
  if (!state.concentration) throw new SpellError("not-concentrating", "Não há magia em Concentração.");
  if (total >= dc) return { next: state, kept: true };
  return { next: { ...state, concentration: null }, kept: false };
}

// ───────────────────────────── Espaços ─────────────────────────────

/** Gasta ou devolve um espaço à mão (correções; efeitos fora do app). */
export function adjustSlot(
  state: CharacterState,
  pack: ContentPack,
  kind: "shared" | "pact",
  level: number,
  delta: 1 | -1,
): CharacterState {
  const sc = deriveSheet(state, pack).spellcasting;
  const row = kind === "pact" ? sc.pact : sc.slots.find((r) => r.level === level);
  if (!row || (kind === "pact" && row.level !== level))
    throw new SpellError("no-slot", "Espaço inexistente.");
  const spent = row.spent + delta;
  if (spent < 0 || spent > row.max) {
    throw new SpellError(
      "invalid",
      delta > 0 ? "Não há espaço para gastar." : "O espaço já está disponível.",
    );
  }
  if (kind === "pact") return { ...state, pactSlotsSpent: spent };
  const key = String(level) as `${SlotLevel}`;
  const slots = { ...state.spellSlotsSpent };
  if (spent === 0) delete slots[key];
  else slots[key] = spent;
  return { ...state, spellSlotsSpent: slots };
}

/** Características que recuperam espaços no descanso curto, e a classe cujo nível define o limite. */
export const SLOT_RECOVERY: Record<string, string> = {
  "arcane-recovery": "wizard", // Mago, as duas edições
  "natural-recovery": "druid", // Círculo da Terra (2014: 2º nível; 2024: 6º)
};

/**
 * Recuperação Arcana (Mago) e Recuperação Natural (Círculo da Terra), nas duas edições: uma vez por
 * descanso longo, ao terminar um descanso curto, recupera espaços com soma de círculos até a metade
 * do nível na classe (arredondada para cima), nenhum de 6º círculo ou mais.
 */
export function recoverSlots(
  state: CharacterState,
  pack: ContentPack,
  resourceId: string,
  levels: number[],
): CharacterState {
  const classId = SLOT_RECOVERY[resourceId];
  if (!classId) throw new SpellError("invalid", "Característica sem recuperação de espaços.");
  const sheet = deriveSheet(state, pack);
  const caster = casterOf(sheet, classId);
  const res = sheet.resources.find((r) => r.id === resourceId);
  if (!res) throw new SpellError("invalid", "O personagem não tem essa característica.");
  if (res.available === 0) throw new SpellError("limit", `${res.name.pt} já foi usada.`);
  if (!levels.length) throw new SpellError("invalid", "Escolha ao menos um espaço.");
  const budget = Math.ceil(caster.classLevel / 2);
  const total = levels.reduce((t, l) => t + l, 0);
  if (levels.some((l) => !Number.isInteger(l) || l < 1 || l > 5)) {
    throw new SpellError("invalid", "Só espaços do 1º ao 5º círculo.");
  }
  if (total > budget) throw new SpellError("limit", `A soma dos círculos não pode passar de ${budget}.`);
  let next = state;
  for (const l of levels) next = adjustSlot(next, pack, "shared", l, -1);
  return { ...next, resources: { ...next.resources, [resourceId]: res.used + 1 } };
}

/** Recuperação Arcana do Mago (atalho para `recoverSlots`). */
export function arcaneRecovery(state: CharacterState, pack: ContentPack, levels: number[]): CharacterState {
  return recoverSlots(state, pack, "arcane-recovery", levels);
}

/** Escolhas que definem listas de magias de subclasse (B-19), p. ex. o terreno do Círculo da Terra. */
export function subclassSpellChoices(
  state: CharacterState,
  pack: ContentPack,
): Array<{ choice: Extract<Choice, { type: "option" }>; source: SourceRef; current: string | null }> {
  const ids = new Set(pack.subclassSpells.map((d) => d.choiceId).filter((id): id is string => !!id));
  return collect(state, pack)
    .choices.filter((c) => ids.has(c.choice.id) && c.choice.type === "option")
    .map(({ choice, source }) => ({
      choice: choice as Extract<Choice, { type: "option" }>,
      source,
      current: state.choices[choice.id]?.[0] ?? null,
    }));
}

/** Define a opção (terreno). No LdJ 2024 ela pode mudar a cada Descanso Longo; no 2014 é fixa (troca = correção). */
export function setSubclassSpellChoice(
  state: CharacterState,
  pack: ContentPack,
  choiceId: string,
  optionId: string,
): CharacterState {
  const found = subclassSpellChoices(state, pack).find((c) => c.choice.id === choiceId);
  if (!found) throw new SpellError("not-known", "Esta escolha não está disponível para o personagem.");
  if (!found.choice.options.some((o) => o.id === optionId)) {
    throw new SpellError("not-known", "Opção desconhecida.");
  }
  return { ...state, choices: { ...state.choices, [choiceId]: [optionId] } };
}

// ───────────────────────────── Magias de talento (B-21) ─────────────────────────────

/**
 * Escolhe a lista e/ou o atributo de um talento de magias (Iniciado em Magia). Trocar a lista tira as
 * magias escolhidas pela lista anterior (eram de outra lista). Opções fora das do talento são recusadas.
 */
export function setFeatSpells(
  state: CharacterState,
  pack: ContentPack,
  key: string,
  patch: { list?: string; ability?: Ability },
): CharacterState {
  const setup = deriveSheet(state, pack).spellcasting.featSetup.find((f) => f.key === key);
  if (!setup) throw new SpellError("not-caster", "Este talento não está na ficha.");
  const saved = state.featSpells[key] ?? { list: null, ability: null };
  let list = saved.list;
  let spells = state.spells;
  if (patch.list !== undefined) {
    if (setup.listFixed) throw new SpellError("invalid", `${setup.name.pt}: a lista já vem com o talento.`);
    if (!setup.lists.some((l) => l.id === patch.list)) {
      throw new SpellError("invalid", `${setup.name.pt}: lista que o talento não oferece.`);
    }
    if (patch.list !== setup.list) spells = spells.filter((x) => x.classId !== key);
    list = patch.list;
  }
  let ability = saved.ability;
  if (patch.ability !== undefined) {
    if (!setup.abilities) {
      throw new SpellError("invalid", `${setup.name.pt}: o atributo é o da lista escolhida.`);
    }
    if (!setup.abilities.includes(patch.ability)) {
      throw new SpellError("invalid", `${setup.name.pt}: atributo que o talento não oferece.`);
    }
    ability = patch.ability;
  }
  return { ...state, spells, featSpells: { ...state.featSpells, [key]: { list, ability } } };
}
