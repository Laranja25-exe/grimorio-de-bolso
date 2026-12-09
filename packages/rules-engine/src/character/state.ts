import { CONDITION_IDS } from "../rulesets/conditions";
import { AbilitySchema, DamageTypeSchema, EditionSchema, IdSchema, SizeSchema } from "@dnd/content-schema";
import { z } from "zod";
import { HomebrewEffectSchema, HomebrewStateSchema } from "./homebrew";

/**
 * Estado persistido do personagem: SOMENTE escolhas e estado de jogo, nunca valores calculados
 * (arquitetura §1). Tudo o que aparece na ficha é derivado pelo motor a partir daqui.
 *
 * Versionado por `schemaVersion`; mudanças futuras exigem migração testada (arquitetura §5.3).
 */
export const CHARACTER_SCHEMA_VERSION = 1;

export const AbilityMethodSchema = z.enum(["point-buy", "standard-array", "rolled", "manual"]);
export type AbilityMethod = z.infer<typeof AbilityMethodSchema>;

export const CharacterStateSchema = z.strictObject({
  schemaVersion: z.literal(CHARACTER_SCHEMA_VERSION),
  id: z.uuid(),
  edition: EditionSchema,
  name: z.string().trim().min(1).max(120),

  /** Classes e níveis. A primeira é a classe inicial (define testes de resistência). */
  classes: z
    .array(
      z.strictObject({
        classId: IdSchema,
        level: z.int().min(1).max(20),
        subclassId: IdSchema.nullable(),
        /**
         * PV ganhos em cada nível desta classe, em ordem: `null` = valor fixo da classe
         * (média arredondada para cima), número = resultado da rolagem do dado de vida.
         * O 1º nível do personagem (1º nível da classe inicial) não entra: é sempre o máximo do dado.
         * Padrão `[]`: fichas de nível 1 salvas antes deste campo continuam válidas (sem migração).
         */
        hitPointRolls: z.array(z.int().min(1).max(12).nullable()).default([]),
      }),
    )
    .min(1),

  race: z.strictObject({
    raceId: IdSchema,
    subraceId: IdSchema.nullable(),
    size: SizeSchema,
  }),

  backgroundId: IdSchema,

  abilityScores: z.strictObject({
    method: AbilityMethodSchema,
    /** Valores-base antes de qualquer bônus. */
    base: z.record(AbilitySchema, z.int().min(1).max(30)),
  }),

  /** 2024: aumentos do antecedente (+2/+1 ou +1/+1/+1). Deve ser `null` em 2014. */
  backgroundAbilityBonuses: z.partialRecord(AbilitySchema, z.int().min(1).max(2)).nullable(),

  /** Respostas às escolhas, indexadas pelo ID da escolha (do conteúdo ou da regra de criação). */
  choices: z.record(IdSchema, z.array(IdSchema)),

  /**
   * Retrato: nome do arquivo gerado pelo app na pasta do perfil (`<uuid>.<png|jpg|webp>`).
   * Opcional com padrão `null`: estados salvos antes deste campo continuam válidos (sem migração).
   */
  portrait: z
    .string()
    .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/)
    .nullable()
    .default(null),

  /**
   * Retrato vivo (guia de design §1.4): onde ficam os olhos e o pescoço no retrato, em frações
   * (0–1) do quadrado central da imagem, a cor da pálpebra e a intensidade de cada movimento.
   * Só aparência: o motor não lê. Padrão `null` (retrato parado): fichas antigas continuam válidas.
   */
  portraitRig: z
    .strictObject({
      eyes: z.array(z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) })).length(2),
      neck: z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }),
      skin: z.string().regex(/^#[0-9a-f]{6}$/),
      /** 0 = parado, 50 = como no protótipo, 100 = o dobro. */
      breath: z.int().min(0).max(100),
      sway: z.int().min(0).max(100),
      blink: z.enum(["off", "rare", "normal", "often"]),
    })
    .nullable()
    .default(null),

  /**
   * Enquadramento do retrato: o quadrado da imagem que aparece no círculo, em frações (0–1) da largura
   * (x) e da altura (y) da imagem. Serve para aproximar o rosto em imagens de corpo inteiro. As marcas
   * do retrato vivo são frações deste quadrado. Padrão `null` (o quadrado central, como antes).
   */
  portraitFrame: z
    .strictObject({
      x0: z.number().min(0).max(1),
      y0: z.number().min(0).max(1),
      x1: z.number().min(0).max(1),
      y1: z.number().min(0).max(1),
    })
    .refine((f) => f.x1 > f.x0 && f.y1 > f.y0, "Enquadramento inválido.")
    .nullable()
    .default(null),

  /**
   * Progressão (prompt mestre §10): por marco (o mestre diz quando sobe) ou por XP.
   * Padrão "marco" com 0 XP: fichas salvas antes deste campo continuam válidas (sem migração).
   */
  progression: z
    .strictObject({
      mode: z.enum(["milestone", "xp"]),
      xp: z.int().min(0).max(10_000_000),
    })
    .default({ mode: "milestone", xp: 0 }),

  /**
   * Recursos de classe (marco M14): quantos usos/pontos foram GASTOS, por id do recurso.
   * Guardar o gasto (e não o que resta) mantém o valor certo quando o máximo muda ao subir de nível.
   * Padrão vazio = tudo disponível; fichas antigas continuam válidas (sem migração).
   */
  resources: z.record(z.string().regex(/^[a-z0-9-]+$/), z.int().min(0).max(1000)).default({}),
  /** Dados de vida gastos, por tamanho do dado ("d10": 2). Padrão vazio = todos disponíveis. */
  hitDiceSpent: z.partialRecord(z.enum(["d6", "d8", "d10", "d12"]), z.int().min(0).max(20)).default({}),

  /**
   * Condições ativas (marco M15), sem repetição. `note`: duração ou origem em texto livre
   * ("até o fim do próximo turno do goblin"); a contagem de rodadas entra com o combate (M17).
   */
  conditions: z
    .array(
      z.strictObject({
        id: z.enum(CONDITION_IDS),
        note: z.string().max(200).default(""),
        /** Rodadas que faltam (o combate desconta no fim do turno); `null` = sem contagem. */
        rounds: z.int().min(1).max(1000).nullable().default(null),
      }),
    )
    .max(CONDITION_IDS.length)
    .default([]),
  /**
   * Testes contra a morte (marco M16). Só valem com 0 PV. `dead`: motivo da morte por PV
   * ("failures" = 3 falhas; "instant" = dano maciço), ou `null`. Padrão: zerado (sem migração).
   */
  death: z
    .strictObject({
      successes: z.int().min(0).max(3),
      failures: z.int().min(0).max(3),
      stable: z.boolean(),
      dead: z.enum(["failures", "instant"]).nullable(),
    })
    .default({ successes: 0, failures: 0, stable: false, dead: null }),
  /**
   * Ataques personalizados (marco M17), marcados como "Ajuste manual" até o inventário (v0.4).
   * O motor calcula o bônus de ataque e o dano a partir destes campos.
   */
  attacks: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z0-9-]{1,40}$/),
        name: z.string().trim().min(1).max(60),
        kind: z.enum(["weapon", "spell", "other"]),
        ability: AbilitySchema.nullable(),
        proficient: z.boolean(),
        bonus: z.int().min(-20).max(20),
        /** Dados de dano (ex.: "1d8", "2d6+1"); vazio = sem rolagem de dano. */
        damage: z.string().max(40),
        damageAbility: z.boolean(),
        damageType: z.string().max(30),
        note: z.string().max(200),
      }),
    )
    .max(30)
    .default([]),
  /**
   * Combate em andamento (marco M17): rodada, iniciativa e o que já foi usado no turno.
   * `null` = fora de combate. Gravado na ficha para não se perder se o app fechar.
   */
  /**
   * Resistências, imunidades e vulnerabilidades que o jogador anotou (magia, item mágico, bênção…):
   * entram no dano como as das regras, marcadas "Ajuste manual".
   */
  damageDefenses: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(64),
        defense: z.enum(["resistance", "immunity", "vulnerability"]),
        type: z.union([DamageTypeSchema, z.literal("all")]),
        note: z.string().max(120),
      }),
    )
    .max(40)
    .default([]),
  /** Cobertura no momento (prompt mestre §9): meia +2, três quartos +5 na CA e na resistência de Destreza. */
  cover: z.enum(["none", "half", "three-quarters", "total"]).default("none"),
  combat: z
    .strictObject({
      round: z.int().min(1).max(10_000),
      initiative: z.int().min(-20).max(100),
      used: z.strictObject({ action: z.boolean(), bonus: z.boolean(), reaction: z.boolean() }),
      movedFt: z.int().min(0).max(10_000),
      /** Rodada em que o Bárbaro usou Ataque Descuidado/Imprudente (vantagem nos ataques com Força). */
      recklessRound: z.int().min(1).max(10_000).nullable().default(null),
    })
    .nullable()
    .default(null),
  /**
   * Fúria ativa: rodadas restantes e se entrou em frenesi (Berserker 2014: Exaustão quando acabar).
   * `null` = sem Fúria.
   */
  rage: z
    .strictObject({ rounds: z.int().min(1).max(1000), frenzy: z.boolean().default(false) })
    .nullable()
    .default(null),
  /** Usos da Fúria Implacável desde o último descanso (a CD é 10 + 5 por uso). */
  relentlessUses: z.int().min(0).max(20).default(0),
  /** Forma Selvagem ativa: a fera e, em 2014, os PV da forma. */
  wildShape: z
    .strictObject({ beastId: IdSchema, hp: z.int().min(0).max(1000).nullable() })
    .nullable()
    .default(null),
  /** Formas conhecidas da Forma Selvagem (2024). */
  knownForms: z.array(IdSchema).max(20).default([]),
  /**
   * Inventário (marco M18). `itemId` aponta para o catálogo da edição; item personalizado tem
   * `custom` e `itemId` nulo. A ordem é a da lista na ficha.
   */
  inventory: z
    .array(
      z.strictObject({
        uid: z.string().regex(/^[a-z0-9-]{1,40}$/),
        itemId: IdSchema.nullable(),
        custom: z
          .strictObject({
            name: z.string().trim().min(1).max(60),
            weightKg: z.number().min(0).max(10_000),
            requiresAttunement: z.boolean(),
            note: z.string().max(500),
            /** Efeitos Homebrew do item (M21), valem com ele equipado (e sintonizado, se exigir). */
            effects: z.array(HomebrewEffectSchema).max(20).default([]),
          })
          .nullable(),
        quantity: z.int().min(1).max(99_999),
        equipped: z.boolean(),
        attuned: z.boolean(),
        /** Cargas (itens com usos). */
        charges: z.strictObject({ current: z.int().min(0), max: z.int().min(1).max(1000) }).nullable(),
      }),
    )
    .max(500)
    .default([]),
  /** Moedas: cobre, prata, electro, ouro e platina. */
  coins: z
    .strictObject({
      cp: z.int().min(0).max(10_000_000),
      sp: z.int().min(0).max(10_000_000),
      ep: z.int().min(0).max(10_000_000),
      gp: z.int().min(0).max(10_000_000),
      pp: z.int().min(0).max(10_000_000),
    })
    .default({ cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }),
  /**
   * Magias do personagem (marco M19), por classe. Truques e magias conhecidas estão sempre prontos;
   * nas classes que preparam, `prepared` diz se a magia está na lista do dia (o Mago guarda o grimório
   * inteiro aqui). `favorite` aparece no modo de jogo; `note` é a anotação do jogador.
   */
  spells: z
    .array(
      z.strictObject({
        spellId: IdSchema,
        classId: IdSchema,
        prepared: z.boolean().default(false),
        favorite: z.boolean().default(false),
        note: z.string().max(2000).default(""),
        /**
         * Veio de uma característica que deixa pegar magias de outras listas (M33): "magical-secrets",
         * "additional-magical-secrets" (2014), "magical-discoveries" (2024). Ausente = magia comum.
         */
        grant: IdSchema.optional(),
        /** Mago: marcada como Maestria de Magias ou Assinatura Mágica (efeito `spell_mark`). */
        mark: z.enum(["spell-mastery", "signature-spells"]).optional(),
      }),
    )
    .max(1000)
    .default([]),
  /**
   * Magias de talento (B-21, Iniciado em Magia), por talento obtido (`collect` → `featSpells.key`):
   * a lista escolhida (quando o talento não veio com ela, ex.: 2014 ou Versátil) e o atributo (2024).
   * As magias ficam em `spells`, com `classId` = a chave. Padrão vazio: fichas antigas valem; faltar
   * a escolha é aviso, e a ficha pede.
   */
  featSpells: z
    .record(IdSchema, z.strictObject({ list: IdSchema.nullable(), ability: AbilitySchema.nullable() }))
    .default({}),
  /** Espaços de magia gastos por círculo ("1".."9"). Padrão vazio = todos disponíveis. */
  spellSlotsSpent: z
    .partialRecord(z.enum(["1", "2", "3", "4", "5", "6", "7", "8", "9"]), z.int().min(0).max(20))
    .default({}),
  /** Espaços da Magia de Pacto gastos (Bruxo). */
  pactSlotsSpent: z.int().min(0).max(10).default(0),
  /** Magia em Concentração (só uma por vez), com o círculo usado. */
  concentration: z
    .strictObject({ spellId: IdSchema, slotLevel: z.int().min(0).max(9) })
    .nullable()
    .default(null),
  /**
   * Regras opcionais do livro ligadas nesta ficha (o mestre decide). `feats`: LdJ 2014 — talento no
   * lugar do Incremento no Valor de Habilidade (B-11). Em 2024 talentos já são a regra e isto não muda nada.
   */
  optionalRules: z.strictObject({ feats: z.boolean().default(false) }).default({ feats: false }),
  /** Homebrew e ajustes manuais (M21): características, bônus/penalidades e valores sobrescritos. */
  homebrew: HomebrewStateSchema.default({ features: [], adjustments: [], overrides: {} }),
  /** Nível de Exaustão (0 a 6; 6 = morte nas duas edições). */
  exhaustion: z.int().min(0).max(6).default(0),

  hitPoints: z.strictObject({
    /** PV atuais. `null` = cheios (iguais ao máximo calculado). */
    current: z.int().nullable(),
    temporary: z.int().min(0),
  }),

  details: z.strictObject({
    alignment: z.string().max(60),
    appearance: z.string().max(5000),
    personality: z.string().max(5000),
    ideals: z.string().max(5000),
    bonds: z.string().max(5000),
    flaws: z.string().max(5000),
    backstory: z.string().max(50000),
    notes: z.string().max(50000),
  }),
});
export type CharacterState = z.infer<typeof CharacterStateSchema>;

export const emptyDetails = (): CharacterState["details"] => ({
  alignment: "",
  appearance: "",
  personality: "",
  ideals: "",
  bonds: "",
  flaws: "",
  backstory: "",
  notes: "",
});

export const characterLevel = (state: Pick<CharacterState, "classes">): number =>
  state.classes.reduce((acc, c) => acc + c.level, 0);
