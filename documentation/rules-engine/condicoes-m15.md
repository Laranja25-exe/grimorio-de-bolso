# Condições e Exaustão (marco M15)

## Onde fica cada coisa

| Peça                                                                             | Arquivo                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------ |
| Regras de cada condição, por edição, e Exaustão por nível                        | `rules-engine/src/rulesets/conditions.ts`  |
| Condições ativas (marcadas e trazidas por outras); adicionar, remover e Exaustão | `rules-engine/src/character/conditions.ts` |
| Efeitos nos valores (deslocamento, PV máximos, penalidade de 2024, passivos)     | `derive.ts`                                |
| Efeitos nas rolagens (vantagem, desvantagem, falha automática)                   | `rolls.ts` (`checkContext`)                |
| Painel na ficha                                                                  | `apps/desktop/src/features/conditions`     |

**Fontes:** Apêndice A do LdJ 2014 e Glossário de Regras do LdJ 2024, nos livros de referência. Os resumos mostrados na ficha são escritos pelo app, sem copiar o texto dos livros.

**Ficha:** os campos novos são `conditions` (sem repetição, com nota livre de duração ou origem) e `exhaustion` (de 0 a 6). Fichas antigas continuam válidas.

## O que cada condição faz na ficha

| Condição (2014 / 2024)          | Efeito automático                                                                  | Diferença entre edições                                                |
| ------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Envenenado                      | desvantagem em testes de atributo e na iniciativa; passivos −5                     | —                                                                      |
| Amedrontado                     | igual ao Envenenado, com a nota "enquanto a fonte do medo estiver à vista"         | —                                                                      |
| Agarrado / **Imobilizado**      | deslocamento 0                                                                     | —                                                                      |
| Impedido / **Contido**          | deslocamento 0; desvantagem em resistência de Destreza                             | —                                                                      |
| Paralisado, Petrificado         | trazem Incapacitado; falha automática em resistências de FOR e DES; deslocamento 0 | —                                                                      |
| Atordoado                       | traz Incapacitado; falha automática em FOR e DES                                   | 2014: não se move (deslocamento 0); **2024: não perde o deslocamento** |
| Inconsciente                    | traz Caído e Incapacitado; falha automática em FOR e DES; deslocamento 0           | —                                                                      |
| Incapacitado                    | —                                                                                  | **2024: desvantagem na iniciativa**                                    |
| Invisível                       | —                                                                                  | **2024: vantagem na iniciativa**                                       |
| Cego, Surdo, Enfeitiçado, Caído | só o resumo: o efeito nas rolagens depende da situação ou dos ataques              | —                                                                      |

- **Ataques:** vantagem e desvantagem nos ataques (Envenenado, Caído, Cego, Invisível…) já estão nas regras e entram em ação com os ataques, no M17.
- **Condição trazida por outra:** aparece na ficha como "por Paralisado". Ela só sai quando sai a condição de origem.
- **Ao sair de Inconsciente:** o personagem continua Caído. O LdJ 2024 diz isso com todas as letras. Em 2014 ele "fica caído", e só levantar encerra essa condição.
- **Repetição:** uma condição não acumula consigo mesma, e adicioná-la de novo é recusado.
- **Amedrontado:** o app aplica a desvantagem sempre, com a nota "enquanto a fonte do medo estiver à vista". Quando a fonte some de vista, o jogador remove a condição ou usa a escolha manual de vantagem.

## Exaustão

| Nível | 2014 (cumulativa)                                   | 2024                                         |
| ----- | --------------------------------------------------- | -------------------------------------------- |
| 1     | desvantagem em testes de habilidade (e passivos −5) | −2 em todo Teste de D20; deslocamento −1,5 m |
| 2     | + deslocamento à metade                             | −4; −3 m                                     |
| 3     | + desvantagem em ataques e resistências             | −6; −4,5 m                                   |
| 4     | + PV máximos à metade (os PV atuais acompanham)     | −8; −6 m                                     |
| 5     | + deslocamento 0                                    | −10; −7,5 m                                  |
| 6     | morte                                               | morte                                        |

- **Penalidade de 2024:** entra como contribuição explicada em perícias, resistências, testes de atributo e iniciativa, com a origem "Exaustão (nível N)".
- **Decisão:** essa penalidade **não** entra nos valores passivos. O livro diz que ela reduz o _resultado de um Teste de D20_, e o passivo não é rolado. É uma decisão reversível, registrada aqui.
- **Descanso longo:** tira 1 nível nas duas edições. Em 2014, só se o personagem tiver comido e bebido; a tela de descanso avisa.
- **Nível 6:** pede confirmação e marca o personagem como morto. Os testes contra a morte entram no M16.

## Valores passivos

Os dois livros mandam somar 5 com vantagem e subtrair 5 com desvantagem nos testes de Percepção, Investigação e Intuição. O app aplica isso a partir das condições e da Exaustão de 2014, com a origem na explicação.
