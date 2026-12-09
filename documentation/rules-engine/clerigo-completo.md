# Clérigo completo (0.5.10)

As regras foram conferidas nos Livros do Jogador em português:

- **2014:** cap. 3, Clérigo e Domínio da Vida.
- **2024:** cap. 3, Clérigo e Domínio da Vida.

## Classe

| Característica        | 2014                                                                                                                                                 | 2024                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Canalizar Divindade   | 1 uso no 2º, 2 no 6º, 3 no 18º. Volta no descanso curto.                                                                                             | 2, 3, 4 usos. Volta 1 no descanso curto.                                                                                                    |
| Expulsar Mortos-Vivos | Ação com a CD de magia. Do 5º ao 17º, o resumo mostra o ND destruído (1/2, 1, 2, 3, 4).                                                              | Ação com a CD de magia. Fulminar (5º): rola d8 iguais à Sabedoria (mín. 1).                                                                 |
| Centelha Divina       | —                                                                                                                                                    | 1d8 + Sabedoria; 2d8 no 7º, 3d8 no 13º, 4d8 no 18º. Mostra a CD de magia.                                                                   |
| Intervenção Divina    | Ação. Rola d100 e dá certo com resultado até o nível de Clérigo. No 20º, funciona sem rolar. Os 7 dias depois de a divindade intervir ficam na mesa. | 1 por descanso longo: conjura uma magia de Clérigo de até 5º círculo sem espaço. A Maior (Desejo) fica na mesa.                             |
| Golpes Abençoados     | —                                                                                                                                                    | Escolha no 7º: Golpe Divino (opção de +1d8 no ataque com arma; 2d8 no 14º) ou Conjuração Poderosa (Sabedoria no dano de truque de Clérigo). |
| Ordem Divina          | —                                                                                                                                                    | O Taumaturgo ganha um truque de Clérigo a mais.                                                                                             |

## Domínio da Vida

| Característica       | O que a ficha faz                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| Discípulo da Vida    | Magia de cura com espaço: soma 2 + o círculo do espaço. O resultado da magia explica a conta.           |
| Preservar a Vida     | Ação. Mostra o total de 5 × o nível de Clérigo para dividir.                                            |
| Curandeiro Abençoado | Ao conjurar uma cura, o resultado avisa quantos PV você recupera se curou outra criatura (2 + círculo). |
| Golpe Divino (2014)  | Opção de +1d8 radiante no ataque com arma (2d8 no 14º).                                                 |
| Cura Suprema         | A cura vira o valor máximo dos dados.                                                                   |

## Também nesta versão

- **Druida 2024:**
  - O Xamã ganha o truque a mais.
  - Falar com Animais fica sempre preparada pelo Idioma Druídico.
  - A Ordem Primal deixou de aparecer como parcial.
- **Opções escolhidas recebem o nível da classe dona.** Assim, efeitos que crescem por nível funcionam também dentro de uma escolha.

## Motor

Efeitos novos no esquema:

- `extra_cantrips`
- `heal_bonus`
- `heal_maximize`
- `self_heal_on_heal`
- `weapon_extra_damage`
- `cantrip_damage_ability`

Campos novos no `resource_action`:

- `expr`: dados pelo nível ou pelo modificador, mais um atributo.
- `pool`: total a dividir pelo nível.
- `dcFrom`: mostra a CD de magia da classe.
- `successAtMostLevel`: a rolagem dá certo com resultado até o nível da classe.

Uma ação repetida num nível maior substitui a anterior (é o caso de Expulsar → Destruir Mortos-Vivos).

## Testes

- `packages/rules-engine/tests/cleric.test.ts` (9 testes).
- `apps/desktop/src/features/combat/cleric.test.tsx` (1 teste).
