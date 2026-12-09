import type { Effect } from "@dnd/content-schema";
import { n, rollMode } from "../common";
import type { MechanicsPatch } from "../progression";
import { byAbility, byLevel, classAction, coveredBy, resource, table, tracks } from "../resources";

/**
 * Recursos de classe de 2024 (marco M14). Números e recuperação conferidos no Livro do Jogador 2024
 * do usuário e na tabela de níveis do SRD 5.2 (5e-database). Em 2024, vários recursos recuperam
 * **um** uso no descanso curto e todos no longo.
 */
const CHANNEL = n("Canalizar Divindade", "Channel Divinity");

/** Recurso + a ação que o gasta (ex.: dar Inspiração de Bardo). */
const withAction = (patch: MechanicsPatch, action: Effect): MechanicsPatch => ({
  ...patch,
  effects: [...(patch.effects ?? []), action],
});

export const RESOURCES_2024: Record<string, Record<string, MechanicsPatch>> = {
  barbarian: {
    rage: {
      mechanics: "complete",
      effects: [
        // Dano da Fúria (+2, +3 no 9º, +4 no 16º) em ataques com Força; até 10 minutos estendendo a cada turno.
        {
          type: "rage",
          damage: [
            [1, 2],
            [9, 3],
            [16, 4],
          ],
          rounds: 100,
          attacks: "str",
        },
        resource("rage", n("Fúria", "Rage"), table([1, 2], [3, 3], [6, 4], [12, 5], [17, 6]), "one"),
        // Lembrete (B-12): Vantagem em testes e salvaguardas de Força durante a Fúria.
        rollMode(["check:str", "save:str"], "enquanto estiver em Fúria"),
        // Resistência a dano Contundente, Cortante e Perfurante durante a Fúria (o jogador marca no dano).
        {
          type: "damage_defense",
          defense: "resistance",
          types: ["bludgeoning", "piercing", "slashing"],
          when: "em Fúria",
        },
      ],
    },
  },
  bard: {
    // d6, d8 no 5º, d10 no 10º, d12 no 15º; dar o dado é uma ação bônus.
    "bardic-inspiration": withAction(
      tracks(
        resource(
          "bardic-inspiration",
          n("Inspiração de Bardo", "Bardic Inspiration"),
          byAbility("cha"),
          "none",
          {
            shortRestAllFromLevel: 5,
            die: [
              [1, 6],
              [5, 8],
              [10, 10],
              [15, 12],
            ],
          },
        ),
        "complete",
      ),
      {
        type: "resource_action",
        id: "bardic-inspiration-give",
        name: n("Dar Inspiração de Bardo", "Give Bardic Inspiration"),
        resource: "bardic-inspiration",
        slot: "bonus",
        roll: false,
        spend: "always",
        summary:
          "Uma criatura a até 18 m que veja ou ouça você ganha o dado: depois de falhar num Teste de D20, soma ao d20 (dentro de 1 hora).",
      },
    ),
    // Fonte de Inspiração 2024: também recupera um uso gastando um espaço de magia (sem ação).
    "font-of-inspiration": {
      mechanics: "complete",
      effects: [{ type: "slot_to_resource", resource: "bardic-inspiration" }],
    },
  },
  cleric: {
    // Centelha Divina e Expulsar Mortos-Vivos (cap. 3): ação Usar Magia, CD de magia de Clérigo.
    "channel-divinity": withAction(
      withAction(
        tracks(resource("channel-divinity", CHANNEL, table([2, 2], [6, 3], [18, 4]), "one"), "complete"),
        {
          type: "resource_action",
          id: "divine-spark",
          name: n("Centelha Divina", "Divine Spark"),
          resource: "channel-divinity",
          slot: "action",
          roll: true,
          spend: "always",
          summary:
            "Uma criatura a até 9 m: cure o total, ou ela faz salvaguarda de Constituição e sofre o total em dano Necrótico ou Radiante (metade se passar).",
          expr: {
            sides: 8,
            steps: [
              [2, 1],
              [7, 2],
              [13, 3],
              [18, 4],
            ],
            plusAbility: "wis",
          },
          dcFrom: "cleric",
        },
      ),
      {
        type: "resource_action",
        id: "turn-undead",
        name: n("Expulsar Mortos-Vivos", "Turn Undead"),
        resource: "channel-divinity",
        slot: "action",
        roll: false,
        spend: "always",
        summary:
          "Mortos-Vivos à sua escolha a até 9 m: salvaguarda de Sabedoria; quem falhar fica Amedrontado e Incapacitado por 1 minuto (acaba se sofrer dano).",
        dcFrom: "cleric",
      },
    ),
  },
  druid: {
    // Ação Bônus; formas conhecidas 4/6/8 com ND 1/4, 1/2, 1; voo no 8º; PV temporários = nível (LdJ 2024).
    "wild-shape": withAction(
      tracks(
        resource("wild-shape", n("Forma Selvagem", "Wild Shape"), table([2, 2], [6, 3], [17, 4]), "one"),
        "complete",
      ),
      {
        type: "wild_shape",
        limits: [
          [2, 0.25, false, true],
          [4, 0.5, false, true],
          [8, 1, true, true],
        ],
        known: [
          [2, 4],
          [4, 6],
          [8, 8],
        ],
        hp: "temp",
        slot: "bonus",
      },
    ),
  },
  fighter: {
    // A cura (1d10 + nível do Guerreiro) é rolada pelo botão do recurso (B-15).
    "second-wind": tracks(
      resource("second-wind", n("Recuperar Fôlego", "Second Wind"), table([1, 2], [4, 3], [10, 4]), "one"),
      "complete",
    ),
    "action-surge": tracks(
      resource("action-surge", n("Surto de Ação", "Action Surge"), table([2, 1], [17, 2]), "all"),
      "complete",
    ),
    "action-surge-2": coveredBy,
    // Campeão: crítico com 19–20 (nível 3) e 18–20 (nível 15) nas jogadas de ataque com arma.
    "improved-critical": { mechanics: "complete", effects: [{ type: "crit_range", min: 19 }] },
    "superior-critical": { mechanics: "complete", effects: [{ type: "crit_range", min: 18 }] },
    indomitable: tracks(
      resource("indomitable", n("Indomável", "Indomitable"), table([9, 1], [13, 2], [17, 3]), "none"),
    ),
    "indomitable-2": coveredBy,
    "indomitable-3": coveredBy,
  },
  monk: {
    // Artes Marciais: DES ou FOR no ataque desarmado e o dado da coluna "Artes Marciais".
    "martial-arts": {
      mechanics: "partial",
      effects: [
        {
          type: "unarmed_strike",
          abilities: ["str", "dex"],
          die: [
            [1, 6],
            [5, 8],
            [11, 10],
            [17, 12],
          ],
        },
        classAction(
          "martial-arts-bonus-strike",
          n("Golpe desarmado bônus", "Bonus unarmed strike"),
          "none",
          "bonus",
          "Um Ataque Desarmado como Ação Bônus (linha Golpe Desarmado em Ataques).",
        ),
      ],
    },
    // Pontos de Foco = nível de monge; recupera todos no descanso curto ou longo. CD = 8 + Sab + proficiência.
    "monks-focus": {
      mechanics: "complete",
      effects: [
        resource("focus-points", n("Pontos de Foco", "Focus Points"), byLevel(), "all", { unit: "points" }),
        { type: "feature_dc", id: "focus-dc", name: n("CD de Foco", "Focus save DC"), abilities: ["wis"] },
        classAction(
          "flurry-of-blows",
          n("Torrente de Golpes", "Flurry of Blows"),
          "focus-points",
          "bonus",
          "Dois Ataques Desarmados como Ação Bônus.",
        ),
        classAction(
          "patient-defense-free",
          n("Defesa Paciente (sem Foco)", "Patient Defense (free)"),
          "none",
          "bonus",
          "Ação Desengajar como Ação Bônus.",
        ),
        classAction(
          "patient-defense",
          n("Defesa Paciente", "Patient Defense"),
          "focus-points",
          "bonus",
          "Desengajar e Esquivar como Ação Bônus.",
        ),
        classAction(
          "step-of-the-wind-free",
          n("Passo do Vento (sem Foco)", "Step of the Wind (free)"),
          "none",
          "bonus",
          "Ação Correr como Ação Bônus.",
        ),
        classAction(
          "step-of-the-wind",
          n("Passo do Vento", "Step of the Wind"),
          "focus-points",
          "bonus",
          "Desengajar e Correr como Ação Bônus; a distância de salto dobra neste turno.",
        ),
      ],
    },
  },
  paladin: {
    // Reserva = 5 × nível; Ação Bônus; 5 pontos tiram Envenenado.
    "lay-on-hands": {
      mechanics: "complete",
      effects: [
        resource("lay-on-hands", n("Mãos Consagradas", "Lay On Hands"), byLevel(5), "none", {
          unit: "points",
        }),
        classAction(
          "lay-on-hands-heal",
          n("Mãos Consagradas", "Lay On Hands"),
          "lay-on-hands",
          "bonus",
          "Toque uma criatura (pode ser você): ela recupera 1 PV por ponto gasto.",
          { spendPoints: true },
        ),
        classAction(
          "lay-on-hands-cure",
          n("Mãos Consagradas: tirar Envenenado", "Lay On Hands: remove Poisoned"),
          "lay-on-hands",
          "bonus",
          "Remove a condição Envenenado da criatura tocada.",
          { cost: 5 },
        ),
      ],
    },
    // Dois usos (três no 11º); um volta no descanso curto. CD = CD de magia de Paladino.
    "channel-divinity": {
      mechanics: "complete",
      effects: [
        resource("channel-divinity", CHANNEL, table([3, 2], [11, 3]), "one"),
        classAction(
          "divine-sense-use",
          n("Sentido Divino", "Divine Sense"),
          "channel-divinity",
          "bonus",
          "10 minutos: sabe onde estão Celestiais, Ínferos e Mortos-Vivos a até 18 m e lugares consagrados ou profanados.",
        ),
      ],
    },
  },
  rogue: {
    "stroke-of-luck": withAction(
      tracks(
        resource("stroke-of-luck", n("Golpe de Sorte", "Stroke of Luck"), table([20, 1]), "all"),
        "complete",
      ),
      classAction(
        "stroke-of-luck-use",
        n("Golpe de Sorte", "Stroke of Luck"),
        "stroke-of-luck",
        "none",
        "Falhou num Teste de D20: troque o resultado por 20.",
      ),
    ),
  },
  sorcerer: {
    // Duas vezes; descanso longo. Ação Bônus, 1 minuto: CD +1 e Vantagem nos ataques de magia (na mesa).
    "innate-sorcery": withAction(
      tracks(resource("innate-sorcery", n("Feitiçaria Inata", "Innate Sorcery"), table([1, 2]), "none")),
      classAction(
        "innate-sorcery-use",
        n("Feitiçaria Inata", "Innate Sorcery"),
        "innate-sorcery",
        "bonus",
        "1 minuto: a CD das suas magias de Feiticeiro sobe 1 e você tem Vantagem nos ataques dessas magias.",
      ),
    ),
    // Espaço → pontos sem ação; pontos → espaço com Ação Bônus e nível mínimo por círculo.
    "font-of-magic": {
      mechanics: "complete",
      effects: [
        resource("sorcery-points", n("Pontos de Feitiçaria", "Sorcery Points"), byLevel(), "none", {
          unit: "points",
        }),
        {
          type: "font_of_magic",
          resource: "sorcery-points",
          costs: [2, 3, 5, 6, 7],
          minLevel: [2, 3, 5, 7, 9],
          createSlot: "bonus",
          convertSlot: "none",
        },
      ],
    },
  },
  wizard: {
    "arcane-recovery": tracks(
      resource("arcane-recovery", n("Recuperação Arcana", "Arcane Recovery"), table([1, 1]), "none"),
      "complete",
    ),
  },
};

/** Recursos de subclasse do SRD 5.2.1 (marco M22, pendência B-14), conferidos no LdJ 2024 (cap. 3). */
export const SUBCLASS_RESOURCES_2024: Record<string, Record<string, MechanicsPatch>> = {
  // Bárbaro: a Presença Intimidante (recurso + CD) fica em combat.ts.
  druid: {
    // Círculo da Terra (6º): duas coisas, cada uma uma vez por descanso longo — conjurar uma Magia de
    // Círculo sem espaço (na mesa, marcando o uso), e recuperar espaços ao fim de um descanso curto
    // (botão na aba Magias).
    "natural-recovery": {
      mechanics: "manual",
      effects: [
        resource(
          "natural-recovery",
          n("Recuperação Natural (espaços)", "Natural Recovery (slots)"),
          table([6, 1]),
          "none",
        ),
        resource(
          "natural-recovery-spell",
          n("Recuperação Natural (magia sem espaço)", "Natural Recovery (free spell)"),
          table([6, 1]),
          "none",
        ),
      ],
    },
  },
  monk: {},
  paladin: {
    // Devoção (20º): uma vez por descanso longo, ou gastando um espaço de 5º círculo.
    "holy-nimbus": {
      mechanics: "complete",
      effects: [
        resource("holy-nimbus", n("Resplendor Sagrado", "Holy Nimbus"), table([20, 1]), "none"),
        classAction(
          "holy-nimbus-use",
          n("Resplendor Sagrado", "Holy Nimbus"),
          "holy-nimbus",
          "bonus",
          "10 minutos na Aura de Proteção: inimigo que começa o turno nela sofre Carisma + proficiência de dano Radiante; vantagem contra Ínferos e Mortos-Vivos.",
        ),
      ],
    },
  },
  sorcerer: {
    // Dracônica (14º): uma vez por descanso longo, ou gastando 3 Pontos de Feitiçaria.
    "dragon-wings": {
      mechanics: "complete",
      effects: [
        resource("dragon-wings", n("Asas de Dragão", "Dragon Wings"), table([14, 1]), "none"),
        classAction(
          "dragon-wings-use",
          n("Asas de Dragão", "Dragon Wings"),
          "dragon-wings",
          "bonus",
          "1 hora: Deslocamento de Voo de 18 m.",
        ),
        classAction(
          "dragon-wings-points",
          n("Asas de Dragão (3 pontos)", "Dragon Wings (3 points)"),
          "sorcery-points",
          "bonus",
          "Sem o uso do descanso longo: gaste 3 Pontos de Feitiçaria para as asas (1 hora, Voo 18 m).",
          { cost: 3 },
        ),
      ],
    },
  },
  warlock: {
    // Arcana Mística (6º círculo): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-6": tracks(
      resource(
        "mystic-arcanum-6",
        n("Arcana Mística (6º círculo)", "Mystic Arcanum (6)"),
        table([11, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (7º círculo): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-7": tracks(
      resource(
        "mystic-arcanum-7",
        n("Arcana Mística (7º círculo)", "Mystic Arcanum (7)"),
        table([13, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (8º círculo): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-8": tracks(
      resource(
        "mystic-arcanum-8",
        n("Arcana Mística (8º círculo)", "Mystic Arcanum (8)"),
        table([15, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (9º círculo): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-9": tracks(
      resource(
        "mystic-arcanum-9",
        n("Arcana Mística (9º círculo)", "Mystic Arcanum (9)"),
        table([17, 1]),
        "none",
      ),
      "complete",
    ),
    // Ínfero: +1d10 (usos = CAR, mín. 1, descanso longo); Lançar no Inferno (longo, ou espaço de pacto).
    "dark-ones-own-luck": withAction(
      tracks(
        resource(
          "dark-ones-own-luck",
          n("A Sorte do Próprio Tenebroso", "Dark One's Own Luck"),
          byAbility("cha"),
          "none",
        ),
        "complete",
      ),
      classAction(
        "dark-ones-own-luck-use",
        n("A Sorte do Próprio Tenebroso", "Dark One's Own Luck"),
        "dark-ones-own-luck",
        "none",
        "Teste de atributo ou salvaguarda: some 1d10 (uma vez por jogada).",
        { roll: true, expr: { sides: 10 } },
      ),
    ),
    // 1×/descanso longo, ou gastando um espaço de Pacto (recupere o uso na ficha e gaste o espaço em Magias).
    "hurl-through-hell": withAction(
      tracks(
        resource("hurl-through-hell", n("Lançar no Inferno", "Hurl Through Hell"), table([14, 1]), "none"),
        "complete",
      ),
      classAction(
        "hurl-through-hell-use",
        n("Lançar no Inferno", "Hurl Through Hell"),
        "hurl-through-hell",
        "none",
        "1×/turno ao acertar: salvaguarda de Carisma ou o alvo some até o fim do seu próximo turno, Incapacitado, e sofre esse dano Psíquico se não for Ínfero.",
        { roll: true, dcFrom: "warlock", expr: { sides: 10, steps: [[14, 8]] } },
      ),
    ),
  },
};
