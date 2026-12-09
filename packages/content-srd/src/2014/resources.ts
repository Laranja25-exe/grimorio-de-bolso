import type { Effect } from "@dnd/content-schema";
import { n, rollMode } from "../common";
import type { MechanicsPatch } from "../progression";
import { byAbility, byLevel, classAction, coveredBy, resource, table, tracks } from "../resources";

/**
 * Recursos de classe de 2014 (marco M14). Números e recuperação conferidos no Livro do Jogador 2014
 * do usuário e na tabela de níveis do SRD 5.1 (5e-database). Ver documentation/rules-engine/recursos-e-descansos-m14.md.
 */
const CHANNEL = n("Canalizar Divindade", "Channel Divinity");

/** Recurso + a ação que o gasta (ex.: dar Inspiração de Bardo). */
const withAction = (patch: MechanicsPatch, action: Effect): MechanicsPatch => ({
  ...patch,
  effects: [...(patch.effects ?? []), action],
});

export const RESOURCES_2014: Record<string, Record<string, MechanicsPatch>> = {
  barbarian: {
    // "Fúrias" da tabela; no 20º nível, ilimitadas. Só o descanso longo recupera.
    rage: {
      mechanics: "complete",
      effects: [
        // Dano de Fúria da tabela (+2, +3 no 9º, +4 no 16º); dura 1 minuto; ataques corpo a corpo com Força.
        {
          type: "rage",
          damage: [
            [1, 2],
            [9, 3],
            [16, 4],
          ],
          rounds: 10,
          attacks: "melee-str",
        },
        resource(
          "rage",
          n("Fúria", "Rage"),
          table([1, 2], [3, 3], [6, 4], [12, 5], [17, 6], [20, null]),
          "none",
        ),
        // Lembrete (B-12): vantagem em testes e resistências de Força durante a Fúria.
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
    // Modificador de Carisma (mínimo 1), descanso longo; Fonte de Inspiração (5º): curto ou longo.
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
          "Uma criatura a até 18 m que ouça você ganha o dado: soma a um teste de atributo, ataque ou resistência nos próximos 10 minutos.",
      },
    ),
    "font-of-inspiration": coveredBy,
  },
  cleric: {
    // 1/descanso no 2º, 2 no 6º, 3 no 18º; recupera no descanso curto ou longo.
    "channel-divinity": tracks(
      resource("channel-divinity", CHANNEL, table([2, 1], [6, 2], [18, 3]), "all"),
      "complete",
    ),
    "channel-divinity-2": coveredBy,
    "channel-divinity-3": coveredBy,
  },
  druid: {
    // Duas vezes, curto ou longo; Arquidruida (20º): ilimitada.
    // Ação; ND 1/4 sem voo nem natação (2º), 1/2 sem voo (4º), 1 (8º); PV da fera (LdJ 2014, cap. 3).
    "wild-shape": withAction(
      tracks(
        resource("wild-shape", n("Forma Selvagem", "Wild Shape"), table([2, 2], [20, null]), "all"),
        "complete",
      ),
      {
        type: "wild_shape",
        limits: [
          [2, 0.25, false, false],
          [4, 0.5, false, true],
          [8, 1, true, true],
        ],
        known: [],
        hp: "beast",
        slot: "action",
      },
    ),
  },
  fighter: {
    // A cura (1d10 + nível do Guerreiro) é rolada pelo botão do recurso (B-15).
    "second-wind": tracks(
      resource("second-wind", n("Retomar o Fôlego", "Second Wind"), table([1, 1]), "all"),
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
    // Só o descanso longo; 2 usos no 13º, 3 no 17º.
    indomitable: tracks(
      resource("indomitable", n("Indomável", "Indomitable"), table([9, 1], [13, 2], [17, 3]), "none"),
    ),
    "indomitable-2": coveredBy,
    "indomitable-3": coveredBy,
  },
  monk: {
    // Artes Marciais: DES ou FOR no ataque desarmado e o dado da coluna "Artes Marciais".
    "martial-arts": {
      mechanics: "complete",
      effects: [
        {
          type: "unarmed_strike",
          abilities: ["str", "dex"],
          die: [
            [1, 4],
            [5, 6],
            [11, 8],
            [17, 10],
          ],
        },
        classAction(
          "martial-arts-bonus-strike",
          n("Golpe desarmado bônus", "Bonus unarmed strike"),
          "none",
          "bonus",
          "Depois da ação de Ataque com golpe desarmado ou arma de monge: um golpe desarmado (linha Golpe Desarmado em Ataques).",
        ),
      ],
    },
    // Pontos de chi = nível de monge; curto ou longo. CD de Chi = 8 + proficiência + Sabedoria.
    ki: {
      mechanics: "complete",
      effects: [
        resource("ki", n("Pontos de Chi", "Ki Points"), byLevel(), "all", { unit: "points" }),
        { type: "feature_dc", id: "ki-dc", name: n("CD de Chi", "Ki save DC"), abilities: ["wis"] },
        classAction(
          "flurry-of-blows",
          n("Rajada de Golpes", "Flurry of Blows"),
          "ki",
          "bonus",
          "Logo depois da ação de Ataque: dois golpes desarmados.",
        ),
        classAction(
          "patient-defense",
          n("Defesa Paciente", "Patient Defense"),
          "ki",
          "bonus",
          "Ação de Esquivar como Ação Bônus.",
        ),
        classAction(
          "step-of-the-wind",
          n("Passo do Vento", "Step of the Wind"),
          "ki",
          "bonus",
          "Desengajar ou Disparada como Ação Bônus; a distância de salto dobra neste turno.",
        ),
      ],
    },
  },
  paladin: {
    // 1 + modificador de Carisma; descanso longo.
    "divine-sense": withAction(
      tracks(
        resource("divine-sense", n("Sentido Divino", "Divine Sense"), byAbility("cha", 1, 0), "none"),
        "complete",
      ),
      classAction(
        "divine-sense-use",
        n("Sentido Divino", "Divine Sense"),
        "divine-sense",
        "action",
        "Até o fim do seu próximo turno: sabe onde estão celestiais, corruptores e mortos-vivos a até 18 m (sem cobertura total).",
      ),
    ),
    // Reserva = nível de paladino × 5; descanso longo. Ação: cura do que sobrar; 5 pontos curam doença ou veneno.
    "lay-on-hands": {
      mechanics: "complete",
      effects: [
        resource("lay-on-hands", n("Cura pelas Mãos", "Lay on Hands"), byLevel(5), "none", {
          unit: "points",
        }),
        classAction(
          "lay-on-hands-heal",
          n("Cura pelas Mãos", "Lay on Hands"),
          "lay-on-hands",
          "action",
          "Toque uma criatura: ela recupera 1 PV por ponto gasto. Não afeta mortos-vivos nem constructos.",
          { spendPoints: true },
        ),
        classAction(
          "lay-on-hands-cure",
          n("Cura pelas Mãos: doença ou veneno", "Lay on Hands: disease or poison"),
          "lay-on-hands",
          "action",
          "Cura uma doença ou neutraliza um veneno da criatura tocada.",
          { cost: 5 },
        ),
      ],
    },
    // Modificador de Carisma (mínimo 1); descanso longo.
    "cleansing-touch": withAction(
      tracks(
        resource("cleansing-touch", n("Toque Purificador", "Cleansing Touch"), byAbility("cha"), "none"),
        "complete",
      ),
      classAction(
        "cleansing-touch-use",
        n("Toque Purificador", "Cleansing Touch"),
        "cleansing-touch",
        "action",
        "Termina uma magia em você ou numa criatura voluntária que você tocar.",
      ),
    ),
    // Canalizar Divindade do Juramento: 1 uso, curto ou longo (as duas opções gastam o mesmo uso).
    // Arma Sagrada: +Carisma (mín. +1) nos ataques com a arma por 1 minuto; ela brilha e vira mágica.
    "sacred-weapon": {
      mechanics: "partial",
      effects: [
        resource("channel-divinity", CHANNEL, table([3, 1]), "all"),
        classAction(
          "sacred-weapon-use",
          n("Arma Sagrada", "Sacred Weapon"),
          "channel-divinity",
          "action",
          "1 minuto: some seu modificador de Carisma (mín. +1) aos ataques com a arma; luz de 6 m; vira mágica.",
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
        "Errou um ataque: vira acerto. Ou falhou num teste de atributo: conte o d20 como 20.",
      ),
    ),
  },
  sorcerer: {
    // Pontos de feitiçaria = nível de feiticeiro (a partir do 2º); descanso longo.
    // Conjuração Flexível: espaço → pontos e pontos → espaço, ambos com Ação Bônus.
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
          createSlot: "bonus",
          convertSlot: "bonus",
        },
      ],
    },
  },
  wizard: {
    // "Uma vez por dia", ao terminar um descanso curto: um uso que volta no descanso longo.
    "arcane-recovery": tracks(
      resource("arcane-recovery", n("Recuperação Arcana", "Arcane Recovery"), table([1, 1]), "none"),
      "complete",
    ),
  },
};

/**
 * Recursos de subclasse do SRD 5.1 (marco M22, pendência B-14). Conferidos no LdJ 2014 e no SRD 5.1.
 * Divergência: o LdJ 2014 em português diz "curto ou longo" em Lançar no Inferno e "arredondado para
 * baixo" na Recuperação Natural; o original (SRD 5.1) diz só descanso longo e "rounded up". Vale o
 * original, como na tradução de "crítico a 0 PV" (dano-cura-e-morte-m16.md).
 */
export const SUBCLASS_RESOURCES_2014: Record<string, Record<string, MechanicsPatch>> = {
  druid: {
    // Círculo da Terra (2º): no descanso curto recupera espaços (soma ≤ metade do nível de Druida, para
    // cima; nada de 6º+), uma vez por descanso longo. O botão fica na aba Magias.
    "natural-recovery": tracks(
      resource("natural-recovery", n("Recuperação Natural", "Natural Recovery"), table([2, 1]), "none"),
      "complete",
    ),
  },
  paladin: {
    "holy-nimbus": withAction(
      tracks(resource("holy-nimbus", n("Halo Sagrado", "Holy Nimbus"), table([20, 1]), "none"), "complete"),
      classAction(
        "holy-nimbus-use",
        n("Halo Sagrado", "Holy Nimbus"),
        "holy-nimbus",
        "action",
        "1 minuto: luz solar de 9 m; inimigo que começa o turno na luz plena sofre 10 de dano radiante; vantagem contra magias de corruptores e mortos-vivos.",
      ),
    ),
  },
  warlock: {
    // Arcana Mística (6° nível): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-6": tracks(
      resource(
        "mystic-arcanum-6",
        n("Arcana Mística (6° nível)", "Mystic Arcanum (6)"),
        table([11, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (7° nível): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-7": tracks(
      resource(
        "mystic-arcanum-7",
        n("Arcana Mística (7° nível)", "Mystic Arcanum (7)"),
        table([13, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (8° nível): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-8": tracks(
      resource(
        "mystic-arcanum-8",
        n("Arcana Mística (8° nível)", "Mystic Arcanum (8)"),
        table([15, 1]),
        "none",
      ),
      "complete",
    ),
    // Arcana Mística (9° nível): uma conjuração sem espaço por descanso longo.
    "mystic-arcanum-9": tracks(
      resource(
        "mystic-arcanum-9",
        n("Arcana Mística (9° nível)", "Mystic Arcanum (9)"),
        table([17, 1]),
        "none",
      ),
      "complete",
    ),
    // Corruptor: +1d10 num teste ou resistência (curto ou longo); Lançar no Inferno (só longo).
    "dark-ones-own-luck": withAction(
      tracks(
        resource(
          "dark-ones-own-luck",
          n("Sorte do Próprio Obscuro", "Dark One's Own Luck"),
          table([6, 1]),
          "all",
        ),
        "complete",
      ),
      classAction(
        "dark-ones-own-luck-use",
        n("Sorte do Próprio Obscuro", "Dark One's Own Luck"),
        "dark-ones-own-luck",
        "none",
        "Teste de atributo ou resistência: some 1d10 (depois de ver o d20, antes do resultado).",
        { roll: true, expr: { sides: 10 } },
      ),
    ),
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
        "Ao acertar um ataque: o alvo some até o fim do seu próximo turno e, se não for corruptor, sofre esse dano psíquico ao voltar.",
        { roll: true, expr: { sides: 10, steps: [[14, 10]] } },
      ),
    ),
  },
};
