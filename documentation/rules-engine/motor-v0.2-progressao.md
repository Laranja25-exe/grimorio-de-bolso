# Motor de regras: progressão de nível (marco M10)

O personagem guarda **só as escolhas**. Todo valor da ficha é recalculado pelo motor (`deriveSheet`), com a explicação de cada parcela.

## Estado (sem migração)

Cada classe do personagem ganhou o campo `hitPointRolls`. O valor padrão é `[]`, então as fichas salvas antes desta versão continuam válidas.

```ts
classes: [{ classId: "fighter", level: 5, subclassId: "champion", hitPointRolls: [7, 2, 10, 4] }];
```

- Há uma entrada por nível depois do 1º (o nível 1 é sempre o máximo do dado).
- `null` significa valor fixo; um número é a rolagem gravada.
- As respostas às escolhas novas ficam em `choices`, com ids gerados pela regra:

| Edição | Nível de aumento              | Escolha                                                   | Resposta                                              |
| ------ | ----------------------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| 2014   | `improvementLevels` da classe | `<classe>-asi-<nível>` (aumento de atributo)              | `["str","str"]` dá +2 FOR; `["str","con"]` dá +1 e +1 |
| 2024   | `improvementLevels` da classe | `<classe>-feat-<nível>` (talento geral)                   | `["ability-score-improvement"]`                       |
| 2024   | (sub-escolha do talento)      | `<classe>-feat-<nível>-ability`                           | igual à de 2014 (para Agressor, 1 atributo)           |
| 2024   | 19 (Dádiva Épica)             | `<classe>-epic-boon`, depois `<classe>-epic-boon-ability` | id da dádiva; +1 até 30                               |

A diferença entre as edições fica toda em `rulesets/` (`improvementChoice`, `epicBoonChoice`), sem nenhum `if (edition)` espalhado pelo código.

## Pontos de vida

O PV máximo é a soma de três parcelas:

1. **Nível 1 do personagem:** o valor máximo do dado de vida.
2. **Cada nível seguinte:** a rolagem gravada, ou o valor fixo (média arredondada para cima: d6 → 4, d8 → 5, d10 → 6, d12 → 7). A regra é a mesma nas duas edições.
3. **Constituição:** o modificador **atual** vezes o nível.

Como o modificador usado é sempre o atual, o aumento de Constituição vale retroativamente para todos os níveis, como mandam os dois livros (o exemplo do Bruenor).

## Validação (modo estrito)

| Código                                                      | Regra                                                                                                                                                           |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hp-rolls-length` / `hp-roll-out-of-range`                  | Um registro de PV por nível, e cada rolagem precisa ser possível no dado da classe                                                                              |
| `subclass-required` / `subclass-too-early`                  | A subclasse é escolhida exatamente no nível de subclasse da classe e da edição                                                                                  |
| `choice-count`                                              | Toda escolha liberada até o nível atual precisa de resposta                                                                                                     |
| `ability-increase-per-ability`                              | No máximo +2 (ou +1) no mesmo atributo, conforme a escolha                                                                                                      |
| `ability-increase-cap`                                      | O aumento não pode levar o atributo acima do seu teto (20, ou 30 nas Dádivas). Bônus que elevam o máximo, como o Campeão Primitivo, não contam contra o teto 20 |
| `feat-prerequisite`                                         | Nível mínimo, atributo mínimo sem contar o aumento do próprio talento (Agressor: FOR ou DES 13) e Conjuração (Dádiva da Recordação de Magia)                    |
| `feat-repeated` / `option-repeated` / `expertise-duplicate` | Não se repete o que não acumula: talento não repetível, Estilo de Luta Adicional, especialização                                                                |
| `multiclass-unsupported`                                    | Multiclasse chega na v0.4                                                                                                                                       |

## Efeitos novos

| Efeito                                                                             | Usado por                                                        |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `speed_bonus` (com degraus por nível de classe e condição de equipamento)          | Movimento Rápido; Movimento sem Armadura (+10 até +30)           |
| `save_ability_bonus`                                                               | Aura de Proteção (+CAR, mínimo +1)                               |
| `half_proficiency` (arredondamento para baixo ou para cima, atributos, iniciativa) | Versatilidade / Pau pra Toda Obra; Atletismo Extraordinário 2014 |
| `proficiency` do tipo `saving_throw`                                               | Mente Escorregadia, Alma de Diamante, Sobrevivente Disciplinado  |
| `ability_bonus.raisesMaxTo`                                                        | Campeão Primitivo, Corpo e Mente                                 |
| `expertise.skillsFrom`                                                             | Acadêmico (Mago 2024)                                            |

**Condições de equipamento:** expressões como "sem armadura pesada" aparecem na explicação do valor. Até o inventário existir (v0.4), o personagem é considerado sem armadura e sem escudo.

## Testes

- `scenarios-v0.2.test.ts`: os cenários aprovados 4 a 6, mais as regras de validação.
- `features-v0.2.test.ts`: o cálculo de cada efeito novo, com os números do texto dos livros.

## Subir e voltar nível (marco M11)

O módulo `character/progression.ts` (o ProgressionEngine) não grava nada: ele só calcula. Suas funções:

| Função                            | O que faz                                                                                                                                                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `planLevelUp(state, pack)`        | Mostra o que o próximo nível concede: características de classe e de subclasse daquele nível, se é o nível de escolher a subclasse, se dá aumento ou talento, o dado de vida e o valor fixo, e o bônus de proficiência antes e depois. No nível 20 ele recusa |
| `applyLevelUp(state, pack)`       | Devolve o estado um nível acima, com PV fixos no novo nível. A tela troca pela rolagem, se o jogador quiser                                                                                                                                                   |
| `applyLevelDown(state, pack)`     | Desfaz exatamente o último nível: retira o registro de PV e, se o nível ficar abaixo do de subclasse, a subclasse. As respostas que perdem a escolha são descartadas por `CharacterService.check`                                                             |
| `newChoices(before, after, pack)` | Lista as escolhas que passaram a existir, inclusive as que dependem de outra resposta (por exemplo, o aumento de atributo do talento escolhido)                                                                                                               |

A tela de subir de nível segue os seis passos do prompt mestre (§10):

1. **Desbloqueios:** mostra o que o nível traz.
2. **Escolhas:** apresenta as escolhas do nível.
3. **Validação:** o motor confere tudo, e a confirmação fica bloqueada enquanto houver pendências.
4. **Prévia:** mostra os valores antes e depois.
5. **Confirmação:** a ficha só é gravada quando o jogador confirma.
6. **Registro:** o histórico ganha o evento `level-up`, com a classe, o nível de origem e de destino e os PV.

**Rolagem dos PV:** o dado do app usa `rng` dos serviços (`CryptoRng` no app, controlável nos testes). Também dá para digitar o resultado de um dado físico, de 1 até o tamanho do dado.

**Criação em nível alto:** o assistente cria o personagem no nível 1 e emenda as subidas até o nível inicial escolhido, cada uma com suas escolhas e sua prévia. Assim, criar direto no nível N e subir do 1 ao N passam pelo mesmo caminho e dão o mesmo resultado.

## XP, marcos e ajuste manual (marco M12)

O estado do personagem guarda `progression: { mode: "milestone" | "xp", xp }`. O padrão é marco com 0 XP, então não há migração.

- **Tabela de XP:** `xpByLevel` fica em `rulesets/`. É a tabela "Avanço de Personagem", idêntica no LdJ 2014 e no LdJ 2024 (0, 300, 900, 2.700, 6.500 … 355.000).
- **`xpStatus(state)`:** devolve o nível que o XP permite, o XP do próximo nível, se já dá para subir e se o personagem está acima do que o XP permite.
- **`levelUpNeedsAuthorization(state)`:** subir no modo XP sem alcançar o próximo nível é um **ajuste manual**. A tela exige que o jogador marque "o mestre autorizou", e o histórico registra `manual: true`. No modo marco, quem decide é o mestre, então nunca é ajuste manual.
- **Aviso `level-above-xp`:** quando o nível passa do que o XP permite, a ficha mostra um aviso permanente. É um aviso, não um erro: a personalização autorizada é permitida (prompt mestre §16).

## Catálogo de características (marco M12)

`featureGroups(state, pack)` agrupa por origem tudo o que está desbloqueado na edição e no nível atuais: classe (nível a nível, com os aumentos e a Dádiva Épica), subclasse, raça, sub-raça, antecedente e talentos (com variante e escolhas). Cada entrada traz o status do efeito e as respostas das escolhas.

A aba Características mostra tudo isso, mais o que o próximo nível traz.
