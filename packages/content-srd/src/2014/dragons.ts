import { n, opt } from "../common";

/** Tipos de dragão (Ancestral Dracônico — Draconato e Feiticeiro de Linhagem Dracônica, 2014). */
export const dragonOptions = () => [
  opt("black", n("Negro", "Black")),
  opt("blue", n("Azul", "Blue")),
  opt("brass", n("Latão", "Brass")),
  opt("bronze", n("Bronze", "Bronze")),
  opt("copper", n("Cobre", "Copper")),
  opt("gold", n("Ouro", "Gold")),
  opt("green", n("Verde", "Green")),
  opt("red", n("Vermelho", "Red")),
  opt("silver", n("Prata", "Silver")),
  opt("white", n("Branco", "White")),
];

/**
 * Tipo de dano de cada dragão (tabela "Ancestral Dracônico", LdJ 2014 e 2024): a Resistência a Dano do
 * Draconato é a esse tipo.
 */
export const DRAGON_DAMAGE = {
  black: "acid",
  blue: "lightning",
  brass: "fire",
  bronze: "lightning",
  copper: "acid",
  gold: "fire",
  green: "poison",
  red: "fire",
  silver: "cold",
  white: "cold",
} as const;

/** Ancestral do Draconato: a opção dá a Resistência a Dano do tipo do dragão. */
export const dragonbornOptions = () =>
  dragonOptions().map((o) => ({
    ...o,
    effects: [
      {
        type: "damage_defense" as const,
        defense: "resistance" as const,
        types: [DRAGON_DAMAGE[o.id as keyof typeof DRAGON_DAMAGE]],
        when: null,
      },
    ],
    mechanics: "partial" as const, // a Arma de Sopro fica no texto
  }));
