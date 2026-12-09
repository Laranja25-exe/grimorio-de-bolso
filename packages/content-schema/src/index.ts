import { z } from "zod";

/*
 * Formato do conteúdo do Grimório de Bolso (arquitetura §5.2 e §6).
 *
 * Regras gerais:
 * - Todo item tem exatamente uma edição (2014 | 2024). Itens de edições diferentes nunca se misturam.
 * - IDs internos são neutros, em inglês e kebab-case (ADR-001, D-03). Nomes exibidos ficam em `name.pt`.
 * - O conteúdo embutido vem do SRD (CC-BY-4.0) e tem status `official_srd`.
 * - Efeitos mecânicos ainda não implementados ficam marcados (`mechanics: "pending"`), nunca escondidos.
 */

// ───────────────────────────── Primitivos ─────────────────────────────

export const EditionSchema = z.enum(["2014", "2024"]);
export type Edition = z.infer<typeof EditionSchema>;

export const ContentStatusSchema = z.enum(["official_srd", "extracted", "reviewed", "validated", "homebrew"]);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

/** Somente estes estados podem ser consumidos pelo motor de regras. */
export const ENGINE_USABLE_STATUSES: readonly ContentStatus[] = ["official_srd", "validated", "homebrew"];

export const IdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "ID deve ser kebab-case minúsculo");

export const AbilitySchema = z.enum(["str", "dex", "con", "int", "wis", "cha"]);
export type Ability = z.infer<typeof AbilitySchema>;

export const NameSchema = z.strictObject({
  pt: z.string().min(1),
  en: z.string().min(1),
});
export type Name = z.infer<typeof NameSchema>;

export const SourceSchema = z.union([
  z.strictObject({
    document: z.enum(["SRD 5.1", "SRD 5.2.1"]),
    license: z.literal("CC-BY-4.0"),
  }),
  /** Lido do livro do próprio jogador (M33): só neste computador, nunca distribuído. */
  z.strictObject({ document: z.literal("user-book"), license: z.literal("personal-copy") }),
]);

export const SizeSchema = z.enum(["tiny", "small", "medium", "large"]);

/** `skill_or_tool`: só em escolhas — perícia ou ferramenta, à escolha (Perito, LdJ 2014). */
export const ProficiencyKindSchema = z.enum([
  "skill",
  "saving_throw",
  "armor",
  "weapon",
  "tool",
  "language",
  "skill_or_tool",
]);
export type ProficiencyKind = z.infer<typeof ProficiencyKindSchema>;

// ───────────────────────────── Efeitos e escolhas ─────────────────────────────

/**
 * Situação da implementação mecânica de um traço:
 * - `complete`: todos os efeitos estão modelados;
 * - `partial`: parte está modelada (o resto é exibido como texto);
 * - `pending`: nenhum efeito modelado ainda — a ficha avisa "efeito ainda não aplicado".
 * - `none`: o traço não tem efeito mecânico na ficha (ex.: apenas descritivo).
 */
/** Os 13 tipos de dano (ids do SRD; o nome em português de cada livro fica no motor). */
export const DAMAGE_TYPES = [
  "acid",
  "bludgeoning",
  "cold",
  "fire",
  "force",
  "lightning",
  "necrotic",
  "piercing",
  "poison",
  "psychic",
  "radiant",
  "slashing",
  "thunder",
] as const;
export const DamageTypeSchema = z.enum(DAMAGE_TYPES);
export type DamageType = z.infer<typeof DamageTypeSchema>;

/**
 * Situação da mecânica de uma característica: `complete` (o app calcula), `partial`/`pending` (falta;
 * aparece em "Ainda sem efeito aplicado"), `manual` (depende do mestre ou da cena e não vira conta: a
 * ficha mostra a regra resumida em "Você aplica na mesa") e `none` (não tem mecânica).
 */
export const MechanicsStatusSchema = z.enum(["complete", "partial", "pending", "manual", "none"]);

/**
 * Efeitos declarativos (arquitetura §4.1). Subconjunto da v0.1: apenas o que altera valores da aba Principal.
 * Novos tipos entram por versão, com testes.
 */
export const EffectSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("ability_bonus"),
    ability: AbilitySchema,
    value: z.int(),
    /** O bônus também eleva o máximo do atributo (ex.: Campeão Primitivo: até 24 em 2014, 25 em 2024). */
    raisesMaxTo: z.int().min(21).max(30).optional(),
  }),
  z.strictObject({ type: z.literal("proficiency"), kind: ProficiencyKindSchema, id: IdSchema }),
  /** PV máximos aumentam em `value` por nível de personagem (ex.: Tenacidade Anã). */
  z.strictObject({ type: z.literal("hp_max_per_level"), value: z.int() }),
  z.strictObject({ type: z.literal("sense"), sense: z.literal("darkvision"), rangeFt: z.int().positive() }),
  /** Substitui o deslocamento base de caminhada (ex.: Elfo Silvestre de 2024). */
  z.strictObject({ type: z.literal("speed_set"), valueFt: z.int().positive() }),
  /**
   * Fórmula alternativa de CA sem armadura (ex.: Defesa sem Armadura: 10 + DES + CON).
   * O motor usa a maior fórmula aplicável (arquitetura §4.1, operação `candidate`).
   */
  z.strictObject({
    type: z.literal("ac_base_formula"),
    base: z.int(),
    abilities: z.array(AbilitySchema),
    allowsShield: z.boolean(),
  }),
  /**
   * Soma ao deslocamento de caminhada. `steps`: [nível da classe, pés] — vale o maior degrau alcançado
   * (ex.: Movimento sem Armadura do Monge: +10 no 2, +15 no 6 … +30 no 18).
   * `condition`: exigência de equipamento. Enquanto o inventário não existe (v0.4), o personagem é
   * considerado sem armadura e sem escudo, e a condição aparece na explicação do valor.
   */
  z.strictObject({
    type: z.literal("speed_bonus"),
    steps: z.array(z.tuple([z.int().min(1).max(20), z.int().positive()])).min(1),
    condition: z.enum(["no-heavy-armor", "unarmored-no-shield"]).nullable(),
  }),
  /** Soma o modificador de um atributo (com mínimo) a todos os testes de resistência (ex.: Aura de Proteção). */
  z.strictObject({ type: z.literal("save_ability_bonus"), ability: AbilitySchema, min: z.int() }),
  /**
   * Metade do bônus de proficiência em testes de atributo SEM proficiência (ex.: Versatilidade do Bardo,
   * Atletismo Extraordinário do Campeão 2014). `abilities: null` = todos. Não acumula: vale o maior.
   */
  z.strictObject({
    type: z.literal("half_proficiency"),
    rounding: z.enum(["down", "up"]),
    abilities: z.array(AbilitySchema).nullable(),
    /** A iniciativa é um teste de Destreza e também recebe o bônus. */
    includesInitiative: z.boolean(),
  }),
  /**
   * Recurso com usos limitados (prompt mestre §8, §10): Fúria, Forma Selvagem, Chi, Cura pelas Mãos…
   * `max`: tabela por nível da classe (`null` = ilimitado), modificador de atributo, ou nível × fator.
   * Descanso longo recupera tudo. `shortRest`: o que o descanso curto recupera (nada, 1 uso ou tudo);
   * `shortRestAllFromLevel`: a partir desse nível da classe, o curto recupera tudo (Fonte de Inspiração).
   */
  z.strictObject({
    type: z.literal("resource"),
    id: IdSchema,
    name: NameSchema,
    unit: z.enum(["uses", "points"]),
    max: z.discriminatedUnion("kind", [
      z.strictObject({
        kind: z.literal("table"),
        steps: z.array(z.tuple([z.int().min(1).max(20), z.int().positive().nullable()])).min(1),
      }),
      z.strictObject({
        kind: z.literal("ability"),
        ability: AbilitySchema,
        plus: z.int(),
        min: z.int().min(0),
      }),
      z.strictObject({ kind: z.literal("class-level"), multiplier: z.int().positive() }),
      /** Igual ao bônus de proficiência (Mapa Estelar, Presságio Cósmico, Cauterizar Chamas). */
      z.strictObject({ kind: z.literal("proficiency") }),
    ]),
    shortRest: z.enum(["none", "one", "all"]),
    shortRestAllFromLevel: z.int().min(1).max(20).optional(),
    /** Recurso que é um dado (Dados de Superioridade): lados por nível da classe, `[nível, lados]`. */
    die: z
      .array(z.tuple([z.int().min(1).max(20), z.int().min(2).max(20)]))
      .min(1)
      .optional(),
  }),
  /**
   * Ataque desarmado melhorado (Artes Marciais do Monge): pode usar o melhor entre os atributos
   * listados e troca o dano fixo pelo dado da tabela, pelo nível da classe.
   */
  z.strictObject({
    type: z.literal("unarmed_strike"),
    abilities: z.array(AbilitySchema).min(1),
    die: z
      .array(
        z.tuple([
          z.int().min(1).max(20),
          z.union([z.literal(4), z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
        ]),
      )
      .min(1),
  }),
  /** Bônus na CA enquanto veste armadura (Estilo de Luta Defesa). */
  z.strictObject({ type: z.literal("armor_ac_bonus"), value: z.int() }),
  /** Bônus nas jogadas de ataque com armas à distância (Estilo de Luta Arquearia). */
  z.strictObject({ type: z.literal("ranged_weapon_attack_bonus"), value: z.int() }),
  /**
   * Bônus no dano de arma corpo a corpo empunhada com uma mão, sem outras armas (Estilo de Luta
   * Duelismo). O app considera "sem outras armas" = só uma arma equipada.
   */
  z.strictObject({ type: z.literal("one_handed_melee_damage_bonus"), value: z.int() }),
  /** O deslocamento não diminui por armadura pesada sem a Força mínima (Anão de 2014). */
  z.strictObject({ type: z.literal("ignore_heavy_armor_speed_penalty") }),
  /**
   * Combate com Armas Grandes: nos dados de dano de arma corpo a corpo empunhada com as duas mãos
   * (Duas Mãos ou Versátil a duas mãos). 2014 `reroll`: 1 ou 2 é rolado de novo uma vez e vale o novo;
   * 2024 `min3`: 1 ou 2 conta como 3.
   */
  z.strictObject({ type: z.literal("great_weapon_fighting"), mode: z.enum(["reroll", "min3"]) }),
  /** Combate com Duas Armas: o ataque da mão inábil soma o modificador de atributo ao dano. */
  z.strictObject({ type: z.literal("two_weapon_fighting") }),
  /** Ataque Extra: ataques por ação de Ataque (2, 3 ou 4). Não acumula: vale o maior. */
  z.strictObject({ type: z.literal("extra_attack"), attacks: z.int().min(2).max(4) }),
  /**
   * Golpe poderoso com arma Pesada (Mestre de Armas Grandes): 2014 `minus5plus10` (−5 no ataque,
   * +10 no dano, à escolha antes de atacar). Vira um botão nos ataques com arma Pesada proficiente.
   */
  z.strictObject({ type: z.literal("heavy_weapon_power"), mode: z.enum(["minus5plus10"]) }),
  /**
   * CD de uma característica (manobras do Mestre da Batalha): 8 + proficiência + o melhor dos
   * atributos listados.
   */
  z.strictObject({
    type: z.literal("feature_dc"),
    id: IdSchema,
    name: NameSchema,
    abilities: z.array(AbilitySchema).min(1),
  }),
  /**
   * Resistência (metade do dano), imunidade (nenhum) ou vulnerabilidade (o dobro) a tipos de dano.
   * `types: "all"` = todo dano (Petrificado). `when`: só vale nessa situação (ex.: "em Fúria") — o
   * jogador marca na hora de aplicar o dano; `null` = sempre.
   */
  z.strictObject({
    type: z.literal("damage_defense"),
    defense: z.enum(["resistance", "immunity", "vulnerability"]),
    types: z.union([z.array(DamageTypeSchema).min(1), z.literal("all")]),
    when: z.string().min(1).max(80).nullable(),
  }),
  /**
   * Fúria do Bárbaro. `damage`: [nível do Bárbaro, bônus de dano] (vale o maior degrau). `rounds`:
   * duração máxima em rodadas (2014: 1 minuto; 2024: até 10 minutos estendendo a cada turno).
   * Enquanto a Fúria está ativa, efeitos com `when` igual a "em Fúria"/"enquanto estiver em Fúria"
   * passam a valer sozinhos.
   */
  z.strictObject({
    type: z.literal("rage"),
    damage: z.array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(10)])).min(1),
    rounds: z.int().min(1).max(1000),
    /** 2014: o bônus só vale em ataques corpo a corpo com arma; 2024: qualquer ataque com Força. */
    attacks: z.enum(["melee-str", "str"]),
  }),
  /** Ataque Descuidado/Imprudente: vantagem nos ataques com Força no turno (2014: corpo a corpo). */
  z.strictObject({ type: z.literal("reckless_attack"), attacks: z.enum(["melee-str", "str"]) }),
  /** Crítico Brutal (2014): dados de arma a mais no crítico corpo a corpo. `steps`: [nível, dados]. */
  z.strictObject({
    type: z.literal("brutal_critical"),
    steps: z.array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(5)])).min(1),
  }),
  /**
   * Golpe Brutal (2024): com Ataque Imprudente, abre mão da vantagem num ataque com Força; se acertar,
   * soma d10s (`steps`: [nível, quantidade]) e um efeito da lista (`effects`: [nível, nome, resumo]).
   * `twoEffectsFrom`: nível a partir do qual escolhe dois efeitos diferentes.
   */
  z.strictObject({
    type: z.literal("brutal_strike"),
    steps: z.array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(5)])).min(1),
    effects: z.array(z.tuple([z.int().min(1).max(20), NameSchema, z.string().min(1).max(160)])).min(1),
    twoEffectsFrom: z.int().min(1).max(20),
  }),
  /**
   * Fúria Implacável: a 0 PV em Fúria (sem morrer), resistência de Constituição CD 10 (+5 a cada uso,
   * volta a 10 no descanso). Sucesso: 1 PV (2014) ou o dobro do nível de Bárbaro (2024).
   */
  z.strictObject({ type: z.literal("relentless_rage"), hp: z.enum(["one", "double-level"]) }),
  /** Força Indomável: teste de Força (e resistência de Força, 2024) abaixo do valor de Força usa o valor. */
  z.strictObject({ type: z.literal("indomitable_might"), saves: z.boolean() }),
  /**
   * Frenesi do Berserker. 2014 `bonus-attack`: entrar em Fúria em frenesi dá um ataque corpo a corpo
   * como ação bônus a cada turno e 1 nível de Exaustão quando a Fúria acaba. 2024 `extra-damage`: com
   * Ataque Imprudente em Fúria, o primeiro acerto com Força no turno soma tantos d6 quanto o Dano da Fúria.
   */
  z.strictObject({ type: z.literal("frenzy"), mode: z.enum(["bonus-attack", "extra-damage"]) }),
  /**
   * Fúria Inconsciente/Irracional: em Fúria, Amedrontado e Enfeitiçado não valem. 2014 `suspend`:
   * ficam suspensos até a Fúria acabar; 2024 `end`: terminam ao entrar em Fúria.
   */
  z.strictObject({ type: z.literal("mindless_rage"), mode: z.enum(["suspend", "end"]) }),
  /**
   * Ação que gasta um recurso (Inspiração de Bardo, Palavras de Interrupção…). `slot`: o que ocupa no
   * turno; `roll`: rola o dado do recurso; `spend: "on-success"`: só gasta se der certo (Perícia
   * Inigualável 2024). `summary`: resumo curto escrito por nós (não o texto do livro).
   */
  z.strictObject({
    type: z.literal("resource_action"),
    id: IdSchema,
    name: NameSchema,
    /** Recurso gasto; `"none"` = sem limite de usos (Aura de Esporos, flecha do Arqueiro). */
    resource: IdSchema,
    /** Pontos gastos de uma vez (Corpo Vazio: 4; Palma Vibrante: 3). Padrão 1. */
    cost: z.int().min(1).max(20).optional(),
    /** O resultado rolado vale para você: cura (Integridade Corporal 2024) ou PV temporários. */
    selfRoll: z.enum(["heal", "temp-hp"]).optional(),
    /**
     * Recupera todo este recurso ao usar (Metabolismo Incomum: os Pontos de Foco). Especiais:
     * `pact-slots` (todos os espaços de Pacto) e `pact-slots-half` (metade, arredondando para cima).
     */
    restores: IdSchema.optional(),
    /** Mostra a CD de uma característica (`feature_dc`), como a CD de Chi/Foco. */
    dcFeature: IdSchema.optional(),
    /**
     * Gasta um espaço de magia à escolha e rola `base` + (círculo − 1) dados, até `max`; `bonus`:
     * +1 dado numa situação (Destruição Divina 2014: corruptor ou morto-vivo).
     */
    slotDice: z
      .strictObject({
        sides: z.int().min(2).max(12),
        base: z.int().min(1).max(10),
        max: z.int().min(1).max(20),
        bonus: z.string().min(1).max(80).optional(),
      })
      .optional(),
    /** Gasta um espaço de magia à escolha, sem rolar (Consciência Primitiva). */
    spendSlot: z.boolean().optional(),
    /** Você escolhe quantos pontos gastar, sem cura (Magia Duplicada 2014: o círculo da magia). */
    choosePoints: z.boolean().optional(),
    /** Você escolhe quantos pontos gastar; cada ponto é 1 PV (Cura pelas Mãos). */
    spendPoints: z.boolean().optional(),
    slot: z.enum(["action", "bonus", "reaction", "none"]),
    roll: z.boolean(),
    spend: z.enum(["always", "on-success"]),
    summary: z.string().min(1).max(200),
    /**
     * Dados próprios em vez do dado do recurso: `sides` com a quantidade pelo nível (`steps`) ou pelo
     * modificador de um atributo (`countAbility`, mínimo 1), mais um atributo (`plusAbility`).
     */
    expr: z
      .strictObject({
        sides: z.int().min(2).max(100),
        steps: z
          .array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(20)]))
          .min(1)
          .optional(),
        countAbility: AbilitySchema.optional(),
        /** Soma o nível da classe (Defletir Projéteis: 1d10 + Destreza + nível de monge). */
        plusLevel: z.boolean().optional(),
        /** Lados por nível (`[nível, lados]`): Aura de Esporos d4 → d6 → d8 → d10. */
        sidesSteps: z
          .array(z.tuple([z.int().min(1).max(20), z.int().min(2).max(100)]))
          .min(1)
          .optional(),
        plusAbility: AbilitySchema.optional(),
        /** Sucesso se o resultado for até o nível da classe (Intervenção Divina 2014). */
        successAtMostLevel: z.boolean().optional(),
      })
      .optional(),
    /** Total a dividir: `perLevel` × nível da classe + `plus` (Preservar a Vida: 5 × nível). */
    pool: z
      .strictObject({
        perLevel: z.int().min(1).max(20),
        plus: z.int().min(0).max(50).optional(),
        /** Soma o modificador de um atributo (Bênção do Tenebroso: Carisma + nível). */
        plusAbility: AbilitySchema.optional(),
        /**
         * O que o total é: a dividir (padrão), PV temporários para quem você escolher, PV temporários
         * seus (a ficha aplica ao usar) ou o que cada criatura recupera.
         */
        kind: z.enum(["split", "temp-hp", "self-temp-hp", "each", "reduce", "self-heal"]).optional(),
      })
      .optional(),
    /**
     * Quantos dados gastar, à escolha (Bálsamo da Corte de Verão): até nível ÷ `perLevelDivisor` de
     * uma vez, cada um um ponto do recurso; `tempPerDie`: +1 PV temporário por dado.
     */
    variable: z
      .strictObject({
        sides: z.int().min(2).max(20),
        perLevelDivisor: z.int().min(1).max(4),
        tempPerDie: z.boolean().optional(),
      })
      .optional(),
    /** Mostra a CD de magia desta classe (efeitos de Canalizar Divindade com salvaguarda). */
    dcFrom: IdSchema.optional(),
  }),
  /** Ao rolar iniciativa, o recurso volta até `upTo` usos disponíveis (Inspiração Superior). */
  z.strictObject({
    type: z.literal("initiative_restore"),
    resource: IdSchema,
    upTo: z.int().min(1).max(10),
    /** Só se o recurso estiver zerado (Autoaperfeiçoamento 2014). */
    whenEmpty: z.boolean().optional(),
  }),
  /** Canção do Descanso (2014): +1 dado de PV a quem gastar Dados de Vida no descanso curto. */
  z.strictObject({
    type: z.literal("song_of_rest"),
    die: z.array(z.tuple([z.int().min(1).max(20), z.int().min(4).max(12)])).min(1),
  }),
  /** Magias sempre preparadas por uma característica de classe (ex.: Palavras de Criação). */
  z.strictObject({
    type: z.literal("always_prepared"),
    classId: IdSchema,
    spells: z.array(IdSchema).min(1),
  }),
  /**
   * Gastar um espaço de magia (sem ação) para recuperar um uso de um recurso (Fonte de Inspiração 2024).
   */
  z.strictObject({ type: z.literal("slot_to_resource"), resource: IdSchema }),
  /** Truques a mais para uma classe (Ordem Divina: Taumaturgo; Ordem Primal: Mágico). */
  z.strictObject({ type: z.literal("extra_cantrips"), classId: IdSchema, count: z.int().min(1).max(3) }),
  /** Magias de cura com espaço: + `base` + círculo do espaço (Discípulo da Vida). */
  z.strictObject({ type: z.literal("heal_bonus"), base: z.int().min(0).max(10) }),
  /** Dados de cura de magia (e Canalizar Divindade 2024) usam o maior resultado (Cura Suprema). */
  z.strictObject({ type: z.literal("heal_maximize") }),
  /** Curar outra criatura com espaço de magia também cura você: `base` + círculo (Curandeiro Abençoado). */
  z.strictObject({ type: z.literal("self_heal_on_heal"), base: z.int().min(0).max(10) }),
  /**
   * Dano extra opcional em ataques com arma, uma vez por turno (Golpe Divino): o jogador liga no
   * acerto. `steps`: [nível da classe, quantidade de dados].
   */
  z.strictObject({
    type: z.literal("weapon_extra_damage"),
    id: IdSchema,
    name: NameSchema,
    sides: z.int().min(2).max(12),
    steps: z.array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(10)])).min(1),
    damageType: z.string().min(1).max(60),
    /** Só ataques corpo a corpo (Destruição Divina Aprimorada, Golpes Radiantes). */
    melee: z.boolean().optional(),
    /** Vale também para o Ataque Desarmado (Golpes Radiantes 2024). */
    unarmed: z.boolean().optional(),
    /** Sempre soma (não é escolha do jogador a cada ataque). */
    always: z.boolean().optional(),
    /** Só armas de acuidade ou à distância (Ataque Furtivo). */
    finesseOrRanged: z.boolean().optional(),
  }),
  /** Soma o modificador do atributo ao dano dos truques da classe (Conjuração Poderosa). */
  /**
   * Mago, Evocação Potencializada (as duas edições): soma o modificador do atributo a uma jogada de dano
   * das magias desta classe e desta escola (truques inclusos).
   */
  z.strictObject({
    type: z.literal("spell_damage_ability"),
    classId: IdSchema,
    school: z.string().min(1),
    ability: AbilitySchema,
  }),
  /**
   * Mago Evocador, Truque Potente: quem passa na salvaguarda do truque (2024: ou quem o ataque erra)
   * sofre metade do dano, sem os efeitos adicionais. A ficha avisa no resultado.
   */
  z.strictObject({ type: z.literal("cantrip_half_damage"), classId: IdSchema, onMiss: z.boolean() }),
  /**
   * Magias extras no grimório (2024 Versado em Evocação): `base` ao ganhar a característica e mais uma
   * a cada círculo novo de espaços a partir de `perCircleFrom`.
   */
  z.strictObject({
    type: z.literal("spellbook_bonus"),
    classId: IdSchema,
    base: z.int().min(0).max(10),
    perCircleFrom: z.int().min(1).max(9),
  }),
  /**
   * Mago, Maestria de Magias e Assinatura Mágica: o jogador marca magias do grimório. Cada vaga tem o
   * círculo exigido e, se o uso sem espaço tem limite, o recurso que conta (sem recurso = à vontade,
   * no círculo da magia). `alwaysPrepared`: sempre preparada e fora da conta; `actionOnly`: só magias
   * com tempo de conjuração de uma ação (2024 Maestria).
   */
  z.strictObject({
    type: z.literal("spell_mark"),
    classId: IdSchema,
    mark: z.enum(["spell-mastery", "signature-spells"]),
    slots: z.array(z.strictObject({ level: z.int().min(1).max(9), resource: IdSchema.optional() })).min(1),
    alwaysPrepared: z.boolean(),
    actionOnly: z.boolean(),
  }),
  /**
   * Mago Evocador, Sobrecarga: dano máximo numa magia desta classe com espaço até `maxSlot`. O primeiro
   * uso é livre (o `resource` de 1 uso); cada uso seguinte antes do descanso longo causa em você
   * (1 + usos anteriores)d12 Necrótico por círculo, ignorando Resistência e Imunidade.
   */
  z.strictObject({
    type: z.literal("overchannel"),
    classId: IdSchema,
    maxSlot: z.int().min(1).max(9),
    resource: IdSchema,
  }),
  z.strictObject({
    type: z.literal("cantrip_damage_ability"),
    classId: IdSchema,
    ability: AbilitySchema,
    /** Só este truque (Explosão Agonizante: Rajada Mística). */
    spellId: IdSchema.optional(),
  }),
  /**
   * Forma Selvagem do Druida. `limits`: [nível, ND máximo, voo permitido, natação permitida];
   * `known`: [nível, formas conhecidas] (2024; vazio = qualquer fera dentro do limite, 2014);
   * `hp`: "beast" (2014: PV da fera, o excesso passa para você) ou "temp" (2024: PV temporários =
   * nível de Druida); `slot`: o que ocupa no turno.
   */
  z.strictObject({
    type: z.literal("wild_shape"),
    limits: z
      .array(z.tuple([z.int().min(1).max(20), z.number().min(0).max(30), z.boolean(), z.boolean()]))
      .min(1),
    known: z.array(z.tuple([z.int().min(1).max(20), z.int().min(1).max(20)])),
    hp: z.enum(["beast", "temp"]),
    slot: z.enum(["action", "bonus"]),
  }),
  /**
   * Melhora a Forma Selvagem (Círculo da Lua 2014): `slot` troca a ação; `cr`: [nível, ND] por
   * degrau; `crDivisor`: a partir de `from`, ND = nível ÷ `by` (para baixo); `elementals`: a partir de
   * `from`, os quatro elementais gastando `uses` usos; `slotHeal`: na forma, Ação Bônus + espaço de
   * magia = 1d8 por círculo. As limitações de voo e natação da tabela continuam valendo.
   */
  z.strictObject({
    type: z.literal("wild_shape_upgrade"),
    slot: z.enum(["action", "bonus"]).optional(),
    cr: z.array(z.tuple([z.int().min(1).max(20), z.number().min(0).max(30)])).optional(),
    crDivisor: z.strictObject({ from: z.int().min(1).max(20), by: z.int().min(1).max(10) }).optional(),
    elementals: z.strictObject({ from: z.int().min(1).max(20), uses: z.int().min(1).max(4) }).optional(),
    slotHeal: z.boolean().optional(),
  }),
  /** Conjurar na Forma Selvagem (Magias da Besta/Bestiais). */
  z.strictObject({ type: z.literal("beast_spells") }),
  /**
   * Conjuração Flexível (Fonte de Magia): espaço ↔ Pontos de Feitiçaria. `costs[i]` = pontos para criar
   * um espaço do círculo i+1; `minLevel[i]` = nível mínimo de Feiticeiro (2024).
   */
  z.strictObject({
    type: z.literal("font_of_magic"),
    resource: IdSchema,
    costs: z.array(z.int().min(1).max(20)).min(1).max(9),
    minLevel: z.array(z.int().min(1).max(20)).optional(),
    /** Ação para criar espaço (e para converter, em 2014). */
    createSlot: z.enum(["bonus", "none"]),
    convertSlot: z.enum(["bonus", "none"]),
  }),
  /**
   * Ao terminar um descanso curto, recupera pontos de um recurso (Restauração Mística/Feiticeira):
   * `amount` fixo ou metade do nível; `gate`: recurso gasto para isso (uma vez por descanso longo).
   */
  z.strictObject({
    type: z.literal("short_rest_regain"),
    resource: IdSchema,
    amount: z.int().min(1).max(20).optional(),
    halfLevel: z.boolean().optional(),
    gate: IdSchema.optional(),
  }),
  /** Evasão: resistência de Destreza para metade do dano → nenhum se passar, metade se falhar. */
  z.strictObject({ type: z.literal("evasion") }),
  /** Talento Confiável: em teste com perícia proficiente, o d20 vale no mínimo `value`. */
  z.strictObject({ type: z.literal("reliable_talent"), value: z.int().min(2).max(20) }),
  /** Imunidade a condições (ex.: Proteção Natural: Envenenado). */
  z.strictObject({ type: z.literal("condition_immunity"), conditions: z.array(IdSchema).min(1) }),
  /** Resistência conforme a opção escolhida noutra escolha (Proteção Natural 2024: o terreno). */
  z.strictObject({
    type: z.literal("damage_defense_by_choice"),
    choiceId: IdSchema,
    defense: z.enum(["resistance", "immunity", "vulnerability"]),
    map: z.record(IdSchema, DamageTypeSchema),
  }),
  /** Marca uma opção escolhida como manobra (usa um Dado de Superioridade); vira ação na aba Combate. */
  z.strictObject({ type: z.literal("maneuver") }),
  /** Margem de crítico das jogadas de ataque com arma (ex.: Crítico Aprimorado: 19). Vale a menor. */
  z.strictObject({ type: z.literal("crit_range"), min: z.int().min(2).max(20) }),
  /**
   * Vantagem ou desvantagem que não é número (B-12). `targets`: "initiative", "save:all", "save:<atr>",
   * "check:<atr>" (todo teste do atributo, perícias incluídas) ou "skill:<id>". `when`: condição em
   * português quando a regra é situacional — vira um lembrete na rolagem, sem aplicar sozinha;
   * `null` = sempre vale. `unlessIncapacitated`: some com a condição Incapacitado (Sentido de Perigo 2024).
   */
  z.strictObject({
    type: z.literal("roll_mode"),
    mode: z.enum(["advantage", "disadvantage"]),
    targets: z
      .array(
        z
          .string()
          .regex(
            /^(initiative|save:(all|str|dex|con|int|wis|cha)|check:(str|dex|con|int|wis|cha)|skill:[a-z-]+)$/,
          ),
      )
      .min(1),
    when: z.string().min(1).nullable(),
    unlessIncapacitated: z.boolean().optional(),
  }),
  /** Bônus fixo na iniciativa (Alerta 2014: +5). */
  z.strictObject({ type: z.literal("initiative_bonus"), value: z.int() }),
  /** Bônus nos valores passivos de certas perícias (Observador 2014: +5 em Percepção e Investigação). */
  z.strictObject({ type: z.literal("passive_bonus"), skills: z.array(IdSchema).min(1), value: z.int() }),
  /**
   * Maestria em Armadura Média (LdJ 2014): com armadura média, a DES soma até 3 (se for 16+) e não há
   * desvantagem em Furtividade.
   */
  z.strictObject({ type: z.literal("medium_armor_mastery") }),
  /** Dado de Vida gasto cura no mínimo 2 × CON (mínimo 2) — Resistente (LdJ 2014). */
  z.strictObject({ type: z.literal("hit_die_minimum") }),
  /** Soma o modificador de um atributo (com mínimo) a testes de certas perícias (ex.: Xamã/Taumaturgo 2024). */
  z.strictObject({
    type: z.literal("skill_ability_bonus"),
    skills: z.array(IdSchema).min(1),
    ability: AbilitySchema,
    min: z.int(),
  }),
]);
export type Effect = z.infer<typeof EffectSchema>;

/** Escolha de proficiências a partir de uma lista fechada (ou de qualquer item do tipo, com `from: "any"`). */
export const ProficiencyChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("proficiency"),
  kind: ProficiencyKindSchema,
  choose: z.int().min(1),
  from: z.union([z.array(IdSchema).min(1), z.literal("any")]),
});

/** Escolha de aumentos de atributo (ex.: Meio-Elfo 2014: +1 em dois atributos, exceto Carisma). */
export const AbilityBonusChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("ability_bonus"),
  choose: z.int().min(1),
  value: z.int().positive(),
  from: z.array(AbilitySchema).min(1),
});

/**
 * Aumento de atributo escolhido: a resposta lista um atributo por ponto, e pode repetir.
 * Ex.: Incremento no Valor de Habilidade (2014) = 2 pontos, até 2 no mesmo atributo, máximo 20
 * ("str","str" = +2 FOR; "str","con" = +1/+1). Dádiva Épica (2024) = 1 ponto, máximo 30.
 */
export const AbilityIncreaseChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("ability_increase"),
  points: z.int().min(1).max(2),
  maxPerAbility: z.int().min(1).max(2),
  /** O aumento não pode levar o atributo acima deste valor. */
  cap: z.int().min(20).max(30),
  from: z.array(AbilitySchema).min(1),
  /** O atributo escolhido também ganha proficiência no teste de resistência (Resiliente, LdJ 2014). */
  grantsSaveProficiency: z.boolean().optional(),
});

export const LanguageChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("language"),
  choose: z.int().min(1),
  /** `standard`: idiomas comuns/padrão da edição; `any`: qualquer idioma. */
  from: z.union([z.literal("standard"), z.literal("any"), z.array(IdSchema).min(1)]),
});

export const FeatChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("feat"),
  choose: z.literal(1),
  category: z.enum(["origin", "general", "fighting-style", "epic-boon"]),
});

/**
 * Especialização: dobra o bônus de proficiência em perícias (ou ferramentas listadas) nas quais
 * o personagem JÁ é proficiente (ex.: Ladino nível 1).
 */
export const ExpertiseChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("expertise"),
  choose: z.int().min(1),
  /** Ferramentas que também podem ser escolhidas, se o personagem for proficiente nelas. */
  extraToolIds: z.array(IdSchema),
  /** Restringe as perícias elegíveis (ex.: Acadêmico do Mago 2024). Ausente = qualquer perícia proficiente. */
  skillsFrom: z.array(IdSchema).optional(),
});

/**
 * Maestria em Arma (só 2024): escolha de tipos de arma cuja propriedade de maestria o personagem usa.
 * `chooseByLevel`: [nível da classe, quantidade] — vale o maior degrau alcançado (Bárbaro 2→3→4,
 * Guerreiro 3→4→5→6); `choose` é a quantidade no nível em que a característica chega.
 * `meleeOnly`: só armas corpo a corpo (Bárbaro). `requiresProficiency`: só armas com proficiência
 * (Ladino, Paladino, Guardião). As escolhas podem ser trocadas após um Descanso Longo.
 */
export const WeaponMasteryChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("weapon_mastery"),
  choose: z.int().min(1),
  chooseByLevel: z
    .array(z.tuple([z.int().min(1).max(20), z.int().min(1)]))
    .min(1)
    .optional(),
  meleeOnly: z.boolean(),
  requiresProficiency: z.boolean(),
});

/** Uma opção de uma escolha nomeada (Ancestral Dracônico, uma Invocação Mística, uma Manobra…). */
export const ChoiceOptionSchema = z.strictObject({
  id: IdSchema,
  name: NameSchema,
  effects: z.array(EffectSchema),
  mechanics: MechanicsStatusSchema,
  /** Pré-requisito (M33): nível mínimo na classe da escolha e o resto em texto ("Pacto da Lâmina"). */
  prerequisite: z
    .strictObject({ minLevel: z.number().int().min(1).max(20).nullable(), text: z.string().nullable() })
    .optional(),
  /** Pode ser escolhida mais de uma vez (ex.: Explosão Agonizante 2024). */
  repeatable: z.boolean().optional(),
});

/** Escolha de opção nomeada (ex.: Ancestral Dracônico 2014; Invocações, Metamagia, Manobras — M33). */
export const OptionChoiceSchema = z.strictObject({
  id: IdSchema,
  type: z.literal("option"),
  label: NameSchema,
  /** Quantas opções escolher (padrão 1). */
  choose: z.number().int().min(1).optional(),
  /** Classe cujo nível vale para `prerequisite.minLevel` das opções. */
  classId: IdSchema.optional(),
  options: z.array(ChoiceOptionSchema).min(2),
});

export const ChoiceSchema = z.discriminatedUnion("type", [
  ProficiencyChoiceSchema,
  AbilityBonusChoiceSchema,
  AbilityIncreaseChoiceSchema,
  LanguageChoiceSchema,
  FeatChoiceSchema,
  ExpertiseChoiceSchema,
  OptionChoiceSchema,
  WeaponMasteryChoiceSchema,
]);
export type Choice = z.infer<typeof ChoiceSchema>;

export const TraitSchema = z.strictObject({
  id: IdSchema,
  name: NameSchema,
  effects: z.array(EffectSchema),
  choices: z.array(ChoiceSchema),
  mechanics: MechanicsStatusSchema,
});
export type Trait = z.infer<typeof TraitSchema>;

// ───────────────────────────── Entidades ─────────────────────────────

const base = {
  id: IdSchema,
  edition: EditionSchema,
  name: NameSchema,
  source: SourceSchema,
  /** `from_book`: lido do livro do jogador (M33), marcado "não revisado" até ele conferir. */
  status: z.enum(["official_srd", "from_book"]),
};

export const SkillSchema = z.strictObject({ ...base, kind: z.literal("skill"), ability: AbilitySchema });
export type Skill = z.infer<typeof SkillSchema>;

export const ProficiencyItemSchema = z.strictObject({
  ...base,
  kind: z.literal("proficiency"),
  category: z.enum([
    "armor",
    "weapon-category",
    "weapon",
    "artisans-tools",
    "musical-instrument",
    "gaming-set",
    "other-tool",
  ]),
});
export type ProficiencyItem = z.infer<typeof ProficiencyItemSchema>;

export const LanguageSchema = z.strictObject({
  ...base,
  kind: z.literal("language"),
  /** 2014: padrão/exótico/secreto. 2024: comum/raro. Idiomas secretos só vêm de características de classe. */
  rarity: z.enum(["standard", "rare", "secret"]),
});
export type Language = z.infer<typeof LanguageSchema>;

export const SubraceSchema = z.strictObject({
  id: IdSchema,
  name: NameSchema,
  effects: z.array(EffectSchema),
  traits: z.array(TraitSchema),
});
export type Subrace = z.infer<typeof SubraceSchema>;

/** Raça (2014) ou espécie (2024). Rótulo exibido: "Raça" nas duas edições (ADR-001, D-03). */
export const RaceSchema = z.strictObject({
  ...base,
  kind: z.literal("race"),
  sizeOptions: z.array(SizeSchema).min(1),
  speedFt: z.int().positive(),
  effects: z.array(EffectSchema),
  choices: z.array(ChoiceSchema),
  traits: z.array(TraitSchema),
  /** Rótulo da escolha de sub-raça (ex.: "Sub-raça", "Linhagem Élfica", "Herança Dracônica"). */
  subraceLabel: NameSchema.nullable(),
  subraces: z.array(SubraceSchema),
});
export type Race = z.infer<typeof RaceSchema>;

export const WeaponProficiencySchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("category"), category: z.enum(["simple", "martial"]) }),
  /** Ex.: Ladino 2024 — armas marciais com Acuidade ou Leve. */
  z.strictObject({
    type: z.literal("category-with-property"),
    category: z.literal("martial"),
    anyOfProperties: z.array(z.enum(["finesse", "light"])).min(1),
  }),
  z.strictObject({ type: z.literal("weapon"), id: IdSchema }),
]);
export type WeaponProficiency = z.infer<typeof WeaponProficiencySchema>;

/** Característica de classe ou subclasse, desbloqueada em um nível. */
export const FeatureSchema = TraitSchema.extend({ level: z.int().min(1).max(20) });
export type Feature = z.infer<typeof FeatureSchema>;

/**
 * Conjuração que vem da subclasse (M33): Cavaleiro Arcano/Místico e Trapaceiro Arcano conjuram
 * magias de Mago com a própria tabela; para multiclasse contam um terço do nível (arredondado para baixo).
 */
export const SubclassSpellcastingSchema = z.strictObject({
  ability: AbilitySchema,
  startsAtLevel: z.int().min(1).max(20),
  /** Classe cuja lista de magias é usada (ex.: "wizard"). */
  spellList: IdSchema,
  casting: z.lazy(() => ClassCastingSchema),
  /** 2014: magias de 1º círculo+ só destas escolas, salvo uma por nível de `anySchoolAt` já alcançado. */
  schools: z
    .strictObject({
      schools: z.array(z.lazy(() => SpellSchoolSchema)).min(1),
      anySchoolAt: z.array(z.int().min(1).max(20)),
    })
    .nullable(),
});
export type SubclassSpellcasting = z.infer<typeof SubclassSpellcastingSchema>;

export const SubclassSchema = z.strictObject({
  id: IdSchema,
  name: NameSchema,
  features: z.array(FeatureSchema),
  spellcasting: SubclassSpellcastingSchema.optional(),
});
export type Subclass = z.infer<typeof SubclassSchema>;

/** Sub-raça lida do livro do jogador (M33), para juntar a uma raça que o app já tem. */
export const BookSubraceSchema = z.strictObject({ raceId: IdSchema, subrace: SubraceSchema });
/**
 * Lista de opções de classe lida do livro do jogador (M33): Invocações Místicas, Metamagia,
 * Manobras, Disciplinas Elementais. Quantas escolher em cada nível vem das regras (content-srd).
 */
export const BookOptionListSchema = z.strictObject({
  id: IdSchema,
  edition: EditionSchema,
  kind: z.enum(["invocations", "metamagic", "maneuvers", "disciplines"]),
  classId: IdSchema,
  /** Para Manobras e Disciplinas: a subclasse (do livro) a que a lista pertence. */
  subclassId: IdSchema.nullable(),
  name: NameSchema,
  options: z.array(ChoiceOptionSchema).min(2),
});
export type BookOptionList = z.infer<typeof BookOptionListSchema>;

/** Subclasse lida do livro do jogador (M33), para juntar a uma classe que o app já tem. */
export const BookSubclassSchema = z.strictObject({
  classId: IdSchema,
  subclass: SubclassSchema,
  /** Tabela de magias da subclasse (domínio, juramento, círculo, patrono…), se houver. */
  spells: z.lazy(() => SubclassSpellsSchema).optional(),
});

// ───────────────────────────── Equipamento inicial ─────────────────────────────

/** "Qualquer arma simples", "um instrumento musical"…: o jogador escolhe o item dentro do grupo. */
export const KitCategorySchema = z.enum([
  "simple-weapon",
  "simple-melee-weapon",
  "martial-weapon",
  "martial-melee-weapon",
  "musical-instrument",
  "artisans-tool",
  "artisans-tool-or-instrument",
  "gaming-set",
  "arcane-focus",
  "druidic-focus",
  "holy-symbol",
]);
export type KitCategory = z.infer<typeof KitCategorySchema>;

export const KitEntrySchema = z.union([
  /** Item do catálogo da mesma edição (pacotes de equipamento abrem ao entrar no inventário). */
  z.strictObject({ item: IdSchema, quantity: z.int().min(1) }),
  /** Um item à escolha do grupo, `quantity` vezes (ex.: duas armas marciais). */
  z.strictObject({ any: KitCategorySchema, quantity: z.int().min(1) }),
  /** Item que não está à venda no catálogo (ex.: incenso): vira item personalizado sem peso. */
  z.strictObject({ name: NameSchema, quantity: z.int().min(1) }),
]);
export type KitEntry = z.infer<typeof KitEntrySchema>;

/**
 * Equipamento inicial de uma classe ou antecedente, como no Livro do Jogador de cada edição.
 * Cada grupo é uma escolha: com uma opção só, é fixo. 2024: um grupo com as opções A/B(/C), a última
 * só ouro. 2014: vários grupos "(a) ou (b)" e, para a classe, a riqueza inicial no lugar de tudo.
 */
export const StartingEquipmentSchema = z.strictObject({
  groups: z.array(
    z.strictObject({
      options: z.array(z.strictObject({ items: z.array(KitEntrySchema), gp: z.int().min(0) })).min(1),
    }),
  ),
  /** 2014: riqueza inicial por classe (`count`d`sides` × `multiplier` po) no lugar do equipamento. */
  wealth: z
    .strictObject({ count: z.int().min(1), sides: z.int().min(2), multiplier: z.int().min(1) })
    .nullable(),
});
export type StartingEquipment = z.infer<typeof StartingEquipmentSchema>;

export const ClassSchema = z.strictObject({
  ...base,
  kind: z.literal("class"),
  hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
  primaryAbilities: z.strictObject({
    mode: z.enum(["any", "all"]),
    abilities: z.array(AbilitySchema).min(1),
  }),
  savingThrows: z.tuple([AbilitySchema, AbilitySchema]),
  armor: z.array(IdSchema),
  weapons: z.array(WeaponProficiencySchema),
  tools: z.array(IdSchema),
  choices: z.array(ChoiceSchema),
  spellcasting: z.strictObject({ ability: AbilitySchema, startsAtLevel: z.int().min(1).max(3) }).nullable(),
  subclassLevel: z.int().min(1).max(3),
  /** Rótulo da subclasse (ex.: "Domínio Divino", "Origem de Feitiçaria"). */
  subclassLabel: NameSchema,
  /** Características de classe dos níveis 1 a 20 (sem as de subclasse). */
  features: z.array(FeatureSchema),
  /** Níveis com aumento de atributo (2014) ou talento Aumento no Valor de Atributo (2024). */
  improvementLevels: z.array(z.int().min(1).max(20)),
  /** Subclasses (o SRD traz uma por classe), com características de todos os níveis. */
  subclasses: z.array(SubclassSchema).min(1),
  /**
   * Proficiências ganhas ao entrar na classe como segunda classe (multiclasse, M20): só parte das
   * iniciais, sem resistências. O pré-requisito é 13 nos `primaryAbilities` (as duas edições).
   */
  multiclass: z.strictObject({
    armor: z.array(IdSchema),
    weapons: z.array(WeaponProficiencySchema),
    tools: z.array(IdSchema),
    choices: z.array(ChoiceSchema),
  }),
  /** Equipamento inicial (ausente: o jogador monta o inventário à mão). */
  startingEquipment: StartingEquipmentSchema.optional(),
});
export type Class = z.infer<typeof ClassSchema>;

export const BackgroundSchema = z.strictObject({
  ...base,
  kind: z.literal("background"),
  skills: z.array(IdSchema),
  tools: z.array(IdSchema),
  choices: z.array(ChoiceSchema),
  /** 2024: os três atributos que podem receber +2/+1 ou +1/+1/+1. Nulo em 2014. */
  abilityOptions: z.tuple([AbilitySchema, AbilitySchema, AbilitySchema]).nullable(),
  /** 2024: talento de origem concedido. Nulo em 2014. */
  originFeat: z.strictObject({ id: IdSchema, variant: IdSchema.nullable() }).nullable(),
  /** Equipamento inicial (ausente nos antecedentes lidos dos livros: o jogador monta à mão). */
  startingEquipment: StartingEquipmentSchema.optional(),
});
export type Background = z.infer<typeof BackgroundSchema>;

export const FeatSchema = z.strictObject({
  ...base,
  kind: z.literal("feat"),
  category: z.enum(["origin", "general", "fighting-style", "epic-boon"]),
  repeatable: z.boolean(),
  /** Variantes nomeadas (ex.: Iniciado em Magia — Clérigo/Druida/Mago). */
  variants: z.array(z.strictObject({ id: IdSchema, name: NameSchema })),
  prerequisites: z.strictObject({
    /** Nível mínimo do personagem. */
    minLevel: z.int().min(1).max(20).nullable(),
    /** Ex.: Imobilizador — Força OU Destreza 13 ou mais. */
    abilityAtLeast: z.strictObject({ anyOf: z.array(AbilitySchema).min(1), value: z.int() }).nullable(),
    /** Exige a característica Conjuração (ou Magia de Pacto). */
    spellcasting: z.boolean(),
    /** Exige proficiência com esta armadura (Proteção Moderada: armadura leve). */
    armorProficiency: IdSchema.nullable().optional(),
  }),
  /** Resumo próprio do app (não é o texto do livro) do que o talento faz, em português. */
  summary: z.string().optional(),
  /**
   * Escolhas do próprio talento. Ao ser adquirido pela escolha X, cada escolha recebe o id
   * `X-<id>` (o mesmo talento repetível pode ser adquirido várias vezes com respostas diferentes).
   */
  choices: z.array(ChoiceSchema),
  /** Efeitos aplicados pelo talento (ex.: Estilo de Luta Defesa). */
  effects: z.array(EffectSchema).default([]),
  /**
   * Magias do talento (B-21, Iniciado em Magia): truques e magias de 1º círculo de uma lista, com
   * atributo próprio e uma conjuração sem espaço por descanso longo. `ability`: escolhido entre estes
   * (2024) ou "by-list" = o da classe da lista (2014). `slotCasting`: também conjura com os espaços
   * que tiver (2024).
   */
  spellGrant: z
    .strictObject({
      lists: z.array(IdSchema).min(1),
      cantrips: z.int().min(0),
      level1: z.int().min(0),
      ability: z.union([z.array(AbilitySchema).min(1), z.literal("by-list")]),
      slotCasting: z.boolean(),
    })
    .optional(),
  mechanics: MechanicsStatusSchema,
});
export type Feat = z.infer<typeof FeatSchema>;

// ───────────────────────────── Itens (M18) ─────────────────────────────

// DamageTypeSchema fica no começo do arquivo (os efeitos de resistência também usam).

const ItemBase = {
  id: IdSchema,
  name: NameSchema,
  /** Peso em kg como no livro da edição (decisão do usuário, v0.4). */
  weightKg: z.number().min(0),
  /** Preço em peças de cobre. */
  costCp: z.int().min(0),
};
/** As 8 propriedades de maestria de arma (LdJ 2024, cap. 6). */
export const WeaponMasterySchema = z.enum([
  "cleave",
  "graze",
  "nick",
  "push",
  "sap",
  "slow",
  "topple",
  "vex",
]);
export type WeaponMastery = z.infer<typeof WeaponMasterySchema>;
export const WeaponPropertySchema = z.enum([
  "ammunition",
  "finesse",
  "heavy",
  "light",
  "loading",
  "reach",
  "special",
  "thrown",
  "two-handed",
  "versatile",
]);
export const WeaponItemSchema = z.strictObject({
  ...ItemBase,
  kind: z.literal("weapon"),
  category: z.enum(["simple", "martial"]),
  ranged: z.boolean(),
  damage: z.strictObject({ dice: z.string(), type: DamageTypeSchema }).nullable(),
  versatileDice: z.string().nullable(),
  properties: z.array(WeaponPropertySchema),
  /** Alcance em pés (arremesso ou distância). */
  rangeFt: z.strictObject({ normal: z.int().positive(), long: z.int().positive().nullable() }).nullable(),
  /** Maestria (só 2024). */
  mastery: WeaponMasterySchema.nullable(),
});
export const ArmorItemSchema = z.strictObject({
  ...ItemBase,
  kind: z.literal("armor"),
  category: z.enum(["light", "medium", "heavy", "shield"]),
  baseAc: z.int().positive(),
  dexBonus: z.boolean(),
  maxDex: z.int().min(0).nullable(),
  strMin: z.int().min(0),
  stealthDisadvantage: z.boolean(),
});
/** Equipamento de aventura, munição, focos e ferramentas (M22 / B-17). Sem efeito mecânico na ficha. */
export const GearItemSchema = z.strictObject({
  ...ItemBase,
  kind: z.literal("gear"),
  category: z.enum(["gear", "ammunition", "arcane-focus", "druidic-focus", "holy-symbol", "tool", "pack"]),
  /**
   * Unidades vendidas juntas (Flechas: 20). `weightKg` é por unidade; `costCp` é o preço do pacote.
   * null = vendido avulso.
   */
  bundle: z.int().min(2).nullable(),
  /**
   * Pacote de equipamento (B-22): o que vem dentro. Adicionar o pacote adiciona estes itens.
   * `itemId` aponta para um item do mesmo pacote de conteúdo; itens que não são vendidos à parte
   * (ex.: incensário) vêm só com o nome e viram item personalizado sem peso.
   */
  contents: z
    .array(
      z.union([
        z.strictObject({ itemId: IdSchema, quantity: z.int().min(1) }),
        z.strictObject({ name: NameSchema, quantity: z.int().min(1) }),
      ]),
    )
    .min(1)
    .nullable()
    .default(null),
});
export const ItemSchema = z.discriminatedUnion("kind", [WeaponItemSchema, ArmorItemSchema, GearItemSchema]);
export type Item = z.infer<typeof ItemSchema>;
export type GearItem = z.infer<typeof GearItemSchema>;
export type WeaponItem = z.infer<typeof WeaponItemSchema>;
export type ArmorItem = z.infer<typeof ArmorItemSchema>;

// ───────────────────────────── Magias (M19) ─────────────────────────────

export const SpellSchoolSchema = z.enum([
  "abjuration",
  "conjuration",
  "divination",
  "enchantment",
  "evocation",
  "illusion",
  "necromancy",
  "transmutation",
]);
export type SpellSchool = z.infer<typeof SpellSchoolSchema>;

/** Dados por nível: chave = círculo do espaço ("1".."9") ou nível do personagem (truques: "1", "5", "11", "17"). */
const DiceByLevelSchema = z.record(z.string().regex(/^\d{1,2}$/), z.string().regex(/^\d+d\d+(\+\d+)?$/));

export const SpellSchema = z.strictObject({
  id: IdSchema,
  /** Nome em português do LdJ da edição + nome original. */
  name: NameSchema,
  /** 0 = truque. */
  level: z.int().min(0).max(9),
  school: SpellSchoolSchema,
  castingTime: z.strictObject({
    kind: z.enum(["action", "bonus", "reaction", "time"]),
    /** Texto em português ("1 ação", "Ação Bônus", "10 minutos"). */
    pt: z.string().min(1),
  }),
  ritual: z.boolean(),
  /** Alcance em português, em metros como nos livros ("36 m", "Toque", "Pessoal"). */
  range: z.string().min(1),
  components: z.strictObject({ verbal: z.boolean(), somatic: z.boolean(), material: z.string().nullable() }),
  duration: z.string().min(1),
  concentration: z.boolean(),
  /** Classes que têm a magia na lista. */
  classes: z.array(IdSchema),
  attack: z.enum(["melee", "ranged"]).nullable(),
  /** Atributo do teste de resistência pedido ao alvo, se houver. */
  save: AbilitySchema.nullable(),
  damage: z
    .strictObject({
      type: DamageTypeSchema,
      bySlot: DiceByLevelSchema.nullable(),
      byCharacterLevel: DiceByLevelSchema.nullable(),
      /** Soma o modificador de conjuração (ex.: Arma Espiritual). */
      addModifier: z.boolean(),
      /** Outros tipos de dano da mesma magia (Coluna de Chamas: fogo + radiante), B-20. */
      extra: z.array(z.strictObject({ type: DamageTypeSchema, bySlot: DiceByLevelSchema })).default([]),
    })
    .nullable(),
  heal: z.strictObject({ bySlot: DiceByLevelSchema, addModifier: z.boolean() }).nullable(),
  /** Texto do SRD em inglês (CC-BY-4.0), exibido sob pedido (decisão do usuário, v0.4). */
  /** Vazio nas magias lidas dos livros do jogador (M33): o texto delas vem do livro. */
  description: z.strictObject({ en: z.string(), higherLevels: z.string().nullable() }),
});
export type Spell = z.infer<typeof SpellSchema>;

export const CastingRowSchema = z.strictObject({
  cantrips: z.int().min(0),
  known: z.int().min(0).nullable(),
  prepared: z.int().min(0).nullable(),
  /** Espaços do 1º ao 9º círculo; na Magia de Pacto, só o círculo do pacto tem valor. */
  slots: z.array(z.int().min(0)).length(9),
});
export type CastingRow = z.infer<typeof CastingRowSchema>;

/** Como cada classe conjura, por edição (tabelas da classe). */
export const ClassCastingSchema = z.strictObject({
  /** "shared": Conjuração (espaços recuperados no descanso longo); "pact": Magia de Pacto (descanso curto). */
  slots: z.enum(["shared", "pact"]),
  /**
   * Quantas magias de círculo 1+ o personagem tem prontas:
   * "known" = magias conhecidas da tabela (2014: Bardo, Feiticeiro, Patrulheiro, Bruxo);
   * "table" = magias preparadas da tabela (2024);
   * "mod+level" / "mod+half-level" = modificador + nível (ou metade), mínimo 1 (2014: Clérigo, Druida, Mago / Paladino).
   */
  spells: z.enum(["known", "table", "mod+level", "mod+half-level"]),
  /** Níveis de classe 1 a 20; `null` = ainda não conjura. */
  rows: z.array(CastingRowSchema.nullable()).length(20),
});
export type ClassCasting = z.infer<typeof ClassCastingSchema>;

/** Magias de subclasse (B-19): sempre preparadas ou acrescentadas à lista da classe. */
export const SubclassSpellsSchema = z.strictObject({
  classId: IdSchema,
  subclassId: IdSchema,
  mode: z.enum(["prepared", "expanded"]),
  /** Escolha (de opção) que decide a lista — terreno do Círculo da Terra. `null` = lista única "all". */
  choiceId: IdSchema.nullable(),
  /** Por chave (opção escolhida ou "all"): linhas [nível na classe, ids das magias]. */
  lists: z.record(IdSchema, z.array(z.tuple([z.int().min(1).max(20), z.array(IdSchema).min(1)]))),
});
export type SubclassSpells = z.infer<typeof SubclassSpellsSchema>;

// ───────────────────────────── Pacote de conteúdo ─────────────────────────────

/**
 * Fera do SRD (bloco de estatísticas), para a Forma Selvagem do Druida (0.5.11). Números do SRD;
 * nome em português; descrições de ações e traços em inglês (SRD, CC-BY-4.0).
 */
export const BeastSchema = z.strictObject({
  id: IdSchema,
  name: NameSchema,
  size: z.enum(["tiny", "small", "medium", "large", "huge", "gargantuan"]),
  /** Nível de desafio (1/4 = 0.25). */
  cr: z.number().min(0).max(30),
  ac: z.int().min(1).max(30),
  hp: z.int().min(1).max(1000),
  hitDice: z.string().min(1).max(20),
  /** Deslocamentos em pés. */
  speed: z.strictObject({
    walk: z.int().min(0).max(200),
    swim: z.int().min(0).max(200).optional(),
    fly: z.int().min(0).max(200).optional(),
    climb: z.int().min(0).max(200).optional(),
    burrow: z.int().min(0).max(200).optional(),
  }),
  abilities: z.strictObject({
    str: z.int().min(1).max(30),
    dex: z.int().min(1).max(30),
    con: z.int().min(1).max(30),
    int: z.int().min(1).max(30),
    wis: z.int().min(1).max(30),
    cha: z.int().min(1).max(30),
  }),
  /** Sentidos especiais em pés e Percepção passiva. */
  senses: z.strictObject({
    darkvision: z.int().min(0).max(500).optional(),
    blindsight: z.int().min(0).max(500).optional(),
    tremorsense: z.int().min(0).max(500).optional(),
    passivePerception: z.int().min(0).max(40),
  }),
  /** Bônus de perícia e salvaguarda do bloco (o Druida usa o maior). */
  skills: z.array(z.tuple([IdSchema, z.int().min(-5).max(30)])),
  saves: z.array(z.tuple([AbilitySchema, z.int().min(-5).max(30)])),
  attacks: z.array(
    z.strictObject({
      id: IdSchema,
      name: NameSchema,
      kind: z.enum(["melee", "ranged"]),
      toHit: z.int().min(-5).max(30),
      /** Expressão de dano ("1d6+3"); `null` se o ataque não causa dano direto. */
      damage: z.string().max(40).nullable(),
      damageType: DamageTypeSchema.nullable(),
      /** Texto do SRD em inglês (efeitos extras, alcance). */
      text: z.string().max(1200),
    }),
  ),
  multiattack: z.string().max(400).nullable(),
  traits: z.array(z.strictObject({ name: NameSchema, text: z.string().max(1200) })),
  /** Tipo: fera (padrão) ou elemental (Forma Selvagem Elemental do Círculo da Lua). */
  creatureType: z.enum(["beast", "elemental"]).optional(),
});
export type Beast = z.infer<typeof BeastSchema>;

export const ContentPackSchema = z.strictObject({
  edition: EditionSchema,
  skills: z.array(SkillSchema),
  proficiencies: z.array(ProficiencyItemSchema),
  languages: z.array(LanguageSchema),
  races: z.array(RaceSchema),
  classes: z.array(ClassSchema),
  backgrounds: z.array(BackgroundSchema),
  feats: z.array(FeatSchema),
  items: z.array(ItemSchema),
  spells: z.array(SpellSchema),
  casting: z.record(IdSchema, ClassCastingSchema),
  subclassSpells: z.array(SubclassSpellsSchema),
  /** Feras do SRD para a Forma Selvagem (ausente em pacotes antigos). */
  beasts: z.array(BeastSchema).optional(),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;
