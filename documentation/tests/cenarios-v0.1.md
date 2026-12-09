# Cenários de teste da v0.1: valores para conferência

Status: **aprovado pelo usuário em 15/11/2026** · automatizado em `packages/rules-engine/tests/scenarios.test.ts`

Depois de aprovados, estes valores viram testes automáticos do motor (marco M2). Cada número traz a regra que o gera.

## Regras usadas (iguais nas duas edições, salvo indicação)

| Regra                            | Fórmula                                                             | Fonte                                                          |
| -------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- |
| Modificador de atributo          | arredondar para baixo (valor − 10) ÷ 2                              | SRD 5.1 / 5.2.1                                                |
| Bônus de proficiência no nível 1 | +2                                                                  | tabela de classe                                               |
| Teste de resistência ou perícia  | modificador + bônus de proficiência (se proficiente)                | SRD                                                            |
| Valor passivo                    | 10 + modificador da perícia                                         | SRD                                                            |
| PV no nível 1                    | valor máximo do dado de vida + mod. de Constituição + bônus raciais | capítulo de classe                                             |
| Iniciativa                       | mod. de Destreza                                                    | 2014: teste de Destreza; 2024: "Iniciativa = mod. de Destreza" |
| CA sem armadura                  | 10 + mod. de Destreza                                               | SRD (armaduras só entram na v0.4)                              |
| Compra de pontos (27 pontos)     | 8=0, 9=1, 10=2, 11=3, 12=4, 13=5, 14=7, 15=9                        | as duas edições                                                |
| Array padrão                     | 15, 14, 13, 12, 10, 8                                               | as duas edições                                                |
| Distâncias                       | 5 pés = 1,5 m                                                       | convenção dos livros pt-BR                                     |

---

## Cenário 1: Guerreiro humano, nível 1 (2014)

**Escolhas**

- Compra de pontos: FOR 15, DES 13, CON 14, INT 8, SAB 12, CAR 10 (custo 9+5+7+0+4+2 = **27 ✓**).
- Raça: Humano (+1 em todos os atributos).
- Classe: Guerreiro, com Atletismo e Percepção.
- Antecedente: Acólito (Intuição e Religião).
- Idiomas: Comum (raça), Élfico (escolha do Humano), Anão e Celestial (escolhas do Acólito).

**Atributos**

|           | FOR    | DES    | CON    | INT    | SAB    | CAR    |
| --------- | ------ | ------ | ------ | ------ | ------ | ------ |
| Base      | 15     | 13     | 14     | 8      | 12     | 10     |
| Humano    | +1     | +1     | +1     | +1     | +1     | +1     |
| **Final** | **16** | **14** | **15** | **9**  | **13** | **11** |
| **Mod.**  | **+3** | **+2** | **+2** | **−1** | **+1** | **+0** |

**Testes de resistência** (proficiente em FOR e CON): FOR **+5**, DES +2, CON **+4**, INT −1, SAB +1, CAR +0

**Perícias** (✓ = proficiente)
Acrobacia +2 · Adestrar Animais +1 · Arcanismo −1 · **Atletismo +5 ✓** · Atuação +0 · Enganação +0 · Furtividade +2 · História −1 · Intimidação +0 · **Intuição +3 ✓** · Investigação −1 · Medicina +1 · Natureza −1 · **Percepção +3 ✓** · Persuasão +0 · Prestidigitação +2 · **Religião +1 ✓** · Sobrevivência +1

**Valores derivados**

| Valor                                       | Resultado          | Como                |
| ------------------------------------------- | ------------------ | ------------------- |
| Bônus de proficiência                       | +2                 | nível 1             |
| PV máximos                                  | **12**             | d10 (10) + CON (+2) |
| Dados de vida                               | 1d10               | Guerreiro nível 1   |
| CA (sem armadura)                           | **12**             | 10 + DES (+2)       |
| Iniciativa                                  | **+2**             | DES                 |
| Deslocamento                                | **9 m** (30 pés)   | Humano              |
| Percepção / Investigação / Intuição passiva | **13 / 9 / 13**    | 10 + perícia        |
| Visão no escuro                             | —                  | Humano não tem      |
| Armaduras                                   | todas + escudos    | Guerreiro 2014      |
| Armas                                       | simples + marciais | Guerreiro 2014      |

---

## Cenário 2: Druida Elfo Silvestre, nível 1 (2024)

**Escolhas**

- Array padrão: SAB 15, CON 14, DES 13, INT 12, CAR 10, FOR 8.
- Raça: Elfo, Linhagem Élfica **Elfo Silvestre**; Sentidos Aguçados: **Percepção**.
- Classe: Druida, com Intuição e Natureza.
- Antecedente: **Sábio** (opções CON/INT/SAB), com **+2 SAB e +1 CON**, perícias Arcanismo e História, e talento Iniciado em Magia (Mago), cujo efeito fica pendente até a v0.4.
- Idiomas: Comum + 2 idiomas comuns à escolha: Élfico e Pequenino.

**Atributos**

|              | FOR    | DES    | CON    | INT    | SAB    | CAR    |
| ------------ | ------ | ------ | ------ | ------ | ------ | ------ |
| Base (array) | 8      | 13     | 14     | 12     | 15     | 10     |
| Sábio        | —      | —      | +1     | —      | +2     | —      |
| **Final**    | **8**  | **13** | **15** | **12** | **17** | **10** |
| **Mod.**     | **−1** | **+1** | **+2** | **+1** | **+3** | **+0** |

**Testes de resistência** (proficiente em INT e SAB): FOR −1, DES +1, CON +2, INT **+3**, SAB **+5**, CAR +0

**Perícias**
Acrobacia +1 · Arcanismo **+3 ✓** · Atletismo −1 · Atuação +0 · Enganação +0 · Furtividade +1 · História **+3 ✓** · Intimidação +0 · **Intuição +5 ✓** · Investigação +1 · Lidar com Animais +3 · Medicina +3 · **Natureza +3 ✓** · **Percepção +5 ✓** · Persuasão +0 · Prestidigitação +1 · Religião +1 · Sobrevivência +3

**Valores derivados**

| Valor                                       | Resultado           | Como                                                   |
| ------------------------------------------- | ------------------- | ------------------------------------------------------ |
| PV máximos                                  | **10**              | d8 (8) + CON (+2)                                      |
| CA (sem armadura)                           | **11**              | 10 + DES (+1)                                          |
| Iniciativa                                  | **+1**              | DES                                                    |
| Deslocamento                                | **10,5 m** (35 pés) | Elfo Silvestre substitui os 9 m do Elfo                |
| Visão no escuro                             | **18 m** (60 pés)   | Elfo                                                   |
| Percepção / Investigação / Intuição passiva | **15 / 11 / 15**    | 10 + perícia                                           |
| Armaduras                                   | leve + escudos      | Druida 2024 (sem armadura média, ao contrário de 2014) |
| Ferramentas                                 | Kit de Herbalismo   | Druida 2024                                            |

**Ajuste feito no M2 (os números aprovados não mudam):** as características de nível 1 passaram a ser modeladas. Por isso o cenário agora inclui a **Ordem Primal: Protetor**, que soma armadura média e armas marciais às proficiências, e o idioma **Druídico** (Idioma Druídico).

**Ainda não aplicado (aparece como aviso na ficha):** o talento Iniciado em Magia, as magias da linhagem e as magias.

---

## Cenário 3: as mesmas escolhas nas duas edições (Guerreiro Anão)

Atributos-base iguais nas duas versões: FOR 15, DES 13, CON 14, INT 8, SAB 12, CAR 10.

|                                | 2014: Anão da Colina + Acólito                                                                                           | 2024: Anão + Soldado (+2 FOR, +1 CON) |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Aumentos                       | CON +2 (Anão), SAB +1 (Colina)                                                                                           | FOR +2, CON +1 (antecedente)          |
| FOR / CON / SAB finais         | 15 / **16** / 13                                                                                                         | **17** / 15 / 12                      |
| Resistência de FOR             | +2 +2 = **+4**                                                                                                           | +3 +2 = **+5**                        |
| Resistência de CON             | +3 +2 = **+5**                                                                                                           | +2 +2 = **+4**                        |
| PV máximos                     | 10 + 3 + 1 (Tenacidade Anã) = **14**                                                                                     | 10 + 2 + 1 (Tenacidade Anã) = **13**  |
| Deslocamento                   | **7,5 m** (25 pés)                                                                                                       | **9 m** (30 pés)                      |
| Visão no escuro                | **18 m** (60 pés)                                                                                                        | **36 m** (120 pés)                    |
| Proficiência com armas raciais | machado de batalha, machadinha, martelo leve, martelo de guerra (não acrescenta nada: o Guerreiro já tem armas marciais) | —                                     |

O teste confirma que o motor **não mistura** as edições: as mesmas escolhas geram fichas diferentes, e as diferenças são exatamente as das regras.

---
