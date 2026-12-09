import type {
  Class,
  ClassCasting,
  ContentPack,
  Edition,
  Name,
  Spell,
  Subclass,
  SubclassSpellcasting,
} from "@dnd/content-schema";
import type { Ability } from "../core/abilities";
import { rule, sum, type Contribution, type DerivedValue, type SourceRef } from "../core/contributions";
import type { ExhaustionEffects } from "../rulesets/conditions";
import { featSpellResource, type Collected } from "./collect";
import { characterLevel, type CharacterState } from "./state";

/**
 * Conjuração na ficha (prompt mestre §11, marco M19): CD e ataque de magia por classe, quantas magias
 * cada classe pode ter, espaços (Conjuração e Magia de Pacto) e a Concentração em curso.
 * Regras conferidas no cap. 10 do LdJ 2014 e no cap. 7 do LdJ 2024 — ver
 * documentation/rules-engine/magias-m19.md.
 */
export const SLOT_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export type SlotLevel = (typeof SLOT_LEVELS)[number];

export interface CastingClass {
  classId: string;
  name: Name;
  classLevel: number;
  ability: Ability;
  /** CD = 8 + proficiência + modificador (+ outros, quando houver). */
  saveDc: DerivedValue;
  /** Ataque de magia = proficiência + modificador. */
  attack: DerivedValue;
  mode: ClassCasting["spells"];
  cantrips: { max: number; chosen: number };
  /** Magias de 1º círculo ou mais: conhecidas (modo "known") ou preparadas. */
  spells: { max: number; maxContributions: Contribution[]; chosen: number };
  /** Maior círculo que a classe já conjura (0 = só truques). */
  maxSpellLevel: number;
  /** Pode conjurar como Ritual: "ready" = magia pronta; "book" = do grimório, sem preparar (Mago). */
  ritual: "ready" | "book" | null;
  /** Magias que a subclasse acrescenta à lista desta classe (Corruptor 2014), B-19. */
  expanded: string[];
  /**
   * Grimório do Mago (as duas edições): seis magias de 1º círculo no nível 1 e mais duas a cada nível
   * de Mago. `fromLevels` é o que os níveis dão; magias copiadas de pergaminhos e grimórios são extras.
   */
  spellbook: { count: number; fromLevels: number } | null;
  /**
   * Arcana Mística do Bruxo (as duas edições): uma magia de Bruxo de 6º, 7º, 8º e 9º círculo, liberadas
   * nos níveis 11, 13, 15 e 17. Conjurada sem espaço, uma vez por descanso longo; não conta nas magias.
   */
  arcanum: Array<{ level: number; spellId: string | null; resourceId: string }>;
  /**
   * Mago (Maestria de Magias, Assinatura Mágica): vagas para marcar magias do grimório. `spellIds` segue
   * a ordem das vagas; `resource` (Assinatura) conta o uso sem espaço daquela vaga.
   */
  marks: Array<{
    mark: "spell-mastery" | "signature-spells";
    source: Name;
    alwaysPrepared: boolean;
    actionOnly: boolean;
    slots: Array<{ level: number; resource: string | null; spellId: string | null }>;
  }>;
  /** Lista de magias usada (a da própria classe; "wizard" para Cavaleiro/Trapaceiro Arcano). */
  spellList: string;
  /** Espaços: Conjuração ("shared") ou Magia de Pacto ("pact"); `slotRow` = linha da tabela neste nível. */
  slotKind: "shared" | "pact";
  slotRow: number[];
  /** 2014 Cavaleiro/Trapaceiro Arcano: escolas obrigatórias e quantas magias de outra escola cabem. */
  schools: { schools: string[]; anySchool: number; anySchoolUsed: number } | null;
  /** Conjura pela subclasse, contando um terço do nível na multiclasse. */
  third: boolean;
  /** Outras listas que a classe já usa (2024 Segredos Mágicos). */
  extraLists: string[];
  /** Magias de outras listas pegas por uma característica (Segredos Mágicos, Descobertas Mágicas). */
  grants: Array<{
    id: string;
    name: Name;
    from: "any" | string[];
    max: number;
    used: number;
    counts: boolean;
  }>;
  source: SourceRef;
  /**
   * Magias de talento (B-21, Iniciado em Magia): não é uma classe. `key` é o `classId` das magias;
   * `resourceId` conta a conjuração sem espaço (uma por descanso longo); `slotCasting`: a magia de
   * 1º círculo também sai com os espaços do personagem (2024). `null` nas classes.
   */
  feat: { key: string; featId: string; resourceId: string; freeUsed: boolean; slotCasting: boolean } | null;
}

/** Talento de magias que ainda precisa de escolha (lista e/ou atributo), ou já pronto. */
export interface FeatSpellSetup {
  key: string;
  featId: string;
  name: Name;
  lists: Array<{ id: string; name: Name }>;
  /** A lista veio junto com o talento (ex.: Iniciado em Magia (Mago) do antecedente Sábio). */
  listFixed: boolean;
  /** Atributos para escolher; `null` = o da lista (2014). */
  abilities: Ability[] | null;
  list: string | null;
  ability: Ability | null;
  ready: boolean;
  source: SourceRef;
}

/** 2014: o atributo das magias do Iniciado em Magia é o da classe escolhida (LdJ 2014, cap. 6). */
export const FEAT_LIST_ABILITY: Record<string, Ability> = {
  bard: "cha",
  cleric: "wis",
  druid: "wis",
  sorcerer: "cha",
  warlock: "cha",
  wizard: "int",
};

/**
 * Características que deixam pegar magias de outras listas (M33), conferidas nos livros de referência:
 * - 2014 Segredos Mágicos (Bardo 10/14/18): duas magias de qualquer classe por vez, contadas nas
 *   Magias Conhecidas; Segredos Mágicos Adicionais (Colégio do Conhecimento, 6): duas de qualquer
 *   classe que não contam.
 * - 2024 Descobertas Mágicas (Colégio do Conhecimento, 6): duas de Clérigo, Druida ou Mago, sempre
 *   preparadas e fora da conta; Segredos Mágicos (Bardo 10): a lista do Bardo passa a incluir as de
 *   Clérigo, Druida e Mago (ver EXTRA_LISTS).
 */
export const SPELL_GRANTS: Record<
  Edition,
  Array<{
    id: string;
    classId: string;
    featureIds: string[];
    per: number;
    from: "any" | string[];
    counts: boolean;
    name: Name;
  }>
> = {
  "2014": [
    {
      id: "magical-secrets",
      classId: "bard",
      featureIds: ["magical-secrets", "magical-secrets-2", "magical-secrets-3"],
      per: 2,
      from: "any",
      counts: true,
      name: { pt: "Segredos Mágicos", en: "Magical Secrets" },
    },
    {
      id: "additional-magical-secrets",
      classId: "bard",
      featureIds: ["additional-magical-secrets"],
      per: 2,
      from: "any",
      counts: false,
      name: { pt: "Segredos Mágicos Adicionais", en: "Additional Magical Secrets" },
    },
  ],
  "2024": [
    {
      id: "magical-discoveries",
      classId: "bard",
      featureIds: ["magical-discoveries"],
      per: 2,
      from: ["cleric", "druid", "wizard"],
      counts: false,
      name: { pt: "Descobertas Mágicas", en: "Magical Discoveries" },
    },
  ],
};
/** Listas que a classe passa a usar quando tem a característica (2024 Segredos Mágicos). */
export const EXTRA_LISTS: Record<Edition, Array<{ classId: string; featureId: string; lists: string[] }>> = {
  "2014": [],
  "2024": [{ classId: "bard", featureId: "magical-secrets", lists: ["cleric", "druid", "wizard"] }],
};

/** Arcana Mística: círculo → nível de Bruxo que a libera (LdJ 2014 e 2024, tabela do Bruxo). */
export const MYSTIC_ARCANUM: Record<number, number> = { 6: 11, 7: 13, 8: 15, 9: 17 };
export const isArcanum = (classId: string, spellLevel: number) => classId === "warlock" && spellLevel >= 6;

export interface SlotRow {
  level: number;
  max: number;
  spent: number;
  available: number;
}

export interface SheetSpellcasting {
  classes: CastingClass[];
  /** Espaços da Conjuração (recuperados no descanso longo), só os círculos com espaço. */
  slots: SlotRow[];
  /** Como o número de espaços foi obtido (classe única ou tabela de multiclasse). */
  slotsFrom: Name | null;
  /** Magia de Pacto: espaços de um único círculo, recuperados também no descanso curto. */
  pact: SlotRow | null;
  concentration: { spellId: string; name: Name; slotLevel: number } | null;
  /** Magias sempre preparadas pela subclasse (B-19): não contam no limite. */
  alwaysPrepared: Array<{ classId: string; spellId: string; source: Name }>;
  /** Armadura sem treinamento impede conjurar (as duas edições). */
  blockedBy: SourceRef | null;
  /** Talentos de magias (B-21): o que já está escolhido e o que falta. */
  featSetup: FeatSpellSetup[];
}

/** Ritual por classe: 2014 é característica de Bardo, Clérigo, Druida e Mago; 2024 vale para todos. */
const RITUAL: Record<Edition, Record<string, CastingClass["ritual"]>> = {
  "2014": { bard: "ready", cleric: "ready", druid: "ready", wizard: "book" },
  "2024": {
    bard: "ready",
    cleric: "ready",
    druid: "ready",
    paladin: "ready",
    ranger: "ready",
    sorcerer: "ready",
    warlock: "ready",
    wizard: "book",
  },
};

const ABILITY_NAMES: Record<Ability, Name> = {
  str: { pt: "Força", en: "Strength" },
  dex: { pt: "Destreza", en: "Dexterity" },
  con: { pt: "Constituição", en: "Constitution" },
  int: { pt: "Inteligência", en: "Intelligence" },
  wis: { pt: "Sabedoria", en: "Wisdom" },
  cha: { pt: "Carisma", en: "Charisma" },
};

export const spellById = (pack: ContentPack, id: string): Spell | undefined =>
  pack.spells.find((s) => s.id === id);

/** Linha da tabela de conjuração da classe no nível dela (`null` se ainda não conjura). */
export function castingRow(pack: ContentPack, classId: string, classLevel: number) {
  return pack.casting[classId]?.rows[classLevel - 1] ?? null;
}

/**
 * Como uma classe do personagem conjura: pela própria classe (Mago, Bruxo…) ou pela subclasse
 * (Cavaleiro Arcano, Trapaceiro Arcano — M33). `null` se não conjura.
 */
export function casterRules(
  pack: ContentPack,
  cls: Class | undefined,
  subclass: Subclass | undefined,
): {
  ability: Ability;
  startsAtLevel: number;
  casting: ClassCasting;
  spellList: string;
  third: boolean;
  schools: SubclassSpellcasting["schools"];
} | null {
  if (!cls) return null;
  if (cls.spellcasting && pack.casting[cls.id]) {
    return {
      ability: cls.spellcasting.ability,
      startsAtLevel: cls.spellcasting.startsAtLevel,
      casting: pack.casting[cls.id]!,
      spellList: cls.id,
      third: false,
      schools: null,
    };
  }
  const sc = subclass?.spellcasting;
  if (!sc) return null;
  return {
    ability: sc.ability,
    startsAtLevel: sc.startsAtLevel,
    casting: sc.casting,
    spellList: sc.spellList,
    third: true,
    schools: sc.schools,
  };
}

/**
 * Nível de conjurador para a tabela de multiclasse: níveis de conjurador completo + metade dos de
 * Paladino e Patrulheiro (2014 arredonda para baixo; 2024 para cima). O Bruxo não entra (Magia de Pacto).
 */
const HALF_CASTERS = ["paladin", "ranger"];

export function multiclassCasterLevel(state: CharacterState, pack: ContentPack): number {
  let total = 0;
  for (const c of state.classes) {
    const cls = pack.classes.find((x) => x.id === c.classId);
    const rules = casterRules(
      pack,
      cls,
      cls?.subclasses.find((x) => x.id === c.subclassId),
    );
    const casting = rules?.casting;
    if (!casting || casting.slots === "pact") continue;
    // Cavaleiro Arcano / Trapaceiro Arcano: um terço, arredondado para baixo (as duas edições).
    if (rules.third) total += Math.floor(c.level / 3);
    else if (HALF_CASTERS.includes(c.classId))
      total += state.edition === "2014" ? Math.floor(c.level / 2) : Math.ceil(c.level / 2);
    else total += c.level;
  }
  return total;
}

export function deriveSpellcasting(
  state: CharacterState,
  pack: ContentPack,
  collected: Collected,
  abilities: Record<Ability, { modifier: number }>,
  pb: number,
  exhaustion: ExhaustionEffects,
  exhaustionSource: SourceRef,
  untrainedArmor: SourceRef | null,
): SheetSpellcasting {
  const classes: CastingClass[] = [];
  // Magias de subclasse + magias sempre preparadas dadas por características (Palavras de Criação).
  const fromSubclass = [
    ...subclassSpellsOf(state, pack),
    ...collected.granted.flatMap(({ effect, source }) =>
      effect.type === "always_prepared"
        ? effect.spells
            .filter((spellId) => spellById(pack, spellId))
            .map((spellId) => ({
              classId: effect.classId,
              spellId,
              mode: "prepared" as const,
              source: source.name,
            }))
        : [],
    ),
  ];
  const pbSource = rule("proficiency-bonus", "Bônus de proficiência", "Proficiency bonus");
  const penalty: Contribution[] = exhaustion.d20Penalty
    ? [{ source: exhaustionSource, value: -exhaustion.d20Penalty }]
    : [];

  for (const { cls, level, subclass } of collected.resolved.classes) {
    const rules = casterRules(pack, cls, subclass);
    if (!cls || !rules || level < rules.startsAtLevel) continue;
    const casting = rules.casting;
    const row = casting.rows[level - 1] ?? null;
    if (!row) continue;
    const ability = rules.ability;
    const mod = abilities[ability].modifier;
    const source: SourceRef = { kind: "class", id: cls.id, name: cls.name };
    const abilityRef: SourceRef = { kind: "ability", id: ability, name: ABILITY_NAMES[ability] };
    // Entradas de magias sempre preparadas (só guardam favorita/nota) não contam no limite.
    const own = state.spells.filter(
      (s) =>
        s.classId === cls.id &&
        !fromSubclass.some((x) => x.mode === "prepared" && x.classId === cls.id && x.spellId === s.spellId),
    );
    const isCantrip = (id: string) => spellById(pack, id)?.level === 0;
    const levelOf = (id: string) => spellById(pack, id)?.level ?? 0;
    // Maestria de Magias e Assinatura Mágica: cada magia marcada ocupa a primeira vaga livre do círculo.
    const marks: CastingClass["marks"] = collected.granted.flatMap(({ effect, source }) => {
      if (effect.type !== "spell_mark" || effect.classId !== cls.id) return [];
      const taken = new Set<string>();
      const slots = effect.slots.map((slot) => {
        const hit = state.spells.find(
          (x) =>
            x.classId === cls.id &&
            x.mark === effect.mark &&
            !taken.has(x.spellId) &&
            levelOf(x.spellId) === slot.level,
        );
        if (hit) taken.add(hit.spellId);
        return { level: slot.level, resource: slot.resource ?? null, spellId: hit?.spellId ?? null };
      });
      return [
        {
          mark: effect.mark,
          source: source.name,
          alwaysPrepared: effect.alwaysPrepared,
          actionOnly: effect.actionOnly,
          slots,
        },
      ];
    });
    const alwaysMarked = new Set(
      marks.filter((m) => m.alwaysPrepared).flatMap((m) => m.slots.map((x) => x.spellId ?? "")),
    );
    // A Arcana Mística não conta nas magias conhecidas do Bruxo.
    // Características que liberam magias de outras listas (só as que o personagem já alcançou).
    const reached = new Set(
      [...cls.features, ...(subclass?.features ?? [])].filter((f) => f.level <= level).map((f) => f.id),
    );
    const grantDefs = SPELL_GRANTS[state.edition].filter((g) => g.classId === cls.id);
    const freeGrants = new Set(grantDefs.filter((g) => !g.counts).map((g) => g.id));
    const counted = own.filter((s) => !s.grant || !freeGrants.has(s.grant));
    const chosenCantrips = counted.filter((s) => isCantrip(s.spellId)).length;
    const leveled = counted.filter((s) => !isCantrip(s.spellId) && !isArcanum(cls.id, levelOf(s.spellId)));
    const chosen =
      casting.spells === "known"
        ? leveled.length
        : leveled.filter((s) => s.prepared && !alwaysMarked.has(s.spellId)).length;

    let max: number;
    let maxContributions: Contribution[];
    if (casting.spells === "known" || casting.spells === "table") {
      max = (casting.spells === "known" ? row.known : row.prepared) ?? 0;
      maxContributions = [
        {
          source: {
            ...source,
            name: { pt: `Tabela: ${cls.name.pt} ${level}`, en: `Table: ${cls.name.en} ${level}` },
          },
          value: max,
        },
      ];
    } else {
      const lv = casting.spells === "mod+level" ? level : Math.floor(level / 2);
      const raw = mod + lv;
      max = Math.max(1, raw);
      maxContributions = [
        { source: abilityRef, value: mod },
        {
          source: {
            ...source,
            name:
              casting.spells === "mod+level"
                ? { pt: `Nível de ${cls.name.pt}`, en: `${cls.name.en} level` }
                : { pt: `Metade do nível de ${cls.name.pt}`, en: `Half ${cls.name.en} level` },
          },
          value: lv,
        },
        ...(raw < 1 ? [{ source: rule("spells-minimum", "Mínimo", "Minimum"), value: 1 - raw }] : []),
      ];
    }
    const maxSpellLevel = row.slots.reduce((m, n, i) => (n > 0 ? i + 1 : m), 0);
    classes.push({
      classId: cls.id,
      name: cls.name,
      classLevel: level,
      ability,
      saveDc: sum([
        { source: rule("spell-dc-base", "Base", "Base"), value: 8 },
        { source: pbSource, value: pb },
        { source: abilityRef, value: mod },
      ]),
      attack: sum([{ source: pbSource, value: pb }, { source: abilityRef, value: mod }, ...penalty]),
      mode: casting.spells,
      // Truques a mais de características (Ordem Divina: Taumaturgo; Ordem Primal: Mágico).
      cantrips: {
        max:
          row.cantrips +
          collected.granted.reduce(
            (n, g) =>
              g.effect.type === "extra_cantrips" && g.effect.classId === cls.id ? n + g.effect.count : n,
            0,
          ),
        chosen: chosenCantrips,
      },
      spells: { max, maxContributions, chosen },
      maxSpellLevel,
      ritual: RITUAL[state.edition][cls.id] ?? null,
      expanded: fromSubclass
        .filter((x) => x.classId === cls.id && x.mode === "expanded")
        .map((x) => x.spellId),
      spellbook:
        RITUAL[state.edition][cls.id] === "book"
          ? {
              count: leveled.length,
              fromLevels:
                6 +
                2 * (level - 1) +
                collected.granted.reduce(
                  (n, { effect }) =>
                    effect.type === "spellbook_bonus" && effect.classId === cls.id
                      ? n + effect.base + Math.max(0, maxSpellLevel - effect.perCircleFrom + 1)
                      : n,
                  0,
                ),
            }
          : null,
      spellList: rules.spellList,
      extraLists: EXTRA_LISTS[state.edition]
        .filter((x) => x.classId === cls.id && reached.has(x.featureId))
        .flatMap((x) => x.lists),
      grants: grantDefs
        .map((g) => ({
          id: g.id,
          name: g.name,
          from: g.from,
          counts: g.counts,
          max: g.per * g.featureIds.filter((f) => reached.has(f)).length,
          used: own.filter((s) => s.grant === g.id).length,
        }))
        .filter((g) => g.max > 0),
      slotKind: casting.slots,
      slotRow: row.slots,
      third: rules.third,
      schools: rules.schools
        ? {
            schools: rules.schools.schools,
            anySchool: rules.schools.anySchoolAt.filter((l) => level >= l).length,
            anySchoolUsed: leveled.filter((s) => {
              const sp = spellById(pack, s.spellId);
              return sp && !rules.schools!.schools.includes(sp.school);
            }).length,
          }
        : null,
      arcanum:
        cls.id === "warlock"
          ? Object.entries(MYSTIC_ARCANUM)
              .filter(([, at]) => level >= at)
              .map(([circle]) => ({
                level: Number(circle),
                spellId: own.find((s) => levelOf(s.spellId) === Number(circle))?.spellId ?? null,
                resourceId: `mystic-arcanum-${circle}`,
              }))
          : [],
      marks,
      source,
      feat: null,
    });
  }

  // Espaços compartilhados: uma classe usa a própria tabela; duas ou mais, a tabela de multiclasse
  // (a do Mago no nível de conjurador combinado).
  const shared = classes.filter((c) => c.slotKind === "shared");
  let slotMax: number[] = [];
  let slotsFrom: Name | null = null;
  if (shared.length === 1) {
    const c = shared[0]!;
    slotMax = c.slotRow;
    slotsFrom = { pt: `${c.name.pt} ${c.classLevel}`, en: `${c.name.en} ${c.classLevel}` };
  } else if (shared.length > 1) {
    const casterLevel = multiclassCasterLevel(state, pack);
    slotMax = castingRow(pack, "wizard", casterLevel)?.slots ?? [];
    slotsFrom = {
      pt: `Multiclasse: nível de conjurador ${casterLevel}`,
      en: `Multiclass: caster level ${casterLevel}`,
    };
  }
  const slots: SlotRow[] = slotMax.flatMap((max, i) => {
    if (max === 0) return [];
    const level = i + 1;
    const spent = Math.min(max, state.spellSlotsSpent[String(level) as `${SlotLevel}`] ?? 0);
    return [{ level, max, spent, available: max - spent }];
  });

  const warlock = classes.find((c) => c.slotKind === "pact");
  let pact: SlotRow | null = null;
  if (warlock) {
    const row = { slots: warlock.slotRow };
    const i = row.slots.findIndex((n) => n > 0);
    if (i >= 0) {
      const max = row.slots[i]!;
      const spent = Math.min(max, state.pactSlotsSpent);
      pact = { level: i + 1, max, spent, available: max - spent };
    }
  }

  // Talentos de magias (B-21): entram depois das contas de espaços (não são classes conjuradoras).
  const featSetup: FeatSpellSetup[] = collected.featSpells.map(({ key, feat, variant, source }) => {
    const g = feat.spellGrant!;
    const saved = state.featSpells[key];
    const fixed = variant && g.lists.includes(variant) ? variant : null;
    const list = fixed ?? (saved?.list && g.lists.includes(saved.list) ? saved.list : null);
    const abilities = g.ability === "by-list" ? null : g.ability;
    const ability =
      abilities === null
        ? list
          ? (FEAT_LIST_ABILITY[list] ?? null)
          : null
        : saved?.ability && abilities.includes(saved.ability)
          ? saved.ability
          : null;
    return {
      key,
      featId: feat.id,
      name: feat.name,
      lists: g.lists.map((id) => ({
        id,
        name: pack.classes.find((c) => c.id === id)?.name ?? { pt: id, en: id },
      })),
      listFixed: fixed !== null,
      abilities,
      list,
      ability,
      ready: list !== null && ability !== null,
      source,
    };
  });
  for (const setup of featSetup) {
    if (!setup.ready) continue;
    const g = collected.featSpells.find((f) => f.key === setup.key)!.feat.spellGrant!;
    const ability = setup.ability!;
    const list = setup.list!;
    const mod = abilities[ability].modifier;
    const abilityRef: SourceRef = { kind: "ability", id: ability, name: ABILITY_NAMES[ability] };
    const own = state.spells.filter((x) => x.classId === setup.key);
    const isCantrip = (id: string) => spellById(pack, id)?.level === 0;
    const listName = setup.lists.find((l) => l.id === list)!.name;
    const resourceId = featSpellResource(setup.key);
    const level = characterLevel(state);
    classes.push({
      classId: setup.key,
      name: { pt: `${setup.name.pt} (${listName.pt})`, en: `${setup.name.en} (${listName.en})` },
      classLevel: level,
      ability,
      saveDc: sum([
        { source: rule("spell-dc-base", "Base", "Base"), value: 8 },
        { source: pbSource, value: pb },
        { source: abilityRef, value: mod },
      ]),
      attack: sum([{ source: pbSource, value: pb }, { source: abilityRef, value: mod }, ...penalty]),
      mode: "known",
      cantrips: { max: g.cantrips, chosen: own.filter((x) => isCantrip(x.spellId)).length },
      spells: {
        max: g.level1,
        maxContributions: [{ source: setup.source, value: g.level1 }],
        chosen: own.filter((x) => !isCantrip(x.spellId)).length,
      },
      maxSpellLevel: g.level1 > 0 ? 1 : 0,
      // 2024: qualquer magia preparada com a marca Ritual pode sair como Ritual; 2014, não.
      ritual: state.edition === "2024" ? "ready" : null,
      expanded: [],
      spellbook: null,
      spellList: list,
      extraLists: [],
      grants: [],
      slotKind: "shared",
      slotRow: [],
      third: false,
      schools: null,
      arcanum: [],
      marks: [],
      source: setup.source,
      feat: {
        key: setup.key,
        featId: setup.featId,
        resourceId,
        freeUsed: (state.resources[resourceId] ?? 0) >= 1,
        slotCasting: g.slotCasting,
      },
    });
  }

  const conc = state.concentration;
  const concSpell = conc && spellById(pack, conc.spellId);
  return {
    classes,
    slots,
    slotsFrom,
    pact,
    concentration:
      conc && concSpell ? { spellId: conc.spellId, name: concSpell.name, slotLevel: conc.slotLevel } : null,
    blockedBy: classes.length ? untrainedArmor : null,
    alwaysPrepared: fromSubclass
      .filter((x) => x.mode === "prepared" && classes.some((c) => c.classId === x.classId))
      .map(({ classId, spellId, source }) => ({ classId, spellId, source })),
    featSetup,
  };
}

/**
 * Magias de subclasse em vigor (B-19): a lista do terreno escolhido (Círculo da Terra) ou a única,
 * até o nível atual na classe. Listas "expanded" valem inteiras (o círculo limita o aprendizado).
 */
export function subclassSpellsOf(
  state: CharacterState,
  pack: ContentPack,
): Array<{ classId: string; spellId: string; mode: "prepared" | "expanded"; source: Name }> {
  const out: Array<{ classId: string; spellId: string; mode: "prepared" | "expanded"; source: Name }> = [];
  for (const entry of state.classes) {
    if (!entry.subclassId) continue;
    const def = pack.subclassSpells.find(
      (d) => d.classId === entry.classId && d.subclassId === entry.subclassId,
    );
    if (!def) continue;
    const key = def.choiceId ? state.choices[def.choiceId]?.[0] : "all";
    const rows = key ? def.lists[key] : undefined;
    if (!rows) continue;
    const source = pack.classes
      .find((c) => c.id === entry.classId)
      ?.subclasses.find((s) => s.id === entry.subclassId)?.name ?? {
      pt: entry.subclassId,
      en: entry.subclassId,
    };
    for (const [level, ids] of rows) {
      if (def.mode === "prepared" && level > entry.level) continue;
      for (const spellId of ids) {
        if (!out.some((o) => o.classId === entry.classId && o.spellId === spellId)) {
          out.push({ classId: entry.classId, spellId, mode: def.mode, source });
        }
      }
    }
  }
  return out;
}
