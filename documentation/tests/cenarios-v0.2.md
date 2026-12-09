# Cenários de teste da v0.2 — progressão de nível

Status: **aprovado pelo usuário em 15/11/2026** · automatizado em `packages/rules-engine/tests/scenarios-v0.2.test.ts` (M10)

Os dois personagens aprovados na v0.1 sobem até o nível 5. Os números foram calculados à mão e as regras conferidas nos dois Livros do Jogador (pt-BR) que você enviou.

## Regras usadas

| Regra                        | 2014                                                                                  | 2024                                                               | Onde está                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| PV a cada nível depois do 1º | rolar o dado **ou** valor fixo (média arredondada para cima) + mod. CON               | igual. Fixo: d6 → 4, d8 → 5, d10 → 6, d12 → 7                      | 2014: "Subir de Nível" e "Avanço de Personagem"; 2024: tabela "Pontos de Vida Fixos por Classe" |
| CON aumentou depois          | os PV máximos sobem 1 **por nível que você já tem** (exemplo do Bruenor, nível 8: +8) | mesma regra, mesmo exemplo                                         | os dois livros                                                                                  |
| Bônus de proficiência        | +2 nos níveis 1–4, +3 nos níveis 5–8                                                  | igual                                                              | tabelas de classe                                                                               |
| Aumento de atributo          | +2 em um ou +1 em dois, sem passar de 20                                              | vira o **talento** Aumento no Valor de Atributo (ou outro talento) | 2014: classe; 2024: cap. 5                                                                      |
| XP por nível                 | 0, 300, 900, 2.700, 6.500 … 355.000                                                   | mesma tabela                                                       | tabelas de Avanço                                                                               |

---

## Cenário 4 — Aldric, Guerreiro Humano nível 5 (2014)

**Parte do cenário 1 aprovado.** Escolhas novas a cada nível:

| Nível | Ganha                                     | Escolha                                              | PV do nível |
| ----- | ----------------------------------------- | ---------------------------------------------------- | ----------- |
| 1     | Estilo de Luta (Defesa), Retomar o Fôlego | —                                                    | 10 + 2 = 12 |
| 2     | Surto de Ação (um uso)                    | —                                                    | 6 + 2 = 8   |
| 3     | Arquétipo Marcial                         | **Campeão** → Crítico Aprimorado (crítico com 19–20) | 6 + 2 = 8   |
| 4     | Incremento no Valor de Habilidade         | **+2 FOR** (16 → 18)                                 | 6 + 2 = 8   |
| 5     | Ataque Extra                              | —                                                    | 6 + 2 = 8   |

| Valor                                          | Resultado                                                            | Como                                                          |
| ---------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------- |
| FOR                                            | **18 (+4)**                                                          | 15 + 1 (Humano) + 2 (nível 4)                                 |
| Bônus de proficiência                          | **+3**                                                               | nível 5                                                       |
| **PV máximos**                                 | **44**                                                               | 12 + 8 + 8 + 8 + 8                                            |
| Dados de vida                                  | **5d10**                                                             |                                                               |
| Resistências                                   | FOR **+7**, CON **+5**, DES +2, INT −1, SAB +1, CAR +0               |                                                               |
| Perícias proficientes                          | Atletismo **+7**, Percepção **+4**, Intuição **+4**, Religião **+2** | mod. + 3                                                      |
| Passivos (Percepção / Investigação / Intuição) | **14 / 9 / 14**                                                      |                                                               |
| CA / Iniciativa / Deslocamento                 | 12 / +2 / 9 m                                                        | sem mudança (a Defesa só vale de armadura, que chega na v0.4) |
| XP mínimo do nível 5                           | 6.500                                                                |                                                               |

## Cenário 5 — Druida Elfo Silvestre nível 5 (2024)

**Parte do cenário 2 aprovado.** Este cenário testa a **regra do aumento de CON retroativo**.

| Nível | Ganha                                                | Escolha                                     | PV do nível |
| ----- | ---------------------------------------------------- | ------------------------------------------- | ----------- |
| 1     | Conjuração, Idioma Druídico, Ordem Primal (Protetor) | —                                           | 8 + CON     |
| 2     | Companheiro Selvagem, Forma Selvagem (2 usos)        | —                                           | 5 + CON     |
| 3     | Subclasse de Druida                                  | **Círculo da Terra**                        | 5 + CON     |
| 4     | Aumento no Valor de Atributo (talento)               | **+1 SAB** (17 → 18) e **+1 CON** (15 → 16) | 5 + CON     |
| 5     | Ressurgimento Selvagem                               | —                                           | 5 + CON     |

**PV, conta completa:** antes do nível 4 o mod. de CON era +2; com CON 16 vira **+3**, e isso vale para **todos** os níveis:
8 + 5 + 5 + 5 + 5 = 28, mais 5 × 3 (CON) = **43 PV**.
Sem a regra retroativa daria 41, que seria um erro: o teste existe para pegar exatamente isso.

| Valor                                          | Resultado                                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Atributos                                      | FOR 8 (−1) · DES 13 (+1) · **CON 16 (+3)** · INT 12 (+1) · **SAB 18 (+4)** · CAR 10 (+0)      |
| Bônus de proficiência                          | **+3**                                                                                        |
| **PV máximos**                                 | **43**                                                                                        |
| Dados de vida                                  | **5d8**                                                                                       |
| Resistências                                   | INT **+4**, SAB **+7**, FOR −1, DES +1, CON +3, CAR +0                                        |
| Perícias proficientes                          | Intuição **+7**, Percepção **+7**, Natureza **+4**, Arcanismo **+4**, História **+4**         |
| Outras de SAB                                  | Lidar com Animais, Medicina, Sobrevivência **+4**                                             |
| Passivos (Percepção / Investigação / Intuição) | **17 / 11 / 17**                                                                              |
| CA / Iniciativa / Deslocamento                 | 11 / +1 / 10,5 m                                                                              |
| Forma Selvagem                                 | **2 usos** (recupera 1 no descanso curto, todos no longo). O contador funcional chega na v0.3 |

## Cenário 6 — PV rolados (2014)

Aldric de novo, mas com os PV **rolados** nos níveis 2 a 5. Rolagens: **7, 2, 10, 4** (cada uma + CON 2).
PV = 12 + 9 + 4 + 12 + 6 = **43**.

- A rolagem fica **gravada** na ficha, não é refeita. Dá para usar o dado do app ou digitar o resultado de um dado físico.
- A explicação do PV mostra nível a nível: "Nível 3: rolagem 2 + CON 2".

## Regras de validação (testes adicionais)

1. **Subclasse:**
   - Em 2014: Clérigo, Feiticeiro e Bruxo escolhem no nível **1**; Druida e Mago no nível **2**; as demais classes no nível **3**.
   - Em 2024: todas as classes escolhem no nível **3**.
   - Correção feita no M9: a versão aprovada dizia "Guerreiro e Druida no nível 3 nas duas edições". O Druida de 2014 escolhe no nível 2, conforme o SRD e o livro. Os números dos cenários 4 a 6 não mudam.
   - Um Druida 2024 de nível 2 com subclasse é **recusado**.
2. **Aumento de atributo:**
   - Recusado se passar de 20.
   - Recusado se for aplicado num nível que não dá aumento (por exemplo, Druida 2024 nível 6).
3. **Escolha obrigatória:** um personagem de nível 4 sem a escolha do nível 4 é **recusado** no modo estrito.
4. **Níveis anteriores:**
   - Criar direto no nível 5 exige as mesmas escolhas dos níveis 1 a 5.
   - O resultado é idêntico a subir do 1 ao 5.
5. **Voltar um nível:**
   - Desfaz exatamente o último nível: as escolhas e os PV daquele nível.
   - Pede confirmação e fica no histórico.
6. **Edições:** o mesmo Guerreiro, nível 5, com as mesmas escolhas, tem progressão e características diferentes em 2014 e 2024, sem mistura.
