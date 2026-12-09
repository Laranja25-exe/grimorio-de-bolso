import type { Ability, Edition, Language, ProficiencyItem, Skill } from "@dnd/content-schema";
import { meta, n } from "./common";

type Pt = string | { "2014": string; "2024": string };
const pick = (pt: Pt, ed: Edition) => (typeof pt === "string" ? pt : pt[ed]);

// ───────────────────────────── Perícias (SRD 5.1 / 5.2.1) ─────────────────────────────

const SKILLS: ReadonlyArray<[id: string, ability: Ability, pt: Pt, en: string]> = [
  ["acrobatics", "dex", "Acrobacia", "Acrobatics"],
  ["animal-handling", "wis", { "2014": "Adestrar Animais", "2024": "Lidar com Animais" }, "Animal Handling"],
  ["arcana", "int", "Arcanismo", "Arcana"],
  ["athletics", "str", "Atletismo", "Athletics"],
  ["deception", "cha", "Enganação", "Deception"],
  ["history", "int", "História", "History"],
  ["insight", "wis", "Intuição", "Insight"],
  ["intimidation", "cha", "Intimidação", "Intimidation"],
  ["investigation", "int", "Investigação", "Investigation"],
  ["medicine", "wis", "Medicina", "Medicine"],
  ["nature", "int", "Natureza", "Nature"],
  ["perception", "wis", "Percepção", "Perception"],
  ["performance", "cha", "Atuação", "Performance"],
  ["persuasion", "cha", "Persuasão", "Persuasion"],
  ["religion", "int", "Religião", "Religion"],
  ["sleight-of-hand", "dex", "Prestidigitação", "Sleight of Hand"],
  ["stealth", "dex", "Furtividade", "Stealth"],
  ["survival", "wis", "Sobrevivência", "Survival"],
];

export const skills = (ed: Edition): Skill[] =>
  SKILLS.map(([id, ability, pt, en]) => ({
    id,
    ...meta(ed),
    kind: "skill",
    ability,
    name: n(pick(pt, ed), en),
  }));

// ───────────────────────────── Proficiências: armaduras, armas, ferramentas ─────────────────────────────

type ProfRow = [id: string, category: ProficiencyItem["category"], pt: Pt, en: string, editions?: Edition[]];

const PROFICIENCIES: readonly ProfRow[] = [
  // Armaduras
  ["light-armor", "armor", { "2014": "Armaduras leves", "2024": "Armadura Leve" }, "Light Armor"],
  ["medium-armor", "armor", { "2014": "Armaduras médias", "2024": "Armadura Média" }, "Medium Armor"],
  ["heavy-armor", "armor", { "2014": "Armaduras pesadas", "2024": "Armadura Pesada" }, "Heavy Armor"],
  ["shields", "armor", { "2014": "Escudos", "2024": "Escudos" }, "Shields"],
  // Categorias de armas
  [
    "simple-weapons",
    "weapon-category",
    { "2014": "Armas simples", "2024": "Armas Simples" },
    "Simple Weapons",
  ],
  [
    "martial-weapons",
    "weapon-category",
    { "2014": "Armas marciais", "2024": "Armas Marciais" },
    "Martial Weapons",
  ],
  // Armas específicas usadas por raças e classes de 2014
  ["battleaxe", "weapon", "Machado de batalha", "Battleaxe", ["2014"]],
  ["handaxe", "weapon", "Machadinha", "Handaxe", ["2014"]],
  ["light-hammer", "weapon", "Martelo leve", "Light Hammer", ["2014"]],
  ["warhammer", "weapon", "Martelo de guerra", "Warhammer", ["2014"]],
  ["longsword", "weapon", "Espada longa", "Longsword", ["2014"]],
  ["shortsword", "weapon", "Espada curta", "Shortsword", ["2014"]],
  ["shortbow", "weapon", "Arco curto", "Shortbow", ["2014"]],
  ["longbow", "weapon", "Arco longo", "Longbow", ["2014"]],
  ["hand-crossbow", "weapon", "Besta de mão", "Hand Crossbow", ["2014"]],
  ["light-crossbow", "weapon", "Besta leve", "Light Crossbow", ["2014"]],
  ["rapier", "weapon", "Rapieira", "Rapier", ["2014"]],
  ["club", "weapon", "Clava", "Club", ["2014"]],
  ["dagger", "weapon", "Adaga", "Dagger", ["2014"]],
  ["dart", "weapon", "Dardo", "Dart", ["2014"]],
  ["javelin", "weapon", "Azagaia", "Javelin", ["2014"]],
  ["mace", "weapon", "Maça", "Mace", ["2014"]],
  ["quarterstaff", "weapon", "Bordão", "Quarterstaff", ["2014"]],
  ["scimitar", "weapon", "Cimitarra", "Scimitar", ["2014"]],
  ["sickle", "weapon", "Foice", "Sickle", ["2014"]],
  ["sling", "weapon", "Funda", "Sling", ["2014"]],
  ["spear", "weapon", "Lança", "Spear", ["2014"]],
  // Ferramentas de artesão
  [
    "alchemists-supplies",
    "artisans-tools",
    { "2014": "Suprimentos de alquimista", "2024": "Suprimentos de Alquimista" },
    "Alchemist's Supplies",
  ],
  [
    "brewers-supplies",
    "artisans-tools",
    { "2014": "Suprimentos de cervejeiro", "2024": "Suprimentos de Cervejeiro" },
    "Brewer's Supplies",
  ],
  [
    "calligraphers-supplies",
    "artisans-tools",
    { "2014": "Suprimentos de caligrafia", "2024": "Suprimentos de Calígrafo" },
    "Calligrapher's Supplies",
  ],
  [
    "carpenters-tools",
    "artisans-tools",
    { "2014": "Ferramentas de carpinteiro", "2024": "Ferramentas de Carpinteiro" },
    "Carpenter's Tools",
  ],
  [
    "cartographers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de cartógrafo", "2024": "Ferramentas de Cartógrafo" },
    "Cartographer's Tools",
  ],
  [
    "cobblers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de sapateiro", "2024": "Ferramentas de Sapateiro" },
    "Cobbler's Tools",
  ],
  [
    "cooks-utensils",
    "artisans-tools",
    { "2014": "Utensílios de cozinheiro", "2024": "Utensílios de Cozinheiro" },
    "Cook's Utensils",
  ],
  [
    "glassblowers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de vidreiro", "2024": "Ferramentas de Vidreiro" },
    "Glassblower's Tools",
  ],
  [
    "jewelers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de joalheiro", "2024": "Ferramentas de Joalheiro" },
    "Jeweler's Tools",
  ],
  [
    "leatherworkers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de coureiro", "2024": "Ferramentas de Coureiro" },
    "Leatherworker's Tools",
  ],
  [
    "masons-tools",
    "artisans-tools",
    { "2014": "Ferramentas de pedreiro", "2024": "Ferramentas de Pedreiro" },
    "Mason's Tools",
  ],
  [
    "painters-supplies",
    "artisans-tools",
    { "2014": "Ferramentas de pintor", "2024": "Suprimentos de Pintor" },
    "Painter's Supplies",
  ],
  [
    "potters-tools",
    "artisans-tools",
    { "2014": "Ferramentas de oleiro", "2024": "Ferramentas de Oleiro" },
    "Potter's Tools",
  ],
  [
    "smiths-tools",
    "artisans-tools",
    { "2014": "Ferramentas de ferreiro", "2024": "Ferramentas de Ferreiro" },
    "Smith's Tools",
  ],
  [
    "tinkers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de funileiro", "2024": "Ferramentas de Funileiro" },
    "Tinker's Tools",
  ],
  [
    "weavers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de costureiro", "2024": "Ferramentas de Tecelão" },
    "Weaver's Tools",
  ],
  [
    "woodcarvers-tools",
    "artisans-tools",
    { "2014": "Ferramentas de entalhador", "2024": "Ferramentas de Entalhador" },
    "Woodcarver's Tools",
  ],
  // Instrumentos musicais
  ["bagpipes", "musical-instrument", { "2014": "Gaita de foles", "2024": "Gaita de Foles" }, "Bagpipes"],
  ["drum", "musical-instrument", "Tambor", "Drum"],
  ["dulcimer", "musical-instrument", "Xilofone", "Dulcimer"],
  ["flute", "musical-instrument", "Flauta", "Flute"],
  ["horn", "musical-instrument", "Trombeta", "Horn"],
  ["lute", "musical-instrument", "Alaúde", "Lute"],
  ["lyre", "musical-instrument", "Lira", "Lyre"],
  ["pan-flute", "musical-instrument", { "2014": "Flauta de pã", "2024": "Flauta de Pan" }, "Pan Flute"],
  ["shawm", "musical-instrument", "Oboé", "Shawm"],
  ["viol", "musical-instrument", "Violino", "Viol"],
  // Kits de jogos
  ["dice-set", "gaming-set", { "2014": "Conjunto de dados", "2024": "Dados" }, "Dice"],
  [
    "dragonchess-set",
    "gaming-set",
    { "2014": "Xadrez do dragão", "2024": "Xadrez-do-Dragão" },
    "Dragonchess",
  ],
  ["playing-card-set", "gaming-set", { "2014": "Baralho de cartas", "2024": "Baralho" }, "Playing Cards"],
  [
    "three-dragon-ante-set",
    "gaming-set",
    { "2014": "Jogo dos três dragões", "2024": "Conjunto do Jogo dos Três Dragões" },
    "Three-Dragon Ante",
  ],
  // Outras ferramentas
  ["disguise-kit", "other-tool", { "2014": "Kit de disfarce", "2024": "Kit de Disfarce" }, "Disguise Kit"],
  [
    "forgery-kit",
    "other-tool",
    { "2014": "Kit de falsificação", "2024": "Kit de Falsificação" },
    "Forgery Kit",
  ],
  [
    "herbalism-kit",
    "other-tool",
    { "2014": "Kit de herbalismo", "2024": "Kit de Herbalismo" },
    "Herbalism Kit",
  ],
  [
    "navigators-tools",
    "other-tool",
    { "2014": "Ferramentas de navegação", "2024": "Ferramentas de Navegador" },
    "Navigator's Tools",
  ],
  ["poisoners-kit", "other-tool", { "2014": "Kit de venenos", "2024": "Kit de Veneno" }, "Poisoner's Kit"],
  [
    "thieves-tools",
    "other-tool",
    { "2014": "Ferramentas de ladrão", "2024": "Ferramentas de Ladrão" },
    "Thieves' Tools",
  ],
];

export const proficiencies = (ed: Edition): ProficiencyItem[] =>
  PROFICIENCIES.filter(([, , , , eds]) => !eds || eds.includes(ed)).map(([id, category, pt, en]) => ({
    id,
    ...meta(ed),
    kind: "proficiency",
    category,
    name: n(pick(pt, ed), en),
  }));

export const idsByCategory = (ed: Edition, category: ProficiencyItem["category"]): string[] =>
  proficiencies(ed)
    .filter((p) => p.category === category)
    .map((p) => p.id);

// ───────────────────────────── Idiomas ─────────────────────────────

type LangRow = [
  id: string,
  pt: Pt,
  en: string,
  rarity: { "2014"?: Language["rarity"]; "2024"?: Language["rarity"] },
];

/** 2014: Idiomas Padrão / Exóticos / secretos (Druídico e Gíria de Ladrão, só por classe). 2024: Idiomas Comuns / Raros. */
const LANGUAGES: readonly LangRow[] = [
  ["common", "Comum", "Common", { "2014": "standard", "2024": "standard" }],
  ["common-sign-language", "Língua de Sinais Comum", "Common Sign Language", { "2024": "standard" }],
  ["draconic", "Dracônico", "Draconic", { "2014": "rare", "2024": "standard" }],
  ["dwarvish", "Anão", "Dwarvish", { "2014": "standard", "2024": "standard" }],
  ["elvish", "Élfico", "Elvish", { "2014": "standard", "2024": "standard" }],
  ["giant", "Gigante", "Giant", { "2014": "standard", "2024": "standard" }],
  ["gnomish", "Gnômico", "Gnomish", { "2014": "standard", "2024": "standard" }],
  ["goblin", "Goblin", "Goblin", { "2014": "standard", "2024": "standard" }],
  [
    "halfling",
    { "2014": "Halfling", "2024": "Pequenino" },
    "Halfling",
    { "2014": "standard", "2024": "standard" },
  ],
  ["orc", "Orc", "Orc", { "2014": "standard", "2024": "standard" }],
  ["abyssal", "Abissal", "Abyssal", { "2014": "rare", "2024": "rare" }],
  ["celestial", "Celestial", "Celestial", { "2014": "rare", "2024": "rare" }],
  [
    "deep-speech",
    { "2014": "Dialeto Subterrâneo", "2024": "Dialeto Obscuro" },
    "Deep Speech",
    { "2014": "rare", "2024": "rare" },
  ],
  ["druidic", "Druídico", "Druidic", { "2014": "secret", "2024": "rare" }],
  ["infernal", "Infernal", "Infernal", { "2014": "rare", "2024": "rare" }],
  ["primordial", "Primordial", "Primordial", { "2014": "rare", "2024": "rare" }],
  ["sylvan", "Silvestre", "Sylvan", { "2014": "rare", "2024": "rare" }],
  [
    "thieves-cant",
    { "2014": "Gíria de Ladrão", "2024": "Gíria dos Ladrões" },
    "Thieves' Cant",
    { "2014": "secret", "2024": "rare" },
  ],
  ["undercommon", "Subcomum", "Undercommon", { "2014": "rare", "2024": "rare" }],
];

export const languages = (ed: Edition): Language[] =>
  LANGUAGES.filter(([, , , r]) => r[ed] !== undefined).map(([id, pt, en, r]) => ({
    id,
    ...meta(ed),
    kind: "language",
    rarity: r[ed]!,
    name: n(pick(pt, ed), en),
  }));
