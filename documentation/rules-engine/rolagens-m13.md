# Rolagens (marco M13)

## Motor (`character/rolls.ts`)

| Função                                   | O que faz                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `checkContext(state, pack, sheet, alvo)` | Calcula o modificador (com a explicação) e as fontes de vantagem e desvantagem de um teste: perícia, resistência, teste de atributo ou iniciativa |
| `rollCheck(ctx, manual, rng)`            | Rola o d20 (dois dados com vantagem ou desvantagem), registra o dado usado e o 20 ou 1 natural, e diz o motivo do modo                            |
| `resolveMode`                            | Qualquer vantagem com qualquer desvantagem se anulam, nas duas edições. Não acumulam                                                              |
| `rollFree(expr, rng)`                    | Expressões livres: `2d6+3`, `1d100`, `4d6kh3` (mantém os 3 maiores)                                                                               |

- **Teste de atributo puro:** a ficha ganhou `abilityChecks`, que é o modificador mais a meia proficiência quando ela existe (Versatilidade, Atletismo Extraordinário).
- **Condições:** no M15, elas entram pelas fontes de vantagem e desvantagem do `checkContext`, o mesmo caminho da escolha manual de agora.
- **Aleatoriedade:** `CryptoRng` no app (amostragem por rejeição, sem viés). Nos testes, o dado é controlado: cada teste diz o que o dado "tira".
- **Animação:** é opcional e pode ser desligada no painel. Ela também respeita a opção "reduzir movimento" do sistema. A animação começa depois que o resultado já foi decidido e gravado, e nunca o determina.

## Histórico (`profile.db` v2, tabela `rolls`)

O prompt mestre pede "histórico pessoal e compartilhado com controles de privacidade". No app local, essa regra virou o seguinte:

- **Pessoal:** todas as rolagens de um personagem, inclusive as privadas.
- **Compartilhado:** as rolagens do perfil inteiro, de todos os personagens, **sem as privadas**. É o que alguém vê ao olhar o histórico do perfil.
- **Privacidade:** a opção "Rolagens privadas" marca as próximas rolagens daquele personagem. Também é possível limpar o histórico do personagem ou do perfil, sempre com confirmação.
- **Limite:** o banco guarda as **1000** rolagens mais recentes por perfil. As rolagens de um personagem somem quando ele é excluído.
- **Migração:** a migração v1 → v2 roda com backup verificado antes, e um teste confirma que um banco antigo com personagem sobe sem perder nada.
