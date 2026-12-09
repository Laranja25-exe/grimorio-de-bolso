# Combate e modo de jogo (marco M17)

## Ataques — `rules-engine/src/character/attacks.ts`

| Ataque                               | Acerto                                                       | Dano                                                                                          | Fonte                                                    |
| ------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Desarmado                            | FOR + bônus de proficiência                                  | 1 + FOR, Contundente                                                                          | LdJ 2014 cap. 9; LdJ 2024 glossário ("Ataque Desarmado") |
| Desarmado com Artes Marciais (Monge) | o melhor entre FOR e DES + proficiência                      | dado da tabela + o mesmo atributo; 2014: d4/d6/d8/d10 (níveis 1/5/11/17); 2024: d6/d8/d10/d12 | tabelas do Monge (SRD 5.1 e 5.2)                         |
| Personalizado ("Ajuste manual")      | atributo escolhido + proficiência (se marcada) + bônus extra | dados digitados + atributo (opcional)                                                         | definido pelo jogador até o inventário (v0.4)            |

- **Crítico:** acontece com 20 natural, ou com 19–20 (Crítico Aprimorado) e 18–20 (Crítico Superior) do Campeão, nas duas edições. Vale para os ataques com arma, o desarmado incluído. No dano crítico, **todos os dados são jogados duas vezes** e os modificadores entram uma vez só. O 1 de dano fixo do desarmado não dobra.
- **1 natural:** o ataque erra automaticamente.
- **Condições:** a vantagem e a desvantagem no ataque vêm delas: Envenenado, Caído, Cego, Impedido/Contido, Amedrontado e Invisível; em 2024 também Imobilizado, com a nota "contra quem não seja o imobilizador". A Exaustão também entra: em 2014, nível 3 ou mais dá desvantagem; em 2024, tira 2 por nível no bônus.
- **Incapacitado:** o personagem não ataca. O motivo aparece na tela, por exemplo "Inconsciente: sem ações…".
- **Dano rolado:** nunca fica abaixo de 0.
- **Dados de dano personalizados:** só NdM e números. "Manter maiores" (kh/kl) é recusado.

## Combate — `rules-engine/src/character/combat.ts`

Não há mapa nem grade. O app acompanha o turno **deste** personagem; a ordem entre os combatentes fica com o mestre.

- **Começar:** com a iniciativa rolada pelo app (que considera condições e Exaustão) ou digitada.
- **Cada turno:** ação, ação bônus e reação, com a opção de desfazer uma marcação. Incapacitado não usa nenhuma das três.
- **Movimento:** em metros, nunca acima do deslocamento atual. Com deslocamento 0, o personagem não anda.
- **Encerrar turno:** passa para a próxima rodada, renova os usos e desconta 1 rodada de cada condição com duração. As que chegam a 0 terminam e aparecem na mensagem.
- **Teste contra a morte:** com 0 PV, o painel lembra de rolar o teste no início do turno.
- **Gravação:** o combate fica salvo na ficha (`combat`). Se o app fechar no meio da luta, nada se perde.

## Modo de jogo

Um botão no cabeçalho da ficha alterna entre a ficha completa e o modo de jogo. A escolha fica salva no perfil (preferência `sheet-view`).

- **O que mostra:** CA, iniciativa, deslocamento, Percepção passiva, PV com Dano e cura, combate, ataques, condições, recursos e descansos.
- **É a mesma ficha:** grava pelo mesmo caminho e passa pelas mesmas validações. Só a criação e a edição de ataques ficam na aba Combate.
- **Painel de rolagens (B-13):** dados avulsos, expressão, opções e histórico ficam recolhidos em "Dados avulsos, opções e histórico", nos dois modos.

## Fora deste marco

- Armas e armaduras do inventário: v0.4.
- Magias de ataque: v0.4.
- Resistências e vulnerabilidades a tipos de dano: entram junto com as fontes delas (itens, raças e magias, na v0.4).
- Cobertura, alcance e ataque de oportunidade: dependem de posição. Sem grade, ficam a cargo da mesa, usando o bônus extra ou a vantagem e desvantagem manual.
