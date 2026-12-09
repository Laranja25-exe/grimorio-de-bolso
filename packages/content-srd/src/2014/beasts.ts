import type { Beast } from "@dnd/content-schema";

/**
 * Feras do SRD 5.1 para a Forma Selvagem (0.5.11). GERADO por
 * tools/gen-beasts.py — não editar à mão. Números e textos em inglês: SRD (CC-BY-4.0).
 */
export const BEASTS_2014: Beast[] = [
  {
    id: "vulture",
    name: {
      pt: "Abutre",
      en: "Vulture",
    },
    size: "medium",
    cr: 0,
    ac: 10,
    hp: 5,
    hitDice: "1d8",
    speed: {
      walk: 10,
      fly: 50,
    },
    abilities: {
      str: 7,
      dex: 10,
      con: 13,
      int: 2,
      wis: 12,
      cha: 4,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 2,
        damage: "1d4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 2 (1d4) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Visão e Olfato Aguçados",
          en: "Keen Sight and Smell",
        },
        text: "The vulture has advantage on Wisdom (Perception) checks that rely on sight or smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The vulture has advantage on an attack roll against a creature if at least one of the vulture's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "spider",
    name: {
      pt: "Aranha",
      en: "Spider",
    },
    size: "tiny",
    cr: 0,
    ac: 12,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 20,
      climb: 20,
    },
    abilities: {
      str: 2,
      dex: 14,
      con: 8,
      int: 1,
      wis: 10,
      cha: 2,
    },
    senses: {
      passivePerception: 12,
      darkvision: 30,
    },
    skills: [["stealth", 4]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 1 piercing damage, and the target must succeed on a DC 9 Constitution saving throw or take 2 (1d4) poison damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Escalada de Aranha",
          en: "Spider Climb",
        },
        text: "The spider can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.",
      },
      {
        name: {
          pt: "Sentido de Teia",
          en: "Web Sense",
        },
        text: "While in contact with a web, the spider knows the exact location of any other creature in contact with the same web.",
      },
      {
        name: {
          pt: "Andarilho de Teia",
          en: "Web Walker",
        },
        text: "The spider ignores movement restrictions caused by webbing.",
      },
    ],
  },
  {
    id: "weasel",
    name: {
      pt: "Arminho",
      en: "Weasel",
    },
    size: "tiny",
    cr: 0,
    ac: 13,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 30,
    },
    abilities: {
      str: 3,
      dex: 16,
      con: 8,
      int: 2,
      wis: 12,
      cha: 3,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 5],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one creature. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The weasel has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
    ],
  },
  {
    id: "baboon",
    name: {
      pt: "Babuíno",
      en: "Baboon",
    },
    size: "small",
    cr: 0,
    ac: 12,
    hp: 3,
    hitDice: "1d6",
    speed: {
      walk: 30,
      climb: 30,
    },
    abilities: {
      str: 8,
      dex: 14,
      con: 11,
      int: 4,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 11,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 1,
        damage: "1d4-1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 1 (1d4 - 1) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The baboon has advantage on an attack roll against a creature if at least one of the baboon's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "giant-fire-beetle",
    name: {
      pt: "Besouro de Fogo Gigante",
      en: "Giant Fire Beetle",
    },
    size: "small",
    cr: 0,
    ac: 13,
    hp: 4,
    hitDice: "1d6",
    speed: {
      walk: 30,
    },
    abilities: {
      str: 8,
      dex: 10,
      con: 12,
      int: 1,
      wis: 7,
      cha: 3,
    },
    senses: {
      passivePerception: 8,
      blindsight: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 1,
        damage: "1d6-1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 2 (1d6 - 1) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Iluminação",
          en: "Illumination",
        },
        text: "The beetle sheds bright light in a 10-foot radius and dim light for an additional 10 ft..",
      },
    ],
  },
  {
    id: "goat",
    name: {
      pt: "Bode",
      en: "Goat",
    },
    size: "medium",
    cr: 0,
    ac: 10,
    hp: 4,
    hitDice: "1d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 12,
      dex: 10,
      con: 11,
      int: 2,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "ram",
        name: {
          pt: "Aríete",
          en: "Ram",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d4+1",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 1) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the goat moves at least 20 ft. straight toward a target and then hits it with a ram attack on the same turn, the target takes an extra 2 (1d4) bludgeoning damage. If the target is a creature, it must succeed on a DC 10 Strength saving throw or be knocked prone.",
      },
      {
        name: {
          pt: "Passo Firme",
          en: "Sure-Footed",
        },
        text: "The goat has advantage on Strength and Dexterity saving throws made against effects that would knock it prone.",
      },
    ],
  },
  {
    id: "crab",
    name: {
      pt: "Caranguejo",
      en: "Crab",
    },
    size: "tiny",
    cr: 0,
    ac: 11,
    hp: 2,
    hitDice: "1d4",
    speed: {
      walk: 20,
      swim: 20,
    },
    abilities: {
      str: 2,
      dex: 11,
      con: 10,
      int: 1,
      wis: 8,
      cha: 2,
    },
    senses: {
      passivePerception: 9,
      blindsight: 30,
    },
    skills: [["stealth", 2]],
    saves: [],
    attacks: [
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 0,
        damage: "1",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Anfíbio",
          en: "Amphibious",
        },
        text: "The crab can breathe air and water.",
      },
    ],
  },
  {
    id: "sea-horse",
    name: {
      pt: "Cavalo Marinho",
      en: "Sea Horse",
    },
    size: "tiny",
    cr: 0,
    ac: 11,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 0,
      swim: 20,
    },
    abilities: {
      str: 1,
      dex: 12,
      con: 8,
      int: 1,
      wis: 10,
      cha: 2,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The sea horse can breathe only underwater.",
      },
    ],
  },
  {
    id: "jackal",
    name: {
      pt: "Chacal",
      en: "Jackal",
    },
    size: "small",
    cr: 0,
    ac: 12,
    hp: 3,
    hitDice: "1d6",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 8,
      dex: 15,
      con: 11,
      int: 3,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 1,
        damage: "1d4-1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 1 (1d4 - 1) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The jackal has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The jackal has advantage on an attack roll against a creature if at least one of the jackal's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "owl",
    name: {
      pt: "Coruja",
      en: "Owl",
    },
    size: "tiny",
    cr: 0,
    ac: 11,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 5,
      fly: 60,
    },
    abilities: {
      str: 3,
      dex: 13,
      con: 8,
      int: 2,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
      darkvision: 120,
    },
    skills: [
      ["perception", 3],
      ["stealth", 3],
    ],
    saves: [],
    attacks: [
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 3,
        damage: "1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 1 slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Sobrevoo",
          en: "Flyby",
        },
        text: "The owl doesn't provoke opportunity attacks when it flies out of an enemy's reach.",
      },
      {
        name: {
          pt: "Audição e Visão Aguçadas",
          en: "Keen Hearing and Sight",
        },
        text: "The owl has advantage on Wisdom (Perception) checks that rely on hearing or sight.",
      },
    ],
  },
  {
    id: "raven",
    name: {
      pt: "Corvo",
      en: "Raven",
    },
    size: "tiny",
    cr: 0,
    ac: 12,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 10,
      fly: 50,
    },
    abilities: {
      str: 2,
      dex: 14,
      con: 8,
      int: 2,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 4,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Imitação",
          en: "Mimicry",
        },
        text: "The raven can mimic simple sounds it has heard, such as a person whispering, a baby crying, or an animal chittering. A creature that hears the sounds can tell they are imitations with a successful DC 10 Wisdom (Insight) check.",
      },
    ],
  },
  {
    id: "scorpion",
    name: {
      pt: "Escorpião",
      en: "Scorpion",
    },
    size: "tiny",
    cr: 0,
    ac: 11,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 10,
    },
    abilities: {
      str: 2,
      dex: 11,
      con: 8,
      int: 1,
      wis: 8,
      cha: 2,
    },
    senses: {
      passivePerception: 9,
      blindsight: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "sting",
        name: {
          pt: "Ferrão",
          en: "Sting",
        },
        kind: "melee",
        toHit: 2,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one creature. Hit: 1 piercing damage, and the target must make a DC 9 Constitution saving throw, taking 4 (1d8) poison damage on a failed save, or half as much damage on a successful one.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "hawk",
    name: {
      pt: "Falcão",
      en: "Hawk",
    },
    size: "tiny",
    cr: 0,
    ac: 13,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 10,
      fly: 60,
    },
    abilities: {
      str: 5,
      dex: 16,
      con: 8,
      int: 2,
      wis: 14,
      cha: 6,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 5,
        damage: "1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 1 slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Visão Aguçada",
          en: "Keen Sight",
        },
        text: "The hawk has advantage on Wisdom (Perception) checks that rely on sight.",
      },
    ],
  },
  {
    id: "cat",
    name: {
      pt: "Gato",
      en: "Cat",
    },
    size: "tiny",
    cr: 0,
    ac: 12,
    hp: 2,
    hitDice: "1d4",
    speed: {
      walk: 40,
      climb: 30,
    },
    abilities: {
      str: 3,
      dex: 15,
      con: 10,
      int: 3,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "claws",
        name: {
          pt: "Garras",
          en: "Claws",
        },
        kind: "melee",
        toHit: 0,
        damage: "1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The cat has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "hyena",
    name: {
      pt: "Hiena",
      en: "Hyena",
    },
    size: "medium",
    cr: 0,
    ac: 11,
    hp: 5,
    hitDice: "1d8",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 11,
      dex: 13,
      con: 12,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 2,
        damage: "1d6",
        damageType: "piercing",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 3 (1d6) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The hyena has advantage on an attack roll against a creature if at least one of the hyena's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "lizard",
    name: {
      pt: "Lagarto",
      en: "Lizard",
    },
    size: "tiny",
    cr: 0,
    ac: 10,
    hp: 2,
    hitDice: "1d4",
    speed: {
      walk: 20,
      climb: 20,
    },
    abilities: {
      str: 2,
      dex: 11,
      con: 10,
      int: 1,
      wis: 8,
      cha: 3,
    },
    senses: {
      passivePerception: 9,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 0,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "bat",
    name: {
      pt: "Morcego",
      en: "Bat",
    },
    size: "tiny",
    cr: 0,
    ac: 12,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 5,
      fly: 30,
    },
    abilities: {
      str: 2,
      dex: 15,
      con: 8,
      int: 2,
      wis: 12,
      cha: 4,
    },
    senses: {
      passivePerception: 11,
      blindsight: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 0,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +0 to hit, reach 5 ft., one creature. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Ecolocalização",
          en: "Echolocation",
        },
        text: "The bat can't use its blindsight while deafened.",
      },
      {
        name: {
          pt: "Audição Aguçada",
          en: "Keen Hearing",
        },
        text: "The bat has advantage on Wisdom (Perception) checks that rely on hearing.",
      },
    ],
  },
  {
    id: "quipper",
    name: {
      pt: "Piranha",
      en: "Quipper",
    },
    size: "tiny",
    cr: 0,
    ac: 13,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 0,
      swim: 40,
    },
    abilities: {
      str: 2,
      dex: 16,
      con: 9,
      int: 1,
      wis: 7,
      cha: 2,
    },
    senses: {
      passivePerception: 8,
      darkvision: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Frenesi Sangrento",
          en: "Blood Frenzy",
        },
        text: "The quipper has advantage on melee attack rolls against any creature that doesn't have all its hit points.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The quipper can breathe only underwater.",
      },
    ],
  },
  {
    id: "octopus",
    name: {
      pt: "Polvo",
      en: "Octopus",
    },
    size: "small",
    cr: 0,
    ac: 12,
    hp: 3,
    hitDice: "1d6",
    speed: {
      walk: 5,
      swim: 30,
    },
    abilities: {
      str: 4,
      dex: 15,
      con: 11,
      int: 3,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 12,
      darkvision: 30,
    },
    skills: [
      ["perception", 2],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "tentacles",
        name: {
          pt: "Tentáculos",
          en: "Tentacles",
        },
        kind: "melee",
        toHit: 4,
        damage: "1",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 1 bludgeoning damage, and the target is grappled (escape DC 10). Until this grapple ends, the octopus can't use its tentacles on another target.",
      },
      {
        id: "ink-cloud",
        name: {
          pt: "Nuvem de Tinta",
          en: "Ink Cloud",
        },
        kind: "melee",
        toHit: 0,
        damage: null,
        damageType: null,
        text: "A 5-foot-radius cloud of ink extends all around the octopus if it is underwater. The area is heavily obscured for 1 minute, although a significant current can disperse the ink. After releasing the ink, the octopus can use the Dash action as a bonus action.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "While out of water, the octopus can hold its breath for 30 minutes.",
      },
      {
        name: {
          pt: "Camuflagem Subaquática",
          en: "Underwater Camouflage",
        },
        text: "The octopus has advantage on Dexterity (Stealth) checks made while underwater.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The octopus can breathe only underwater.",
      },
    ],
  },
  {
    id: "rat",
    name: {
      pt: "Rato",
      en: "Rat",
    },
    size: "tiny",
    cr: 0,
    ac: 10,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 20,
    },
    abilities: {
      str: 2,
      dex: 11,
      con: 9,
      int: 2,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 10,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 0,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The rat has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "frog",
    name: {
      pt: "Sapo",
      en: "Frog",
    },
    size: "tiny",
    cr: 0,
    ac: 11,
    hp: 1,
    hitDice: "1d4",
    speed: {
      walk: 20,
      swim: 20,
    },
    abilities: {
      str: 1,
      dex: 13,
      con: 8,
      int: 1,
      wis: 8,
      cha: 3,
    },
    senses: {
      passivePerception: 11,
      darkvision: 30,
    },
    skills: [
      ["perception", 1],
      ["stealth", 3],
    ],
    saves: [],
    attacks: [],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Anfíbio",
          en: "Amphibious",
        },
        text: "The frog can breathe air and water",
      },
      {
        name: {
          pt: "Salto Parado",
          en: "Standing Leap",
        },
        text: "The frog's long jump is up to 10 ft. and its high jump is up to 5 ft., with or without a running start.",
      },
    ],
  },
  {
    id: "badger",
    name: {
      pt: "Texugo",
      en: "Badger",
    },
    size: "tiny",
    cr: 0,
    ac: 10,
    hp: 3,
    hitDice: "1d4",
    speed: {
      walk: 20,
      burrow: 5,
    },
    abilities: {
      str: 4,
      dex: 11,
      con: 12,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 11,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 2,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 1 piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The badger has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "deer",
    name: {
      pt: "Veado",
      en: "Deer",
    },
    size: "medium",
    cr: 0,
    ac: 13,
    hp: 4,
    hitDice: "1d8",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 11,
      dex: 16,
      con: 11,
      int: 2,
      wis: 14,
      cha: 5,
    },
    senses: {
      passivePerception: 12,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 2,
        damage: "1d4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 2 (1d4) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "eagle",
    name: {
      pt: "Águia",
      en: "Eagle",
    },
    size: "small",
    cr: 0,
    ac: 12,
    hp: 3,
    hitDice: "1d6",
    speed: {
      walk: 10,
      fly: 60,
    },
    abilities: {
      str: 6,
      dex: 15,
      con: 10,
      int: 2,
      wis: 14,
      cha: 7,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "slashing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Visão Aguçada",
          en: "Keen Sight",
        },
        text: "The eagle has advantage on Wisdom (Perception) checks that rely on sight.",
      },
    ],
  },
  {
    id: "giant-weasel",
    name: {
      pt: "Arminho Gigante",
      en: "Giant Weasel",
    },
    size: "medium",
    cr: 0.125,
    ac: 13,
    hp: 9,
    hitDice: "2d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 11,
      dex: 16,
      con: 10,
      int: 4,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 13,
      darkvision: 60,
    },
    skills: [
      ["perception", 3],
      ["stealth", 5],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d4+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 5 (1d4 + 3) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The weasel has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
    ],
  },
  {
    id: "camel",
    name: {
      pt: "Camelo",
      en: "Camel",
    },
    size: "large",
    cr: 0.125,
    ac: 9,
    hp: 15,
    hitDice: "2d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 16,
      dex: 8,
      con: 14,
      int: 2,
      wis: 8,
      cha: 5,
    },
    senses: {
      passivePerception: 9,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 2 (1d4) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-crab",
    name: {
      pt: "Caranguejo Gigante",
      en: "Giant Crab",
    },
    size: "medium",
    cr: 0.125,
    ac: 15,
    hp: 13,
    hitDice: "3d8",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 13,
      dex: 15,
      con: 11,
      int: 1,
      wis: 9,
      cha: 3,
    },
    senses: {
      passivePerception: 9,
      blindsight: 30,
    },
    skills: [["stealth", 4]],
    saves: [],
    attacks: [
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) bludgeoning damage, and the target is grappled (escape DC 11). The crab has two claws, each of which can grapple only one target.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Anfíbio",
          en: "Amphibious",
        },
        text: "The crab can breathe air and water.",
      },
    ],
  },
  {
    id: "flying-snake",
    name: {
      pt: "Cobra Voadora",
      en: "Flying Snake",
    },
    size: "tiny",
    cr: 0.125,
    ac: 14,
    hp: 5,
    hitDice: "2d4",
    speed: {
      walk: 30,
      swim: 30,
      fly: 60,
    },
    abilities: {
      str: 4,
      dex: 18,
      con: 11,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 11,
      blindsight: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 1 piercing damage plus 7 (3d4) poison damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Sobrevoo",
          en: "Flyby",
        },
        text: "The snake doesn't provoke opportunity attacks when it flies out of an enemy's reach.",
      },
    ],
  },
  {
    id: "blood-hawk",
    name: {
      pt: "Falcão de Sangue",
      en: "Blood Hawk",
    },
    size: "small",
    cr: 0.125,
    ac: 12,
    hp: 7,
    hitDice: "2d6",
    speed: {
      walk: 10,
      fly: 60,
    },
    abilities: {
      str: 6,
      dex: 14,
      con: 10,
      int: 3,
      wis: 14,
      cha: 5,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Visão Aguçada",
          en: "Keen Sight",
        },
        text: "The hawk has advantage on Wisdom (Perception) checks that rely on sight.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The hawk has advantage on an attack roll against a creature if at least one of the hawk's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "mastiff",
    name: {
      pt: "Mastim",
      en: "Mastiff",
    },
    size: "medium",
    cr: 0.125,
    ac: 12,
    hp: 5,
    hitDice: "1d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 13,
      dex: 14,
      con: 12,
      int: 3,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) piercing damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The mastiff has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
    ],
  },
  {
    id: "mule",
    name: {
      pt: "Mula",
      en: "Mule",
    },
    size: "medium",
    cr: 0.125,
    ac: 10,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 14,
      dex: 10,
      con: 13,
      int: 2,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 2,
        damage: "1d4+2",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Besta de Carga",
          en: "Beast of Burden",
        },
        text: "The mule is considered to be a Large animal for the purpose of determining its carrying capacity.",
      },
      {
        name: {
          pt: "Passo Firme",
          en: "Sure-Footed",
        },
        text: "The mule has advantage on Strength and Dexterity saving throws made against effects that would knock it prone.",
      },
    ],
  },
  {
    id: "pony",
    name: {
      pt: "Pônei",
      en: "Pony",
    },
    size: "medium",
    cr: 0.125,
    ac: 10,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 15,
      dex: 10,
      con: 13,
      int: 2,
      wis: 11,
      cha: 7,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 4,
        damage: "2d4+2",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 7 (2d4 + 2) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-rat",
    name: {
      pt: "Rato Gigante",
      en: "Giant Rat",
    },
    size: "small",
    cr: 0.125,
    ac: 12,
    hp: 7,
    hitDice: "2d6",
    speed: {
      walk: 30,
    },
    abilities: {
      str: 7,
      dex: 15,
      con: 11,
      int: 2,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 10,
      darkvision: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The rat has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The rat has advantage on an attack roll against a creature if at least one of the rat's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "giant-rat-diseased",
    name: {
      pt: "Rato Gigante (Doente)",
      en: "Giant Rat (Diseased)",
    },
    size: "small",
    cr: 0.125,
    ac: 12,
    hp: 7,
    hitDice: "2d6",
    speed: {
      walk: 30,
    },
    abilities: {
      str: 7,
      dex: 15,
      con: 11,
      int: 2,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 10,
      darkvision: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 3 (1d4 + 2) piercing damage. If the target is a creature, it must succeed on a DC 10 Constitution saving throw or contract a disease. Until the disease is cured, the target can't regain hit points except by magical means, and the target's hit point maximum decreases by 3 (1d6) every 24 hours. If the target's hit point maximum drops to 0 as a result of this disease, the target dies.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The rat has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The rat has advantage on an attack roll against a creature if at least one of the rat's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "poisonous-snake",
    name: {
      pt: "Serpente Venenosa",
      en: "Poisonous Snake",
    },
    size: "tiny",
    cr: 0.125,
    ac: 13,
    hp: 2,
    hitDice: "1d4",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 2,
      dex: 16,
      con: 11,
      int: 1,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 10,
      blindsight: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 1 piercing damage, and the target must make a DC 10 Constitution saving throw, taking 5 (2d4) poison damage on a failed save, or half as much damage on a successful one.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "stirge",
    name: {
      pt: "Stirge",
      en: "Stirge",
    },
    size: "tiny",
    cr: 0.125,
    ac: 14,
    hp: 2,
    hitDice: "1d4",
    speed: {
      walk: 10,
      fly: 40,
    },
    abilities: {
      str: 4,
      dex: 16,
      con: 11,
      int: 2,
      wis: 8,
      cha: 6,
    },
    senses: {
      passivePerception: 9,
      darkvision: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "blood-drain",
        name: {
          pt: "Drenar Sangue",
          en: "Blood Drain",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d4+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one creature. Hit: 5 (1d4 + 3) piercing damage, and the stirge attaches to the target. While attached, the stirge doesn't attack. Instead, at the start of each of the stirge's turns, the target loses 5 (1d4 + 3) hit points due to blood loss.\nThe stirge can detach itself by spending 5 feet of its movement. It does so after it drains 10 hit points of blood from the target or the target dies. A creature, including the target, can use its action to detach the stirge.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "elk",
    name: {
      pt: "Alce",
      en: "Elk",
    },
    size: "large",
    cr: 0.25,
    ac: 10,
    hp: 13,
    hitDice: "2d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 16,
      dex: 10,
      con: 12,
      int: 2,
      wis: 10,
      cha: 6,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "ram",
        name: {
          pt: "Aríete",
          en: "Ram",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d6+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) bludgeoning damage.",
      },
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d4+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one prone creature. Hit: 8 (2d4 + 3) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the elk moves at least 20 ft. straight toward a target and then hits it with a ram attack on the same turn, the target takes an extra 7 (2d6) damage. If the target is a creature, it must succeed on a DC 13 Strength saving throw or be knocked prone.",
      },
    ],
  },
  {
    id: "giant-wolf-spider",
    name: {
      pt: "Aranha-Lobo Gigante",
      en: "Giant Wolf Spider",
    },
    size: "medium",
    cr: 0.25,
    ac: 13,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 40,
      climb: 40,
    },
    abilities: {
      str: 12,
      dex: 16,
      con: 13,
      int: 3,
      wis: 12,
      cha: 4,
    },
    senses: {
      passivePerception: 13,
      darkvision: 60,
      blindsight: 10,
    },
    skills: [
      ["perception", 3],
      ["stealth", 7],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one creature. Hit: 4 (1d6 + 1) piercing damage, and the target must make a DC 11 Constitution saving throw, taking 7 (2d6) poison damage on a failed save, or half as much damage on a successful one. If the poison damage reduces the target to 0 hit points, the target is stable but poisoned for 1 hour, even after regaining hit points, and is paralyzed while poisoned in this way.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Escalada de Aranha",
          en: "Spider Climb",
        },
        text: "The spider can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.",
      },
      {
        name: {
          pt: "Sentido de Teia",
          en: "Web Sense",
        },
        text: "While in contact with a web, the spider knows the exact location of any other creature in contact with the same web.",
      },
      {
        name: {
          pt: "Andarilho de Teia",
          en: "Web Walker",
        },
        text: "The spider ignores movement restrictions caused by webbing.",
      },
    ],
  },
  {
    id: "axe-beak",
    name: {
      pt: "Bico de Machado",
      en: "Axe Beak",
    },
    size: "large",
    cr: 0.25,
    ac: 11,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 14,
      dex: 12,
      con: 12,
      int: 2,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d8+2",
        damageType: "slashing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "draft-horse",
    name: {
      pt: "Cavalo de Carga",
      en: "Draft Horse",
    },
    size: "large",
    cr: 0.25,
    ac: 10,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 18,
      dex: 10,
      con: 12,
      int: 2,
      wis: 11,
      cha: 7,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d4+4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 9 (2d4 + 4) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "riding-horse",
    name: {
      pt: "Cavalo de Montaria",
      en: "Riding Horse",
    },
    size: "large",
    cr: 0.25,
    ac: 10,
    hp: 13,
    hitDice: "2d10",
    speed: {
      walk: 60,
    },
    abilities: {
      str: 16,
      dex: 10,
      con: 12,
      int: 2,
      wis: 11,
      cha: 7,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d4+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 8 (2d4 + 3) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-centipede",
    name: {
      pt: "Centopeia Gigante",
      en: "Giant Centipede",
    },
    size: "small",
    cr: 0.25,
    ac: 13,
    hp: 4,
    hitDice: "1d6",
    speed: {
      walk: 30,
      climb: 30,
    },
    abilities: {
      str: 5,
      dex: 14,
      con: 12,
      int: 1,
      wis: 7,
      cha: 3,
    },
    senses: {
      passivePerception: 8,
      blindsight: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 4 (1d4 + 2) piercing damage, and the target must succeed on a DC 11 Constitution saving throw or take 10 (3d6) poison damage. If the poison damage reduces the target to 0 hit points, the target is stable but poisoned for 1 hour, even after regaining hit points, and is paralyzed while poisoned in this way.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "constrictor-snake",
    name: {
      pt: "Cobra Constritora",
      en: "Constrictor Snake",
    },
    size: "large",
    cr: 0.25,
    ac: 12,
    hp: 13,
    hitDice: "2d10",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 15,
      dex: 14,
      con: 12,
      int: 1,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 10,
      blindsight: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d6+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 5 (1d6 + 2) piercing damage.",
      },
      {
        id: "constrict",
        name: {
          pt: "Constrição",
          en: "Constrict",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d8+2",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 6 (1d8 + 2) bludgeoning damage, and the target is grappled (escape DC 14). Until this grapple ends, the creature is restrained, and the snake can't constrict another target.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-owl",
    name: {
      pt: "Coruja Gigante",
      en: "Giant Owl",
    },
    size: "large",
    cr: 0.25,
    ac: 12,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 5,
      fly: 60,
    },
    abilities: {
      str: 13,
      dex: 15,
      con: 12,
      int: 8,
      wis: 13,
      cha: 10,
    },
    senses: {
      passivePerception: 15,
      darkvision: 120,
    },
    skills: [
      ["perception", 5],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 3,
        damage: "2d6+1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 8 (2d6 + 1) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Sobrevoo",
          en: "Flyby",
        },
        text: "The owl doesn't provoke opportunity attacks when it flies out of an enemy's reach.",
      },
      {
        name: {
          pt: "Audição e Visão Aguçadas",
          en: "Keen Hearing and Sight",
        },
        text: "The owl has advantage on Wisdom (Perception) checks that rely on hearing or sight.",
      },
    ],
  },
  {
    id: "boar",
    name: {
      pt: "Javali",
      en: "Boar",
    },
    size: "medium",
    cr: 0.25,
    ac: 11,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 13,
      dex: 11,
      con: 12,
      int: 2,
      wis: 9,
      cha: 5,
    },
    senses: {
      passivePerception: 9,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "tusk",
        name: {
          pt: "Presa",
          en: "Tusk",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the boar moves at least 20 ft. straight toward a target and then hits it with a tusk attack on the same turn, the target takes an extra 3 (1d6) slashing damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone.",
      },
      {
        name: {
          pt: "Implacável",
          en: "Relentless",
        },
        text: "If the boar takes 7 damage or less that would reduce it to 0 hit points, it is reduced to 1 hit point instead.",
      },
    ],
  },
  {
    id: "giant-lizard",
    name: {
      pt: "Lagarto Gigante",
      en: "Giant Lizard",
    },
    size: "large",
    cr: 0.25,
    ac: 12,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 30,
      climb: 30,
    },
    abilities: {
      str: 15,
      dex: 12,
      con: 13,
      int: 2,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d8+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "wolf",
    name: {
      pt: "Lobo",
      en: "Wolf",
    },
    size: "medium",
    cr: 0.25,
    ac: 13,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 12,
      dex: 15,
      con: 12,
      int: 3,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "2d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 7 (2d4 + 2) piercing damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "giant-bat",
    name: {
      pt: "Morcego Gigante",
      en: "Giant Bat",
    },
    size: "large",
    cr: 0.25,
    ac: 13,
    hp: 22,
    hitDice: "4d10",
    speed: {
      walk: 10,
      fly: 60,
    },
    abilities: {
      str: 15,
      dex: 16,
      con: 11,
      int: 2,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 11,
      blindsight: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d6+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 5 (1d6 + 2) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Ecolocalização",
          en: "Echolocation",
        },
        text: "The bat can't use its blindsight while deafened.",
      },
      {
        name: {
          pt: "Audição Aguçada",
          en: "Keen Hearing",
        },
        text: "The bat has advantage on Wisdom (Perception) checks that rely on hearing.",
      },
    ],
  },
  {
    id: "panther",
    name: {
      pt: "Pantera",
      en: "Panther",
    },
    size: "medium",
    cr: 0.25,
    ac: 12,
    hp: 13,
    hitDice: "3d8",
    speed: {
      walk: 50,
      climb: 40,
    },
    abilities: {
      str: 14,
      dex: 15,
      con: 10,
      int: 3,
      wis: 14,
      cha: 7,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [
      ["perception", 4],
      ["stealth", 6],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d6+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage.",
      },
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d4+2",
        damageType: "slashing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The panther has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Bote",
          en: "Pounce",
        },
        text: "If the panther moves at least 20 ft. straight toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 12 Strength saving throw or be knocked prone. If the target is prone, the panther can make one bite attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "giant-frog",
    name: {
      pt: "Rã Gigante",
      en: "Giant Frog",
    },
    size: "medium",
    cr: 0.25,
    ac: 11,
    hp: 18,
    hitDice: "4d8",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 12,
      dex: 13,
      con: 11,
      int: 2,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 12,
      darkvision: 30,
    },
    skills: [
      ["perception", 2],
      ["stealth", 3],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) piercing damage, and the target is grappled (escape DC 11). Until this grapple ends, the target is restrained, and the frog can't bite another target.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Anfíbio",
          en: "Amphibious",
        },
        text: "The frog can breathe air and water",
      },
      {
        name: {
          pt: "Salto Parado",
          en: "Standing Leap",
        },
        text: "The frog's long jump is up to 20 ft. and its high jump is up to 10 ft., with or without a running start.",
      },
    ],
  },
  {
    id: "giant-poisonous-snake",
    name: {
      pt: "Serpente Venenosa Gigante",
      en: "Giant Poisonous Snake",
    },
    size: "medium",
    cr: 0.25,
    ac: 14,
    hp: 11,
    hitDice: "2d8",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 10,
      dex: 18,
      con: 13,
      int: 2,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 12,
      blindsight: 10,
    },
    skills: [["perception", 2]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "1d4+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 10 ft., one target. Hit: 6 (1d4 + 4) piercing damage, and the target must make a DC 11 Constitution saving throw, taking 10 (3d6) poison damage on a failed save, or half as much damage on a successful one.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-badger",
    name: {
      pt: "Texugo Gigante",
      en: "Giant Badger",
    },
    size: "medium",
    cr: 0.25,
    ac: 10,
    hp: 13,
    hitDice: "2d8",
    speed: {
      walk: 30,
      burrow: 10,
    },
    abilities: {
      str: 13,
      dex: 10,
      con: 15,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 11,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "piercing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) piercing damage.",
      },
      {
        id: "claws",
        name: {
          pt: "Garras",
          en: "Claws",
        },
        kind: "melee",
        toHit: 3,
        damage: "2d4+1",
        damageType: "slashing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 6 (2d4 + 1) slashing damage.",
      },
    ],
    multiattack: "The badger makes two attacks: one with its bite and one with its claws.",
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The badger has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "giant-goat",
    name: {
      pt: "Bode Gigante",
      en: "Giant Goat",
    },
    size: "large",
    cr: 0.5,
    ac: 11,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 17,
      dex: 11,
      con: 12,
      int: 3,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 11,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "ram",
        name: {
          pt: "Aríete",
          en: "Ram",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d4+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 8 (2d4 + 3) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the goat moves at least 20 ft. straight toward a target and then hits it with a ram attack on the same turn, the target takes an extra 5 (2d4) bludgeoning damage. If the target is a creature, it must succeed on a DC 13 Strength saving throw or be knocked prone.",
      },
      {
        name: {
          pt: "Passo Firme",
          en: "Sure-Footed",
        },
        text: "The goat has advantage on Strength and Dexterity saving throws made against effects that would knock it prone.",
      },
    ],
  },
  {
    id: "giant-sea-horse",
    name: {
      pt: "Cavalo Marinho Gigante",
      en: "Giant Sea Horse",
    },
    size: "large",
    cr: 0.5,
    ac: 13,
    hp: 16,
    hitDice: "3d10",
    speed: {
      walk: 0,
      swim: 40,
    },
    abilities: {
      str: 12,
      dex: 15,
      con: 11,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 11,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "ram",
        name: {
          pt: "Aríete",
          en: "Ram",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+1",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 4 (1d6 + 1) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the sea horse moves at least 20 ft. straight toward a target and then hits it with a ram attack on the same turn, the target takes an extra 7 (2d6) bludgeoning damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The sea horse can breathe only underwater.",
      },
    ],
  },
  {
    id: "warhorse",
    name: {
      pt: "Cavalo de Guerra",
      en: "Warhorse",
    },
    size: "large",
    cr: 0.5,
    ac: 11,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 60,
    },
    abilities: {
      str: 18,
      dex: 12,
      con: 13,
      int: 2,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 11,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d6+4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 11 (2d6 + 4) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida Atropeladora",
          en: "Trampling Charge",
        },
        text: "If the horse moves at least 20 ft. straight toward a creature and then hits it with a hooves attack on the same turn, that target must succeed on a DC 14 Strength saving throw or be knocked prone. If the target is prone, the horse can make another attack with its hooves against it as a bonus action.",
      },
    ],
  },
  {
    id: "crocodile",
    name: {
      pt: "Crocodilo",
      en: "Crocodile",
    },
    size: "large",
    cr: 0.5,
    ac: 12,
    hp: 19,
    hitDice: "3d10",
    speed: {
      walk: 20,
      swim: 20,
    },
    abilities: {
      str: 15,
      dex: 10,
      con: 13,
      int: 2,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [["stealth", 2]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d10+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 7 (1d10 + 2) piercing damage, and the target is grappled (escape DC 12). Until this grapple ends, the target is restrained, and the crocodile can't bite another target",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "The crocodile can hold its breath for 15 minutes.",
      },
    ],
  },
  {
    id: "ape",
    name: {
      pt: "Gorila",
      en: "Ape",
    },
    size: "medium",
    cr: 0.5,
    ac: 12,
    hp: 19,
    hitDice: "3d8",
    speed: {
      walk: 30,
      climb: 30,
    },
    abilities: {
      str: 16,
      dex: 14,
      con: 14,
      int: 6,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["athletics", 5],
      ["perception", 3],
    ],
    saves: [],
    attacks: [
      {
        id: "fist",
        name: {
          pt: "Punho",
          en: "Fist",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d6+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) bludgeoning damage.",
      },
      {
        id: "rock",
        name: {
          pt: "Pedra",
          en: "Rock",
        },
        kind: "ranged",
        toHit: 5,
        damage: "1d6+3",
        damageType: "bludgeoning",
        text: "Ranged Weapon Attack: +5 to hit, range 25/50 ft., one target. Hit: 6 (1d6 + 3) bludgeoning damage.",
      },
    ],
    multiattack: "The ape makes two fist attacks.",
    traits: [],
  },
  {
    id: "reef-shark",
    name: {
      pt: "Tubarão dos Arrecifes",
      en: "Reef Shark",
    },
    size: "medium",
    cr: 0.5,
    ac: 12,
    hp: 22,
    hitDice: "4d8",
    speed: {
      walk: 0,
      swim: 40,
    },
    abilities: {
      str: 14,
      dex: 13,
      con: 13,
      int: 1,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 12,
      blindsight: 30,
    },
    skills: [["perception", 2]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d8+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The shark has advantage on an attack roll against a creature if at least one of the shark's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The shark can breathe only underwater.",
      },
    ],
  },
  {
    id: "black-bear",
    name: {
      pt: "Urso Negro",
      en: "Black Bear",
    },
    size: "medium",
    cr: 0.5,
    ac: 11,
    hp: 19,
    hitDice: "3d8",
    speed: {
      walk: 40,
      climb: 30,
    },
    abilities: {
      str: 15,
      dex: 10,
      con: 14,
      int: 2,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 3,
        damage: "1d6+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage.",
      },
      {
        id: "claws",
        name: {
          pt: "Garras",
          en: "Claws",
        },
        kind: "melee",
        toHit: 3,
        damage: "2d4+2",
        damageType: "slashing",
        text: "Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 7 (2d4 + 2) slashing damage.",
      },
    ],
    multiattack: "The bear makes two attacks: one with its bite and one with its claws.",
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The bear has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "giant-wasp",
    name: {
      pt: "Vespa Gigante",
      en: "Giant Wasp",
    },
    size: "medium",
    cr: 0.5,
    ac: 12,
    hp: 13,
    hitDice: "3d8",
    speed: {
      walk: 10,
      swim: 50,
      fly: 50,
    },
    abilities: {
      str: 10,
      dex: 14,
      con: 10,
      int: 1,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "sting",
        name: {
          pt: "Ferrão",
          en: "Sting",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d6+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 5 (1d6 + 2) piercing damage, and the target must make a DC 11 Constitution saving throw, taking 10 (3d6) poison damage on a failed save, or half as much damage on a successful one. If the poison damage reduces the target to 0 hit points, the target is stable but poisoned for 1 hour, even after regaining hit points, and is paralyzed while poisoned in this way.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-vulture",
    name: {
      pt: "Abutre Gigante",
      en: "Giant Vulture",
    },
    size: "large",
    cr: 1,
    ac: 10,
    hp: 22,
    hitDice: "3d10",
    speed: {
      walk: 10,
      fly: 60,
    },
    abilities: {
      str: 15,
      dex: 10,
      con: 15,
      int: 6,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 4,
        damage: "2d4+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 7 (2d4 + 2) piercing damage.",
      },
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 4,
        damage: "2d6+2",
        damageType: "slashing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 9 (2d6 + 2) slashing damage.",
      },
    ],
    multiattack: "The vulture makes two attacks: one with its beak and one with its talons.",
    traits: [
      {
        name: {
          pt: "Visão e Olfato Aguçados",
          en: "Keen Sight and Smell",
        },
        text: "The vulture has advantage on Wisdom (Perception) checks that rely on sight or smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The vulture has advantage on an attack roll against a creature if at least one of the vulture's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "giant-spider",
    name: {
      pt: "Aranha Gigante",
      en: "Giant Spider",
    },
    size: "large",
    cr: 1,
    ac: 14,
    hp: 26,
    hitDice: "4d10",
    speed: {
      walk: 30,
      climb: 30,
    },
    abilities: {
      str: 14,
      dex: 16,
      con: 12,
      int: 2,
      wis: 11,
      cha: 4,
    },
    senses: {
      passivePerception: 10,
      darkvision: 60,
      blindsight: 10,
    },
    skills: [["stealth", 7]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d8+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one creature. Hit: 7 (1d8 + 3) piercing damage, and the target must make a DC 11 Constitution saving throw, taking 9 (2d8) poison damage on a failed save, or half as much damage on a successful one. If the poison damage reduces the target to 0 hit points, the target is stable but poisoned for 1 hour, even after regaining hit points, and is paralyzed while poisoned in this way.",
      },
      {
        id: "web",
        name: {
          pt: "Teia",
          en: "Web",
        },
        kind: "ranged",
        toHit: 5,
        damage: null,
        damageType: null,
        text: "Ranged Weapon Attack: +5 to hit, range 30/60 ft., one creature. Hit: The target is restrained by webbing. As an action, the restrained target can make a DC 12 Strength check, bursting the webbing on a success. The webbing can also be attacked and destroyed (AC 10; hp 5; vulnerability to fire damage; immunity to bludgeoning, poison, and psychic damage).",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Escalada de Aranha",
          en: "Spider Climb",
        },
        text: "The spider can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.",
      },
      {
        name: {
          pt: "Sentido de Teia",
          en: "Web Sense",
        },
        text: "While in contact with a web, the spider knows the exact location of any other creature in contact with the same web.",
      },
      {
        name: {
          pt: "Andarilho de Teia",
          en: "Web Walker",
        },
        text: "The spider ignores movement restrictions caused by webbing.",
      },
    ],
  },
  {
    id: "giant-hyena",
    name: {
      pt: "Hiena Gigante",
      en: "Giant Hyena",
    },
    size: "large",
    cr: 1,
    ac: 12,
    hp: 45,
    hitDice: "6d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 16,
      dex: 14,
      con: 14,
      int: 2,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 10 (2d6 + 3) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Fúria Destruidora",
          en: "Rampage",
        },
        text: "When the hyena reduces a creature to 0 hit points with a melee attack on its turn, the hyena can take a bonus action to move up to half its speed and make a bite attack.",
      },
    ],
  },
  {
    id: "lion",
    name: {
      pt: "Leão",
      en: "Lion",
    },
    size: "large",
    cr: 1,
    ac: 12,
    hp: 26,
    hitDice: "4d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 17,
      dex: 15,
      con: 13,
      int: 3,
      wis: 12,
      cha: 8,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 6],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d8+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) piercing damage.",
      },
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d6+3",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The lion has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The lion has advantage on an attack roll against a creature if at least one of the lion's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
      {
        name: {
          pt: "Bote",
          en: "Pounce",
        },
        text: "If the lion moves at least 20 ft. straight toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone. If the target is prone, the lion can make one bite attack against it as a bonus action.",
      },
      {
        name: {
          pt: "Salto com Corrida",
          en: "Running Leap",
        },
        text: "With a 10-foot running start, the lion can long jump up to 25 ft..",
      },
    ],
  },
  {
    id: "dire-wolf",
    name: {
      pt: "Lobo Atroz",
      en: "Dire Wolf",
    },
    size: "large",
    cr: 1,
    ac: 14,
    hp: 37,
    hitDice: "5d10",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 17,
      dex: 15,
      con: 15,
      int: 3,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 10 (2d6 + 3) piercing damage. If the target is a creature, it must succeed on a DC 13 Strength saving throw or be knocked prone.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Audição e Olfato Aguçados",
          en: "Keen Hearing and Smell",
        },
        text: "The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.",
      },
      {
        name: {
          pt: "Táticas de Matilha",
          en: "Pack Tactics",
        },
        text: "The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 ft. of the creature and the ally isn't incapacitated.",
      },
    ],
  },
  {
    id: "giant-octopus",
    name: {
      pt: "Polvo Gigante",
      en: "Giant Octopus",
    },
    size: "large",
    cr: 1,
    ac: 11,
    hp: 52,
    hitDice: "8d10",
    speed: {
      walk: 10,
      swim: 60,
    },
    abilities: {
      str: 17,
      dex: 13,
      con: 13,
      int: 4,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 14,
      darkvision: 60,
    },
    skills: [
      ["perception", 4],
      ["stealth", 5],
    ],
    saves: [],
    attacks: [
      {
        id: "tentacles",
        name: {
          pt: "Tentáculos",
          en: "Tentacles",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+3",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +5 to hit, reach 15 ft., one target. Hit: 10 (2d6 + 3) bludgeoning damage. If the target is a creature, it is grappled (escape DC 16). Until this grapple ends, the target is restrained, and the octopus can't use its tentacles on another target.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "While out of water, the octopus can hold its breath for 1 hour.",
      },
      {
        name: {
          pt: "Camuflagem Subaquática",
          en: "Underwater Camouflage",
        },
        text: "The octopus has advantage on Dexterity (Stealth) checks made while underwater.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The octopus can breathe only underwater.",
      },
    ],
  },
  {
    id: "giant-toad",
    name: {
      pt: "Sapo Gigante",
      en: "Giant Toad",
    },
    size: "large",
    cr: 1,
    ac: 11,
    hp: 39,
    hitDice: "6d10",
    speed: {
      walk: 20,
      swim: 40,
    },
    abilities: {
      str: 15,
      dex: 13,
      con: 13,
      int: 2,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 10,
      darkvision: 30,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d10+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 7 (1d10 + 2) piercing damage plus 5 (1d10) poison damage, and the target is grappled (escape DC 13). Until this grapple ends, the target is restrained, and the toad can't bite another target.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Anfíbio",
          en: "Amphibious",
        },
        text: "The toad can breathe air and water",
      },
      {
        name: {
          pt: "Salto Parado",
          en: "Standing Leap",
        },
        text: "The toad's long jump is up to 20 ft. and its high jump is up to 10 ft., with or without a running start.",
      },
    ],
  },
  {
    id: "tiger",
    name: {
      pt: "Tigre",
      en: "Tiger",
    },
    size: "large",
    cr: 1,
    ac: 12,
    hp: 37,
    hitDice: "5d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 17,
      dex: 15,
      con: 14,
      int: 3,
      wis: 12,
      cha: 8,
    },
    senses: {
      passivePerception: 13,
      darkvision: 60,
    },
    skills: [
      ["perception", 3],
      ["stealth", 6],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d10+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 8 (1d10 + 3) piercing damage.",
      },
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d8+3",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The tiger has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Bote",
          en: "Pounce",
        },
        text: "If the tiger moves at least 20 ft. straight toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone. If the target is prone, the tiger can make one bite attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "brown-bear",
    name: {
      pt: "Urso Marrom",
      en: "Brown Bear",
    },
    size: "large",
    cr: 1,
    ac: 11,
    hp: 34,
    hitDice: "4d10",
    speed: {
      walk: 40,
      climb: 30,
    },
    abilities: {
      str: 19,
      dex: 10,
      con: 16,
      int: 2,
      wis: 13,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d8+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 8 (1d8 + 4) piercing damage.",
      },
      {
        id: "claws",
        name: {
          pt: "Garras",
          en: "Claws",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+4",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 11 (2d6 + 4) slashing damage.",
      },
    ],
    multiattack: "The bear makes two attacks: one with its bite and one with its claws.",
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The bear has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "giant-eagle",
    name: {
      pt: "Águia Gigante",
      en: "Giant Eagle",
    },
    size: "large",
    cr: 1,
    ac: 13,
    hp: 26,
    hitDice: "4d10",
    speed: {
      walk: 10,
      fly: 80,
    },
    abilities: {
      str: 16,
      dex: 17,
      con: 13,
      int: 8,
      wis: 14,
      cha: 10,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "beak",
        name: {
          pt: "Bico",
          en: "Beak",
        },
        kind: "melee",
        toHit: 5,
        damage: "1d6+3",
        damageType: "piercing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) piercing damage.",
      },
      {
        id: "talons",
        name: {
          pt: "Garras",
          en: "Talons",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+3",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 10 (2d6 + 3) slashing damage.",
      },
    ],
    multiattack: "The eagle makes two attacks: one with its beak and one with its talons.",
    traits: [
      {
        name: {
          pt: "Visão Aguçada",
          en: "Keen Sight",
        },
        text: "The eagle has advantage on Wisdom (Perception) checks that rely on sight.",
      },
    ],
  },
  {
    id: "giant-elk",
    name: {
      pt: "Alce Gigante",
      en: "Giant Elk",
    },
    size: "huge",
    cr: 2,
    ac: 14,
    hp: 42,
    hitDice: "5d12",
    speed: {
      walk: 60,
    },
    abilities: {
      str: 19,
      dex: 16,
      con: 14,
      int: 7,
      wis: 14,
      cha: 10,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "ram",
        name: {
          pt: "Aríete",
          en: "Ram",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d6+4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +6 to hit, reach 10 ft., one target. Hit: 11 (2d6 + 4) bludgeoning damage.",
      },
      {
        id: "hooves",
        name: {
          pt: "Cascos",
          en: "Hooves",
        },
        kind: "melee",
        toHit: 6,
        damage: "4d8+4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one prone creature. Hit: 22 (4d8 + 4) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the elk moves at least 20 ft. straight toward a target and then hits it with a ram attack on the same turn, the target takes an extra 7 (2d6) damage. If the target is a creature, it must succeed on a DC 14 Strength saving throw or be knocked prone.",
      },
    ],
  },
  {
    id: "giant-constrictor-snake",
    name: {
      pt: "Cobra Constritora Gigante",
      en: "Giant Constrictor Snake",
    },
    size: "huge",
    cr: 2,
    ac: 12,
    hp: 60,
    hitDice: "8d12",
    speed: {
      walk: 30,
      swim: 30,
    },
    abilities: {
      str: 19,
      dex: 14,
      con: 12,
      int: 1,
      wis: 10,
      cha: 3,
    },
    senses: {
      passivePerception: 12,
      blindsight: 10,
    },
    skills: [["perception", 2]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d6+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 10 ft., one creature. Hit: 11 (2d6 + 4) piercing damage.",
      },
      {
        id: "constrict",
        name: {
          pt: "Constrição",
          en: "Constrict",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d8+4",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one creature. Hit: 13 (2d8 + 4) bludgeoning damage, and the target is grappled (escape DC 16). Until this grapple ends, the creature is restrained, and the snake can't constrict another target.",
      },
    ],
    multiattack: null,
    traits: [],
  },
  {
    id: "giant-boar",
    name: {
      pt: "Javali Gigante",
      en: "Giant Boar",
    },
    size: "large",
    cr: 2,
    ac: 12,
    hp: 42,
    hitDice: "5d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 17,
      dex: 10,
      con: 16,
      int: 2,
      wis: 7,
      cha: 5,
    },
    senses: {
      passivePerception: 8,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "tusk",
        name: {
          pt: "Presa",
          en: "Tusk",
        },
        kind: "melee",
        toHit: 5,
        damage: "2d6+3",
        damageType: "slashing",
        text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 10 (2d6 + 3) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the boar moves at least 20 ft. straight toward a target and then hits it with a tusk attack on the same turn, the target takes an extra 7 (2d6) slashing damage. If the target is a creature, it must succeed on a DC 13 Strength saving throw or be knocked prone.",
      },
      {
        name: {
          pt: "Implacável",
          en: "Relentless",
        },
        text: "If the boar takes 10 damage or less that would reduce it to 0 hit points, it is reduced to 1 hit point instead.",
      },
    ],
  },
  {
    id: "plesiosaurus",
    name: {
      pt: "Plesiossauro",
      en: "Plesiosaurus",
    },
    size: "large",
    cr: 2,
    ac: 13,
    hp: 68,
    hitDice: "8d10",
    speed: {
      walk: 20,
      swim: 40,
    },
    abilities: {
      str: 18,
      dex: 15,
      con: 16,
      int: 2,
      wis: 12,
      cha: 5,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "3d6+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 10 ft., one target. Hit: 14 (3d6 + 4) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "The plesiosaurus can hold its breath for 1 hour.",
      },
    ],
  },
  {
    id: "rhinoceros",
    name: {
      pt: "Rinoceronte",
      en: "Rhinoceros",
    },
    size: "large",
    cr: 2,
    ac: 11,
    hp: 45,
    hitDice: "6d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 21,
      dex: 8,
      con: 15,
      int: 2,
      wis: 12,
      cha: 6,
    },
    senses: {
      passivePerception: 11,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "gore",
        name: {
          pt: "Chifrada",
          en: "Gore",
        },
        kind: "melee",
        toHit: 7,
        damage: "2d8+5",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 14 (2d8 + 5) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida",
          en: "Charge",
        },
        text: "If the rhinoceros moves at least 20 ft. straight toward a target and then hits it with a gore attack on the same turn, the target takes an extra 9 (2d8) bludgeoning damage. If the target is a creature, it must succeed on a DC 15 Strength saving throw or be knocked prone.",
      },
    ],
  },
  {
    id: "saber-toothed-tiger",
    name: {
      pt: "Tigre Dentes-de-Sabre",
      en: "Saber-Toothed Tiger",
    },
    size: "large",
    cr: 2,
    ac: 12,
    hp: 52,
    hitDice: "7d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 18,
      dex: 14,
      con: 15,
      int: 3,
      wis: 12,
      cha: 8,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [
      ["perception", 3],
      ["stealth", 6],
    ],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "1d10+5",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 10 (1d10 + 5) piercing damage.",
      },
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d6+5",
        damageType: "slashing",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 12 (2d6 + 5) slashing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The tiger has advantage on Wisdom (Perception) checks that rely on smell.",
      },
      {
        name: {
          pt: "Bote",
          en: "Pounce",
        },
        text: "If the tiger moves at least 20 ft. straight toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 14 Strength saving throw or be knocked prone. If the target is prone, the tiger can make one bite attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "hunter-shark",
    name: {
      pt: "Tubarão Caçador",
      en: "Hunter Shark",
    },
    size: "large",
    cr: 2,
    ac: 12,
    hp: 45,
    hitDice: "6d10",
    speed: {
      walk: 0,
      swim: 40,
    },
    abilities: {
      str: 18,
      dex: 13,
      con: 15,
      int: 1,
      wis: 10,
      cha: 4,
    },
    senses: {
      passivePerception: 12,
      darkvision: 30,
    },
    skills: [["perception", 2]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "2d8+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 13 (2d8 + 4) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Frenesi Sangrento",
          en: "Blood Frenzy",
        },
        text: "The shark has advantage on melee attack rolls against any creature that doesn't have all its hit points.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The shark can breathe only underwater.",
      },
    ],
  },
  {
    id: "polar-bear",
    name: {
      pt: "Urso Polar",
      en: "Polar Bear",
    },
    size: "large",
    cr: 2,
    ac: 12,
    hp: 42,
    hitDice: "5d10",
    speed: {
      walk: 40,
      swim: 30,
    },
    abilities: {
      str: 20,
      dex: 10,
      con: 16,
      int: 2,
      wis: 13,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 7,
        damage: "1d8+5",
        damageType: "piercing",
        text: "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 9 (1d8 + 5) piercing damage.",
      },
      {
        id: "claws",
        name: {
          pt: "Garras",
          en: "Claws",
        },
        kind: "melee",
        toHit: 7,
        damage: "2d6+5",
        damageType: "slashing",
        text: "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 12 (2d6 + 5) slashing damage.",
      },
    ],
    multiattack: "The bear makes two attacks: one with its bite and one with its claws.",
    traits: [
      {
        name: {
          pt: "Olfato Aguçado",
          en: "Keen Smell",
        },
        text: "The bear has advantage on Wisdom (Perception) checks that rely on smell.",
      },
    ],
  },
  {
    id: "killer-whale",
    name: {
      pt: "Baleia Assassina",
      en: "Killer Whale",
    },
    size: "huge",
    cr: 3,
    ac: 12,
    hp: 90,
    hitDice: "12d12",
    speed: {
      walk: 0,
      swim: 60,
    },
    abilities: {
      str: 19,
      dex: 10,
      con: 13,
      int: 3,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 13,
      blindsight: 120,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 6,
        damage: "5d6+4",
        damageType: "piercing",
        text: "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 21 (5d6 + 4) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Ecolocalização",
          en: "Echolocation",
        },
        text: "The whale can't use its blindsight while deafened.",
      },
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "The whale can hold its breath for 30 minutes",
      },
      {
        name: {
          pt: "Audição Aguçada",
          en: "Keen Hearing",
        },
        text: "The whale has advantage on Wisdom (Perception) checks that rely on hearing.",
      },
    ],
  },
  {
    id: "giant-scorpion",
    name: {
      pt: "Escorpião Gigante",
      en: "Giant Scorpion",
    },
    size: "large",
    cr: 3,
    ac: 15,
    hp: 52,
    hitDice: "7d10",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 15,
      dex: 13,
      con: 15,
      int: 1,
      wis: 9,
      cha: 3,
    },
    senses: {
      passivePerception: 9,
      blindsight: 60,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "claw",
        name: {
          pt: "Garra",
          en: "Claw",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d8+2",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) bludgeoning damage, and the target is grappled (escape DC 12). The scorpion has two claws, each of which can grapple only one target.",
      },
      {
        id: "sting",
        name: {
          pt: "Ferrão",
          en: "Sting",
        },
        kind: "melee",
        toHit: 4,
        damage: "1d10+2",
        damageType: "piercing",
        text: "Melee Weapon Attack: +4 to hit, reach 5 ft., one creature. Hit: 7 (1d10 + 2) piercing damage, and the target must make a DC 12 Constitution saving throw, taking 22 (4d10) poison damage on a failed save, or half as much damage on a successful one.",
      },
    ],
    multiattack: "The scorpion makes three attacks: two with its claws and one with its sting.",
    traits: [],
  },
  {
    id: "elephant",
    name: {
      pt: "Elefante",
      en: "Elephant",
    },
    size: "huge",
    cr: 4,
    ac: 12,
    hp: 76,
    hitDice: "8d12",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 22,
      dex: 9,
      con: 17,
      int: 3,
      wis: 11,
      cha: 6,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "gore",
        name: {
          pt: "Chifrada",
          en: "Gore",
        },
        kind: "melee",
        toHit: 8,
        damage: "3d8+6",
        damageType: "piercing",
        text: "Melee Weapon Attack: +8 to hit, reach 5 ft., one target. Hit: 19 (3d8 + 6) piercing damage.",
      },
      {
        id: "stomp",
        name: {
          pt: "Pisotear",
          en: "Stomp",
        },
        kind: "melee",
        toHit: 8,
        damage: "3d10+6",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +8 to hit, reach 5 ft., one prone creature. Hit: 22 (3d10 + 6) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida Atropeladora",
          en: "Trampling Charge",
        },
        text: "If the elephant moves at least 20 ft. straight toward a creature and then hits it with a gore attack on the same turn, that target must succeed on a DC 12 Strength saving throw or be knocked prone. If the target is prone, the elephant can make one stomp attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "giant-crocodile",
    name: {
      pt: "Crocodilo Gigante",
      en: "Giant Crocodile",
    },
    size: "huge",
    cr: 5,
    ac: 14,
    hp: 85,
    hitDice: "9d12",
    speed: {
      walk: 30,
      swim: 50,
    },
    abilities: {
      str: 21,
      dex: 9,
      con: 17,
      int: 2,
      wis: 10,
      cha: 7,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [["stealth", 5]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 8,
        damage: "3d10+5",
        damageType: "piercing",
        text: "Melee Weapon Attack: +8 to hit, reach 5 ft., one target. Hit: 21 (3d10 + 5) piercing damage, and the target is grappled (escape DC 16). Until this grapple ends, the target is restrained, and the crocodile can't bite another target.",
      },
      {
        id: "tail",
        name: {
          pt: "Cauda",
          en: "Tail",
        },
        kind: "melee",
        toHit: 8,
        damage: "2d8+5",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +8 to hit, reach 10 ft., one target not grappled by the crocodile. Hit: 14 (2d8 + 5) bludgeoning damage. If the target is a creature, it must succeed on a DC 16 Strength saving throw or be knocked prone.",
      },
    ],
    multiattack: "The crocodile makes two attacks: one with its bite and one with its tail.",
    traits: [
      {
        name: {
          pt: "Prender a Respiração",
          en: "Hold Breath",
        },
        text: "The crocodile can hold its breath for 30 minutes.",
      },
    ],
  },
  {
    id: "triceratops",
    name: {
      pt: "Tricerátops",
      en: "Triceratops",
    },
    size: "huge",
    cr: 5,
    ac: 13,
    hp: 95,
    hitDice: "10d12",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 22,
      dex: 9,
      con: 17,
      int: 2,
      wis: 11,
      cha: 5,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "gore",
        name: {
          pt: "Chifrada",
          en: "Gore",
        },
        kind: "melee",
        toHit: 9,
        damage: "4d8+6",
        damageType: "piercing",
        text: "Melee Weapon Attack: +9 to hit, reach 5 ft., one target. Hit: 24 (4d8 + 6) piercing damage.",
      },
      {
        id: "stomp",
        name: {
          pt: "Pisotear",
          en: "Stomp",
        },
        kind: "melee",
        toHit: 9,
        damage: "3d10+6",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +9 to hit, reach 5 ft., one prone creature. Hit: 22 (3d10 + 6) bludgeoning damage",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida Atropeladora",
          en: "Trampling Charge",
        },
        text: "If the triceratops moves at least 20 ft. straight toward a creature and then hits it with a gore attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone. If the target is prone, the triceratops can make one stomp attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "giant-shark",
    name: {
      pt: "Tubarão Gigante",
      en: "Giant Shark",
    },
    size: "huge",
    cr: 5,
    ac: 13,
    hp: 126,
    hitDice: "11d12",
    speed: {
      walk: 0,
      swim: 50,
    },
    abilities: {
      str: 23,
      dex: 11,
      con: 21,
      int: 1,
      wis: 10,
      cha: 5,
    },
    senses: {
      passivePerception: 13,
      blindsight: 60,
    },
    skills: [["perception", 3]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 9,
        damage: "3d10+6",
        damageType: "piercing",
        text: "Melee Weapon Attack: +9 to hit, reach 5 ft., one target. Hit: 22 (3d10 + 6) piercing damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Frenesi Sangrento",
          en: "Blood Frenzy",
        },
        text: "The shark has advantage on melee attack rolls against any creature that doesn't have all its hit points.",
      },
      {
        name: {
          pt: "Respiração Aquática",
          en: "Water Breathing",
        },
        text: "The shark can breathe only underwater.",
      },
    ],
  },
  {
    id: "mammoth",
    name: {
      pt: "Mamute",
      en: "Mammoth",
    },
    size: "huge",
    cr: 6,
    ac: 13,
    hp: 126,
    hitDice: "11d12",
    speed: {
      walk: 40,
    },
    abilities: {
      str: 24,
      dex: 9,
      con: 21,
      int: 3,
      wis: 11,
      cha: 6,
    },
    senses: {
      passivePerception: 10,
    },
    skills: [],
    saves: [],
    attacks: [
      {
        id: "gore",
        name: {
          pt: "Chifrada",
          en: "Gore",
        },
        kind: "melee",
        toHit: 10,
        damage: "4d8+7",
        damageType: "piercing",
        text: "Melee Weapon Attack: +10 to hit, reach 10 ft., one target. Hit: 25 (4d8 + 7) piercing damage.",
      },
      {
        id: "stomp",
        name: {
          pt: "Pisotear",
          en: "Stomp",
        },
        kind: "melee",
        toHit: 10,
        damage: "4d10+7",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +10 to hit, reach 5 ft., one prone creature. Hit: 29 (4d10 + 7) bludgeoning damage.",
      },
    ],
    multiattack: null,
    traits: [
      {
        name: {
          pt: "Investida Atropeladora",
          en: "Trampling Charge",
        },
        text: "If the mammoth moves at least 20 ft. straight toward a creature and then hits it with a gore attack on the same turn, that target must succeed on a DC 18 Strength saving throw or be knocked prone. If the target is prone, the mammoth can make one stomp attack against it as a bonus action.",
      },
    ],
  },
  {
    id: "giant-ape",
    name: {
      pt: "Gorila Gigante",
      en: "Giant Ape",
    },
    size: "huge",
    cr: 7,
    ac: 12,
    hp: 157,
    hitDice: "15d12",
    speed: {
      walk: 40,
      climb: 40,
    },
    abilities: {
      str: 23,
      dex: 14,
      con: 18,
      int: 7,
      wis: 12,
      cha: 7,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [
      ["athletics", 9],
      ["perception", 4],
    ],
    saves: [],
    attacks: [
      {
        id: "fist",
        name: {
          pt: "Punho",
          en: "Fist",
        },
        kind: "melee",
        toHit: 9,
        damage: "3d10+6",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +9 to hit, reach 10 ft., one target. Hit: 22 (3d10 + 6) bludgeoning damage.",
      },
      {
        id: "rock",
        name: {
          pt: "Pedra",
          en: "Rock",
        },
        kind: "ranged",
        toHit: 9,
        damage: "7d6+6",
        damageType: "bludgeoning",
        text: "Ranged Weapon Attack: +9 to hit, range 50/100 ft., one target. Hit: 30 (7d6 + 6) bludgeoning damage.",
      },
    ],
    multiattack: "The ape makes two fist attacks.",
    traits: [],
  },
  {
    id: "tyrannosaurus-rex",
    name: {
      pt: "Tiranossauro",
      en: "Tyrannosaurus Rex",
    },
    size: "huge",
    cr: 8,
    ac: 13,
    hp: 136,
    hitDice: "13d12",
    speed: {
      walk: 50,
    },
    abilities: {
      str: 25,
      dex: 10,
      con: 19,
      int: 2,
      wis: 12,
      cha: 9,
    },
    senses: {
      passivePerception: 14,
    },
    skills: [["perception", 4]],
    saves: [],
    attacks: [
      {
        id: "bite",
        name: {
          pt: "Mordida",
          en: "Bite",
        },
        kind: "melee",
        toHit: 10,
        damage: "4d12+7",
        damageType: "piercing",
        text: "Melee Weapon Attack: +10 to hit, reach 10 ft., one target. Hit: 33 (4d12 + 7) piercing damage. If the target is a Medium or smaller creature, it is grappled (escape DC 17). Until this grapple ends, the target is restrained, and the tyrannosaurus can't bite another target.",
      },
      {
        id: "tail",
        name: {
          pt: "Cauda",
          en: "Tail",
        },
        kind: "melee",
        toHit: 10,
        damage: "3d8+7",
        damageType: "bludgeoning",
        text: "Melee Weapon Attack: +10 to hit, reach 10 ft., one target. Hit: 20 (3d8 + 7) bludgeoning damage.",
      },
    ],
    multiattack:
      "The tyrannosaurus makes two attacks: one with its bite and one with its tail. It can't make both attacks against the same target.",
    traits: [],
  },
];
