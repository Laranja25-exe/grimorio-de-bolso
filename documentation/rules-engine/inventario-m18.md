# Inventário e equipamento (marco M18)

## Catálogo (`content-srd/src/{2014,2024}/items.ts`)

O catálogo é gerado por `tools/gen-items.py`, que junta duas fontes:

- **Mecânica do SRD:** dano, propriedades, alcance, CA, Força mínima, Furtividade e maestria.
- **Livro de cada edição:** nome em português, **peso em kg** e preço, como na tabela do livro. É a decisão do usuário sobre o peso.

O gerador **confere o dano de cada arma contra o livro** e para se encontrar diferença. Até agora houve uma divergência, documentada no próprio gerador: no Tridente de 2024, o 5e-database diz 1d6 e o livro diz 1d8 (Versátil 1d10). O livro vence. Os preços de 2024 também vêm do livro, porque o 5e-database tem erros (Azagaia "5 gp" contra 5 PP no livro).

|                                       | 2014               | 2024                                                                                |
| ------------------------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| Armas                                 | 37 (com Rede)      | 38 (com Mosquete e Pistola; maestrias)                                              |
| Armaduras e escudo                    | 13                 | 13 (nomes do LdJ 2024: Cota de Malha Parcial, Loriga de Escamas, Couraça Peitoral…) |
| Equipamento de aventura e ferramentas | 136 (M22)          | 124 (M22) — `documentation/content/equipamento-m22.md`                              |
| Itens mágicos                         | item personalizado | idem                                                                                |

## Regras aplicadas (conferidas nos dois LdJ)

| Regra                           | Como o app aplica                                                                                                                                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA com armadura                 | base da armadura + DES (com o máximo 2 da média; nada na pesada)                                                                                                                                                                                                          |
| Escudo                          | +2. As fórmulas "sem armadura" (Defesa sem Armadura) só valem sem armadura; a do Monge também exige estar sem escudo                                                                                                                                                      |
| Estilos de Luta                 | **Defesa** +1 com armadura (2014 "Defesa", 2024 "Defensivo"); **Arquearia** +2 no ataque à distância; **Duelismo** (2014) +2 no dano com uma arma corpo a corpo numa mão e nenhuma outra                                                                                  |
| Força mínima                    | armadura pesada sem a FOR exigida: **−3 m** de deslocamento. Exceção: Anão de 2014                                                                                                                                                                                        |
| Furtividade                     | armadura marcada dá desvantagem, e o motivo aparece na rolagem                                                                                                                                                                                                            |
| Sem proficiência                | armadura ou escudo sem treino: desvantagem em testes, resistências e ataques de **FOR ou DES**. O efeito "não pode conjurar magias" entra com as magias (M19)                                                                                                             |
| Movimento Rápido / sem Armadura | agora conferidos de verdade: somem com armadura pesada, ou com qualquer armadura ou escudo no caso do Monge                                                                                                                                                               |
| Ataques com armas               | cada arma equipada vira um ataque. **Distância** usa DES; **acuidade** usa o melhor entre FOR e DES; o resto, e as de arremesso, usam FOR. Proficiência por categoria ou por arma. **Versátil** ganha a linha "(duas mãos)", que some com escudo. Crítico do Campeão vale |
| Sintonia                        | no máximo **3** itens; só itens que exigem sintonia                                                                                                                                                                                                                       |
| Peso                            | itens + moedas (**100 moedas = 1 kg**, nas duas edições)                                                                                                                                                                                                                  |
| Carga                           | **2014:** FOR × 7,5 kg. **2024:** FOR × 7 kg (Pequeno ou Médio), × 3,5 (Miúdo), × 13,5 (Grande). Acima da carga, a ficha avisa                                                                                                                                            |

- **Uma armadura e um escudo por vez:** vestir outra armadura tira a anterior, e o app avisa.
- **Validação:** duas armaduras, sintonia acima de 3 e item desconhecido na edição são erros e bloqueiam a gravação.

## Ficha

O estado ganhou `inventory` (catálogo ou personalizado, com quantidade, equipado, sintonia e cargas) e `coins`. Fichas antigas abrem com o inventário vazio, sem migração.

## Pendências

- ~~B-17~~ e ~~B-18~~: resolvidos no M22.
