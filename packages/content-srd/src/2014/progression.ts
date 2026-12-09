import { n } from "../common";
import { rows, type ClassProgression } from "../progression";

/**
 * Progressão 2014 (SRD 5.1), níveis 2–20, e a subclasse do SRD de cada classe.
 * Nomes: tabelas de classe e cabeçalhos do Livro do Jogador 2014 do usuário.
 * Patrulheiro: o livro de referência traz a versão revisada da classe; níveis e características seguem o SRD 5.1.
 */
const ASI_STANDARD = [4, 8, 12, 16, 19];

export const PROGRESSION_2014: Record<string, ClassProgression> = {
  barbarian: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "reckless-attack", "Ataque Descuidado", "Reckless Attack"],
      [2, "danger-sense", "Sentido de Perigo", "Danger Sense"],
      [5, "extra-attack", "Ataque Extra", "Extra Attack"],
      [5, "fast-movement", "Movimento Rápido", "Fast Movement"],
      [7, "feral-instinct", "Instinto Selvagem", "Feral Instinct"],
      [9, "brutal-critical", "Crítico Brutal (+1 dado)", "Brutal Critical (1 die)"],
      [11, "relentless-rage", "Fúria Implacável", "Relentless Rage"],
      [13, "brutal-critical-2", "Crítico Brutal (+2 dados)", "Brutal Critical (2 dice)"],
      [15, "persistent-rage", "Fúria Persistente", "Persistent Rage"],
      [17, "brutal-critical-3", "Crítico Brutal (+3 dados)", "Brutal Critical (3 dice)"],
      [18, "indomitable-might", "Força Indomável", "Indomitable Might"],
      [20, "primal-champion", "Campeão Primitivo", "Primal Champion"],
    ]),
    subclass: {
      id: "berserker",
      name: n("Caminho do Furioso", "Path of the Berserker"),
      features: rows([
        [3, "frenzy", "Frenesi", "Frenzy"],
        [6, "mindless-rage", "Fúria Inconsciente", "Mindless Rage"],
        [10, "intimidating-presence", "Presença Intimidante", "Intimidating Presence"],
        [14, "retaliation", "Retaliação", "Retaliation"],
      ]),
    },
  },
  bard: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "jack-of-all-trades", "Versatilidade", "Jack of All Trades"],
      [2, "song-of-rest", "Canção do Descanso (d6)", "Song of Rest (d6)"],
      [3, "expertise", "Aptidão", "Expertise"],
      [5, "bardic-inspiration-d8", "Inspiração de Bardo (d8)", "Bardic Inspiration (d8)"],
      [5, "font-of-inspiration", "Fonte de Inspiração", "Font of Inspiration"],
      [6, "countercharm", "Canção de Proteção", "Countercharm"],
      [9, "song-of-rest-d8", "Canção do Descanso (d8)", "Song of Rest (d8)"],
      [10, "bardic-inspiration-d10", "Inspiração de Bardo (d10)", "Bardic Inspiration (d10)"],
      [10, "expertise-2", "Aptidão", "Expertise"],
      [10, "magical-secrets", "Segredos Mágicos", "Magical Secrets"],
      [13, "song-of-rest-d10", "Canção do Descanso (d10)", "Song of Rest (d10)"],
      [14, "magical-secrets-2", "Segredos Mágicos", "Magical Secrets"],
      [15, "bardic-inspiration-d12", "Inspiração de Bardo (d12)", "Bardic Inspiration (d12)"],
      [17, "song-of-rest-d12", "Canção do Descanso (d12)", "Song of Rest (d12)"],
      [18, "magical-secrets-3", "Segredos Mágicos", "Magical Secrets"],
      [20, "superior-inspiration", "Inspiração Superior", "Superior Inspiration"],
    ]),
    subclass: {
      id: "lore",
      name: n("Colégio do Conhecimento", "College of Lore"),
      features: rows([
        [3, "bonus-proficiencies", "Proficiência Adicional", "Bonus Proficiencies"],
        [3, "cutting-words", "Palavras de Interrupção", "Cutting Words"],
        [6, "additional-magical-secrets", "Segredos Mágicos Adicionais", "Additional Magical Secrets"],
        [14, "peerless-skill", "Perícia Inigualável", "Peerless Skill"],
      ]),
    },
  },
  cleric: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "channel-divinity", "Canalizar Divindade (1/descanso)", "Channel Divinity (1/rest)"],
      [2, "turn-undead", "Expulsar Mortos-Vivos", "Turn Undead"],
      [5, "destroy-undead", "Destruir Mortos-Vivos (ND 1/2)", "Destroy Undead (CR 1/2)"],
      [6, "channel-divinity-2", "Canalizar Divindade (2/descanso)", "Channel Divinity (2/rest)"],
      [8, "destroy-undead-2", "Destruir Mortos-Vivos (ND 1)", "Destroy Undead (CR 1)"],
      [10, "divine-intervention", "Intervenção Divina", "Divine Intervention"],
      [11, "destroy-undead-3", "Destruir Mortos-Vivos (ND 2)", "Destroy Undead (CR 2)"],
      [14, "destroy-undead-4", "Destruir Mortos-Vivos (ND 3)", "Destroy Undead (CR 3)"],
      [17, "destroy-undead-5", "Destruir Mortos-Vivos (ND 4)", "Destroy Undead (CR 4)"],
      [18, "channel-divinity-3", "Canalizar Divindade (3/descanso)", "Channel Divinity (3/rest)"],
      [
        20,
        "divine-intervention-improvement",
        "Aprimoramento de Intervenção Divina",
        "Divine Intervention Improvement",
      ],
    ]),
    // As características de nível 1 do Domínio da Vida estão em features.ts.
    subclass: {
      id: "life-domain",
      name: n("Domínio da Vida", "Life Domain"),
      features: rows([
        [2, "preserve-life", "Canalizar Divindade: Preservar a Vida", "Channel Divinity: Preserve Life"],
        [6, "blessed-healer", "Curandeiro Abençoado", "Blessed Healer"],
        [8, "divine-strike", "Golpe Divino", "Divine Strike"],
        [17, "supreme-healing", "Cura Suprema", "Supreme Healing"],
      ]),
    },
  },
  druid: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "wild-shape", "Forma Selvagem", "Wild Shape"],
      [4, "wild-shape-improvement", "Aprimoramento de Forma Selvagem", "Wild Shape Improvement"],
      [8, "wild-shape-improvement-2", "Aprimoramento de Forma Selvagem", "Wild Shape Improvement"],
      [18, "timeless-body", "Corpo Atemporal", "Timeless Body"],
      [18, "beast-spells", "Magias da Besta", "Beast Spells"],
      [20, "archdruid", "Arquidruida", "Archdruid"],
    ]),
    subclass: {
      id: "land",
      name: n("Círculo da Terra", "Circle of the Land"),
      features: rows([
        [2, "bonus-cantrip", "Truque Adicional", "Bonus Cantrip"],
        [2, "natural-recovery", "Recuperação Natural", "Natural Recovery"],
        [3, "circle-spells", "Magias de Círculo", "Circle Spells"],
        [6, "lands-stride", "Caminho da Floresta", "Land's Stride"],
        [10, "natures-ward", "Proteção Natural", "Nature's Ward"],
        [14, "natures-sanctuary", "Santuário Natural", "Nature's Sanctuary"],
      ]),
    },
  },
  fighter: {
    improvementLevels: [4, 6, 8, 12, 14, 16, 19],
    features: rows([
      [2, "action-surge", "Surto de Ação (um uso)", "Action Surge (one use)"],
      [5, "extra-attack", "Ataque Extra", "Extra Attack"],
      [9, "indomitable", "Indomável (um uso)", "Indomitable (one use)"],
      [11, "extra-attack-2", "Ataque Extra (2)", "Extra Attack (2)"],
      [13, "indomitable-2", "Indomável (dois usos)", "Indomitable (two uses)"],
      [17, "action-surge-2", "Surto de Ação (dois usos)", "Action Surge (two uses)"],
      [17, "indomitable-3", "Indomável (três usos)", "Indomitable (three uses)"],
      [20, "extra-attack-3", "Ataque Extra (3)", "Extra Attack (3)"],
    ]),
    subclass: {
      id: "champion",
      name: n("Campeão", "Champion"),
      features: rows([
        [3, "improved-critical", "Crítico Aprimorado", "Improved Critical"],
        [7, "remarkable-athlete", "Atletismo Extraordinário", "Remarkable Athlete"],
        [10, "additional-fighting-style", "Estilo de Luta Adicional", "Additional Fighting Style"],
        [15, "superior-critical", "Crítico Superior", "Superior Critical"],
        [18, "survivor", "Sobrevivente", "Survivor"],
      ]),
    },
  },
  monk: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "ki", "Chi", "Ki"],
      [2, "unarmored-movement", "Movimento sem Armadura", "Unarmored Movement"],
      [3, "deflect-missiles", "Defletir Projéteis", "Deflect Missiles"],
      [4, "slow-fall", "Queda Lenta", "Slow Fall"],
      [5, "extra-attack", "Ataque Extra", "Extra Attack"],
      [5, "stunning-strike", "Ataque Atordoante", "Stunning Strike"],
      [6, "ki-empowered-strikes", "Golpes de Chi", "Ki-Empowered Strikes"],
      [7, "evasion", "Evasão", "Evasion"],
      [7, "stillness-of-mind", "Mente Tranquila", "Stillness of Mind"],
      [
        9,
        "unarmored-movement-improvement",
        "Aprimoramento de Movimento sem Armadura",
        "Unarmored Movement improvement",
      ],
      [10, "purity-of-body", "Pureza Corporal", "Purity of Body"],
      [13, "tongue-of-the-sun-and-moon", "Idiomas do Sol e da Lua", "Tongue of the Sun and Moon"],
      [14, "diamond-soul", "Alma de Diamante", "Diamond Soul"],
      [15, "timeless-body", "Corpo Atemporal", "Timeless Body"],
      [18, "empty-body", "Corpo Vazio", "Empty Body"],
      [20, "perfect-self", "Auto Aperfeiçoamento", "Perfect Self"],
    ]),
    subclass: {
      id: "open-hand",
      name: n("Caminho da Mão Aberta", "Way of the Open Hand"),
      features: rows([
        [3, "open-hand-technique", "Técnica da Mão Aberta", "Open Hand Technique"],
        [6, "wholeness-of-body", "Integridade Corporal", "Wholeness of Body"],
        [11, "tranquility", "Tranquilidade", "Tranquility"],
        [17, "quivering-palm", "Palma Vibrante", "Quivering Palm"],
      ]),
    },
  },
  paladin: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "fighting-style", "Estilo de Luta", "Fighting Style"],
      [2, "spellcasting", "Conjuração", "Spellcasting"],
      [2, "divine-smite", "Destruição Divina", "Divine Smite"],
      [3, "divine-health", "Saúde Divina", "Divine Health"],
      [5, "extra-attack", "Ataque Extra", "Extra Attack"],
      [6, "aura-of-protection", "Aura de Proteção", "Aura of Protection"],
      [10, "aura-of-courage", "Aura da Coragem", "Aura of Courage"],
      [11, "improved-divine-smite", "Destruição Divina Aprimorada", "Improved Divine Smite"],
      [14, "cleansing-touch", "Toque Purificador", "Cleansing Touch"],
      [18, "aura-improvements", "Aprimoramentos de Aura", "Aura improvements"],
    ]),
    subclass: {
      id: "devotion",
      name: n("Juramento de Devoção", "Oath of Devotion"),
      features: rows([
        [3, "oath-spells", "Magias de Juramento de Devoção", "Oath Spells"],
        [3, "sacred-weapon", "Canalizar Divindade: Arma Sagrada", "Channel Divinity: Sacred Weapon"],
        [
          3,
          "turn-the-unholy",
          "Canalizar Divindade: Expulsar o Profano",
          "Channel Divinity: Turn the Unholy",
        ],
        [7, "aura-of-devotion", "Aura de Devoção", "Aura of Devotion"],
        [15, "purity-of-spirit", "Pureza de Espírito", "Purity of Spirit"],
        [20, "holy-nimbus", "Halo Sagrado", "Holy Nimbus"],
      ]),
    },
  },
  ranger: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "fighting-style", "Estilo de Luta", "Fighting Style"],
      [2, "spellcasting", "Conjuração", "Spellcasting"],
      [3, "primeval-awareness", "Consciência Primitiva", "Primeval Awareness"],
      [5, "extra-attack", "Ataque Extra", "Extra Attack"],
      [6, "favored-enemy-2", "Inimigo Favorito (aprimoramento)", "Favored Enemy improvement"],
      [6, "natural-explorer-2", "Explorador Natural (aprimoramento)", "Natural Explorer improvement"],
      [8, "lands-stride", "Caminho da Floresta", "Land's Stride"],
      [10, "natural-explorer-3", "Explorador Natural (aprimoramento)", "Natural Explorer improvement"],
      [10, "hide-in-plain-sight", "Mimetismo", "Hide in Plain Sight"],
      [14, "favored-enemy-3", "Inimigo Favorito (aprimoramento)", "Favored Enemy improvement"],
      [14, "vanish", "Desaparecer", "Vanish"],
      [18, "feral-senses", "Sentidos Selvagens", "Feral Senses"],
      [20, "foe-slayer", "Matador de Inimigos", "Foe Slayer"],
    ]),
    subclass: {
      id: "hunter",
      name: n("Caçador", "Hunter"),
      features: rows([
        [3, "hunters-prey", "Presa do Caçador", "Hunter's Prey"],
        [7, "defensive-tactics", "Táticas Defensivas", "Defensive Tactics"],
        [11, "multiattack", "Ataque Múltiplo", "Multiattack"],
        [15, "superior-hunters-defense", "Defesa de Caçador Superior", "Superior Hunter's Defense"],
      ]),
    },
  },
  rogue: {
    improvementLevels: [4, 8, 10, 12, 16, 19],
    features: rows([
      [2, "cunning-action", "Ação Ardilosa", "Cunning Action"],
      [5, "uncanny-dodge", "Esquiva Sobrenatural", "Uncanny Dodge"],
      [6, "expertise-2", "Especialização", "Expertise"],
      [7, "evasion", "Evasão", "Evasion"],
      [11, "reliable-talent", "Talento Confiável", "Reliable Talent"],
      [14, "blindsense", "Sentido Cego", "Blindsense"],
      [15, "slippery-mind", "Mente Escorregadia", "Slippery Mind"],
      [18, "elusive", "Elusivo", "Elusive"],
      [20, "stroke-of-luck", "Golpe de Sorte", "Stroke of Luck"],
    ]),
    subclass: {
      id: "thief",
      name: n("Ladrão", "Thief"),
      features: rows([
        [3, "fast-hands", "Mãos Rápidas", "Fast Hands"],
        [3, "second-story-work", "Andarilho de Telhados", "Second-Story Work"],
        [9, "supreme-sneak", "Furtividade Suprema", "Supreme Sneak"],
        [13, "use-magic-device", "Usar Instrumento Mágico", "Use Magic Device"],
        [17, "thiefs-reflexes", "Reflexos de Ladrão", "Thief's Reflexes"],
      ]),
    },
  },
  sorcerer: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "font-of-magic", "Fonte de Magia", "Font of Magic"],
      [3, "metamagic", "Metamágica", "Metamagic"],
      [10, "metamagic-2", "Metamágica", "Metamagic"],
      [17, "metamagic-3", "Metamágica", "Metamagic"],
      [20, "sorcerous-restoration", "Restauração Mística", "Sorcerous Restoration"],
    ]),
    // As características de nível 1 da Linhagem Dracônica estão em features.ts.
    subclass: {
      id: "draconic-bloodline",
      name: n("Linhagem Dracônica", "Draconic Bloodline"),
      features: rows([
        [6, "elemental-affinity", "Afinidade Elemental", "Elemental Affinity"],
        [14, "dragon-wings", "Asas de Dragão", "Dragon Wings"],
        [18, "draconic-presence", "Presença Dracônica", "Draconic Presence"],
      ]),
    },
  },
  warlock: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [2, "eldritch-invocations", "Invocações Místicas", "Eldritch Invocations"],
      [3, "pact-boon", "Dádiva do Pacto", "Pact Boon"],
      [11, "mystic-arcanum-6", "Arcana Mística (6° nível)", "Mystic Arcanum (6th level)"],
      [13, "mystic-arcanum-7", "Arcana Mística (7° nível)", "Mystic Arcanum (7th level)"],
      [15, "mystic-arcanum-8", "Arcana Mística (8° nível)", "Mystic Arcanum (8th level)"],
      [17, "mystic-arcanum-9", "Arcana Mística (9° nível)", "Mystic Arcanum (9th level)"],
      [20, "eldritch-master", "Mestre Místico", "Eldritch Master"],
    ]),
    // A característica de nível 1 do Corruptor está em features.ts.
    subclass: {
      id: "fiend",
      name: n("O Corruptor", "The Fiend"),
      features: rows([
        [6, "dark-ones-own-luck", "Sorte do Próprio Obscuro", "Dark One's Own Luck"],
        [10, "fiendish-resilience", "Resistência Demoníaca", "Fiendish Resilience"],
        [14, "hurl-through-hell", "Lançar no Inferno", "Hurl Through Hell"],
      ]),
    },
  },
  wizard: {
    improvementLevels: ASI_STANDARD,
    features: rows([
      [18, "spell-mastery", "Dominar Magia", "Spell Mastery"],
      [20, "signature-spells", "Assinatura Mágica", "Signature Spells"],
    ]),
    subclass: {
      id: "evocation",
      name: n("Escola de Evocação", "School of Evocation"),
      features: rows([
        [2, "evocation-savant", "Evocação Instruída", "Evocation Savant"],
        [2, "sculpt-spells", "Esculpir Magias", "Sculpt Spells"],
        [6, "potent-cantrip", "Truque Potente", "Potent Cantrip"],
        [10, "empowered-evocation", "Evocação Potencializada", "Empowered Evocation"],
        [14, "overchannel", "Sobrecarga", "Overchannel"],
      ]),
    },
  },
};
