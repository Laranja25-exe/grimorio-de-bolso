import type { Choice, Class, Edition, Effect } from "@dnd/content-schema";
import { idsByCategory } from "./catalogs";
import { n } from "./common";
import type { MechanicsPatch } from "./progression";
import { byAbility, resource, table } from "./resources";

/**
 * Mecânicas de subclasses que vêm do livro do jogador (M33). O livro dá os nomes e os níveis das
 * características; aqui ficam só os números das regras, conferidos nos Livros do Jogador em
 * português, e o app junta pelo nome da característica (sem acento, minúsculas).
 *
 * Mestre da Batalha (Guerreiro), nas duas edições (04/12/2026):
 * - Superioridade em Combate: quatro Dados de Superioridade d8; mais um no 7º e no 15º; recupera todos
 *   no descanso curto ou longo; CD das manobras = 8 + proficiência + Força ou Destreza (à escolha).
 * - Superioridade em Combate Aprimorada (10º): d10. 18º: d12 (2014 na mesma característica; 2024
 *   "Superioridade em Combate Suprema").
 * - Estudioso da Guerra: uma Ferramenta de Artesão (2014); 2024: também uma perícia da lista do Guerreiro.
 * - Conheça Seu Inimigo e Implacável dependem da cena: "você aplica na mesa".
 */
export interface BookSubclassMechanics {
  classId: string;
  /** Nome da subclasse, sem acento e em minúsculas. */
  subclass: RegExp;
  /** Por nome da característica (sem acento, minúsculas). Função: recebe a classe (lista de perícias). */
  features: Record<string, MechanicsPatch | ((cls: Class) => MechanicsPatch)>;
  /** Magias sempre preparadas por nível, conferidas (substituem a tabela lida do livro). */
  spells?: Array<[number, string[]]>;
}

const superiority = (): MechanicsPatch => ({
  mechanics: "complete",
  effects: [
    {
      ...resource(
        "superiority-dice",
        n("Dados de Superioridade", "Superiority Dice"),
        table([3, 4], [7, 5], [15, 6]),
        "all",
      ),
      die: [
        [3, 8],
        [10, 10],
        [18, 12],
      ],
    },
    {
      type: "feature_dc",
      id: "maneuver-dc",
      name: n("CD das manobras", "Maneuver save DC"),
      abilities: ["str", "dex"],
    },
  ],
});

const artisanTool = (edition: Edition): Choice => ({
  id: "battle-master-student-of-war-tool",
  type: "proficiency",
  kind: "tool",
  choose: 1,
  from: idsByCategory(edition, "artisans-tools"),
});

/** A lista de perícias de nível 1 da própria classe (a escolha de perícias da classe). */
const classSkills = (cls: Class): string[] | "any" => {
  const c = cls.choices.find((x) => x.type === "proficiency" && x.kind === "skill");
  return c && c.type === "proficiency" ? c.from : "any";
};

type Act = Extract<Effect, { type: "resource_action" }>;
/** Ação de classe (aparece em "Ações de classe" com o gasto, o turno e o dado). */
const act = (
  id: string,
  pt: string,
  en: string,
  resourceId: string,
  slot: Act["slot"],
  summary: string,
  extra: Partial<Omit<Act, "type" | "id" | "name" | "resource" | "slot" | "summary">> = {},
): Act => ({
  type: "resource_action",
  id,
  name: n(pt, en),
  resource: resourceId,
  slot,
  roll: false,
  spend: "always",
  summary,
  ...extra,
});
const prof = { kind: "proficiency" } as const;
const manual: MechanicsPatch = { mechanics: "manual" };
// A troca de d8 para d10 (e d12) já está no recurso, pelo nível do Guerreiro.
const coveredByDice: MechanicsPatch = { mechanics: "complete" };

export const BOOK_SUBCLASS_MECHANICS: Record<Edition, BookSubclassMechanics[]> = {
  "2014": [
    {
      classId: "fighter",
      subclass: /^mestre d[ae] batalha$/,
      features: {
        "superioridade em combate": superiority(),
        "estudioso da guerra": { mechanics: "complete", choices: [artisanTool("2014")] },
        "conheca seu inimigo": manual,
        "superioridade em combate aprimorada": coveredByDice,
        implacavel: manual,
      },
    },
    {
      // Círculo da Lua (Livro do Jogador 2014), conferido em 04/12/2026: Forma Selvagem como Ação
      // Bônus e cura com espaço (1d8 por círculo) no 2º; ND 1 no 2º e nível ÷ 3 a partir do 6º, sem
      // mudar as limitações de voo e natação; elementais por dois usos no 10º; Alterar-se à vontade no 14º.
      classId: "druid",
      subclass: /^circulo da lua$/,
      features: {
        "forma selvagem de combate": {
          mechanics: "complete",
          effects: [{ type: "wild_shape_upgrade", slot: "bonus", slotHeal: true }],
        },
        "formas de circulo": {
          mechanics: "complete",
          effects: [{ type: "wild_shape_upgrade", cr: [[2, 1]], crDivisor: { from: 6, by: 3 } }],
        },
        "ataque primordial": manual,
        "forma selvagem de elemental": {
          mechanics: "complete",
          effects: [{ type: "wild_shape_upgrade", elementals: { from: 10, uses: 2 } }],
        },
        // À vontade, sem gastar espaço: a ficha mostra a magia sempre preparada; o espaço fica com você.
        "mil formas": {
          mechanics: "partial",
          effects: [{ type: "always_prepared", classId: "druid", spells: ["alter-self"] }],
        },
      },
    },
    {
      // Círculo dos Sonhos (Guia de Xanathar), conferido em 04/12/2026: Bálsamo (d6 = nível de druida,
      // Ação Bônus, até metade do nível por vez, +1 PV temporário por dado, volta no descanso longo);
      // Caminhos Ocultos (Sabedoria usos, mínimo 1; Ação Bônus 18 m você, ou ação 9 m outra criatura);
      // Caminhante dos Sonhos (1 por descanso longo, ao fim de um descanso curto).
      classId: "druid",
      subclass: /^circulo dos sonhos$/,
      features: {
        "balsamo da corte de verao": {
          mechanics: "complete",
          effects: [
            resource(
              "balm-of-the-summer-court",
              n("Bálsamo da Corte de Verão", "Balm of the Summer Court"),
              { kind: "class-level", multiplier: 1 },
              "none",
              { unit: "points" },
            ),
            act(
              "balm-heal",
              "Bálsamo da Corte de Verão",
              "Balm of the Summer Court",
              "balm-of-the-summer-court",
              "bonus",
              "Uma criatura a até 36 m recupera o total rolado e ganha 1 PV temporário por dado.",
              { roll: true, variable: { sides: 6, perLevelDivisor: 2, tempPerDie: true } },
            ),
          ],
        },
        "lareira de sombra e luar": manual,
        "caminhos ocultos": {
          mechanics: "complete",
          effects: [
            resource("hidden-paths", n("Caminhos Ocultos", "Hidden Paths"), byAbility("wis"), "none"),
            act(
              "hidden-paths-self",
              "Caminhos Ocultos (você)",
              "Hidden Paths (self)",
              "hidden-paths",
              "bonus",
              "Teleporta você até 18 m para um espaço desocupado que possa ver.",
            ),
            act(
              "hidden-paths-ally",
              "Caminhos Ocultos (aliado)",
              "Hidden Paths (ally)",
              "hidden-paths",
              "action",
              "Teleporta uma criatura voluntária que você toque até 9 m para um espaço desocupado que possa ver.",
            ),
          ],
        },
        "caminhante dos sonhos": {
          mechanics: "complete",
          effects: [
            resource(
              "walker-in-dreams",
              n("Caminhante dos Sonhos", "Walker in Dreams"),
              table([14, 1]),
              "none",
            ),
            act(
              "walker-in-dreams-use",
              "Caminhante dos Sonhos",
              "Walker in Dreams",
              "walker-in-dreams",
              "none",
              "Ao fim de um descanso curto: Sonho, Vidência ou Círculo de Teleporte (para onde terminou o último descanso longo), sem espaço nem componentes materiais.",
            ),
          ],
        },
      },
    },
    {
      // Círculo do Pastor (Guia de Xanathar), conferido em 04/12/2026: Silvestre; Espírito Totêmico (Ação
      // Bônus, 1 por descanso curto ou longo; Urso: 5 + nível de druida PV temporários); Chamado de
      // Fidelidade (1 por descanso longo). Invocador Poderoso e Espírito Guardião dependem da cena.
      classId: "druid",
      subclass: /^circulo do pastor$/,
      features: {
        "voz da natureza": {
          mechanics: "partial",
          effects: [{ type: "proficiency", kind: "language", id: "sylvan" }],
        },
        "espirito totemico": {
          mechanics: "complete",
          effects: [
            resource("spirit-totem", n("Espírito Totêmico", "Spirit Totem"), table([2, 1]), "all"),
            act(
              "spirit-totem-bear",
              "Espírito do Urso",
              "Bear Spirit",
              "spirit-totem",
              "bonus",
              "Aura de 9 m por 1 minuto: PV temporários para quem você escolher; vantagem em testes e resistências de Força na aura.",
              { pool: { perLevel: 1, plus: 5, kind: "temp-hp" } },
            ),
            act(
              "spirit-totem-hawk",
              "Espírito do Falcão",
              "Hawk Spirit",
              "spirit-totem",
              "bonus",
              "Aura de 9 m por 1 minuto: sua reação dá vantagem a um ataque contra alvo na aura; vantagem em Sabedoria (Percepção) na aura.",
            ),
            act(
              "spirit-totem-unicorn",
              "Espírito do Unicórnio",
              "Unicorn Spirit",
              "spirit-totem",
              "bonus",
              "Aura de 9 m por 1 minuto: vantagem para detectar criaturas na aura; quem você curar com espaço de magia faz quem você escolher na aura recuperar PV iguais ao seu nível de druida.",
              { pool: { perLevel: 1, kind: "each" } },
            ),
          ],
        },
        "invocador poderoso": manual,
        "espirito guardiao": manual,
        "chamado de fidelidade": {
          mechanics: "complete",
          effects: [
            resource(
              "faithful-summons",
              n("Chamado de Fidelidade", "Faithful Summons"),
              table([14, 1]),
              "none",
            ),
            act(
              "faithful-summons-use",
              "Chamado de Fidelidade",
              "Faithful Summons",
              "faithful-summons",
              "none",
              "Ao cair a 0 PV ou ficar incapacitado contra a vontade: Conjurar Animais como de 9º nível, quatro feras de ND 2 ou menos, 1 hora sem concentração.",
            ),
          ],
        },
      },
    },
    {
      // Círculo dos Esporos (Caldeirão de Tasha), conferido em 04/12/2026.
      classId: "druid",
      subclass: /^circulo dos esporos$/,
      spells: [
        [2, ["chill-touch"]],
        [3, ["blindness-deafness", "gentle-repose"]],
        [5, ["animate-dead", "gaseous-form"]],
        [7, ["blight", "confusion"]],
        [9, ["cloudkill", "contagion"]],
      ],
      features: {
        "magias de circulo": { mechanics: "complete" },
        "aura de esporos": {
          mechanics: "complete",
          effects: [
            act(
              "halo-of-spores",
              "Aura de Esporos",
              "Halo of Spores",
              "none",
              "reaction",
              "Uma criatura que você veja entra a até 3 m ou começa o turno ali: dano necrótico, a menos que passe numa resistência de Constituição. Com a Entidade Simbiótica, role o dado duas vezes.",
              {
                roll: true,
                dcFrom: "druid",
                expr: {
                  sides: 4,
                  sidesSteps: [
                    [2, 4],
                    [6, 6],
                    [10, 8],
                    [14, 10],
                  ],
                },
              },
            ),
          ],
        },
        "entidade simbiotica": {
          mechanics: "partial",
          effects: [
            act(
              "symbiotic-entity",
              "Entidade Simbiótica",
              "Symbiotic Entity",
              "wild-shape",
              "action",
              "Gasta um uso de Forma Selvagem. Por 10 minutos (ou até perder esses PV temporários): ataques corpo a corpo +1d6 necrótico e a Aura de Esporos rola o dado duas vezes.",
              { pool: { perLevel: 4, kind: "self-temp-hp" } },
            ),
          ],
        },
        "infestacao fungica": {
          mechanics: "complete",
          effects: [
            resource(
              "fungal-infestation",
              n("Infestação Fúngica", "Fungal Infestation"),
              byAbility("wis"),
              "none",
            ),
            act(
              "fungal-infestation-use",
              "Infestação Fúngica",
              "Fungal Infestation",
              "fungal-infestation",
              "reaction",
              "Uma fera ou humanoide Pequeno ou Médio morre a até 3 m: levanta com 1 PV como zumbi por 1 hora (só a ação de Ataque, um ataque corpo a corpo).",
            ),
          ],
        },
        "expansao de esporos": manual,
        "corpo fungico": {
          mechanics: "partial",
          effects: [
            { type: "condition_immunity", conditions: ["blinded", "deafened", "frightened", "poisoned"] },
          ],
        },
      },
    },
    {
      // Círculo das Estrelas (Caldeirão de Tasha), conferido em 04/12/2026.
      classId: "druid",
      subclass: /^circulo das estrelas$/,
      features: {
        "mapa estelar": {
          mechanics: "complete",
          effects: [
            { type: "always_prepared", classId: "druid", spells: ["guidance", "guiding-bolt"] },
            resource("star-map", n("Mapa Estelar", "Star Map"), prof, "none"),
            act(
              "star-map-bolt",
              "Raio Guiador sem espaço",
              "Guiding Bolt (free)",
              "star-map",
              "action",
              "Conjura Raio Guiador sem gastar espaço de magia (precisa segurar o Mapa Estelar).",
            ),
          ],
        },
        "forma estelar": {
          mechanics: "complete",
          effects: [
            act(
              "starry-form",
              "Forma Estelar",
              "Starry Form",
              "wild-shape",
              "bonus",
              "Gasta um uso de Forma Selvagem: 10 minutos, luz de 3 m. Escolha Arqueiro, Cálice ou Dragão (Dragão: em testes de Inteligência ou Sabedoria e na concentração, 9 ou menos no d20 vira 10).",
            ),
            act(
              "starry-archer",
              "Arqueiro (flecha luminosa)",
              "Archer (luminous arrow)",
              "none",
              "bonus",
              "Só na Forma Estelar (Arqueiro): ao assumir e como Ação Bônus nos turnos seguintes, ataque com magia à distância até 18 m, dano radiante.",
              {
                roll: true,
                expr: {
                  sides: 8,
                  steps: [
                    [2, 1],
                    [10, 2],
                  ],
                  plusAbility: "wis",
                },
              },
            ),
            act(
              "starry-chalice",
              "Cálice (cura extra)",
              "Chalice (extra healing)",
              "none",
              "none",
              "Só na Forma Estelar (Cálice): ao curar com espaço de magia, você ou outra criatura a até 9 m recupera também esse total.",
              {
                roll: true,
                expr: {
                  sides: 8,
                  steps: [
                    [2, 1],
                    [10, 2],
                  ],
                  plusAbility: "wis",
                },
              },
            ),
          ],
        },
        "pressagio cosmico": {
          mechanics: "complete",
          effects: [
            resource("cosmic-omen", n("Presságio Cósmico", "Cosmic Omen"), prof, "none"),
            act(
              "cosmic-omen-use",
              "Presságio Cósmico",
              "Cosmic Omen",
              "cosmic-omen",
              "reaction",
              "Criatura a até 9 m vai atacar, resistir ou testar: some (Prosperidade, dado par no descanso longo) ou subtraia (Infortúnio, ímpar) o d6.",
              { roll: true, expr: { sides: 6 } },
            ),
          ],
        },
        // 2d8 já sai do nível nas ações; voo do Dragão e trocar de constelação ficam com você.
        "constelacoes cintilantes": { mechanics: "partial" },
        "totalmente estrelado": manual,
      },
    },
    {
      // Círculo do Fogo Selvagem (Caldeirão de Tasha), conferido em 04/12/2026.
      classId: "druid",
      subclass: /^circulo do fogo selvagem$/,
      spells: [
        [2, ["burning-hands", "cure-wounds"]],
        [3, ["flaming-sphere", "scorching-ray"]],
        [5, ["plant-growth", "revivify"]],
        [7, ["fire-shield"]],
        [9, ["flame-strike", "mass-cure-wounds"]],
      ],
      features: {
        "magias de circulo": { mechanics: "partial" },
        "invocar espirito do fogo selvagem": {
          mechanics: "partial",
          effects: [
            act(
              "summon-wildfire-spirit",
              "Invocar Espírito do Fogo Selvagem",
              "Summon Wildfire Spirit",
              "wild-shape",
              "action",
              "Gasta um uso de Forma Selvagem. O espírito aparece a até 9 m; cada criatura a até 3 m dele (menos você) faz resistência de Destreza ou sofre dano de fogo. Dura 1 hora.",
              { roll: true, dcFrom: "druid", expr: { sides: 6, steps: [[2, 2]] } },
            ),
          ],
        },
        "vinculo aprimorado": {
          mechanics: "complete",
          effects: [
            act(
              "enhanced-bond",
              "Vínculo Aprimorado",
              "Enhanced Bond",
              "none",
              "none",
              "Magia de dano de fogo, ou de cura com o espírito invocado: some 1d8 a uma jogada de dano ou cura.",
              { roll: true, expr: { sides: 8 } },
            ),
          ],
        },
        "cauterizar chamas": {
          mechanics: "complete",
          effects: [
            resource("cauterizing-flames", n("Cauterizar Chamas", "Cauterizing Flames"), prof, "none"),
            act(
              "cauterizing-flames-use",
              "Cauterizar Chamas",
              "Cauterizing Flames",
              "cauterizing-flames",
              "reaction",
              "Criatura entra no espaço da chama espectral: cura ou dano de fogo.",
              { roll: true, expr: { sides: 10, steps: [[10, 2]], plusAbility: "wis" } },
            ),
          ],
        },
        "renovacao ardente": {
          mechanics: "complete",
          effects: [
            resource("blazing-revival", n("Renovação Ardente", "Blazing Revival"), table([14, 1]), "none"),
            act(
              "blazing-revival-use",
              "Renovação Ardente",
              "Blazing Revival",
              "blazing-revival",
              "none",
              "Ao cair a 0 PV com o espírito a até 36 m: o espírito vai a 0 PV e você recupera metade dos seus PV e se levanta.",
            ),
          ],
        },
      },
    },
  ],
  "2024": [
    {
      classId: "fighter",
      subclass: /^mestre d[ae] batalha$/,
      features: {
        "superioridade em combate": superiority(),
        "estudioso da guerra": (cls) => ({
          mechanics: "complete",
          choices: [
            artisanTool("2024"),
            {
              id: "battle-master-student-of-war-skill",
              type: "proficiency",
              kind: "skill",
              choose: 1,
              from: classSkills(cls),
            },
          ],
        }),
        "conheca seu inimigo": manual,
        "superioridade em combate aprimorada": coveredByDice,
        implacavel: manual,
        "superioridade em combate suprema": coveredByDice,
      },
    },
  ],
};

/**
 * Mecânica das opções lidas do livro (M33): Invocações Místicas, pelo nome normalizado (sem acento,
 * minúsculo). Conferido nos Livros do Jogador 2014 e 2024 em português (06/12/2026). Magias "à vontade"
 * entram como sempre preparadas (o "sem gastar espaço" fica com você: `partial`).
 */
export interface BookOptionMechanics {
  mechanics: "complete" | "partial" | "manual";
  effects?: Effect[];
}
const atWill = (...spells: string[]): BookOptionMechanics => ({
  mechanics: "partial",
  effects: [{ type: "always_prepared", classId: "warlock", spells }],
});
const opt = (mechanics: BookOptionMechanics["mechanics"], effects: Effect[] = []): BookOptionMechanics => ({
  mechanics,
  effects,
});
const agonizing: BookOptionMechanics = {
  mechanics: "complete",
  effects: [
    { type: "cantrip_damage_ability", classId: "warlock", ability: "cha", spellId: "eldritch-blast" },
  ],
};
const devilsSight: BookOptionMechanics = {
  mechanics: "complete",
  effects: [{ type: "sense", sense: "darkvision", rangeFt: 120 }],
};
export const BOOK_OPTION_MECHANICS: Record<Edition, Record<string, Record<string, BookOptionMechanics>>> = {
  "2014": {
    invocations: {
      "armadura de sombras": atWill("mage-armor"),
      "correntes de carceri": atWill("hold-monster"),
      "encharcar a mente": atWill("slow"),
      "escultor de carne": atWill("polymorph"),
      "explosao agonizante": agonizing,
      "explosao repulsiva": opt("manual"),
      "idioma bestial": atWill("speak-with-animals"),
      "influencia enganadora": opt("complete", [
        { type: "proficiency", kind: "skill", id: "deception" },
        { type: "proficiency", kind: "skill", id: "persuasion" },
      ]),
      "lacaios do caos": atWill("conjure-elemental"),
      "lamina sedenta": opt("manual"),
      "lanca mistica": opt("manual"),
      "larapio dos cinco destinos": atWill("bane"),
      "livro de segredos antigos": opt("manual"),
      "mascara das muitas faces": atWill("disguise-self"),
      "mestre das infindaveis formas": atWill("alter-self"),
      "olhar de duas mentes": opt("manual"),
      "olhos do guardiao das runas": opt("manual"),
      "palavra terrivel": atWill("confusion"),
      "passo ascendente": atWill("levitate"),
      "salto transcendental": atWill("jump"),
      "sinal de mau agouro": atWill("bestow-curse"),
      "sorvedor de vida": opt("manual"),
      "sussurros da sepultura": atWill("speak-with-dead"),
      "sussurros sedutores": atWill("compulsion"),
      "uno com as sombras": opt("manual"),
      "vigor abissal": atWill("false-life"),
      "visao da bruxa": opt("manual"),
      "visao diabolica": devilsSight,
      "visao mistica": atWill("detect-magic"),
      "visoes de reinos distantes": atWill("arcane-eye"),
      "visoes nas brumas": atWill("silent-image"),
      "voz do mestre das correntes": opt("manual"),
    },
  },
  "2024": {
    invocations: {
      "armadura de sombras": atWill("mage-armor"),
      // 2024: vale para um truque de Bruxo que cause dano; a ficha aplica na Rajada Mística.
      "explosao agonizante": { ...agonizing, mechanics: "partial" },
      "explosao repulsiva": opt("manual"),
      "investimento do mestre da corrente": opt("manual"),
      "lamento das sepulturas": atWill("speak-with-dead"),
      "lamina devoradora": opt("manual"),
      "lamina sedenta": opt("manual"),
      "lanca mistica": opt("manual"),
      "licoes dos grandes antigos": opt("manual"),
      "mascara das muitas faces": atWill("disguise-self"),
      "mente mistica": opt("manual"),
      "mestre das infindaveis formas": atWill("alter-self"),
      "olhar de duas mentes": opt("manual"),
      "pacto da corrente": atWill("find-familiar"),
      "pacto da lamina": opt("manual"),
      "pacto do tomo": opt("manual"),
      "passo ascendente": atWill("levitate"),
      "presente das profundezas": opt("manual"),
      "presente dos protetores": opt("manual"),
      "punicao mistica": opt("manual"),
      "salto sobrenatural": atWill("jump"),
      "sorvedouro de vida": opt("manual"),
      "uno com as sombras": opt("manual"),
      "vigor infero": atWill("false-life"),
      "visao da bruxa": opt("manual"),
      "visao diabolica": devilsSight,
      "visoes de reinos distantes": atWill("arcane-eye"),
      "visoes nebulosas": atWill("silent-image"),
    },
  },
};
