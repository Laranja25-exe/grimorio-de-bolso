# Dano, cura e morte (marco M16)

**Código:** `rules-engine/src/character/health.ts`. **Painel:** `apps/desktop/src/features/health`, dentro de "Pontos de vida".

**Fontes:** cap. 9 do LdJ 2014 ("Dano e Cura") e cap. 1 do LdJ 2024 ("Caindo a 0 Pontos de Vida"). As regras abaixo são iguais nas duas edições.

| Situação             | Regra                                                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| PV temporários       | São perdidos primeiro. Não acumulam: o personagem fica com o maior valor. A cura não os restaura.                                               |
| Dano que zera os PV  | Se o dano que sobra for **≥ PV máximos**, é morte instantânea. Senão, o personagem fica **Inconsciente**, com os testes contra a morte zerados. |
| Com 0 PV             | Inconsciente "por 0 PV", e com isso também Caído e Incapacitado: deslocamento 0 e falha automática em FOR/DES.                                  |
| Teste contra a morte | d20 ≥ 10 é sucesso; abaixo é falha. **1 natural** conta 2 falhas. **20 natural** dá 1 PV e acorda o personagem.                                 |
| 3 sucessos           | **Estável**: continua com 0 PV e Inconsciente, e não rola mais.                                                                                 |
| 3 falhas             | Morte.                                                                                                                                          |
| Dano com 0 PV        | 1 falha, ou **2** se for acerto crítico. Dano **≥ PV máximos** mata. Um personagem estável deixa de ser.                                        |
| Cura com 0 PV        | Acorda, continua **Caído** e os testes zeram. Isso vale para cura, 20 natural, dados de vida e ajuste manual.                                   |
| Estabilizar          | Botão para quando alguém passar em Medicina CD 10 ou usar uma magia que estabilize.                                                             |
| Concentração         | `concentrationDc`: 10 ou metade do dano, o que for maior. Em **2024, no máximo 30**. Entra na ficha com as magias, na v0.4.                     |

## Pontos de atenção

- **Tradução do LdJ 2024:** a versão em português diz que o crítico com 0 PV "dobra o dano". O original (SRD 5.2) diz **duas falhas**, igual a 2014. O app segue o original, que é o que o cenário 11 aprovado diz.
- **Exaustão no teste contra a morte:** ele é uma resistência e um Teste de D20. Por isso, a Exaustão entra: em 2014, nível 3 ou mais dá desvantagem; em 2024, tira 2 por nível.
- **Morte:** fica gravada no personagem (`death.dead` = "failures" ou "instant"). Enquanto ele está morto, o app bloqueia dano, cura e ajuste de PV. O botão "Desfazer morte" (com confirmação) corrige um engano ou registra uma ressurreição combinada com o mestre. O personagem volta com 0 PV, morrendo.
- **Recuperação natural do personagem estável** (1 PV depois de 1d4 horas): fica a cargo do jogador, com o botão Curar.
- **Rolagens:** o teste contra a morte rolado pelo app aparece no painel de rolagens e é gravado no histórico de rolagens.
