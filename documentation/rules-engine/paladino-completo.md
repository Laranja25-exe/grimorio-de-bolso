# Paladino completo (0.5.15)

Data: 04/12/2026. Conferido nos Livros do Jogador 2014 e 2024 em português. Só números de regra no código.

## Motor

- `resource_action.slotDice { sides, base, max, bonus? }`: gasta um espaço de magia à escolha e rola `base + (círculo − 1)` dados, até `max`. O `bonus` soma +1 dado.
  - `performClassAction(…, { slotLevel, pack })` gasta o espaço com `adjustSlot` e recusa espaço sem uso livre.
  - `slotDiceExpr` monta a expressão.
- `resource_action.spendPoints`: o jogador escolhe quantos pontos gastar (Cura pelas Mãos). O painel tem "Em você" para aplicar a cura na ficha.
- `weapon_extra_damage`:
  - `melee`: só corpo a corpo;
  - `unarmed`: inclui o desarmado em 2024;
  - `always`: já entra no dano da linha, sem botão.

## 2014

| Característica               | Na ficha                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sentido Divino               | 1 + Car usos (descanso longo), ação                                                                                                                                                                           |
| Cura pelas Mãos              | 5 × nível, ação, pontos à escolha; doença ou veneno 5                                                                                                                                                         |
| Conjuração                   | já existia (meio conjurador); marcada completa                                                                                                                                                                |
| Destruição Divina            | espaço à escolha: 2d8 (1º) +1d8/círculo, máx. 5d8; +1d8 corruptor/morto-vivo                                                                                                                                  |
| Saúde Divina                 | mesa (o app não tem doenças)                                                                                                                                                                                  |
| Aura de Proteção             | já existia (+Car nas resistências, mín. +1)                                                                                                                                                                   |
| Aura de Coragem              | imune a Amedrontado; aliados na mesa                                                                                                                                                                          |
| Destruição Divina Aprimorada | +1d8 radiante sempre, corpo a corpo                                                                                                                                                                           |
| Toque Purificador            | Car usos, ação                                                                                                                                                                                                |
| Aprimoramentos de Aura       | mesa (alcance)                                                                                                                                                                                                |
| Devoção                      | magias de juramento; Arma Sagrada (parcial: o +Car no ataque é da mesa); Expulsar o Profano (CD de magia); Aura de Devoção (imune a Enfeitiçado); Pureza de Espírito na mesa; Halo Sagrado (1/descanso longo) |

## 2024

| Característica         | Na ficha                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mãos Consagradas       | 5 × nível, Ação Bônus, pontos à escolha; tirar Envenenado 5                                                                                            |
| Destruição do Paladino | Destruição Divina sempre preparada; 1 sem espaço (2d8)                                                                                                 |
| Canalizar Divindade    | 2 (3 no 11º), um volta no descanso curto; Sentido Divino (Ação Bônus)                                                                                  |
| Montaria Fiel          | Convocar Montaria sempre preparada; 1 sem espaço                                                                                                       |
| Repudiar Inimigos      | Canalizar Divindade, CD de magia                                                                                                                       |
| Aura de Coragem        | imune a Amedrontado                                                                                                                                    |
| Golpes Radiantes       | +1d8 radiante sempre, corpo a corpo e desarmado                                                                                                        |
| Toque Restaurador      | 5 pontos por condição                                                                                                                                  |
| Aura Expandida         | mesa                                                                                                                                                   |
| Devoção                | magias; Arma Sagrada (parcial); Aura de Devoção (imune a Enfeitiçado); Destruição Protetora na mesa; Resplendor Sagrado (1/descanso longo, Ação Bônus) |

## Testes

`packages/rules-engine/tests/paladin.test.ts` (10 casos):

- dados da Destruição por círculo e com o bônus;
- gasto e recusa do espaço;
- pontos da Cura pelas Mãos;
- usos e CD;
- +1d8 no dano da espada longa só a partir do 11º;
- imunidades;
- magias sempre preparadas (2024);
- Canalizar Divindade 2/3.
