# Bárbaro completo (0.5.8)

As regras foram conferidas nos Livros do Jogador em português: 2014, cap. 3, Bárbaro e Caminho do Furioso; 2024, cap. 3, Bárbaro e Trilha do Berserker.

## O que a ficha faz sozinha

| Característica                      | 2014                                                                                                                                           | 2024                                                                                                                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Fúria**                           | A ficha guarda o estado da Fúria. Ela dura 10 rodadas. Dano de Fúria +2/+3/+4 (níveis 1/9/16) nos ataques corpo a corpo com arma usando Força. | Dura até 10 minutos (100 rodadas). O mesmo Dano da Fúria, em qualquer ataque com Força (arma ou desarmado).                                                                 |
| **Ataque Descuidado / Imprudente**  | Botão em combate. Dá vantagem nos ataques corpo a corpo com Força na rodada.                                                                   | O mesmo, para ataques com Força.                                                                                                                                            |
| **Crítico Brutal**                  | +1 dado da arma no crítico corpo a corpo (2 dados no 13º, 3 no 17º).                                                                           | —                                                                                                                                                                           |
| **Golpe Brutal**                    | —                                                                                                                                              | Só aparece com o Ataque Imprudente ligado. Tira a vantagem daquele ataque e soma 1d10 (2d10 no 17º). Lista os efeitos permitidos pelo nível (dois efeitos a partir do 17º). |
| **Fúria Implacável**                | CD 10, +5 a cada uso. No sucesso, volta com 1 PV.                                                                                              | O mesmo, mas volta com 2 × o nível de Bárbaro.                                                                                                                              |
| **Força Indomável**                 | Testes de Força.                                                                                                                               | Testes e salvaguardas de Força.                                                                                                                                             |
| **Fúria Persistente**               | A Fúria não acaba sozinha.                                                                                                                     | Até 10 minutos. Recupera todas as Fúrias uma vez por descanso longo.                                                                                                        |
| **Frenesi**                         | Opção ao entrar em Fúria. Ao terminar a Fúria, dá +1 nível de Exaustão.                                                                        | Em Fúria e com o Ataque Imprudente ligado, opção de somar d6s iguais ao Dano da Fúria.                                                                                      |
| **Fúria Inconsciente / Irracional** | Amedrontado e Enfeitiçado ficam suspensos.                                                                                                     | Amedrontado e Enfeitiçado terminam ao entrar em Fúria.                                                                                                                      |
| **Presença Intimidante**            | CD = 8 + proficiência + Carisma.                                                                                                               | CD = 8 + Força + proficiência. Um uso por descanso longo.                                                                                                                   |

### Enquanto a Fúria está ativa

- Os efeitos marcados "em Fúria" passam a valer sem o jogador marcar nada: a resistência a concussão, cortante e perfurante e a vantagem em testes e resistências de Força.
- O código fica em `collect`, pela lista `RAGE_WHENS`.

### Entrar em Fúria (`startRage`)

- Gasta um uso de Fúria.
- Ocupa a ação bônus quando há combate.
- Encerra a Concentração.
- É recusado com armadura pesada, com Incapacitado e quando não há mais usos.

### Quando a Fúria acaba

- Ao vestir armadura pesada.
- A 0 PV, a menos que a Fúria Implacável ofereça a salvaguarda.
- Com Incapacitado (2024) ou Inconsciente (2014).
- No fim das rodadas.
- Em qualquer descanso.

Em Fúria, não dá para conjurar magias (`castSpell` recusa).

## Na mesa (a ficha só mostra)

- Bote Instintivo.
- Retaliação.
- A parte de surpresa do Instinto Selvagem 2014.
- Usar Força nas perícias com o Conhecimento Primordial 2024.
- Estender a Fúria 2024 a cada turno.
- O fim antecipado da Fúria 2014 quando o turno passa sem atacar nem sofrer dano.

## Estado

- `rage: { rounds, frenzy } | null`
- `relentlessUses`: zera em qualquer descanso.
- `combat.recklessRound`: a vantagem vale enquanto `round === recklessRound`. O aviso de que "ataques contra você têm vantagem" aparece na mesma rodada.

## Correções junto

- **Ataques com opções ligadas:** o Golpe Poderoso do Mestre de Armas Grandes era aplicado duas vezes (−10/+20). Agora é aplicado uma vez a partir da linha da ficha.
- **Rodada na ficha temática:** a classe `.tk-round` colidia com a dos botões redondos e desmontava o "Rodada N". Ela passou a se chamar `.tk-combat-round`.

## Testes

- `packages/rules-engine/tests/barbarian.test.ts` (15 testes).
- `apps/desktop/src/features/combat/rage.test.tsx` (2 testes): Fúria, Ataque Descuidado com vantagem, e Fúria Implacável pela interface.
