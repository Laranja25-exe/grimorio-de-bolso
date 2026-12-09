# Recursos e descansos (marco M14)

## Onde fica cada coisa

| Peça                                                                                              | Arquivo                                                            |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Efeito `resource` (máximo e recuperação)                                                          | `packages/content-schema`                                          |
| Recursos de cada classe                                                                           | `packages/content-srd/src/2014/resources.ts` e `2024/resources.ts` |
| Cálculo do máximo e do disponível (`sheet.resources`, `sheet.hitDice`)                            | `rules-engine/src/character/derive.ts`                             |
| Usar, recuperar e descansar (`spendResource`, `restoreResource`, `planShortRest`, `planLongRest`) | `rules-engine/src/character/rest.ts`                               |
| Painel e tela de descanso                                                                         | `apps/desktop/src/features/resources`                              |

- **O que a ficha guarda:** só o que foi **gasto** (`resources`, `hitDiceSpent`). O máximo é sempre recalculado. Assim, ao subir de nível, os usos novos já aparecem disponíveis. Fichas antigas continuam válidas, porque os campos novos começam vazios.
- **Máximo:** vem de uma de três fontes:
  - a tabela da classe pelo **nível da classe** (`null` = ilimitado);
  - um modificador de atributo, com mínimo;
  - o nível × um fator, como Cura pelas Mãos (nível × 5).

  A ficha explica a conta, como em qualquer outro valor.

- **Usar sem usos disponíveis:** é recusado. Cada uso e cada recuperação ficam registrados no histórico do personagem.

## Recursos implementados

| Recurso                            | 2014                                                               | 2024                                                       |
| ---------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Fúria                              | 2/3/4/5/6 (níveis 1/3/6/12/17), ilimitada no 20; só no longo       | mesma tabela, sem ilimitada; **1 no curto**, tudo no longo |
| Inspiração de Bardo                | CAR (mín. 1); longo; **curto a partir do 5** (Fonte de Inspiração) | igual                                                      |
| Canalizar Divindade (Clérigo)      | 1/2/3 (níveis 2/6/18); curto ou longo                              | 2/3/4 (níveis 2/6/18); **1 no curto**                      |
| Canalizar Divindade (Paladino)     | 1 (Juramento, nível 3); curto ou longo                             | 2/3 (níveis 3/11); **1 no curto**                          |
| Forma Selvagem                     | 2; curto ou longo; ilimitada no 20 (Arquidruida)                   | 2/3/4 (níveis 2/6/17); **1 no curto**                      |
| Retomar / Recuperar o Fôlego       | 1; curto ou longo                                                  | 2/3/4 (níveis 1/4/10); **1 no curto**                      |
| Surto de Ação                      | 1, 2 no 17; curto ou longo                                         | igual                                                      |
| Indomável                          | 1/2/3 (níveis 9/13/17); longo                                      | igual                                                      |
| Chi / Pontos de Foco               | = nível de monge; curto ou longo                                   | igual                                                      |
| Sentido Divino                     | 1 + CAR; longo                                                     | (virou opção de Canalizar Divindade)                       |
| Cura pelas Mãos / Mãos Consagradas | nível × 5 pontos; longo                                            | igual                                                      |
| Toque Purificador                  | CAR (mín. 1); longo                                                | —                                                          |
| Pontos de Feitiçaria               | = nível de feiticeiro; longo                                       | igual                                                      |
| Feitiçaria Inata                   | —                                                                  | 2; longo                                                   |
| Recuperação Arcana                 | 1 por dia, volta no longo                                          | 1; longo                                                   |
| Golpe de Sorte                     | 1; curto ou longo                                                  | igual                                                      |

**Fontes:**

- **Números:** tabelas de classe dos dois Livros do Jogador do usuário e o campo `class_specific` do 5e-database (SRD 5.1 e 5.2).
- **Recuperação:** texto de cada característica nos livros, por exemplo:
  - 2024 Fúria: "recupera um uso gasto ao completar um Descanso Curto";
  - 2014 Sentido Divino: "1 + seu modificador de Carisma".
- **Fonte de Inspiração de 2014:** o texto está faltando na extração de teste, e a regra veio do SRD 5.1.

**Ainda não implementados** (anotados no BACKLOG como B-14): os recursos de subclasse, como Integridade do Corpo, Recuperação Natural e Sorte do Próprio Obscuro, e os espaços de magia de pacto, que entram com as magias na v0.4.

## Descansos

|                          | 2014                                                                                   | 2024                                     |
| ------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------- |
| Curto: cada dado de vida | dado + CON, **mínimo 0**                                                               | dado + CON, **mínimo 1**                 |
| Curto: exige 1 PV        | não (o livro só exige para o longo)                                                    | **sim**                                  |
| Longo                    | todos os PV; dados de vida até **metade do total (mínimo 1)**, arredondando para baixo | todos os PV e **todos** os dados de vida |
| Longo: exige 1 PV        | sim                                                                                    | sim                                      |
| PV temporários           | acabam no longo                                                                        | igual                                    |
| Recursos                 | curto: o que a característica diz; longo: tudo                                         | igual                                    |

- **Mínimo de 1 dado em 2014:** o texto em português dá só o exemplo "8 dados → 4". O mínimo de 1 dado vem do SRD 5.1 ("minimum of one die").
- **Dados de tamanhos diferentes:** só acontece com multiclasse, na v0.4. Nesse caso, o longo de 2014 recupera primeiro os dados maiores.

**Tela de descanso:**

- mostra uma prévia "antes → depois" e só grava ao clicar em "Concluir";
- no curto, os dados de vida são gastos um a um, pelo dado do app ou com o valor de um dado físico, e há como desfazer o último;
- com 0 PV, mostra o motivo da recusa e desativa o botão de concluir.

**A exaustão no descanso longo** (−1 nível) entra no M15, junto com a condição Exaustão.
