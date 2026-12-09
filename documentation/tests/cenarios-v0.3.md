# Cenários de teste da v0.3 — sistemas de jogo

Status: **aprovado pelo usuário em 15/11/2026** · todos os cenários (7 a 12) automatizados nos marcos M13–M16

Os personagens são os dos cenários aprovados: **Aldric**, Guerreiro 5 (2014, cenário 4), e o **Druida Elfo** 5 (2024, cenário 5). As regras foram conferidas nos dois Livros do Jogador.

As rolagens dos testes usam dados **controlados**. Cada exemplo diz o que o dado "tirou", para o resultado ser sempre o mesmo e poder ser conferido à mão.

## Regras usadas, com as diferenças entre as edições

| Regra             | 2014                                                                                                                                                                                     | 2024                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Envenenado        | Desvantagem em jogadas de ataque e testes de habilidade                                                                                                                                  | igual                                                                                                                    |
| Exaustão          | Seis níveis, cumulativos: 1 desvantagem em testes de habilidade · 2 deslocamento à metade · 3 desvantagem em ataques e resistências · 4 PV máximos à metade · 5 deslocamento 0 · 6 morte | Cada nível tira **2 de todo Teste de D20** (ataques, resistências, testes) e **1,5 m do deslocamento**; morte no nível 6 |
| Descanso curto    | Gasta dados de vida: dado + CON, **mínimo 0** por dado                                                                                                                                   | dado + CON, **mínimo 1** por dado                                                                                        |
| Descanso longo    | Todos os PV; recupera **metade** do total de dados de vida (mínimo 1); exaustão −1 (com comida e água)                                                                                   | Todos os PV e **todos** os dados de vida; exaustão −1                                                                    |
| Descansar         | Exige pelo menos 1 PV                                                                                                                                                                    | igual                                                                                                                    |
| PV temporários    | Não acumulam (fica-se com o maior); acabam no descanso longo; são perdidos primeiro                                                                                                      | igual                                                                                                                    |
| Cair a 0 PV       | Inconsciente e testes contra a morte: CD 10; 3 sucessos = estável; 3 falhas = morte; 1 natural = 2 falhas; 20 natural = volta com 1 PV                                                   | igual                                                                                                                    |
| Dano a 0 PV       | 1 falha (2 se for crítico)                                                                                                                                                               | igual                                                                                                                    |
| Morte instantânea | Se o dano que sobra depois de zerar os PV for ≥ PV máximos                                                                                                                               | igual (com o mesmo exemplo de 12 PV)                                                                                     |

---

## Cenário 7 — Envenenado (as duas edições)

**Aldric 2014, nível 5** (Atletismo +7, resistência de FOR +7), envenenado:

| Rolagem                             | Dados                              | Resultado       |
| ----------------------------------- | ---------------------------------- | --------------- |
| Atletismo                           | desvantagem: 15 e 4 → fica o **4** | 4 + 7 = **11**  |
| Iniciativa (é um teste de Destreza) | desvantagem: 18 e 9 → **9**        | 9 + 2 = **11**  |
| Resistência de Força                | sem efeito: 15                     | 15 + 7 = **22** |

Ao remover a condição, as rolagens voltam ao normal. A ficha mostra o motivo de cada desvantagem: "Envenenado: desvantagem em testes de habilidade". O **Druida 2024** envenenado tem o mesmo efeito: desvantagem em Percepção e nos ataques, e resistências normais.

## Cenário 8 — Exaustão (diferença entre edições)

|                  | Aldric 2014, exaustão nível 1                       | Druida 2024, exaustão nível 2   |
| ---------------- | --------------------------------------------------- | ------------------------------- |
| Teste de perícia | Atletismo com **desvantagem** (o bônus continua +7) | Percepção +7 → **+3** (−2 × 2)  |
| Resistência      | FOR +7, sem mudança                                 | SAB +7 → **+3**                 |
| Deslocamento     | 9 m, sem mudança (só cai no nível 2)                | 10,5 m → **7,5 m** (−1,5 m × 2) |

No nível 6 de exaustão, o personagem morre, nas duas edições.

## Cenário 9 — Descanso curto

**Aldric 2014:** 20/44 PV, com Retomar o Fôlego e Surto de Ação já usados e os 5 dados de vida disponíveis.

- Gasta 2 dados: rola **3** e **8** no d10. Recupera (3 + 2) + (8 + 2) = **15**, e fica com **35/44 PV**.
- Restam **3 dados** de vida.
- **Retomar o Fôlego** e **Surto de Ação** voltam (os dois se recuperam no descanso curto, em 2014).

**Mínimo por dado, a diferença entre as edições:** um personagem com CON −1 que tira **1** no dado recupera **0 PV** em 2014 e **1 PV** em 2024.

## Cenário 10 — Descanso longo

**Aldric 2014:** 12/44 PV, 1 de 5 dados de vida disponível, 5 PV temporários e exaustão 1. Depois do descanso:

- **44/44 PV**;
- recupera **2 dados** de vida (metade de 5, arredondada para baixo) e fica com **3/5**;
- os PV temporários somem;
- a exaustão vai a **0**.

**Druida 2024:** 10/43 PV, 1 de 5 dados de vida, Forma Selvagem 0/2 e exaustão 2. Depois do descanso:

- **43/43 PV**;
- **5/5** dados de vida (2024 recupera todos);
- **Forma Selvagem 2/2**;
- exaustão **1**.

**Com 0 PV**, o descanso é **recusado** nas duas edições.

A tela de descanso mostra uma **prévia** antes de confirmar, com cada valor no formato "antes → depois".

## Cenário 11 — Cair a 0 PV, testes contra a morte e morte instantânea

Com o Aldric 2014, 44 PV máximos:

1. **Cair sem morrer:** com 6 PV, sofre 10 de dano. Fica com 0 PV e **Inconsciente**, sem morrer, porque sobraram 4 de dano, e 4 é menor que 44.
2. **Três falhas:**
   - tira **12** no teste contra a morte (1 sucesso);
   - tira **7** (1 falha);
   - tira **1**, que conta 2 falhas e soma 3: **morto**.
3. **Outra sequência:** tira **20** e volta com **1 PV**, consciente. Os testes zeram.
4. **Dano enquanto está com 0 PV:** 1 falha, ou **2** se o dano vier de um acerto crítico.
5. **Cura:** recebe 5 de cura com 0 PV e fica com **5 PV**, consciente. Os testes zeram.
6. **Estabilizar:** com 3 sucessos, fica **estável** (0 PV, inconsciente) e não rola mais.
7. **Morte instantânea:** com 6 PV, sofre **50** de dano. Sobram 44, e 44 ≥ 44: **morte instantânea**.
8. **PV temporários:** com 5 temporários, sofre 7 de dano. Perde os 5 temporários e mais **2 PV**.

## Cenário 12 — Recursos de classe (usos por nível e recuperação)

| Personagem              | Recurso          | Usos                                               | Recupera                                |
| ----------------------- | ---------------- | -------------------------------------------------- | --------------------------------------- |
| Aldric 2014, nível 5    | Retomar o Fôlego | 1                                                  | descanso curto ou longo                 |
| Aldric 2014, nível 5    | Surto de Ação    | 1                                                  | descanso curto ou longo                 |
| Guerreiro 2024, nível 5 | Recuperar Fôlego | **3** (tabela: 2 nos níveis 1–3, 3 nos níveis 4–9) | **1** no descanso curto, todos no longo |
| Druida 2024, nível 5    | Forma Selvagem   | 2                                                  | **1** no descanso curto, todos no longo |
| Bárbaro 2014, nível 5   | Fúria            | 3                                                  | descanso longo                          |

O contador fica gravado na ficha: usar um recurso sem usos disponíveis é recusado.

**Concentração:** o cenário obrigatório "Magia com concentração" depende das magias e, por isso, entra na **v0.4**. A regra do teste (CON, CD 10 ou metade do dano) já fica pronta na v0.3, junto com o dano.

## Fora da v0.3, por depender de conteúdo da v0.4

- **Ataques com armas e CA com armadura:** dependem do inventário. Na v0.3 entram o **ataque desarmado** e **ataques personalizados**, com nome, bônus e dano, marcados como "Ajuste manual".
- **Magias e espaços de magia.**
- **Druida 5 / Guerreiro 3:** é multiclasse, que entra na v0.4.
