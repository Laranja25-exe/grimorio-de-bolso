import { n } from "../common";
import { byAbility, classAction, resource, table, tracks } from "../resources";
import type { Effect } from "@dnd/content-schema";
import type { MechanicsPatch } from "../progression";

/**
 * Ataque Extra e características de combate que dependem da cena (Guerreiro, 04/12/2026).
 * Conferido no Livro do Jogador 2024 em português. `manual`: a ficha mostra a regra em "Você aplica na
 * mesa" (depende do mestre, do alvo ou do turno) em vez de "Ainda sem efeito aplicado".
 */
const extra = (attacks: 2 | 3 | 4): MechanicsPatch => ({
  mechanics: "complete",
  effects: [{ type: "extra_attack", attacks }],
});
const manual: MechanicsPatch = { mechanics: "manual" };
/** Metamagia 2024 (Livro do Jogador em português). */
const META_2024: Array<[string, string, string, number, string]> = [
  [
    "quickened",
    "Magia Acelerada",
    "Quickened Spell",
    2,
    "Tempo de conjuração de uma ação vira Ação Bônus (sem outra magia de 1º círculo ou mais no turno).",
  ],
  [
    "heightened",
    "Magia Agravada",
    "Heightened Spell",
    2,
    "Um alvo tem Desvantagem nas salvaguardas contra a magia.",
  ],
  [
    "seeking",
    "Magia Buscadora",
    "Seeking Spell",
    1,
    "Errou um ataque com magia: jogue o d20 de novo (vale com outra Metamagia).",
  ],
  [
    "careful",
    "Magia Cautelosa",
    "Careful Spell",
    1,
    "Até Carisma (mín. 1) criaturas passam na salvaguarda e não sofrem dano se sofreriam metade.",
  ],
  ["distant", "Magia Distante", "Distant Spell", 1, "Dobra o alcance (Toque vira 9 m)."],
  [
    "twinned",
    "Magia Duplicada",
    "Twinned Spell",
    1,
    "Aumenta em 1 o círculo efetivo de uma magia que ganha alvo a mais com círculo maior.",
  ],
  [
    "extended",
    "Magia Persistente",
    "Extended Spell",
    1,
    "Duração de 1 minuto ou mais dobra (até 24 horas); Vantagem para manter a Concentração.",
  ],
  [
    "empowered",
    "Magia Potencializada",
    "Empowered Spell",
    1,
    "Jogue de novo até Carisma (mín. 1) dados de dano (vale com outra Metamagia).",
  ],
  [
    "subtle",
    "Magia Sutil",
    "Subtle Spell",
    1,
    "Sem componentes Verbais, Somáticos ou Materiais (exceto consumidos ou com custo).",
  ],
  [
    "transmuted",
    "Magia Transmutada",
    "Transmuted Spell",
    1,
    "Troca o tipo de dano entre Ácido, Elétrico, Gélido, Ígneo, Trovejante e Venenoso.",
  ],
];
const metamagic24 = (id: string, choose: number): MechanicsPatch => ({
  mechanics: "complete",
  choices: [
    {
      id,
      type: "option",
      choose,
      label: n("Metamagia", "Metamagic"),
      options: META_2024.map(([oid, pt, en, cost, summary]) => ({
        id: oid,
        name: n(pt, en),
        mechanics: "complete" as const,
        effects: [
          classAction(
            `metamagic-${oid}`,
            n(pt, en),
            "sorcery-points",
            "none",
            summary,
            cost > 1 ? { cost } : {},
          ),
        ],
      })),
    },
  ],
});
type OptionOf = {
  id: string;
  name: { pt: string; en: string };
  effects: Effect[];
  mechanics: "complete" | "manual" | "partial";
};
const choiceOf = (id: string, pt: string, options: OptionOf[]): MechanicsPatch => ({
  mechanics: "complete",
  choices: [{ id, type: "option", label: n(pt, pt), options }],
});

export const COMBAT_2024: Record<string, Record<string, MechanicsPatch>> = {
  // Druida completo (04/12/2026), conferido no LdJ 2024 em português.
  druid: {
    "wild-companion": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "wild-companion",
          name: n("Companheiro Selvagem", "Wild Companion"),
          resource: "wild-shape",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Conjure Convocar Familiar sem componente Material (o familiar é Feérico e some no Descanso Longo). Também dá para gastar um espaço de magia em vez do uso.",
        },
      ],
    },
    // Sem usos: um espaço de magia vira um uso (uma vez por turno). O caminho inverso (um uso vira um
    // espaço de 1º círculo, uma vez por descanso longo) fica na mesa.
    "wild-resurgence": {
      mechanics: "complete",
      effects: [{ type: "slot_to_resource", resource: "wild-shape" }],
    },
    "elemental-fury": {
      mechanics: "complete",
      choices: [
        {
          id: "druid-elemental-fury",
          type: "option",
          label: n("Fúria Elemental", "Elemental Fury"),
          options: [
            {
              id: "primal-strike",
              name: n("Ataque Primal", "Primal Strike"),
              effects: [
                {
                  type: "weapon_extra_damage",
                  id: "primal-strike",
                  name: n("Ataque Primal", "Primal Strike"),
                  sides: 8,
                  steps: [
                    [7, 1],
                    [15, 2],
                  ],
                  damageType: "Elétrico, Gélido, Ígneo ou Trovejante",
                },
              ],
              mechanics: "complete",
            },
            {
              id: "potent-spellcasting",
              name: n("Conjuração Poderosa", "Potent Spellcasting"),
              effects: [{ type: "cantrip_damage_ability", classId: "druid", ability: "wis" }],
              mechanics: "complete",
            },
          ],
        },
      ],
    },
    "improved-elemental-fury": { mechanics: "complete" },
    // Conjura na forma Animal, exceto magias com componente Material de custo ou consumido.
    "beast-spells": { mechanics: "complete", effects: [{ type: "beast_spells" }] },
    // Forma Selvagem Eterna: ao rolar iniciativa sem usos, recupera um. Natureza Xamânica e
    // Longevidade ficam na mesa.
    archdruid: {
      mechanics: "complete",
      effects: [{ type: "initiative_restore", resource: "wild-shape", upTo: 1 }],
    },
    // Círculo da Terra
    "lands-aid": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "lands-aid",
          name: n("Auxílio da Terra", "Land's Aid"),
          resource: "wild-shape",
          slot: "action",
          roll: true,
          spend: "always",
          summary:
            "Esfera de 3 m a até 18 m: quem você escolher faz salvaguarda de Constituição e sofre o dano Necrótico (metade se passar); uma criatura recupera a mesma rolagem em PV.",
          expr: {
            sides: 6,
            steps: [
              [3, 2],
              [10, 3],
              [14, 4],
            ],
          },
          dcFrom: "druid",
        },
      ],
    },
    "natures-ward": {
      mechanics: "complete",
      effects: [
        { type: "condition_immunity", conditions: ["poisoned"] },
        {
          type: "damage_defense_by_choice",
          choiceId: "druid-land-terrain",
          defense: "resistance",
          map: { arid: "fire", polar: "cold", temperate: "lightning", tropical: "poison" },
        },
      ],
    },
    "natures-sanctuary": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "natures-sanctuary",
          name: n("Santuário Natural", "Nature's Sanctuary"),
          resource: "wild-shape",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Cubo de 4,5 m a até 36 m, por 1 minuto: você e aliados têm Meia Cobertura ali, e os aliados ganham a resistência da sua Proteção Natural. Ação Bônus: mover o cubo até 18 m.",
        },
      ],
    },
  },
  // Clérigo completo (04/12/2026), conferido no LdJ 2024 em português.
  cleric: {
    // 5º: role d8s iguais ao modificador de Sabedoria (mínimo 1); quem falhar sofre o dano Radiante.
    "sear-undead": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: true,
          spend: "always",
          summary:
            "Mortos-Vivos à sua escolha a até 9 m: salvaguarda de Sabedoria; quem falhar fica Amedrontado e Incapacitado por 1 minuto e sofre o dano Radiante rolado.",
          expr: { sides: 8, countAbility: "wis" },
          dcFrom: "cleric",
        },
      ],
    },
    // 7º: escolha entre Golpe Divino e Conjuração Poderosa.
    "blessed-strikes": {
      mechanics: "complete",
      choices: [
        {
          id: "cleric-blessed-strikes",
          type: "option",
          label: n("Golpes Abençoados", "Blessed Strikes"),
          options: [
            {
              id: "divine-strike",
              name: n("Golpe Divino", "Divine Strike"),
              effects: [
                {
                  type: "weapon_extra_damage",
                  id: "divine-strike",
                  name: n("Golpe Divino", "Divine Strike"),
                  sides: 8,
                  steps: [
                    [7, 1],
                    [14, 2],
                  ],
                  damageType: "Necrótico ou Radiante",
                },
              ],
              mechanics: "complete",
            },
            {
              id: "potent-spellcasting",
              name: n("Conjuração Poderosa", "Potent Spellcasting"),
              effects: [{ type: "cantrip_damage_ability", classId: "cleric", ability: "wis" }],
              // 14º: PV Temporários (2 × Sabedoria) ao causar dano com truque — na mesa.
              mechanics: "complete",
            },
          ],
        },
      ],
    },
    "improved-blessed-strikes": { mechanics: "complete" },
    // Ação Usar Magia: conjura uma magia de Clérigo de até 5º círculo sem espaço nem componente Material.
    "divine-intervention": {
      mechanics: "complete",
      effects: [
        resource(
          "divine-intervention",
          n("Intervenção Divina", "Divine Intervention"),
          table([10, 1]),
          "none",
        ),
        {
          type: "resource_action",
          id: "divine-intervention",
          name: n("Intervenção Divina", "Divine Intervention"),
          resource: "divine-intervention",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Conjure uma magia de Clérigo de até 5º círculo (que não use Reação) sem gastar espaço nem componente Material.",
        },
      ],
    },
    // Desejo como opção; depois, 2d4 descansos longos — na mesa.
    "greater-divine-intervention": manual,
    // Domínio da Vida
    "life-domain-spells": { mechanics: "complete" },
    "disciple-of-life": { mechanics: "complete", effects: [{ type: "heal_bonus", base: 2 }] },
    "preserve-life": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "preserve-life",
          name: n("Preservar a Vida", "Preserve Life"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Divida os PV entre criaturas Sangrando a até 9 m (você inclusive); ninguém passa da metade dos PV máximos.",
          pool: { perLevel: 5 },
        },
      ],
    },
    "blessed-healer": { mechanics: "complete", effects: [{ type: "self_heal_on_heal", base: 2 }] },
    "supreme-healing": { mechanics: "complete", effects: [{ type: "heal_maximize" }] },
  },
  // Bardo completo (04/12/2026), conferido no LdJ 2024 em português.
  bard: {
    // Reação: rolar de novo uma salvaguarda contra Amedrontado/Enfeitiçado, com Vantagem (na mesa).
    countercharm: manual,
    // Ao rolar iniciativa, recupera usos até ter dois.
    "superior-inspiration": {
      mechanics: "complete",
      effects: [{ type: "initiative_restore", resource: "bardic-inspiration", upTo: 2 }],
    },
    // Palavra de Poder: Matar e Palavra de Poder: Salvar sempre preparadas (o segundo alvo é na mesa).
    "words-of-creation": {
      mechanics: "complete",
      effects: [{ type: "always_prepared", classId: "bard", spells: ["power-word-heal", "power-word-kill"] }],
    },
    // Colégio do Conhecimento
    "cutting-words": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "cutting-words",
          name: n("Palavras de Interrupção", "Cutting Words"),
          resource: "bardic-inspiration",
          slot: "reaction",
          roll: true,
          spend: "always",
          summary:
            "Subtraia o dado do dano, ou do sucesso num teste de atributo ou ataque, de uma criatura a até 18 m.",
        },
      ],
    },
    "peerless-skill": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "peerless-skill",
          name: n("Perícia Inigualável", "Peerless Skill"),
          resource: "bardic-inspiration",
          slot: "none",
          roll: true,
          spend: "on-success",
          summary:
            "Ao falhar num teste de atributo ou ataque, some o dado ao d20. Se ainda falhar, o uso não é gasto.",
        },
      ],
    },
  },
  // Bárbaro completo (04/12/2026), conferido no LdJ 2024 em português.
  barbarian: {
    "extra-attack": extra(2),
    // "Vantagem em jogadas de ataque usando Força até o início do seu próximo turno"
    "reckless-attack": { mechanics: "complete", effects: [{ type: "reckless_attack", attacks: "str" }] },
    // Como parte da Ação Bônus da Fúria, move até metade do Deslocamento.
    "instinctive-pounce": { mechanics: "manual" },
    "brutal-strike": {
      mechanics: "complete",
      effects: [
        {
          type: "brutal_strike",
          steps: [
            [9, 1],
            [17, 2],
          ],
          effects: [
            [
              9,
              n("Golpe Debilitador", "Hamstring Blow"),
              "Deslocamento do alvo −4,5 m até o início do seu próximo turno.",
            ],
            [
              9,
              n("Golpe Poderoso", "Forceful Blow"),
              "Empurra o alvo 4,5 m; você pode ir atrás até metade do Deslocamento.",
            ],
            [
              13,
              n("Golpe Atordoante", "Staggering Blow"),
              "Desvantagem na próxima salvaguarda do alvo e sem Ataques de Oportunidade.",
            ],
            [
              13,
              n("Golpe Destruidor", "Sundering Blow"),
              "+5 no próximo ataque de outra criatura contra o alvo.",
            ],
          ],
          twoEffectsFrom: 17,
        },
      ],
    },
    "improved-brutal-strike": { mechanics: "complete" },
    "improved-brutal-strike-2": { mechanics: "complete" },
    // Salvaguarda de Constituição CD 10 (+5 a cada uso; volta a 10 no descanso): PV = 2 × nível de Bárbaro.
    "relentless-rage": { mechanics: "complete", effects: [{ type: "relentless_rage", hp: "double-level" }] },
    // Recupera todas as Fúrias ao rolar iniciativa (uma vez por descanso longo); a Fúria dura 10 minutos.
    "persistent-rage": tracks(
      resource("persistent-rage", n("Fúria Persistente", "Persistent Rage"), table([15, 1]), "none"),
      "complete",
    ),
    // Testes e salvaguardas de Força.
    "indomitable-might": { mechanics: "complete", effects: [{ type: "indomitable_might", saves: true }] },
    // Trilha do Berserker
    frenzy: { mechanics: "complete", effects: [{ type: "frenzy", mode: "extra-damage" }] },
    "mindless-rage": { mechanics: "complete", effects: [{ type: "mindless_rage", mode: "end" }] },
    retaliation: manual,
    // Ação Bônus; salvaguarda de Sabedoria CD 8 + Força + proficiência; 1 por descanso longo
    // (ou gaste uma Fúria para recuperar — na mesa).
    "intimidating-presence": {
      mechanics: "complete",
      effects: [
        resource(
          "intimidating-presence",
          n("Presença Intimidante", "Intimidating Presence"),
          table([14, 1]),
          "none",
        ),
        {
          type: "feature_dc",
          id: "intimidating-presence-dc",
          name: n("CD da Presença Intimidante", "Intimidating Presence DC"),
          abilities: ["str"],
        },
      ],
    },
  },
  fighter: {
    "extra-attack": extra(2),
    "two-extra-attacks": extra(3),
    "three-extra-attacks": extra(4),
    // Gastar um uso de Retomar o Fôlego para somar 1d10 a um teste de atributo que falhou.
    "tactical-mind": manual,
    // Ao usar Retomar o Fôlego, mover até metade do deslocamento sem ataques de oportunidade.
    "tactical-shift": manual,
    // Trocar a maestria da arma por Empurrar, Minar ou Retardar naquele ataque.
    "tactical-master": manual,
    // Depois de errar, Vantagem no próximo ataque contra a mesma criatura.
    "studied-attacks": manual,
    // Campeão 10: Inspiração Heroica no começo do turno em combate, se não tiver.
    "heroic-warrior": manual,
    // Campeão 18: Vantagem nos testes contra a morte (18–20 contam como 20) e 5 + CON no começo do turno se Sangrando.
    survivor: manual,
  },
  // Monge 2024 (04/12/2026), conferido no Livro do Jogador 2024 em português.
  monk: {
    "extra-attack": extra(2),
    // Ao rolar iniciativa, uma vez por descanso longo: todos os Pontos de Foco e PV = dado de Artes
    // Marciais + nível de Monge.
    "uncanny-metabolism": {
      mechanics: "complete",
      effects: [
        resource("uncanny-metabolism", n("Metabolismo Incomum", "Uncanny Metabolism"), table([2, 1]), "none"),
        classAction(
          "uncanny-metabolism-use",
          n("Metabolismo Incomum", "Uncanny Metabolism"),
          "uncanny-metabolism",
          "none",
          "Ao rolar Iniciativa: recupera todos os Pontos de Foco e esses PV.",
          {
            roll: true,
            expr: {
              sides: 6,
              sidesSteps: [
                [1, 6],
                [5, 8],
                [11, 10],
                [17, 12],
              ],
              plusLevel: true,
            },
            selfRoll: "heal",
            restores: "focus-points",
          },
        ),
      ],
    },
    "deflect-attacks": {
      mechanics: "complete",
      effects: [
        classAction(
          "deflect-attacks",
          n("Defletir Ataques", "Deflect Attacks"),
          "none",
          "reaction",
          "Atingido por ataque com dano Contundente, Cortante ou Perfurante: o dano cai nesse total.",
          { roll: true, expr: { sides: 10, plusAbility: "dex", plusLevel: true } },
        ),
        classAction(
          "deflect-attacks-redirect",
          n("Redirecionar o ataque", "Redirect the attack"),
          "focus-points",
          "none",
          "Dano reduzido a 0: uma criatura a até 1,5 m (corpo a corpo) ou 18 m (à distância) faz salvaguarda de Destreza ou sofre esse dano, do mesmo tipo.",
          {
            roll: true,
            dcFeature: "focus-dc",
            expr: {
              sides: 6,
              sidesSteps: [
                [1, 6],
                [5, 8],
                [11, 10],
                [17, 12],
              ],
              steps: [[3, 2]],
              plusAbility: "dex",
            },
          },
        ),
      ],
    },
    "slow-fall": {
      mechanics: "complete",
      effects: [
        classAction(
          "slow-fall",
          n("Queda Lenta", "Slow Fall"),
          "none",
          "reaction",
          "Ao cair: o dano da queda diminui nesse valor.",
          { pool: { perLevel: 5, kind: "reduce" } },
        ),
      ],
    },
    "stunning-strike": {
      mechanics: "complete",
      effects: [
        classAction(
          "stunning-strike",
          n("Golpe Atordoante", "Stunning Strike"),
          "focus-points",
          "none",
          "1×/turno, ao acertar arma de monge ou desarmado: salvaguarda de Constituição. Falha: Atordoado até seu próximo turno. Sucesso: Deslocamento à metade e o próximo ataque contra ele tem Vantagem.",
          { dcFeature: "focus-dc" },
        ),
      ],
    },
    "empowered-strikes": manual,
    evasion: { mechanics: "complete", effects: [{ type: "evasion" }] },
    "acrobatic-movement": manual,
    // Foco Aprimorado: as mesmas ações, melhores (substituem as do 2º nível).
    "heightened-focus": {
      mechanics: "complete",
      effects: [
        classAction(
          "flurry-of-blows",
          n("Torrente de Golpes", "Flurry of Blows"),
          "focus-points",
          "bonus",
          "Três Ataques Desarmados como Ação Bônus.",
        ),
        classAction(
          "patient-defense",
          n("Defesa Paciente", "Patient Defense"),
          "focus-points",
          "bonus",
          "Desengajar e Esquivar como Ação Bônus; você ganha esses PV temporários.",
          {
            roll: true,
            expr: {
              sides: 6,
              sidesSteps: [
                [1, 6],
                [5, 8],
                [11, 10],
                [17, 12],
              ],
              steps: [[10, 2]],
            },
            selfRoll: "temp-hp",
          },
        ),
        classAction(
          "step-of-the-wind",
          n("Passo do Vento", "Step of the Wind"),
          "focus-points",
          "bonus",
          "Desengajar e Correr como Ação Bônus; salto dobrado; leve uma criatura voluntária Grande ou menor a até 1,5 m com você.",
        ),
      ],
    },
    "self-restoration": manual,
    "deflect-energy": {
      mechanics: "complete",
      effects: [
        classAction(
          "deflect-attacks",
          n("Defletir Ataques", "Deflect Attacks"),
          "none",
          "reaction",
          "Atingido por ataque com qualquer tipo de dano: o dano cai nesse total.",
          { roll: true, expr: { sides: 10, plusAbility: "dex", plusLevel: true } },
        ),
      ],
    },
    // Ao rolar iniciativa com 3 ou menos (sem usar Metabolismo Incomum): volta a 4.
    "perfect-focus": {
      mechanics: "complete",
      effects: [{ type: "initiative_restore", resource: "focus-points", upTo: 4 }],
    },
    "superior-defense": {
      mechanics: "complete",
      effects: [
        classAction(
          "superior-defense",
          n("Defesa Superior", "Superior Defense"),
          "focus-points",
          "none",
          "No início do seu turno: resistência a todo dano, menos Energético, por 1 minuto ou até ficar Incapacitado.",
          { cost: 3 },
        ),
      ],
    },
    // Combatente da Mão Espalmada
    "open-hand-technique": manual,
    // Ação Bônus, dado de Artes Marciais + Sabedoria; usos = Sabedoria (mín. 1), descanso longo.
    "wholeness-of-body": {
      mechanics: "complete",
      effects: [
        resource(
          "wholeness-of-body",
          n("Integridade Corporal", "Wholeness of Body"),
          byAbility("wis"),
          "none",
        ),
        classAction(
          "wholeness-of-body-heal",
          n("Integridade Corporal", "Wholeness of Body"),
          "wholeness-of-body",
          "bonus",
          "Você recupera esses PV (no mínimo 1).",
          {
            roll: true,
            expr: {
              sides: 6,
              sidesSteps: [
                [1, 6],
                [5, 8],
                [11, 10],
                [17, 12],
              ],
              plusAbility: "wis",
            },
            selfRoll: "heal",
          },
        ),
      ],
    },
    "fleet-step": manual,
    "quivering-palm": {
      mechanics: "complete",
      effects: [
        classAction(
          "quivering-palm",
          n("Palma Vibrante", "Quivering Palm"),
          "focus-points",
          "none",
          "Ao acertar um Ataque Desarmado: começa as vibrações (duram dias iguais ao seu nível de Monge; uma criatura por vez).",
          { cost: 4 },
        ),
        classAction(
          "quivering-palm-end",
          n("Palma Vibrante: encerrar", "Quivering Palm: end"),
          "none",
          "action",
          "Ação (ou no lugar de um ataque da ação Atacar): salvaguarda de Constituição; sofre esse dano Energético, metade se passar.",
          { roll: true, dcFeature: "focus-dc", expr: { sides: 12, steps: [[17, 10]] } },
        ),
      ],
    },
  },
  // Paladino 2024 (04/12/2026), conferido no Livro do Jogador 2024 em português.
  paladin: {
    "extra-attack": extra(2),
    // Destruição Divina sempre preparada; uma conjuração sem espaço por descanso longo.
    "paladins-smite": {
      mechanics: "complete",
      effects: [
        { type: "always_prepared", classId: "paladin", spells: ["divine-smite"] },
        resource("paladins-smite", n("Destruição do Paladino", "Paladin's Smite"), table([2, 1]), "none"),
        classAction(
          "paladins-smite-free",
          n("Destruição Divina sem espaço", "Divine Smite (free)"),
          "paladins-smite",
          "bonus",
          "Ao acertar com arma corpo a corpo ou desarmado: Destruição Divina de 1º círculo sem gastar espaço (+1d8 contra Ínfero ou Morto-Vivo).",
          { roll: true, expr: { sides: 8, steps: [[2, 2]] } },
        ),
      ],
    },
    "faithful-steed": {
      mechanics: "complete",
      effects: [
        { type: "always_prepared", classId: "paladin", spells: ["find-steed"] },
        resource("faithful-steed", n("Montaria Fiel", "Faithful Steed"), table([5, 1]), "none"),
        classAction(
          "faithful-steed-free",
          n("Convocar Montaria sem espaço", "Find Steed (free)"),
          "faithful-steed",
          "action",
          "Conjura Convocar Montaria sem gastar espaço de magia.",
        ),
      ],
    },
    "abjure-foes": {
      mechanics: "complete",
      effects: [
        classAction(
          "abjure-foes",
          n("Repudiar Inimigos", "Abjure Foes"),
          "channel-divinity",
          "action",
          "Até Carisma (mín. 1) criaturas a até 18 m: salvaguarda de Sabedoria ou Amedrontadas por 1 minuto ou até sofrer dano.",
          { dcFrom: "paladin" },
        ),
      ],
    },
    // Você tem Imunidade a Amedrontado (os aliados na aura ficam com a mesa).
    "aura-of-courage": {
      mechanics: "complete",
      effects: [{ type: "condition_immunity", conditions: ["frightened"] }],
    },
    "radiant-strikes": {
      mechanics: "complete",
      effects: [
        {
          type: "weapon_extra_damage",
          id: "radiant-strikes",
          name: n("Golpes Radiantes", "Radiant Strikes"),
          sides: 8,
          steps: [[11, 1]],
          damageType: "radiante",
          melee: true,
          unarmed: true,
          always: true,
        },
      ],
    },
    "restoring-touch": {
      mechanics: "complete",
      effects: [
        classAction(
          "restoring-touch",
          n("Toque Restaurador", "Restoring Touch"),
          "lay-on-hands",
          "none",
          "Junto com Mãos Consagradas: remove Amedrontado, Atordoado, Cego, Enfeitiçado, Paralisado ou Surdo (5 pontos por condição).",
          { cost: 5 },
        ),
      ],
    },
    "aura-expansion": manual,
    // Juramento da Devoção
    "oath-of-devotion-spells": { mechanics: "complete" },
    "sacred-weapon": {
      mechanics: "partial",
      effects: [
        classAction(
          "sacred-weapon-use",
          n("Arma Sagrada", "Sacred Weapon"),
          "channel-divinity",
          "none",
          "Ao usar a ação Atacar: 10 minutos, some seu Carisma (mín. +1) aos ataques com a arma; pode causar dano Radiante; luz de 6 m.",
        ),
      ],
    },
    "aura-of-devotion": {
      mechanics: "complete",
      effects: [{ type: "condition_immunity", conditions: ["charmed"] }],
    },
    "smite-of-protection": manual,
  },
  // Ladino 2024 (05/12/2026), conferido no Livro do Jogador 2024 em português.
  rogue: {
    "sneak-attack": {
      mechanics: "complete",
      effects: [
        {
          type: "weapon_extra_damage",
          id: "sneak-attack",
          name: n("Ataque Furtivo", "Sneak Attack"),
          sides: 6,
          steps: [
            [1, 1],
            [3, 2],
            [5, 3],
            [7, 4],
            [9, 5],
            [11, 6],
            [13, 7],
            [15, 8],
            [17, 9],
            [19, 10],
          ],
          damageType: "da arma (1×/turno, com Vantagem ou aliado a 1,5 m do alvo)",
          finesseOrRanged: true,
        },
      ],
    },
    "cunning-action": {
      mechanics: "complete",
      effects: [
        classAction(
          "cunning-dash",
          n("Ação Ardilosa: Disparada", "Cunning Action: Dash"),
          "none",
          "bonus",
          "Disparada como Ação Bônus.",
        ),
        classAction(
          "cunning-disengage",
          n("Ação Ardilosa: Desengajar", "Cunning Action: Disengage"),
          "none",
          "bonus",
          "Desengajar como Ação Bônus.",
        ),
        classAction(
          "cunning-hide",
          n("Ação Ardilosa: Esconder", "Cunning Action: Hide"),
          "none",
          "bonus",
          "Esconder como Ação Bônus.",
        ),
      ],
    },
    "steady-aim": {
      mechanics: "complete",
      effects: [
        classAction(
          "steady-aim",
          n("Mira Firme", "Steady Aim"),
          "none",
          "bonus",
          "Sem ter se movido neste turno: Vantagem na próxima jogada de ataque neste turno; seu Deslocamento vira 0 até o fim do turno.",
        ),
      ],
    },
    // Golpe Astuto: tire dados do Ataque Furtivo para um efeito; CD = 8 + Destreza + proficiência.
    "cunning-strike": {
      mechanics: "complete",
      effects: [
        {
          type: "feature_dc",
          id: "cunning-strike-dc",
          name: n("CD do Golpe Astuto", "Cunning Strike DC"),
          abilities: ["dex"],
        },
        classAction(
          "cunning-strike-poison",
          n("Golpe Astuto: Envenenar (−1d6)", "Cunning Strike: Poison"),
          "none",
          "none",
          "Precisa de Kit de Veneno. Salvaguarda de Constituição ou Envenenado por 1 minuto (repete no fim de cada turno dele).",
          { dcFeature: "cunning-strike-dc" },
        ),
        classAction(
          "cunning-strike-trip",
          n("Golpe Astuto: Tropeço (−1d6)", "Cunning Strike: Trip"),
          "none",
          "none",
          "Alvo Grande ou menor: salvaguarda de Destreza ou fica Caído.",
          { dcFeature: "cunning-strike-dc" },
        ),
        classAction(
          "cunning-strike-withdraw",
          n("Golpe Astuto: Retirada (−1d6)", "Cunning Strike: Withdraw"),
          "none",
          "none",
          "Logo depois do ataque, você se move até metade do Deslocamento sem provocar Ataques de Oportunidade.",
          { dcFeature: "cunning-strike-dc" },
        ),
      ],
    },
    "uncanny-dodge": {
      mechanics: "complete",
      effects: [
        classAction(
          "uncanny-dodge",
          n("Esquiva Sobrenatural", "Uncanny Dodge"),
          "none",
          "reaction",
          "Um atacante que você vê acerta você: o dano desse ataque cai pela metade.",
        ),
      ],
    },
    evasion: { mechanics: "complete", effects: [{ type: "evasion" }] },
    "reliable-talent": { mechanics: "complete", effects: [{ type: "reliable_talent", value: 10 }] },
    // Golpe Astuto Aprimorado: até dois efeitos no mesmo Ataque Furtivo (pagando cada um).
    "improved-cunning-strike": manual,
    "devious-strikes": {
      mechanics: "complete",
      effects: [
        classAction(
          "devious-daze",
          n("Golpes Sujos: Aturdir (−2d6)", "Devious Strikes: Daze"),
          "none",
          "none",
          "Salvaguarda de Constituição ou, no próximo turno dele, só pode mover-se ou fazer uma ação ou uma Ação Bônus.",
          { dcFeature: "cunning-strike-dc" },
        ),
        classAction(
          "devious-knock-out",
          n("Golpes Sujos: Nocaute (−6d6)", "Devious Strikes: Knock Out"),
          "none",
          "none",
          "Salvaguarda de Constituição ou Inconsciente por 1 minuto ou até sofrer dano (repete no fim de cada turno dele).",
          { dcFeature: "cunning-strike-dc" },
        ),
        classAction(
          "devious-obscure",
          n("Golpes Sujos: Obscurecer (−3d6)", "Devious Strikes: Obscure"),
          "none",
          "none",
          "Salvaguarda de Destreza ou Cego até o fim do próximo turno dele.",
          { dcFeature: "cunning-strike-dc" },
        ),
      ],
    },
    elusive: manual,
    // Ladrão
    "fast-hands": {
      mechanics: "complete",
      effects: [
        classAction(
          "fast-hands",
          n("Mão Leve", "Fast Hands"),
          "none",
          "bonus",
          "Ação Bônus: Prestidigitação (Destreza) para pegar ou guardar, Ferramentas de Ladrão para desarmar ou abrir, ou Usar um Objeto.",
        ),
      ],
    },
    "second-story-work": manual,
    "supreme-sneak": {
      mechanics: "complete",
      effects: [
        classAction(
          "cunning-strike-stealth",
          n("Golpe Astuto: Ataque Escondido (−1d6)", "Cunning Strike: Stealth Attack"),
          "none",
          "none",
          "Se você estiver Escondido (condição Invisível do Esconder), este ataque não tira você do esconderijo se terminar o turno atrás de Cobertura Três Quartos ou Total.",
          { dcFeature: "cunning-strike-dc" },
        ),
      ],
    },
    "use-magic-device": manual,
    "thiefs-reflexes": manual,
  },
  // Feiticeiro 2024 (05/12/2026), conferido no Livro do Jogador 2024 em português.
  sorcerer: {
    metamagic: metamagic24("sorcerer-metamagic", 2),
    "metamagic-2": metamagic24("sorcerer-metamagic-10", 2),
    "metamagic-3": metamagic24("sorcerer-metamagic-17", 2),
    // 5º: no descanso curto, até metade do nível em pontos, uma vez por descanso longo.
    "sorcerous-restoration": {
      mechanics: "complete",
      effects: [
        resource(
          "sorcerous-restoration",
          n("Restauração Feiticeira", "Sorcerous Restoration"),
          table([5, 1]),
          "none",
        ),
        {
          type: "short_rest_regain",
          resource: "sorcery-points",
          halfLevel: true,
          gate: "sorcerous-restoration",
        },
      ],
    },
    // 7º: sem usos de Feitiçaria Inata, ativa gastando 2 pontos; duas Metamagias por magia enquanto ativa.
    "sorcery-incarnate": {
      mechanics: "complete",
      effects: [
        classAction(
          "sorcery-incarnate",
          n("Feitiçaria Inata (2 pontos)", "Innate Sorcery (2 points)"),
          "sorcery-points",
          "bonus",
          "Sem usos de Feitiçaria Inata: ativa por 1 minuto. Enquanto ativa, até duas Metamagias por magia.",
          { cost: 2 },
        ),
      ],
    },
    "arcane-apotheosis": manual,
    // Feitiçaria Dracônica
    "draconic-spells": { mechanics: "complete" },
    "elemental-affinity": {
      mechanics: "partial",
      choices: [
        {
          id: "draconic-elemental-affinity",
          type: "option",
          label: n("Afinidade Elemental", "Elemental Affinity"),
          options: [
            { id: "acid", name: n("Ácido", "Acid"), effects: [], mechanics: "complete" },
            { id: "lightning", name: n("Elétrico", "Lightning"), effects: [], mechanics: "complete" },
            { id: "cold", name: n("Gélido", "Cold"), effects: [], mechanics: "complete" },
            { id: "fire", name: n("Ígneo", "Fire"), effects: [], mechanics: "complete" },
            { id: "poison", name: n("Venenoso", "Poison"), effects: [], mechanics: "complete" },
          ],
        },
      ],
      // Resistência ao tipo escolhido; o +Carisma no dano da magia fica com você.
      effects: [
        {
          type: "damage_defense_by_choice",
          choiceId: "draconic-elemental-affinity",
          defense: "resistance",
          map: { acid: "acid", lightning: "lightning", cold: "cold", fire: "fire", poison: "poison" },
        },
      ],
    },
    "dragon-companion": {
      mechanics: "complete",
      effects: [
        resource("dragon-companion", n("Companheiro Dracônico", "Dragon Companion"), table([18, 1]), "none"),
        classAction(
          "dragon-companion-free",
          n("Invocar Dragão sem espaço", "Summon Dragon (free)"),
          "dragon-companion",
          "action",
          "Invocar Dragão sem espaço e sem componente Material; pode ser sem Concentração, com duração de 1 minuto.",
        ),
      ],
    },
  },
  // Bruxo 2024 (06/12/2026), conferido no Livro do Jogador 2024 em português.
  warlock: {
    "pact-magic": { mechanics: "complete" },
    // 1 minuto de rito: recupera metade (para cima) dos espaços de Pacto; 1×/descanso longo.
    "magical-cunning": {
      mechanics: "complete",
      effects: [
        resource("magical-cunning", n("Astúcia Mágica", "Magical Cunning"), table([2, 1]), "none"),
        classAction(
          "magical-cunning-use",
          n("Astúcia Mágica", "Magical Cunning"),
          "magical-cunning",
          "none",
          "Rito de 1 minuto: recupera metade (arredondada para cima) dos espaços de Magia de Pacto.",
          { restores: "pact-slots-half" },
        ),
      ],
    },
    "contact-patron": {
      mechanics: "complete",
      effects: [
        { type: "always_prepared", classId: "warlock", spells: ["contact-other-plane"] },
        resource("contact-patron", n("Contatar Patrono", "Contact Patron"), table([9, 1]), "none"),
        classAction(
          "contact-patron-use",
          n("Contatar Patrono", "Contact Patron"),
          "contact-patron",
          "action",
          "Contato Extraplanar sem espaço, com o seu patrono; você passa automaticamente na salvaguarda.",
        ),
      ],
    },
    // 20º: a Astúcia Mágica passa a recuperar todos os espaços de Pacto.
    "eldritch-master": {
      mechanics: "complete",
      effects: [
        classAction(
          "magical-cunning-use",
          n("Astúcia Mágica", "Magical Cunning"),
          "magical-cunning",
          "none",
          "Rito de 1 minuto: recupera todos os espaços de Magia de Pacto (Mestre Místico).",
          { restores: "pact-slots" },
        ),
      ],
    },
    // Patrono Ínfero
    "fiend-spells": { mechanics: "complete" },
    "dark-ones-blessing": {
      mechanics: "complete",
      effects: [
        classAction(
          "dark-ones-blessing",
          n("Bênção do Tenebroso", "Dark One's Blessing"),
          "none",
          "none",
          "Você (ou alguém a até 3 m de você) reduziu um inimigo a 0 PV: você ganha esses PV temporários (mínimo 1).",
          { pool: { perLevel: 1, plusAbility: "cha", kind: "self-temp-hp" } },
        ),
      ],
    },
    "fiendish-resilience": {
      mechanics: "complete",
      choices: [
        {
          id: "fiendish-resilience-type",
          type: "option",
          label: n("Resistência a um tipo de dano", "Resistance to a damage type"),
          options: [
            { id: "acid", name: n("Ácido", "acid"), effects: [], mechanics: "complete" },
            { id: "bludgeoning", name: n("Contundente", "bludgeoning"), effects: [], mechanics: "complete" },
            { id: "cold", name: n("Gélido", "cold"), effects: [], mechanics: "complete" },
            { id: "fire", name: n("Ígneo", "fire"), effects: [], mechanics: "complete" },
            { id: "lightning", name: n("Elétrico", "lightning"), effects: [], mechanics: "complete" },
            { id: "necrotic", name: n("Necrótico", "necrotic"), effects: [], mechanics: "complete" },
            { id: "piercing", name: n("Perfurante", "piercing"), effects: [], mechanics: "complete" },
            { id: "poison", name: n("Venenoso", "poison"), effects: [], mechanics: "complete" },
            { id: "psychic", name: n("Psíquico", "psychic"), effects: [], mechanics: "complete" },
            { id: "radiant", name: n("Radiante", "radiant"), effects: [], mechanics: "complete" },
            { id: "slashing", name: n("Cortante", "slashing"), effects: [], mechanics: "complete" },
            { id: "thunder", name: n("Trovejante", "thunder"), effects: [], mechanics: "complete" },
          ],
        },
      ],
      effects: [
        {
          type: "damage_defense_by_choice",
          choiceId: "fiendish-resilience-type",
          defense: "resistance",
          map: {
            acid: "acid",
            bludgeoning: "bludgeoning",
            cold: "cold",
            fire: "fire",
            lightning: "lightning",
            necrotic: "necrotic",
            piercing: "piercing",
            poison: "poison",
            psychic: "psychic",
            radiant: "radiant",
            slashing: "slashing",
            thunder: "thunder",
          },
        },
      ],
    },
  },
  // Guardião 2024 (05/12/2026), conferido no Livro do Jogador 2024 em português.
  ranger: {
    "extra-attack": extra(2),
    // Marca do Predador sempre preparada; sem espaço 2/3/4/5/6 vezes (1º/5º/9º/13º/17º), descanso longo.
    "favored-enemy": {
      mechanics: "complete",
      effects: [
        { type: "always_prepared", classId: "ranger", spells: ["hunters-mark"] },
        resource(
          "favored-enemy",
          n("Inimigo Favorito", "Favored Enemy"),
          table([1, 2], [5, 3], [9, 4], [13, 5], [17, 6]),
          "none",
        ),
        classAction(
          "favored-enemy-mark",
          n("Marca do Predador sem espaço", "Hunter's Mark (free)"),
          "favored-enemy",
          "bonus",
          "Conjura Marca do Predador sem gastar espaço de magia (concentração).",
        ),
      ],
    },
    // +3 m sem Armadura Pesada; Escalada e Natação iguais ao Deslocamento (estes na mesa).
    roving: {
      mechanics: "partial",
      effects: [{ type: "speed_bonus", steps: [[6, 10]], condition: "no-heavy-armor" }],
    },
    tireless: {
      mechanics: "complete",
      effects: [
        resource("tireless", n("Incansável", "Tireless"), byAbility("wis"), "none"),
        classAction(
          "tireless-temp",
          n("Incansável", "Tireless"),
          "tireless",
          "action",
          "Você ganha esses PV temporários (mínimo 1). No descanso curto, a Exaustão cai 1 nível.",
          { roll: true, expr: { sides: 8, plusAbility: "wis" }, selfRoll: "temp-hp" },
        ),
      ],
    },
    "relentless-hunter": manual,
    "natures-veil": {
      mechanics: "complete",
      effects: [
        resource("natures-veil", n("Véu da Natureza", "Nature's Veil"), byAbility("wis"), "none"),
        classAction(
          "natures-veil-use",
          n("Véu da Natureza", "Nature's Veil"),
          "natures-veil",
          "bonus",
          "Você fica Invisível até o fim do seu próximo turno (marque a condição na ficha).",
        ),
      ],
    },
    "precise-hunter": manual,
    "feral-senses": manual,
    "foe-slayer": manual,
    // Caçador
    "hunters-lore": manual,
    "hunters-prey": choiceOf("hunter-prey", "Presa do Caçador", [
      {
        id: "colossus-slayer",
        name: n("Assassino de Colossos", "Colossus Slayer"),
        mechanics: "complete",
        effects: [
          {
            type: "weapon_extra_damage",
            id: "colossus-slayer",
            name: n("Assassino de Colossos", "Colossus Slayer"),
            sides: 8,
            steps: [[3, 1]],
            damageType: "da arma (alvo abaixo dos PV máximos, 1×/turno)",
          },
        ],
      },
      {
        id: "horde-breaker",
        name: n("Destruidor de Hordas", "Horde Breaker"),
        mechanics: "complete",
        effects: [
          classAction(
            "horde-breaker",
            n("Destruidor de Hordas", "Horde Breaker"),
            "none",
            "none",
            "1×/turno, ao atacar com arma: outro ataque com a mesma arma contra outra criatura a até 1,5 m do alvo que você não atacou neste turno.",
          ),
        ],
      },
    ]),
    "defensive-tactics": choiceOf("hunter-defensive-tactics", "Táticas Defensivas", [
      {
        id: "escape-the-horde",
        name: n("Escapar de Hordas", "Escape the Horde"),
        effects: [],
        mechanics: "manual",
      },
      {
        id: "multiattack-defense",
        name: n("Defesa Contra Ataques Múltiplos", "Multiattack Defense"),
        effects: [],
        mechanics: "manual",
      },
    ]),
    "superior-hunters-prey": manual,
    "superior-hunters-defense": {
      mechanics: "complete",
      effects: [
        classAction(
          "superior-hunters-defense",
          n("Defesa do Caçador Superior", "Superior Hunter's Defense"),
          "none",
          "reaction",
          "Ao sofrer dano: Resistência a esse dano e a qualquer outro do mesmo tipo até o fim do turno atual.",
        ),
      ],
    },
  },
  // Mago completo, conferido no Livro do Jogador 2024 em português (09/12/2026).
  wizard: {
    // Adepto de Ritual: Ritual de qualquer magia do grimório, sem preparar (a ficha já oferece).
    "ritual-adept": { mechanics: "complete" },
    // Memorizar Magia: no Descanso Curto, troca uma magia preparada por outra do grimório. A ficha deixa
    // trocar a qualquer momento; o momento certo fica com o jogador.
    "memorize-spell": { mechanics: "complete" },
    // Maestria de Magias: uma magia de 1º e uma de 2º círculo do grimório, conjuradas no círculo delas
    // sem espaço, sempre preparadas, só com tempo de uma ação.
    "spell-mastery": {
      mechanics: "complete",
      effects: [
        {
          type: "spell_mark",
          classId: "wizard",
          mark: "spell-mastery",
          slots: [{ level: 1 }, { level: 2 }],
          alwaysPrepared: true,
          actionOnly: true,
        },
      ],
    },
    // Assinatura Mágica: duas magias de 3º círculo, sempre preparadas (fora da conta); cada uma sai uma
    // vez no 3º círculo sem espaço e volta no Descanso Curto ou Longo.
    "signature-spells": {
      mechanics: "complete",
      effects: [
        resource(
          "signature-spell-1",
          n("Assinatura Mágica (1ª magia)", "Signature Spell (1st)"),
          table([20, 1]),
          "all",
        ),
        resource(
          "signature-spell-2",
          n("Assinatura Mágica (2ª magia)", "Signature Spell (2nd)"),
          table([20, 1]),
          "all",
        ),
        {
          type: "spell_mark",
          classId: "wizard",
          mark: "signature-spells",
          slots: [
            { level: 3, resource: "signature-spell-1" },
            { level: 3, resource: "signature-spell-2" },
          ],
          alwaysPrepared: true,
          actionOnly: false,
        },
      ],
    },
    // Versado em Evocação: duas magias de Evocação (até 2º círculo) de graça no grimório, e mais uma a
    // cada círculo novo de espaços. Contam no grimório; a escola fica com o jogador.
    "evocation-savant": {
      mechanics: "complete",
      effects: [{ type: "spellbook_bonus", classId: "wizard", base: 2, perCircleFrom: 3 }],
    },
    // Esculpir Magias: escolher quem fica a salvo é da mesa.
    "sculpt-spells": { mechanics: "manual" },
    "potent-cantrip": {
      mechanics: "complete",
      effects: [{ type: "cantrip_half_damage", classId: "wizard", onMiss: true }],
    },
    "empowered-evocation": {
      mechanics: "complete",
      effects: [{ type: "spell_damage_ability", classId: "wizard", school: "evocation", ability: "int" }],
    },
    // Sobrecarga: dano máximo; o primeiro uso é livre, os seguintes custam PV (o motor calcula).
    overchannel: {
      mechanics: "complete",
      effects: [
        resource(
          "overchannel",
          n("Sobrecarga (uso sem custo)", "Overchannel (free use)"),
          table([14, 1]),
          "none",
        ),
        { type: "overchannel", classId: "wizard", maxSlot: 5, resource: "overchannel" },
      ],
    },
  },
};
