import type { Edition, SubclassSpellcasting } from "@dnd/content-schema";

/**
 * Conjuração das subclasses que conjuram (M33): Cavaleiro Arcano / Cavaleiro Místico (Guerreiro) e
 * Trapaceiro Arcano (Ladino). As subclasses vêm do livro do jogador; aqui ficam só as regras, conferidas
 * nas tabelas "Conjuração de Cavaleiro Arcano/Místico" e "Conjuração de Trapaceiro Arcano" dos livros do
 * usuário (18/11/2026):
 * - truques: Cavaleiro 2 (3 no nível 10); Trapaceiro 3 (4 no nível 10), um deles Mãos Mágicas;
 * - magias conhecidas (2014) / preparadas (2024): 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13
 *   nos níveis 3 a 20; espaços de 1º a 4º círculo da mesma tabela;
 * - 2014: magias de abjuração/evocação (Cavaleiro) ou encantamento/ilusão (Trapaceiro), salvo uma de
 *   qualquer escola no 3° nível e outra no 8°, 14° e 20°. 2024: qualquer magia de Mago.
 * Na multiclasse contam um terço do nível (arredondado para baixo) nas duas edições.
 */
export const SUBCLASS_CASTERS: Record<Edition, Record<string, SubclassSpellcasting>> = {
  "2014": {
    // Cavaleiro Arcano
    fighter: {
      ability: "int",
      startsAtLevel: 3,
      spellList: "wizard",
      schools: { schools: ["abjuration", "evocation"], anySchoolAt: [3, 8, 14, 20] },
      casting: {
        slots: "shared",
        spells: "known",
        rows: [
          null,
          null,
          { cantrips: 2, known: 3, prepared: null, slots: [2, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 5, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 6, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: 6, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 7, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 8, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 8, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 9, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 10, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 10, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 12, prepared: null, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 13, prepared: null, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
        ],
      },
    },
    // Trapaceiro Arcano
    rogue: {
      ability: "int",
      startsAtLevel: 3,
      spellList: "wizard",
      schools: { schools: ["enchantment", "illusion"], anySchoolAt: [3, 8, 14, 20] },
      casting: {
        slots: "shared",
        spells: "known",
        rows: [
          null,
          null,
          { cantrips: 3, known: 3, prepared: null, slots: [2, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 4, prepared: null, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 5, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 6, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: 6, prepared: null, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 7, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 8, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 8, prepared: null, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 9, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 10, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 10, prepared: null, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 11, prepared: null, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 12, prepared: null, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: 13, prepared: null, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
        ],
      },
    },
  },
  "2024": {
    // Cavaleiro Místico
    fighter: {
      ability: "int",
      startsAtLevel: 3,
      spellList: "wizard",
      schools: null,
      casting: {
        slots: "shared",
        spells: "table",
        rows: [
          null,
          null,
          { cantrips: 2, known: null, prepared: 3, slots: [2, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 5, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 6, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 2, known: null, prepared: 6, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 7, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 8, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 8, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 9, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 10, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 10, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 12, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 13, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
        ],
      },
    },
    // Trapaceiro Arcano
    rogue: {
      ability: "int",
      startsAtLevel: 3,
      spellList: "wizard",
      schools: null,
      casting: {
        slots: "shared",
        spells: "table",
        rows: [
          null,
          null,
          { cantrips: 3, known: null, prepared: 3, slots: [2, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 4, slots: [3, 0, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 5, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 6, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 3, known: null, prepared: 6, slots: [4, 2, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 7, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 8, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 8, slots: [4, 3, 0, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 9, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 10, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 10, slots: [4, 3, 2, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 11, slots: [4, 3, 3, 0, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 12, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
          { cantrips: 4, known: null, prepared: 13, slots: [4, 3, 3, 1, 0, 0, 0, 0, 0] },
        ],
      },
    },
  },
};
