# Multiclasse (marco M20)

Regras conferidas no LdJ 2014 (cap. 6, "Multiclasse", p. 165) e no LdJ 2024 (cap. 2, "Multiclasse", p. 44–45, e o quadro "Como um Personagem Multiclasse" de cada classe no cap. 3).

## Pré-requisito

É preciso ter **13** no atributo primário da **nova** classe e de **todas as atuais**. Nas duas edições a tabela é a mesma, e o app usa os `primaryAbilities` de cada classe:

| Classe                                      | Exige                    |
| ------------------------------------------- | ------------------------ |
| Bárbaro                                     | Força                    |
| Bardo, Bruxo, Feiticeiro                    | Carisma                  |
| Clérigo, Druida                             | Sabedoria                |
| Guerreiro                                   | Força **ou** Destreza    |
| Ladino                                      | Destreza                 |
| Mago                                        | Inteligência             |
| Monge, Patrulheiro (2014) / Guardião (2024) | Destreza **e** Sabedoria |
| Paladino                                    | Força **e** Carisma      |

O valor conferido é o valor final do atributo, com raça, antecedente e aumentos. Se faltar, o app recusa e explica: "Multiclasse com Guerreiro exige Força 13 ou Destreza 13 (você tem Força 12, Destreza 12)." Uma ficha importada que quebre a regra recebe o erro `multiclass-prerequisite`.

## O que muda

| Regra                | Como o app aplica                                                                                                                                                                                                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nível e proficiência | pelo **nível total** do personagem                                                                                                                                                                                                                                                                             |
| PV                   | o máximo do dado só no 1º nível do personagem (primeira classe). A nova classe começa com rolagem ou valor fixo, como qualquer nível depois do 1º                                                                                                                                                              |
| Dados de vida        | separados por tipo (5d8 + 3d10); tipos iguais se somam                                                                                                                                                                                                                                                         |
| Resistências         | só as da primeira classe                                                                                                                                                                                                                                                                                       |
| Proficiências        | só as da tabela de multiclasse da nova classe (abaixo), com a origem "Guerreiro (multiclasse)" na explicação                                                                                                                                                                                                   |
| Características      | as de cada nível da classe, pelo nível **na classe**. Recursos repetidos (Canalizar Divindade) ficam com o maior máximo, sem somar usos                                                                                                                                                                        |
| Classe de Armadura   | só uma fórmula vale por vez: o app usa a melhor (ex.: Defesa sem Armadura de Bárbaro e de Monge não se somam)                                                                                                                                                                                                  |
| Magias               | cada classe tem suas próprias magias conhecidas ou preparadas, CD e ataque. Com duas ou mais classes que conjuram, os espaços vêm da tabela de multiclasse (classes completas + metade de Paladino e Patrulheiro/Guardião; 2014 arredonda para baixo, 2024 para cima). O Bruxo mantém a Magia de Pacto à parte |
| Truques              | crescem pelo nível do personagem                                                                                                                                                                                                                                                                               |

### Proficiências da multiclasse

| Classe      | 2014                                                                 | 2024                                                       |
| ----------- | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| Bárbaro     | escudos, armas simples e marciais                                    | escudos, armas marciais                                    |
| Bardo       | armadura leve, 1 perícia qualquer, 1 instrumento                     | igual                                                      |
| Bruxo       | armadura leve, armas simples                                         | armadura leve                                              |
| Clérigo     | armaduras leve e média, escudos                                      | igual                                                      |
| Druida      | armaduras leve e média, escudos                                      | armadura leve, escudos                                     |
| Feiticeiro  | —                                                                    | —                                                          |
| Guerreiro   | armaduras leve e média, escudos, armas simples e marciais            | armaduras leve e média, escudos, armas marciais            |
| Ladino      | armadura leve, 1 perícia da lista, ferramentas de ladrão             | igual                                                      |
| Mago        | —                                                                    | —                                                          |
| Monge       | armas simples, espadas curtas                                        | —                                                          |
| Paladino    | armaduras leve e média, escudos, armas simples e marciais            | armaduras leve e média, escudos, armas marciais            |
| Patrulheiro | armaduras leve e média, escudos, armas simples e marciais, 1 perícia | armaduras leve e média, escudos, armas marciais, 1 perícia |

Em 2024 as armas simples não aparecem porque toda classe inicial já as dá.

## Subir de nível

A tela de subir de nível pergunta **em qual classe subir**:

- uma das atuais (por padrão, a última em que o personagem entrou);
- ou uma **nova classe**. A lista mostra quais não cumprem o pré-requisito e por quê.

Ao entrar numa nova classe, a tela mostra:

- os pré-requisitos atendidos;
- as proficiências ganhas;
- o aviso de que as resistências não mudam;
- as escolhas da multiclasse (perícia do Ladino, por exemplo);
- a subclasse, quando ela vem no 1º nível (Clérigo, Feiticeiro e Bruxo de 2014).

Na ficha, cada classe tem o próprio "Voltar um nível de …". Voltar o único nível de uma classe que não é a primeira tira a classe da ficha.

## Limites conhecidos

- **Ataque Extra** de duas classes não acumula (regra das duas edições). O app ainda não conta ataques por ação: a característica aparece no texto e o jogador aplica a regra.
- **Cavaleiro Arcano e Trapaceiro Arcano** (1/3 de conjurador) não estão no SRD; quando entrarem por PDF ou Homebrew, a fórmula do nível de conjurador precisa incluí-los.

## Testes

- Motor: `rules-engine/tests/multiclass.test.ts` cobre o cenário 15 completo:
  - Druida 5 / Guerreiro 3 de 2014: nível 8, +3, 62 PV, 5d8 + 3d10, proficiências, resistências INT e SAB, espaços 4/3/2, 9 preparadas, CD 15, Crítico 19–20;
  - as recusas;
  - a diferença de 2024;
  - os espaços de multiclasse com Druida 3 / Paladino 2 de 2024.
- Interface: `levelup.test.tsx` faz Aldric entrar em Clérigo. O Mago aparece recusado com o motivo, e a tela confere PV, subclasse e o que foi gravado.
- Ponta a ponta: o Mago Merlin entra em Clérigo no app real, e os espaços passam a seguir a tabela de multiclasse ("nível de conjurador 2", 3 espaços).
