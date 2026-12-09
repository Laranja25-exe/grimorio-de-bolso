import type { BookOptionList, Edition } from "@dnd/content-schema";

/**
 * Quantas opções de cada lista o personagem tem em cada nível da classe (M33). As listas em si
 * (nomes e textos) vêm do livro do jogador; aqui ficam só os números das regras, conferidos nos
 * livros de referência (18/11/2026):
 * - Invocações Místicas: coluna "Invocações Conhecidas" (LdJ 2014) e "Invocações" (LdJ 2024) da
 *   tabela do Bruxo.
 * - Metamagia: 2014 "duas … outra no 10° e 17° nível"; 2024 "duas … mais duas no nível 10 … e 17".
 * - Manobras (Mestre da Batalha): "três manobras … duas adicionais no 7°, 10° e 15° nível" (2014 e 2024).
 * - Disciplinas Elementais (Caminho dos Quatro Elementos, 2014): "Sintonia Elemental e uma outra …
 *   uma adicional no 6°, 11° e 17° nível" — a Sintonia conta entre as escolhidas.
 * `counts`: [nível da classe, total conhecido a partir desse nível].
 */
export const OPTION_LIST_RULES: Record<
  Edition,
  Partial<Record<BookOptionList["kind"], { classId: string; counts: Array<[number, number]> }>>
> = {
  "2014": {
    invocations: {
      classId: "warlock",
      counts: [
        [2, 2],
        [5, 3],
        [7, 4],
        [9, 5],
        [12, 6],
        [15, 7],
        [18, 8],
      ],
    },
    metamagic: {
      classId: "sorcerer",
      counts: [
        [3, 2],
        [10, 3],
        [17, 4],
      ],
    },
    maneuvers: {
      classId: "fighter",
      counts: [
        [3, 3],
        [7, 5],
        [10, 7],
        [15, 9],
      ],
    },
    disciplines: {
      classId: "monk",
      counts: [
        [3, 2],
        [6, 3],
        [11, 4],
        [17, 5],
      ],
    },
  },
  "2024": {
    invocations: {
      classId: "warlock",
      counts: [
        [1, 1],
        [2, 3],
        [5, 5],
        [7, 6],
        [9, 7],
        [12, 8],
        [15, 9],
        [18, 10],
      ],
    },
    metamagic: {
      classId: "sorcerer",
      counts: [
        [2, 2],
        [10, 4],
        [17, 6],
      ],
    },
    maneuvers: {
      classId: "fighter",
      counts: [
        [3, 3],
        [7, 5],
        [10, 7],
        [15, 9],
      ],
    },
  },
};
