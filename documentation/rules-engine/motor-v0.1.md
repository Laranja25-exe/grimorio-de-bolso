# Motor de regras: v0.1 (marco M2)

Pacote: `packages/rules-engine` · TypeScript puro, sem interface e sem acesso a arquivos ou rede. A regra de lint impede importar React, Tauri ou módulos do Node.

## Visão geral

```
CharacterState (escolhas salvas)  +  ContentPack (SRD da edição)
            │
            ▼
   collect()  ── percorre raça, sub-raça, classe, características de nível 1, subclasse,
                 antecedente, talentos e regras de criação da edição; junta efeitos,
                 escolhas e pendências, cada um com a sua ORIGEM
            │
            ▼
   deriveSheet() ── calcula atributos, bônus de proficiência, resistências, perícias,
                    valores passivos, PV, CA, iniciativa, deslocamento, visão no escuro,
                    proficiências e idiomas; cada número traz suas contribuições
            │
            ▼
   validate() ── modo estrito: lista os erros (bloqueiam) e os avisos
```

`deriveSheet(state, pack)` é uma **função pura**: o mesmo estado sempre gera a mesma ficha, e há um teste que garante isso.

## Estado do personagem (`CharacterStateSchema`, versão 1)

O estado guarda **somente escolhas**: edição, classes e níveis, raça, sub-raça e tamanho, antecedente, atributos-base e o método usado, aumentos do antecedente (só em 2024), respostas às escolhas (indexadas pelo ID da escolha), PV atuais e temporários, e textos de personalidade e história. **Nenhum valor calculado é salvo.**

## Regras por edição (`rulesets/`)

|                                              | 2014                            | 2024                                              |
| -------------------------------------------- | ------------------------------- | ------------------------------------------------- |
| Aumentos de atributo                         | raça e sub-raça                 | antecedente (+2/+1 ou +1/+1/+1 entre 3 atributos) |
| Idiomas na criação                           | vêm da raça                     | Comum + 2 idiomas comuns à escolha                |
| Idiomas secretos (Druídico, Gíria de Ladrão) | só por característica de classe | idiomas raros                                     |

## Como cada valor é calculado

| Valor                 | Cálculo                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Atributo              | base + bônus (raça, sub-raça, escolhas, antecedente em 2024)                                                                                      |
| Modificador           | ⌊(valor − 10) / 2⌋                                                                                                                                |
| Bônus de proficiência | 2 + ⌊(nível − 1) / 4⌋                                                                                                                             |
| Teste de resistência  | mod. + BP se a **classe inicial** for proficiente                                                                                                 |
| Perícia               | mod. + BP (se proficiente) + BP (se especialista) + bônus de atributo (Xamã/Taumaturgo, mínimo +1)                                                |
| Passiva               | 10 + perícia                                                                                                                                      |
| PV no nível 1         | dado de vida máximo + mod. CON + bônus por nível (Tenacidade Anã, Resiliência Dracônica)                                                          |
| CA                    | **maior** entre: 10 + DES, Defesa sem Armadura (Bárbaro 10+DES+CON, Monge 10+DES+SAB) e Resiliência Dracônica (13+DES). Armaduras entram na v0.4. |
| Iniciativa            | mod. DES                                                                                                                                          |
| Deslocamento          | raça; substituído por sub-raça quando aplicável (Elfo Silvestre: 35 pés)                                                                          |
| Visão no escuro       | o maior alcance concedido (Drow: 120 pés substitui 60)                                                                                            |

Distâncias ficam guardadas em pés e são exibidas em metros (`feetToMeters`: 5 pés = 1,5 m).

## Validação (modo estrito)

Erros: edição diferente da do conteúdo; nível acima de 1 ou multiclasse (ainda não suportados); raça, sub-raça, classe, subclasse ou antecedente inexistentes ou faltando; tamanho inválido; compra de pontos fora de 8–15 ou acima de 27 pontos; array padrão errado; valores rolados fora de 3–18; aumento pelo antecedente em 2014 ou fora da regra em 2024; escolhas com quantidade errada, repetidas ou fora da lista; especialização em perícia não proficiente; proficiência repetida; atributo final acima de 20.

Avisos: pontos não gastos; atributos definidos manualmente; respostas a escolhas que não existem mais.

## DiceEngine

- `CryptoRng` (Web Crypto, sem viés) em produção; `SeededRng` (xoshiro128**) nos testes, com resultados reproduzíveis.
- Expressões: `1d20+5`, `2d6 + 1d4 - 1`, `4d6kh3`, `2d20kl1`, `d100`.
- `rollD20` com vantagem e desvantagem; `rollAbilityScore` faz 4d6 e descarta o menor.

## O que fica para depois

PV acima do nível 1 e subida de nível (v0.2); armaduras, armas e ataques (v0.4); efeitos de talentos, magias e das demais características de classe (v0.3 e v0.4). Tudo o que o personagem já tem, mas que ainda não tem efeito, vem listado em `sheet.pending` e aparece como aviso na ficha.
