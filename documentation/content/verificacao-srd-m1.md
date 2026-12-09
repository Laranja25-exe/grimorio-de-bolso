# Relatório de verificação do conteúdo SRD — marco M1

Data: 15/11/2026 · Ferramenta: `tools/verify-content.ts` · Resultado: **aprovado**

## Escopo verificado

| Edição           | Conteúdo                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2014 (SRD 5.1)   | 18 perícias, 9 raças + 4 sub-raças, 12 classes (dados de nível 1), 1 antecedente, armaduras, armas, ferramentas e idiomas                                                                   |
| 2024 (SRD 5.2.1) | 18 perícias, 9 raças (espécies) + 27 sub-raças (linhagens, heranças, legados), 12 classes (dados de nível 1), 4 antecedentes, 4 talentos de origem, armaduras, armas, ferramentas e idiomas |

## Método: três fontes

1. **Dados do projeto**, escritos à mão em `packages/content-srd`.
2. **Livros do Jogador 2014 e 2024 do usuário.** Usei as tabelas "Traços Básicos" de 2024 (lidas como imagem), os blocos "Proficiências" de 2014, os traços raciais, os antecedentes e as tabelas de ferramentas e idiomas. Os textos dos livros **não** entram no repositório.
3. **Base comunitária [5e-bits/5e-database](https://github.com/5e-bits/5e-database)** (licença MIT), commit `a6212be`. Ela é usada só para conferência e não é empacotada no app.

A ferramenta compara (1) com (3) automaticamente e confere se cada nome em português de (1) aparece no livro da mesma edição (2). Quando (2) e (3) divergem, vale o livro.

## Resultados

| Verificação                                                            | Resultado                                                                                |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Dado de vida, testes de resistência e perícias de classe (2014 e 2024) | 21 de 24 classes iguais à base. As 3 diferentes (abaixo) estão corretas segundo o livro. |
| Deslocamento e aumentos de atributo das raças                          | 100% iguais                                                                              |
| Nomes em pt-BR encontrados no livro da edição                          | 100% (0 ausentes)                                                                        |

### Erros encontrados na base comunitária (corrigidos no projeto)

| Classe 2024 | Livro do Jogador 2024           | Base comunitária |
| ----------- | ------------------------------- | ---------------- |
| Guerreiro   | inclui **Persuasão** (p. 127)   | omite            |
| Ladino      | **não** inclui Atuação (p. 137) | inclui           |
| Mago        | inclui **Natureza** (p. 147)    | omite            |

Os três casos têm testes de regressão em `packages/content-srd/tests/facts.test.ts`.

### Termos que diferem entre as traduções (cada edição usa a sua)

| Conteúdo                       | 2014                                 | 2024                     |
| ------------------------------ | ------------------------------------ | ------------------------ |
| Ranger                         | Patrulheiro                          | Guardião                 |
| Halfling                       | Halfling                             | Pequenino                |
| Tiefling                       | Tiefling                             | Tiferino                 |
| Animal Handling                | Adestrar Animais                     | Lidar com Animais        |
| Deep Speech                    | Dialeto Subterrâneo                  | Dialeto Obscuro          |
| Weaver's Tools                 | Ferramentas de costureiro            | Ferramentas de Tecelão   |
| Painter's Supplies             | Ferramentas de pintor                | Suprimentos de Pintor    |
| Calligrapher's Supplies        | Suprimentos de caligrafia            | Suprimentos de Calígrafo |
| Dulcimer / Horn / Shawm / Viol | Xilofone / Trombeta / Oboé / Violino | idem                     |

## Como repetir a verificação

```
git clone --depth 1 https://github.com/5e-bits/5e-database.git /tmp/5e-database
pdftotext "<Livro do Jogador 2014>.pdf" /tmp/phb2014.txt
pdftotext "<Livro do Jogador 2024>.pdf" /tmp/phb2024.txt
pnpm tsx tools/verify-content.ts --db /tmp/5e-database/src --book2014 /tmp/phb2014.txt --book2024 /tmp/phb2024.txt
```
