import type { Ability, Edition, Name } from "@dnd/content-schema";

/**
 * Condições (prompt mestre §9, marco M15). Regras conferidas no Apêndice A do LdJ 2014 e no
 * Glossário de Regras do LdJ 2024 do usuário. Os resumos são escritos pelo app, não copiados.
 * Só o que muda números ou rolagens da ficha vira mecânica; o resto fica no resumo.
 * Ataques (vantagem/desvantagem nas suas jogadas) entram junto com os ataques, no M17.
 */
export const CONDITION_IDS = [
  "blinded",
  "charmed",
  "deafened",
  "frightened",
  "grappled",
  "incapacitated",
  "invisible",
  "paralyzed",
  "petrified",
  "poisoned",
  "prone",
  "restrained",
  "stunned",
  "unconscious",
] as const;
export type ConditionId = (typeof CONDITION_IDS)[number];

/** Rolagens afetadas. Iniciativa é teste de Destreza: "check" também a alcança. */
export type RollScope =
  { kind: "check" } | { kind: "initiative" } | { kind: "save"; abilities: Ability[] } | { kind: "attack" };

export interface ConditionRule {
  id: ConditionId;
  name: Name;
  /** Resumo do efeito, em palavras do app. */
  summary: Name[];
  /** Condições que vêm junto (ex.: Paralisado → Incapacitado). */
  implies: ConditionId[];
  modes: Array<{ scope: RollScope; mode: "advantage" | "disadvantage"; while?: Name }>;
  autoFailSaves: Ability[];
  speedZero: boolean;
}

const n = (pt: string, en: string): Name => ({ pt, en });
const STR_DEX: Ability[] = ["str", "dex"];
const CHECK = { kind: "check" } as const;
const ATTACK = { kind: "attack" } as const;
const SIGHT = n("enquanto a fonte do medo estiver à vista", "while the source of fear is in sight");

const base = (
  id: ConditionId,
  name: Name,
  summary: Name[],
  extra: Partial<Omit<ConditionRule, "id" | "name" | "summary">> = {},
): ConditionRule => ({
  id,
  name,
  summary,
  implies: [],
  modes: [],
  autoFailSaves: [],
  speedZero: false,
  ...extra,
});

const COMMON = {
  blinded: (name: Name) =>
    base(
      "blinded",
      name,
      [
        n(
          "Não enxerga: falha automaticamente em testes que dependam da visão.",
          "Can't see: auto-fails sight checks.",
        ),
        n(
          "Ataques contra você têm vantagem; os seus têm desvantagem.",
          "Attacks against you have advantage; yours have disadvantage.",
        ),
      ],
      { modes: [{ scope: ATTACK, mode: "disadvantage" }] },
    ),
  charmed: (name: Name) =>
    base("charmed", name, [
      n(
        "Não pode atacar quem o enfeitiçou nem mirá-lo com efeitos nocivos.",
        "Can't attack or harmfully target the charmer.",
      ),
      n(
        "Quem o enfeitiçou tem vantagem em testes sociais com você.",
        "The charmer has advantage on social checks with you.",
      ),
    ]),
  deafened: (name: Name) =>
    base("deafened", name, [
      n(
        "Não ouve: falha automaticamente em testes que dependam da audição.",
        "Can't hear: auto-fails hearing checks.",
      ),
    ]),
  frightened: (name: Name) =>
    base(
      "frightened",
      name,
      [
        n(
          "Desvantagem em testes de atributo e ataques enquanto a fonte do medo estiver à vista.",
          "Disadvantage on checks and attacks while the source is in sight.",
        ),
        n(
          "Não pode se aproximar voluntariamente da fonte do medo.",
          "Can't willingly move closer to the source.",
        ),
      ],
      {
        modes: [
          { scope: CHECK, mode: "disadvantage", while: SIGHT },
          { scope: ATTACK, mode: "disadvantage", while: SIGHT },
        ],
      },
    ),
  poisoned: (name: Name) =>
    base(
      "poisoned",
      name,
      [
        n(
          "Desvantagem em jogadas de ataque e testes de atributo.",
          "Disadvantage on attack rolls and ability checks.",
        ),
      ],
      {
        modes: [
          { scope: CHECK, mode: "disadvantage" },
          { scope: ATTACK, mode: "disadvantage" },
        ],
      },
    ),
  prone: (name: Name) =>
    base(
      "prone",
      name,
      [
        n(
          "Só pode rastejar, ou gastar metade do deslocamento para se levantar.",
          "Can only crawl, or spend half your speed to stand up.",
        ),
        n(
          "Desvantagem nos seus ataques. Ataques a até 1,5 m contra você têm vantagem; de mais longe, desvantagem.",
          "Disadvantage on your attacks; attacks within 5 ft have advantage, farther ones disadvantage.",
        ),
      ],
      { modes: [{ scope: ATTACK, mode: "disadvantage" }] },
    ),
  restrained: (name: Name) =>
    base(
      "restrained",
      name,
      [
        n("Deslocamento 0.", "Speed 0."),
        n(
          "Ataques contra você têm vantagem; os seus têm desvantagem.",
          "Attacks against you have advantage; yours have disadvantage.",
        ),
        n("Desvantagem em resistências de Destreza.", "Disadvantage on Dexterity saving throws."),
      ],
      {
        speedZero: true,
        modes: [
          { scope: ATTACK, mode: "disadvantage" },
          { scope: { kind: "save", abilities: ["dex"] }, mode: "disadvantage" },
        ],
      },
    ),
};

const AUTO_FAIL = n(
  "Falha automaticamente em resistências de Força e Destreza.",
  "Auto-fails Strength and Dexterity saves.",
);
const AGAINST_ADV = n("Ataques contra você têm vantagem.", "Attacks against you have advantage.");
const AUTO_CRIT = n(
  "Ataques que o acertam a até 1,5 m são críticos.",
  "Hits from within 5 ft are critical hits.",
);

/** LdJ 2014, Apêndice A. */
const CONDITIONS_2014: Record<ConditionId, ConditionRule> = {
  blinded: COMMON.blinded(n("Cego", "Blinded")),
  charmed: COMMON.charmed(n("Enfeitiçado", "Charmed")),
  deafened: COMMON.deafened(n("Surdo", "Deafened")),
  frightened: COMMON.frightened(n("Amedrontado", "Frightened")),
  grappled: base(
    "grappled",
    n("Agarrado", "Grappled"),
    [
      n("Deslocamento 0, sem bônus de deslocamento.", "Speed 0; can't benefit from speed bonuses."),
      n(
        "Termina se quem agarrou ficar incapacitado ou se você sair do alcance.",
        "Ends if the grappler is incapacitated or you leave its reach.",
      ),
    ],
    { speedZero: true },
  ),
  incapacitated: base("incapacitated", n("Incapacitado", "Incapacitated"), [
    n("Não pode realizar ações nem reações.", "Can't take actions or reactions."),
  ]),
  invisible: base(
    "invisible",
    n("Invisível", "Invisible"),
    [
      n(
        "Não pode ser visto sem magia ou sentido especial.",
        "Can't be seen without magic or a special sense.",
      ),
      n(
        "Ataques contra você têm desvantagem; os seus têm vantagem.",
        "Attacks against you have disadvantage; yours have advantage.",
      ),
    ],
    { modes: [{ scope: ATTACK, mode: "advantage" }] },
  ),
  paralyzed: base(
    "paralyzed",
    n("Paralisado", "Paralyzed"),
    [n("Não pode se mover nem falar.", "Can't move or speak."), AUTO_FAIL, AGAINST_ADV, AUTO_CRIT],
    {
      implies: ["incapacitated"],
      autoFailSaves: STR_DEX,
      speedZero: true,
    },
  ),
  petrified: base(
    "petrified",
    n("Petrificado", "Petrified"),
    [
      n("Transformado em pedra; não pode se mover nem falar.", "Turned to stone; can't move or speak."),
      AUTO_FAIL,
      AGAINST_ADV,
      n(
        "Resistência a todo dano; imune a veneno e doença.",
        "Resistance to all damage; immune to poison and disease.",
      ),
    ],
    { implies: ["incapacitated"], autoFailSaves: STR_DEX, speedZero: true },
  ),
  poisoned: COMMON.poisoned(n("Envenenado", "Poisoned")),
  prone: COMMON.prone(n("Caído", "Prone")),
  restrained: COMMON.restrained(n("Impedido", "Restrained")),
  stunned: base(
    "stunned",
    n("Atordoado", "Stunned"),
    [
      n("Não pode se mover; fala com dificuldade.", "Can't move; speaks falteringly."),
      AUTO_FAIL,
      AGAINST_ADV,
    ],
    {
      implies: ["incapacitated"],
      autoFailSaves: STR_DEX,
      speedZero: true,
    },
  ),
  unconscious: base(
    "unconscious",
    n("Inconsciente", "Unconscious"),
    [
      n(
        "Não pode se mover nem falar; larga o que segura e fica caído.",
        "Can't move or speak; drops what it holds and falls prone.",
      ),
      AUTO_FAIL,
      AGAINST_ADV,
      AUTO_CRIT,
    ],
    { implies: ["incapacitated", "prone"], autoFailSaves: STR_DEX, speedZero: true },
  ),
};

/** LdJ 2024, Glossário de Regras. Mudanças: nomes, iniciativa (Incapacitado/Invisível) e Atordoado sem "não pode se mover". */
const CONDITIONS_2024: Record<ConditionId, ConditionRule> = {
  blinded: COMMON.blinded(n("Cego", "Blinded")),
  charmed: COMMON.charmed(n("Enfeitiçado", "Charmed")),
  deafened: COMMON.deafened(n("Surdo", "Deafened")),
  frightened: COMMON.frightened(n("Amedrontado", "Frightened")),
  grappled: base(
    "grappled",
    n("Imobilizado", "Grappled"),
    [
      n("Deslocamento 0, que não pode aumentar.", "Speed 0; can't increase."),
      n(
        "Desvantagem em ataques contra quem não seja o imobilizador.",
        "Disadvantage on attacks against anyone but the grappler.",
      ),
    ],
    {
      speedZero: true,
      modes: [
        {
          scope: ATTACK,
          mode: "disadvantage",
          while: n("contra quem não seja o imobilizador", "against anyone but the grappler"),
        },
      ],
    },
  ),
  incapacitated: base(
    "incapacitated",
    n("Incapacitado", "Incapacitated"),
    [
      n(
        "Não pode executar ações, Ações Bônus nem Reações; não fala.",
        "No actions, Bonus Actions or Reactions; can't speak.",
      ),
      n("A Concentração é interrompida.", "Concentration is broken."),
      n("Desvantagem na Iniciativa (surpresa).", "Disadvantage on Initiative (surprise)."),
    ],
    { modes: [{ scope: { kind: "initiative" }, mode: "disadvantage" }] },
  ),
  invisible: base(
    "invisible",
    n("Invisível", "Invisible"),
    [
      n("Vantagem na Iniciativa (surpresa).", "Advantage on Initiative (surprise)."),
      n(
        "Não é afetado por efeitos que exijam que você seja visto.",
        "Unaffected by effects that require seeing you.",
      ),
      n(
        "Ataques contra você têm desvantagem; os seus têm vantagem.",
        "Attacks against you have disadvantage; yours have advantage.",
      ),
    ],
    {
      modes: [
        { scope: { kind: "initiative" }, mode: "advantage" },
        { scope: ATTACK, mode: "advantage" },
      ],
    },
  ),
  paralyzed: base(
    "paralyzed",
    n("Paralisado", "Paralyzed"),
    [n("Deslocamento 0.", "Speed 0."), AUTO_FAIL, AGAINST_ADV, AUTO_CRIT],
    {
      implies: ["incapacitated"],
      autoFailSaves: STR_DEX,
      speedZero: true,
    },
  ),
  petrified: base(
    "petrified",
    n("Petrificado", "Petrified"),
    [
      n("Transformado em substância inanimada; deslocamento 0.", "Turned to inanimate substance; speed 0."),
      AUTO_FAIL,
      AGAINST_ADV,
      n(
        "Resistência a todo dano; imune à condição Envenenado.",
        "Resistance to all damage; immune to Poisoned.",
      ),
    ],
    { implies: ["incapacitated"], autoFailSaves: STR_DEX, speedZero: true },
  ),
  poisoned: COMMON.poisoned(n("Envenenado", "Poisoned")),
  prone: COMMON.prone(n("Caído", "Prone")),
  restrained: COMMON.restrained(n("Contido", "Restrained")),
  stunned: base("stunned", n("Atordoado", "Stunned"), [AUTO_FAIL, AGAINST_ADV], {
    implies: ["incapacitated"],
    autoFailSaves: STR_DEX,
  }),
  unconscious: base(
    "unconscious",
    n("Inconsciente", "Unconscious"),
    [
      n(
        "Deslocamento 0; solta o que segura. Ao acordar, continua Caído.",
        "Speed 0; drops what it holds. Stays Prone on waking.",
      ),
      AUTO_FAIL,
      AGAINST_ADV,
      AUTO_CRIT,
    ],
    { implies: ["incapacitated", "prone"], autoFailSaves: STR_DEX, speedZero: true },
  ),
};

export const CONDITIONS: Record<Edition, Record<ConditionId, ConditionRule>> = {
  "2014": CONDITIONS_2014,
  "2024": CONDITIONS_2024,
};

/** Efeitos da Exaustão por nível, que mudam muito entre as edições. */
export interface ExhaustionEffects {
  level: number;
  summary: Name[];
  checksDisadvantage: boolean;
  savesDisadvantage: boolean;
  attacksDisadvantage: boolean;
  /** 2024: subtraído de todo Teste de D20. */
  d20Penalty: number;
  speed: { kind: "none" } | { kind: "half" } | { kind: "zero" } | { kind: "minus"; ft: number };
  hpMaxHalved: boolean;
  dead: boolean;
}

export function exhaustionEffects(edition: Edition, level: number): ExhaustionEffects {
  const none: ExhaustionEffects = {
    level,
    summary: [],
    checksDisadvantage: false,
    savesDisadvantage: false,
    attacksDisadvantage: false,
    d20Penalty: 0,
    speed: { kind: "none" },
    hpMaxHalved: false,
    dead: false,
  };
  if (level <= 0) return none;
  if (edition === "2014") {
    // Cumulativo: o nível atual e todos os anteriores.
    const s: Name[] = [n("Desvantagem em testes de habilidade", "Disadvantage on ability checks")];
    if (level >= 2) s.push(n("Deslocamento reduzido à metade", "Speed halved"));
    if (level >= 3) s.push(n("Desvantagem em ataques e resistências", "Disadvantage on attacks and saves"));
    if (level >= 4) s.push(n("PV máximos reduzidos à metade", "Hit point maximum halved"));
    if (level >= 5) s.push(n("Deslocamento 0", "Speed 0"));
    if (level >= 6) s.push(n("Morte", "Death"));
    return {
      ...none,
      summary: s,
      checksDisadvantage: true,
      savesDisadvantage: level >= 3,
      attacksDisadvantage: level >= 3,
      speed: level >= 5 ? { kind: "zero" } : level >= 2 ? { kind: "half" } : { kind: "none" },
      hpMaxHalved: level >= 4,
      dead: level >= 6,
    };
  }
  return {
    ...none,
    summary: [
      n(
        `−${2 * level} em todo Teste de D20 (ataques, resistências e testes)`,
        `−${2 * level} to every D20 Test`,
      ),
      n(`Deslocamento −${(1.5 * level).toLocaleString("pt-BR")} m`, `Speed −${5 * level} ft`),
      ...(level >= 6 ? [n("Morte", "Death")] : []),
    ],
    d20Penalty: 2 * level,
    speed: { kind: "minus", ft: 5 * level },
    dead: level >= 6,
  };
}
