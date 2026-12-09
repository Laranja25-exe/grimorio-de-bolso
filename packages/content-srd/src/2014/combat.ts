import { n } from "../common";
import { classAction, resource, table } from "../resources";
import type { Effect } from "@dnd/content-schema";
import type { MechanicsPatch } from "../progression";
import { rollMode } from "../common";

/**
 * Ataque Extra e características de combate que dependem da cena (Guerreiro, 04/12/2026).
 * Conferido no Livro do Jogador 2014 em português. `manual`: a ficha mostra a regra em "Você aplica na
 * mesa" (depende do mestre, do alvo ou do turno) em vez de "Ainda sem efeito aplicado".
 */
const extra = (attacks: 2 | 3 | 4): MechanicsPatch => ({
  mechanics: "complete",
  effects: [{ type: "extra_attack", attacks }],
});
const manual: MechanicsPatch = { mechanics: "manual" };
/** Metamágica 2014 (SRD 5.1): opção escolhida vira ação que gasta Pontos de Feitiçaria. */
const META_2014: Array<[string, string, string, number | "twin", string]> = [
  [
    "careful",
    "Magia Cuidadosa",
    "Careful Spell",
    1,
    "Até Carisma (mín. 1) criaturas passam automaticamente na resistência contra a magia.",
  ],
  ["distant", "Magia Distante", "Distant Spell", 1, "Dobra o alcance (alcance de toque vira 9 m)."],
  [
    "empowered",
    "Magia Potencializada",
    "Empowered Spell",
    1,
    "Role de novo até Carisma (mín. 1) dados de dano; vale com outra Metamágica.",
  ],
  [
    "extended",
    "Magia Estendida",
    "Extended Spell",
    1,
    "Duração de 1 minuto ou mais dobra (máximo 24 horas).",
  ],
  [
    "heightened",
    "Magia Elevada",
    "Heightened Spell",
    3,
    "Um alvo tem desvantagem na primeira resistência contra a magia.",
  ],
  ["quickened", "Magia Acelerada", "Quickened Spell", 2, "Tempo de conjuração de 1 ação vira Ação Bônus."],
  ["subtle", "Magia Sutil", "Subtle Spell", 1, "Conjura sem componentes verbais ou somáticos."],
  [
    "twinned",
    "Magia Duplicada",
    "Twinned Spell",
    "twin",
    "Magia de um alvo só atinge um segundo alvo; custa o círculo da magia (truque: 1).",
  ],
];
const metamagic14 = (id: string, choose: number): MechanicsPatch => ({
  mechanics: "complete",
  choices: [
    {
      id,
      type: "option",
      choose,
      label: n("Metamágica", "Metamagic"),
      options: META_2014.map(([oid, pt, en, cost, summary]) => ({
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
            cost === "twin" ? { choosePoints: true } : cost > 1 ? { cost } : {},
          ),
        ],
      })),
    },
  ],
});

/** Patrulheiro 2014: inimigo favorito (tipo + idioma) e terreno favorito, escolhidos no 1º, 6º e 10º/14º. */
const FAVORED_ENEMIES: Array<[string, string, string]> = [
  ["aberration", "Aberrações", "Aberrations"],
  ["beast", "Bestas", "Beasts"],
  ["celestial", "Celestiais", "Celestials"],
  ["construct", "Constructos", "Constructs"],
  ["dragon", "Dragões", "Dragons"],
  ["elemental", "Elementais", "Elementals"],
  ["fey", "Fadas", "Fey"],
  ["fiend", "Corruptores", "Fiends"],
  ["giant", "Gigantes", "Giants"],
  ["monstrosity", "Monstruosidades", "Monstrosities"],
  ["ooze", "Limos", "Oozes"],
  ["plant", "Plantas", "Plants"],
  ["undead", "Mortos-vivos", "Undead"],
  ["humanoids", "Duas raças humanoides", "Two humanoid races"],
];
const FAVORED_TERRAINS: Array<[string, string, string]> = [
  ["arctic", "Ártico", "Arctic"],
  ["coast", "Costa", "Coast"],
  ["desert", "Deserto", "Desert"],
  ["forest", "Floresta", "Forest"],
  ["grassland", "Planície", "Grassland"],
  ["mountain", "Montanha", "Mountain"],
  ["swamp", "Pântano", "Swamp"],
];
const favoredEnemy = (level: number): MechanicsPatch => ({
  mechanics: "manual",
  choices: [
    {
      id: `ranger-favored-enemy-${level}`,
      type: "option",
      label: n("Inimigo favorito", "Favored enemy"),
      options: FAVORED_ENEMIES.map(([id, pt, en]) => ({
        id,
        name: n(pt, en),
        effects: [],
        mechanics: "manual",
      })),
    },
    { id: `ranger-favored-enemy-language-${level}`, type: "language", choose: 1, from: "any" },
  ],
});
const naturalExplorer = (level: number): MechanicsPatch => ({
  mechanics: "manual",
  choices: [
    {
      id: `ranger-favored-terrain-${level}`,
      type: "option",
      label: n("Terreno favorito", "Favored terrain"),
      options: FAVORED_TERRAINS.map(([id, pt, en]) => ({
        id,
        name: n(pt, en),
        effects: [],
        mechanics: "manual",
      })),
    },
  ],
});
const choiceOf = (
  id: string,
  pt: string,
  options: Array<{
    id: string;
    name: { pt: string; en: string };
    effects: Effect[];
    mechanics: "complete" | "manual" | "partial";
  }>,
): MechanicsPatch => ({
  mechanics: "complete",
  choices: [{ id, type: "option", label: n(pt, pt), options }],
});

export const COMBAT_2014: Record<string, Record<string, MechanicsPatch>> = {
  // Druida completo (04/12/2026), conferido no LdJ 2014 em português.
  druid: {
    "wild-shape-improvement": { mechanics: "complete" },
    "wild-shape-improvement-2": { mechanics: "complete" },
    "timeless-body": manual,
    // Componentes somáticos e verbais na forma de besta (os materiais, não).
    "beast-spells": { mechanics: "complete", effects: [{ type: "beast_spells" }] },
    // Forma Selvagem ilimitada (recurso); ignorar componentes V/S e materiais sem custo é na mesa.
    archdruid: { mechanics: "complete" },
    // Círculo da Terra
    "bonus-cantrip": {
      mechanics: "complete",
      effects: [{ type: "extra_cantrips", classId: "druid", count: 1 }],
    },
    "lands-stride": manual,
    // Imune a veneno e doenças; não pode ser enfeitiçado nem amedrontado por elementais ou fadas (na mesa).
    "natures-ward": {
      mechanics: "complete",
      effects: [
        { type: "condition_immunity", conditions: ["poisoned"] },
        { type: "damage_defense", defense: "immunity", types: ["poison"], when: null },
      ],
    },
    "natures-sanctuary": manual,
  },
  // Clérigo completo (04/12/2026), conferido no LdJ 2014 em português.
  cleric: {
    "turn-undead": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano.",
          dcFrom: "cleric",
        },
      ],
    },
    "destroy-undead": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano. Com ND 1/2 ou menor, é destruído.",
          dcFrom: "cleric",
        },
      ],
    },
    "destroy-undead-2": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano. Com ND 1 ou menor, é destruído.",
          dcFrom: "cleric",
        },
      ],
    },
    "destroy-undead-3": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano. Com ND 2 ou menor, é destruído.",
          dcFrom: "cleric",
        },
      ],
    },
    "destroy-undead-4": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano. Com ND 3 ou menor, é destruído.",
          dcFrom: "cleric",
        },
      ],
    },
    "destroy-undead-5": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "turn-undead",
          name: n("Expulsar Mortos-Vivos", "Turn Undead"),
          resource: "channel-divinity",
          slot: "action",
          roll: false,
          spend: "always",
          summary:
            "Mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria; quem falhar fica expulso por 1 minuto ou até sofrer dano. Com ND 4 ou menor, é destruído.",
          dcFrom: "cleric",
        },
      ],
    },
    // Ação; d100 até o nível de Clérigo: a divindade intervém (o mestre escolhe). Se intervir, 7 dias.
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
          roll: true,
          spend: "always",
          summary:
            "Descreva o pedido e role d100: até o seu nível de Clérigo, a divindade intervém. Se intervir, só de novo depois de 7 dias.",
          expr: { sides: 100, steps: [[1, 1]], successAtMostLevel: true },
        },
      ],
    },
    // 20º: funciona sem rolar.
    "divine-intervention-improvement": {
      mechanics: "complete",
      effects: [
        {
          type: "resource_action",
          id: "divine-intervention",
          name: n("Intervenção Divina", "Divine Intervention"),
          resource: "divine-intervention",
          slot: "action",
          roll: false,
          spend: "always",
          summary: "O pedido funciona sem rolar. Depois de intervir, só de novo após 7 dias.",
        },
      ],
    },
    // Domínio da Vida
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
            "Divida os PV entre criaturas a até 9 m; ninguém passa da metade dos PV máximos. Não funciona em mortos-vivos nem constructos.",
          pool: { perLevel: 5 },
        },
      ],
    },
    "blessed-healer": { mechanics: "complete", effects: [{ type: "self_heal_on_heal", base: 2 }] },
    // Uma vez por turno, ao acertar com arma: +1d8 radiante (2d8 no 14º).
    "divine-strike": {
      mechanics: "complete",
      effects: [
        {
          type: "weapon_extra_damage",
          id: "divine-strike",
          name: n("Golpe Divino", "Divine Strike"),
          sides: 8,
          steps: [
            [8, 1],
            [14, 2],
          ],
          damageType: "radiante",
        },
      ],
    },
    "supreme-healing": { mechanics: "complete", effects: [{ type: "heal_maximize" }] },
  },
  // Bardo completo (04/12/2026), conferido no LdJ 2014 em português.
  bard: {
    "bardic-inspiration-d8": { mechanics: "complete" },
    "bardic-inspiration-d10": { mechanics: "complete" },
    "bardic-inspiration-d12": { mechanics: "complete" },
    // Quem gastar Dados de Vida no descanso curto recupera 1d6 a mais (1d8 no 9º, 1d10 no 13º, 1d12 no 17º).
    "song-of-rest": {
      mechanics: "complete",
      effects: [
        {
          type: "song_of_rest",
          die: [
            [2, 6],
            [9, 8],
            [13, 10],
            [17, 12],
          ],
        },
      ],
    },
    "song-of-rest-d8": { mechanics: "complete" },
    "song-of-rest-d10": { mechanics: "complete" },
    "song-of-rest-d12": { mechanics: "complete" },
    // Ação; vantagem contra Amedrontado/Enfeitiçado para quem estiver a até 9 m (na mesa).
    countercharm: manual,
    // Ao rolar iniciativa sem nenhum uso, recupera um.
    "superior-inspiration": {
      mechanics: "complete",
      effects: [{ type: "initiative_restore", resource: "bardic-inspiration", upTo: 1 }],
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
            "Subtraia o dado do ataque, teste de atributo ou dano de uma criatura a até 18 m (depois da rolagem, antes do resultado).",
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
          spend: "always",
          summary: "Some o dado ao seu teste de atributo (depois de rolar, antes do resultado).",
        },
      ],
    },
  },
  // Bárbaro completo (04/12/2026), conferido no LdJ 2014 em português.
  barbarian: {
    "extra-attack": extra(2),
    // "vantagem nas jogadas de ataque com armas corpo-a-corpo usando Força durante seu turno"
    "reckless-attack": {
      mechanics: "complete",
      effects: [{ type: "reckless_attack", attacks: "melee-str" }],
    },
    // "um dado de dano de arma adicional" no crítico corpo a corpo; 2 no 13º e 3 no 17º.
    "brutal-critical": {
      mechanics: "complete",
      effects: [
        {
          type: "brutal_critical",
          steps: [
            [9, 1],
            [13, 2],
            [17, 3],
          ],
        },
      ],
    },
    "brutal-critical-2": { mechanics: "complete" },
    "brutal-critical-3": { mechanics: "complete" },
    // Resistência de Constituição CD 10 (+5 a cada uso; volta a 10 no descanso): volta com 1 PV.
    "relentless-rage": { mechanics: "complete", effects: [{ type: "relentless_rage", hp: "one" }] },
    // A Fúria só termina antes se cair inconsciente ou se o jogador quiser (a ficha não encerra sozinha).
    "persistent-rage": { mechanics: "complete" },
    // Só testes de Força (as resistências ficam de fora em 2014).
    "indomitable-might": { mechanics: "complete", effects: [{ type: "indomitable_might", saves: false }] },
    // Caminho do Furioso
    frenzy: { mechanics: "complete", effects: [{ type: "frenzy", mode: "bonus-attack" }] },
    "mindless-rage": { mechanics: "complete", effects: [{ type: "mindless_rage", mode: "suspend" }] },
    // Ação; CD 8 + proficiência + Carisma; a duração e o alvo ficam na mesa.
    "intimidating-presence": {
      mechanics: "complete",
      effects: [
        {
          type: "feature_dc",
          id: "intimidating-presence-dc",
          name: { pt: "CD da Presença Intimidante", en: "Intimidating Presence DC" },
          abilities: ["cha"],
        },
      ],
    },
    retaliation: manual,
  },
  // "Ataque Extra (2)" no 11º e "(3)" no 20º: três e quatro ataques.
  fighter: {
    "extra-attack": extra(2),
    "extra-attack-2": extra(3),
    "extra-attack-3": extra(4),
    // Campeão 18º: recupera 5 + CON no começo do turno com metade dos PV ou menos (e mais de 0).
    survivor: manual,
  },
  // Monge 2014 (04/12/2026), conferido no Livro do Jogador 2014 em português.
  monk: {
    "extra-attack": extra(2),
    "deflect-missiles": {
      mechanics: "complete",
      effects: [
        classAction(
          "deflect-missiles",
          n("Defletir Projéteis", "Deflect Missiles"),
          "none",
          "reaction",
          "Atingido por ataque à distância com arma: o dano cai nesse total. Se chegar a 0 e couber na mão, pode apanhar o projétil.",
          { roll: true, expr: { sides: 10, plusAbility: "dex", plusLevel: true } },
        ),
        classAction(
          "deflect-missiles-throw",
          n("Devolver o projétil", "Throw the missile back"),
          "ki",
          "none",
          "Na mesma reação: ataque à distância com o projétil apanhado (6/18 m), com proficiência, como arma de monge.",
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
          n("Ataque Atordoante", "Stunning Strike"),
          "ki",
          "none",
          "Ao acertar um ataque corpo a corpo com arma: resistência de Constituição ou fica Atordoado até o fim do seu próximo turno.",
          { dcFeature: "ki-dc" },
        ),
      ],
    },
    "ki-empowered-strikes": manual,
    evasion: { mechanics: "complete", effects: [{ type: "evasion" }] },
    "stillness-of-mind": {
      mechanics: "complete",
      effects: [
        classAction(
          "stillness-of-mind",
          n("Mente Tranquila", "Stillness of Mind"),
          "none",
          "action",
          "Termina em você um efeito que o deixa Enfeitiçado ou Amedrontado (tire a condição na ficha).",
        ),
      ],
    },
    "unarmored-movement-improvement": manual,
    // Imune a doenças e venenos: condição Envenenado e dano venenoso.
    "purity-of-body": {
      mechanics: "complete",
      effects: [
        { type: "condition_immunity", conditions: ["poisoned"] },
        { type: "damage_defense", defense: "immunity", types: ["poison"], when: null },
      ],
    },
    "tongue-of-the-sun-and-moon": manual,
    "timeless-body": manual,
    "empty-body": {
      mechanics: "complete",
      effects: [
        classAction(
          "empty-body",
          n("Corpo Vazio", "Empty Body"),
          "ki",
          "action",
          "Invisível por 1 minuto e resistência a todo dano, menos de energia (marque a condição e a resistência na ficha).",
          { cost: 4 },
        ),
        classAction(
          "empty-body-astral",
          n("Corpo Vazio: Projeção Astral", "Empty Body: Astral Projection"),
          "ki",
          "action",
          "Conjura Projeção Astral sem componentes materiais, só em você.",
          { cost: 8 },
        ),
      ],
    },
    // Ao rolar iniciativa sem nenhum ponto de chi: volta com 4.
    "perfect-self": {
      mechanics: "complete",
      effects: [{ type: "initiative_restore", resource: "ki", upTo: 4, whenEmpty: true }],
    },
    // Caminho da Mão Aberta
    "open-hand-technique": manual,
    "wholeness-of-body": {
      mechanics: "complete",
      effects: [
        resource("wholeness-of-body", n("Integridade Corporal", "Wholeness of Body"), table([6, 1]), "none"),
        classAction(
          "wholeness-of-body-heal",
          n("Integridade Corporal", "Wholeness of Body"),
          "wholeness-of-body",
          "action",
          "Você recupera três vezes seu nível de monge em PV.",
          { pool: { perLevel: 3, kind: "self-heal" } },
        ),
      ],
    },
    tranquility: manual,
    "quivering-palm": {
      mechanics: "complete",
      effects: [
        classAction(
          "quivering-palm",
          n("Palma Vibrante", "Quivering Palm"),
          "ki",
          "none",
          "Ao acertar um golpe desarmado: começa as vibrações (duram dias iguais ao seu nível de monge; uma criatura por vez).",
          { cost: 3 },
        ),
        classAction(
          "quivering-palm-end",
          n("Palma Vibrante: encerrar", "Quivering Palm: end"),
          "none",
          "action",
          "Resistência de Constituição: se falhar, cai a 0 PV; se passar, sofre esse dano necrótico.",
          { roll: true, dcFeature: "ki-dc", expr: { sides: 10, steps: [[17, 10]] } },
        ),
      ],
    },
  },
  // Paladino 2014 (04/12/2026), conferido no Livro do Jogador 2014 em português.
  paladin: {
    "extra-attack": extra(2),
    spellcasting: { mechanics: "complete" },
    // Corpo a corpo com arma: gaste um espaço de qualquer classe; 2d8 radiante no 1º círculo, +1d8 por
    // círculo acima, até 5d8; +1d8 contra corruptor ou morto-vivo.
    "divine-smite": {
      mechanics: "complete",
      effects: [
        classAction(
          "divine-smite",
          n("Destruição Divina", "Divine Smite"),
          "none",
          "none",
          "Ao acertar um ataque corpo a corpo com arma: gaste um espaço de magia para causar dano radiante a mais.",
          { roll: true, slotDice: { sides: 8, base: 2, max: 5, bonus: "Corruptor ou morto-vivo (+1d8)" } },
        ),
      ],
    },
    "divine-health": manual,
    // Você não pode ser amedrontado (os aliados a até 3 m ficam com a mesa).
    "aura-of-courage": {
      mechanics: "complete",
      effects: [{ type: "condition_immunity", conditions: ["frightened"] }],
    },
    // Todo acerto corpo a corpo: +1d8 radiante (já entra no dano das armas corpo a corpo).
    "improved-divine-smite": {
      mechanics: "complete",
      effects: [
        {
          type: "weapon_extra_damage",
          id: "improved-divine-smite",
          name: n("Destruição Divina Aprimorada", "Improved Divine Smite"),
          sides: 8,
          steps: [[11, 1]],
          damageType: "radiante",
          melee: true,
          always: true,
        },
      ],
    },
    "aura-improvements": manual,
    // Juramento de Devoção
    "oath-spells": { mechanics: "complete" },
    "turn-the-unholy": {
      mechanics: "complete",
      effects: [
        classAction(
          "turn-the-unholy",
          n("Expulsar o Profano", "Turn the Unholy"),
          "channel-divinity",
          "action",
          "Corruptores e mortos-vivos a até 9 m que vejam ou ouçam você: resistência de Sabedoria ou ficam expulsos por 1 minuto (ou até sofrer dano).",
          { dcFrom: "paladin" },
        ),
      ],
    },
    "aura-of-devotion": {
      mechanics: "complete",
      effects: [{ type: "condition_immunity", conditions: ["charmed"] }],
    },
    "purity-of-spirit": manual,
  },
  // Ladino 2014 (05/12/2026), conferido no SRD 5.1.
  rogue: {
    // 1d6 a cada dois níveis (ímpares); arma de acuidade ou à distância; 1×/turno com vantagem ou um
    // aliado a 1,5 m do alvo (sem desvantagem). Botão na linha da arma.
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
          damageType: "da arma (1×/turno, com vantagem ou aliado a 1,5 m do alvo)",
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
    blindsense: manual,
    elusive: manual,
    // Ladrão
    "fast-hands": {
      mechanics: "complete",
      effects: [
        classAction(
          "fast-hands",
          n("Mãos Rápidas", "Fast Hands"),
          "none",
          "bonus",
          "Ação Ardilosa também serve para: teste de Destreza (Prestidigitação), usar ferramentas de ladrão (desarmar armadilha, abrir fechadura) ou Usar um Objeto.",
        ),
      ],
    },
    "second-story-work": manual,
    "supreme-sneak": {
      mechanics: "complete",
      effects: [
        rollMode(["skill:stealth"], "se você se mover no máximo metade do seu deslocamento neste turno"),
      ],
    },
    "use-magic-device": manual,
    "thiefs-reflexes": manual,
  },
  // Feiticeiro 2014 (05/12/2026), conferido no SRD 5.1.
  sorcerer: {
    metamagic: metamagic14("sorcerer-metamagic", 2),
    "metamagic-2": metamagic14("sorcerer-metamagic-10", 1),
    "metamagic-3": metamagic14("sorcerer-metamagic-17", 1),
    // 20º: ao terminar um descanso curto, recupera 4 Pontos de Feitiçaria gastos.
    "sorcerous-restoration": {
      mechanics: "complete",
      effects: [{ type: "short_rest_regain", resource: "sorcery-points", amount: 4 }],
    },
    // Linhagem Dracônica
    "elemental-affinity": {
      mechanics: "partial",
      effects: [
        classAction(
          "elemental-affinity-resist",
          n("Afinidade Elemental: resistência", "Elemental Affinity: resistance"),
          "sorcery-points",
          "none",
          "Ao conjurar magia do tipo de dano do seu ancestral: Resistência a esse tipo por 1 hora (marque na aba Combate). Some o Carisma a uma jogada de dano da magia.",
        ),
      ],
    },
    "dragon-wings": {
      mechanics: "partial",
      effects: [
        classAction(
          "dragon-wings",
          n("Asas de Dragão", "Dragon Wings"),
          "none",
          "bonus",
          "Asas aparecem (ou somem): Deslocamento de voo igual ao seu Deslocamento. Não com armadura que não as acomode.",
        ),
      ],
    },
    "draconic-presence": {
      mechanics: "complete",
      effects: [
        classAction(
          "draconic-presence",
          n("Presença Dracônica", "Draconic Presence"),
          "sorcery-points",
          "action",
          "Aura de 18 m de temor ou medo por 1 minuto (concentração): hostil que começa o turno nela faz resistência de Sabedoria ou fica Enfeitiçado ou Amedrontado até sair.",
          { cost: 5, dcFrom: "sorcerer" },
        ),
      ],
    },
  },
  // Bruxo 2014 (06/12/2026), conferido no SRD 5.1 e no Livro do Jogador 2014 em português.
  warlock: {
    // Espaços de pacto, truques e magias conhecidas já existem no motor (M19).
    "pact-magic": { mechanics: "complete" },
    // As Invocações vêm da lista do seu Livro do Jogador (cada uma com a mecânica conferida, quando há).
    "pact-boon": {
      mechanics: "complete",
      choices: [
        {
          id: "warlock-pact-boon",
          type: "option",
          label: n("Dádiva do Pacto", "Pact Boon"),
          options: [
            {
              id: "chain",
              name: n("Pacto da Corrente", "Pact of the Chain"),
              mechanics: "partial",
              effects: [{ type: "always_prepared", classId: "warlock", spells: ["find-familiar"] }],
            },
            {
              id: "blade",
              name: n("Pacto da Lâmina", "Pact of the Blade"),
              mechanics: "manual",
              effects: [],
            },
            { id: "tome", name: n("Pacto do Tomo", "Pact of the Tome"), mechanics: "manual", effects: [] },
          ],
        },
      ],
    },
    // 20º: 1 minuto implorando ao patrono, recupera todos os espaços de Magia de Pacto; 1×/descanso longo.
    "eldritch-master": {
      mechanics: "complete",
      effects: [
        resource("eldritch-master", n("Mestre Místico", "Eldritch Master"), table([20, 1]), "none"),
        classAction(
          "eldritch-master-use",
          n("Mestre Místico", "Eldritch Master"),
          "eldritch-master",
          "none",
          "1 minuto implorando ao patrono: recupera todos os espaços de Magia de Pacto.",
          { restores: "pact-slots" },
        ),
      ],
    },
    // O Corruptor: ao reduzir um hostil a 0 PV, PV temporários = Carisma + nível de bruxo.
    "dark-ones-blessing": {
      mechanics: "complete",
      effects: [
        classAction(
          "dark-ones-blessing",
          n("Bênção do Obscuro", "Dark One's Blessing"),
          "none",
          "none",
          "Você reduziu uma criatura hostil a 0 PV: ganha esses PV temporários.",
          { pool: { perLevel: 1, plusAbility: "cha", kind: "self-temp-hp" } },
        ),
      ],
    },
    // Ao terminar um descanso, escolha um tipo de dano (troque a escolha na ficha). Armas mágicas ou de
    // prata ignoram essa resistência (na mesa).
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
            { id: "force", name: n("Energético", "force"), effects: [], mechanics: "complete" },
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
            force: "force",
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
  // Patrulheiro 2014 (05/12/2026): regras do SRD 5.1 (o livro de referência traz o Patrulheiro Revisado,
  // uma variante; vale a versão oficial do Livro do Jogador).
  ranger: {
    "extra-attack": extra(2),
    spellcasting: { mechanics: "complete" },
    "favored-enemy": favoredEnemy(1),
    "favored-enemy-2": favoredEnemy(6),
    "favored-enemy-3": favoredEnemy(14),
    "natural-explorer": naturalExplorer(1),
    "natural-explorer-2": naturalExplorer(6),
    "natural-explorer-3": naturalExplorer(10),
    // Ação + um espaço de magia de patrulheiro: 1 minuto por círculo sentindo certos tipos a até 1,5 km.
    "primeval-awareness": {
      mechanics: "complete",
      effects: [
        classAction(
          "primeval-awareness",
          n("Consciência Primitiva", "Primeval Awareness"),
          "none",
          "action",
          "1 minuto por círculo do espaço: sente se há aberrações, celestiais, dragões, elementais, fadas, corruptores ou mortos-vivos a até 1,5 km (9 km no terreno favorito).",
          { spendSlot: true },
        ),
      ],
    },
    "lands-stride": manual,
    "hide-in-plain-sight": manual,
    vanish: {
      mechanics: "complete",
      effects: [
        classAction(
          "vanish",
          n("Desaparecer", "Vanish"),
          "none",
          "bonus",
          "Ação Esconder como Ação Bônus. Você não pode ser rastreado por meios não mágicos.",
        ),
      ],
    },
    "feral-senses": manual,
    "foe-slayer": manual,
    // Caçador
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
        id: "giant-killer",
        name: n("Matador de Gigantes", "Giant Killer"),
        mechanics: "complete",
        effects: [
          classAction(
            "giant-killer",
            n("Matador de Gigantes", "Giant Killer"),
            "none",
            "reaction",
            "Criatura Grande ou maior a até 1,5 m acerta ou erra um ataque em você: ataque-a logo depois.",
          ),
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
            "1×/turno, ao atacar com arma: outro ataque com a mesma arma contra outra criatura a até 1,5 m do alvo.",
          ),
        ],
      },
    ]),
    "defensive-tactics": choiceOf("hunter-defensive-tactics", "Táticas Defensivas", [
      {
        id: "escape-the-horde",
        name: n("Escapar da Horda", "Escape the Horde"),
        effects: [],
        mechanics: "manual",
      },
      {
        id: "multiattack-defense",
        name: n("Defesa Contra Ataques Múltiplos", "Multiattack Defense"),
        effects: [],
        mechanics: "manual",
      },
      {
        id: "steel-will",
        name: n("Vontade de Ferro", "Steel Will"),
        mechanics: "complete",
        effects: [rollMode(["save:all"], "contra ficar amedrontado")],
      },
    ]),
    multiattack: choiceOf("hunter-multiattack", "Ataque Múltiplo", [
      {
        id: "volley",
        name: n("Saraivada", "Volley"),
        mechanics: "complete",
        effects: [
          classAction(
            "volley",
            n("Saraivada", "Volley"),
            "none",
            "action",
            "Ataque à distância contra quantas criaturas quiser a até 3 m de um ponto no alcance (uma munição e uma jogada por alvo).",
          ),
        ],
      },
      {
        id: "whirlwind-attack",
        name: n("Ataque Giratório", "Whirlwind Attack"),
        mechanics: "complete",
        effects: [
          classAction(
            "whirlwind-attack",
            n("Ataque Giratório", "Whirlwind Attack"),
            "none",
            "action",
            "Ataque corpo a corpo contra quantas criaturas quiser a até 1,5 m (uma jogada por alvo).",
          ),
        ],
      },
    ]),
    "superior-hunters-defense": choiceOf("hunter-superior-defense", "Defesa de Caçador Superior", [
      { id: "evasion", name: n("Evasão", "Evasion"), effects: [{ type: "evasion" }], mechanics: "complete" },
      {
        id: "stand-against-the-tide",
        name: n("Resistir à Maré", "Stand Against the Tide"),
        mechanics: "complete",
        effects: [
          classAction(
            "stand-against-the-tide",
            n("Resistir à Maré", "Stand Against the Tide"),
            "none",
            "reaction",
            "Uma criatura hostil erra você corpo a corpo: ela repete o ataque contra outra criatura à sua escolha.",
          ),
        ],
      },
      {
        id: "uncanny-dodge",
        name: n("Esquiva Sobrenatural", "Uncanny Dodge"),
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
    ]),
  },
  // Mago completo, conferido no SRD 5.1 e Livro do Jogador 2014 em português (09/12/2026).
  wizard: {
    // Maestria de Magias: uma magia de 1º e uma de 2º círculo do grimório, conjuradas no círculo delas
    // sem espaço quando preparadas.
    "spell-mastery": {
      mechanics: "complete",
      effects: [
        {
          type: "spell_mark",
          classId: "wizard",
          mark: "spell-mastery",
          slots: [{ level: 1 }, { level: 2 }],
          alwaysPrepared: false,
          actionOnly: false,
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
    // Evocação Instruída: metade do ouro e do tempo para copiar magias de Evocação no grimório.
    "evocation-savant": { mechanics: "manual" },
    // Esculpir Magias: escolher quem fica a salvo é da mesa.
    "sculpt-spells": { mechanics: "manual" },
    "potent-cantrip": {
      mechanics: "complete",
      effects: [{ type: "cantrip_half_damage", classId: "wizard", onMiss: false }],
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
