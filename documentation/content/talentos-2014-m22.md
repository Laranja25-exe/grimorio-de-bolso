# Talentos de 2014 (marco M22, pendência B-11)

## Decisão (usuário, 16/11/2026)

1. **Regra opcional por ficha.** Cada ficha de 2014 tem a chave "Usar talentos no lugar do Incremento no Valor de Habilidade". Ela começa desligada, porque no LdJ 2014 (cap. 6) é o mestre quem decide. Em 2024 talento já é a regra, e a chave não aparece.
2. **Os 42 talentos do livro de referência, sem o texto do livro.** O SRD 5.1 só traz o Agarrador (Imobilizador). Os outros 41 vêm do LdJ 2014 em português como **fatos**:
   - o nome conferido no livro;
   - os pré-requisitos;
   - os números que o app aplica.

   O campo `summary` é um resumo escrito para o app, não o texto do livro. O texto completo poderá aparecer depois pela importação de PDFs (versão 1.0).

## Como funciona

- Com a regra ligada, cada nível de Incremento (`<classe>-asi-<nível>`) vira uma escolha de talento (`<classe>-feat-<nível>`). O "talento" **Incremento no Valor de Habilidade** é uma das opções: dá +2 em um atributo ou +1 em dois, até 20.
- **Ligar não perde nada.** O +2 de Força já escolhido vira "Incremento" com as mesmas respostas.
- **Desligar só é permitido** se todos os níveis estiverem com o Incremento. Com um talento de verdade, o app recusa e diz qual trocar antes: "Antes de desligar, troque estes talentos pelo Incremento no Valor de Habilidade: Robusto." Assim nada some em silêncio.
- **Onde escolher:**
  - nos níveis já alcançados, no painel "Talentos (regra opcional do LdJ 2014)" da aba Características;
  - nos próximos níveis, na tela de subir de nível.
- **Pré-requisitos conferidos:**
  - atributo (Imobilizador: FOR 13; Sorrateiro e Duelista Defensivo: DES 13; Líder Inspirador: CAR 13; Conjurador de Ritual: INT ou SAB 13);
  - Conjuração (Adepto Elemental, Atirador de Magia, Conjurador de Guerra);
  - **proficiência em armadura**, que é novo: Proteção Moderada exige leve, Proteção Pesada e Maestria em Armadura Média exigem média, Maestria em Armadura Pesada exige pesada. A proficiência dada pelo próprio talento não conta.

  As opções que não cumprem o pré-requisito nem aparecem na lista. Se uma ficha importada tiver uma delas, o app acusa erro.

## O que o app aplica

| Talento                                                                 | Aplicado                                                                      | Fica para a mesa           |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------- |
| Alerta                                                                  | +5 na iniciativa                                                              | não ser surpreendido       |
| Ator, Mente Afiada, Maestria em Armadura Pesada, Poliglota              | +1 no atributo; Poliglota também dá 3 idiomas                                 | o resto                    |
| Atleta, Especialista em Briga, Observador                               | +1 em um atributo à escolha                                                   | o resto                    |
| Especialista em Briga                                                   | ataque desarmado 1d4                                                          | agarrar como ação bônus    |
| Maestria em Armadura Média                                              | DES até +3 com armadura média e sem desvantagem em Furtividade                | —                          |
| Mestre de Armas                                                         | +1 FOR ou DES e 4 armas à escolha                                             | —                          |
| Mobilidade                                                              | +3 m de deslocamento                                                          | o resto                    |
| Observador                                                              | +5 em Percepção e Investigação passivas                                       | leitura labial             |
| Perito                                                                  | 3 perícias ou ferramentas, em qualquer combinação                             | —                          |
| Proteção Leve / Moderada / Pesada                                       | +1 e as proficiências de armadura                                             | —                          |
| Resiliente                                                              | +1 no atributo e proficiência na resistência dele                             | —                          |
| Resistente                                                              | +1 CON; cada Dado de Vida cura no mínimo 2 × CON (mínimo 2) no descanso curto | —                          |
| Robusto                                                                 | +2 PV por nível                                                               | —                          |
| Sortudo                                                                 | 3 pontos de sorte em Recursos (descanso longo)                                | o uso do d20 extra         |
| Adepto Marcial                                                          | 1 dado de superioridade em Recursos (descanso curto)                          | as manobras                |
| Os demais (Ambidestro, Atirador Aguçado, Sentinela, Iniciado em Magia…) | —                                                                             | tudo, com o resumo na tela |

Cada talento mostra se o efeito é completo, parcial ou só descrito, como as outras características.

## Testes

- `rules-engine/tests/feats2014.test.ts` (14 testes): ligar, desligar e o bloqueio; a lista de opções com os pré-requisitos; Robusto, Alerta, Resiliente, Observador, Perito, Resistente, Proteção Pesada, Imobilizador, Maestria em Armadura Média, Sortudo e Mobilidade.
- `features/progression/feats2014.test.tsx`: pela tela, Aldric liga a regra, troca o Incremento por Robusto (44 → 54 PV), e o app não deixa desligar com o talento.
