# Bardo completo (0.5.9)

As regras foram conferidas nos Livros do Jogador em português:

- **2014:** cap. 3, Bardo e Colégio do Conhecimento.
- **2024:** cap. 3, Bardo e Colégio do Conhecimento.

## O que a ficha faz

| Característica                           | 2014                                                                                                                    | 2024                                                                                                |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Inspiração de Bardo                      | Dado d6, d8 no 5º, d10 no 10º e d12 no 15º. "Dar Inspiração de Bardo" gasta um uso e ocupa a ação bônus em combate.     | O mesmo.                                                                                            |
| Fonte de Inspiração                      | Volta no descanso curto.                                                                                                | Volta no descanso curto. Também dá para gastar um espaço de magia (sem ação) para recuperar um uso. |
| Canção do Descanso                       | No descanso curto, quem gastou Dados de Vida rola mais 1d6 (d8 no 9º, d10 no 13º, d12 no 17º). Esse valor entra nos PV. | —                                                                                                   |
| Inspiração Superior                      | Ao rolar iniciativa sem nenhum uso, recupera 1.                                                                         | Ao rolar iniciativa, recupera até ter 2.                                                            |
| Palavras de Interrupção                  | Reação. Gasta um uso e rola o dado.                                                                                     | O mesmo.                                                                                            |
| Perícia Inigualável                      | Gasta um uso e rola o dado.                                                                                             | Rola o dado e pergunta se deu certo. Só gasta o uso se der certo.                                   |
| Palavras de Criação                      | —                                                                                                                       | Palavra de Poder: Matar e Palavra de Poder: Salvar ficam sempre preparadas.                         |
| Contra-Encantamento / Canção de Proteção | Na mesa.                                                                                                                | Na mesa.                                                                                            |

**Conjuração:** a característica "Conjuração" deixou de aparecer como pendente em todas as classes. A conjuração está no motor desde o M19.

## Motor (genérico, para as próximas classes)

- **`resource_action`:** uma ação que gasta um recurso. Ela define o que ocupa no turno, se rola o dado do recurso e quando o uso é gasto ("sempre" ou "só se der certo").
  - A ficha mostra essas ações em `sheet.classActions`.
  - `performClassAction` gasta o uso e, em combate, a ação, a ação bônus ou a reação.
- **`initiative_restore`:** devolve usos de um recurso ao rolar iniciativa (`initiativeRefresh`). A aba Combate aplica isso ao começar o combate.
- **`song_of_rest`:** dá o dado extra no descanso curto. É usado pelo `planShortRest(…, songRoll)`.
- **`slot_to_resource`:** troca um espaço de magia por um uso do recurso (`slotToResource`).
- **`always_prepared`:** deixa magias sempre preparadas, dadas por uma característica de classe.
- **Dado do recurso:** os recursos de classe aceitam um dado (`die`) pelo nível. Antes só os Dados de Superioridade tinham.

## Interface

- **Aba Combate, bloco "Ações de classe":**
  - nome, o que ocupa no turno, usos restantes e dado;
  - um resumo curto, escrito por nós (não é o texto do livro);
  - o botão "Usar".

  Na Perícia Inigualável 2024, o bloco pergunta "Deu certo?" antes de gastar.

- **Fonte de Inspiração 2024:** escolha do círculo do espaço que será gasto e o botão de recuperar.
- **Descanso curto:** a Canção do Descanso aparece depois do primeiro Dado de Vida gasto. Dá para rolar no app ou digitar o valor do dado físico.

## Testes

- `packages/rules-engine/tests/bard.test.ts` (7 testes).
- `apps/desktop/src/features/combat/bard.test.tsx` (1 teste): dar a Inspiração e usar Palavras de Interrupção pela interface.
