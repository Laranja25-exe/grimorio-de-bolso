# Bruxo completo (0.5.19)

Data: 06/12/2026.

## Fonte

- **2014:** SRD 5.1 e Livro do Jogador 2014 em português.
- **2024:** Livro do Jogador 2024 em português.

## Motor

- `cantrip_damage_ability.spellId`: só um truque (Explosão Agonizante → Rajada Mística).
- `resource_action.pool.plusAbility`: soma o modificador de um atributo (Bênção: Carisma + nível).
- `resource_action.restores`: valores especiais `pact-slots` (todos os espaços de Pacto) e `pact-slots-half` (metade do máximo, arredondada para cima, limitada aos gastos).
- `BOOK_OPTION_MECHANICS` (content-srd/book-mechanics.ts): mecânica das opções lidas do livro, pelo nome normalizado. Em `mergeBookContent`:
  - o efeito é somado à opção;
  - `always_prepared` só entra se a magia existir no conteúdo;
  - com a lista de Invocações, a característica "Invocações Místicas" fica completa;
  - a lista de Metamagia do livro é ignorada quando a classe já tem a escolha do conteúdo aberto (`sorcerer-metamagic…`), para não aparecer duas vezes. Escolhas antigas feitas na lista do livro ficam salvas, mas não aparecem mais.

## Invocações (nomes dos livros de referência)

| Efeito                                            | 2014                                                                                                                                                                                                                                                                                                                                                                                                           | 2024                                                                                                                                                                                                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| +Carisma no dano da Rajada Mística                | Explosão Agonizante                                                                                                                                                                                                                                                                                                                                                                                            | Explosão Agonizante (parcial: vale para um truque escolhido)                                                                                                                                                                                  |
| Visão no escuro 36 m                              | Visão Diabólica                                                                                                                                                                                                                                                                                                                                                                                                | Visão Diabólica                                                                                                                                                                                                                               |
| Perícias Enganação e Persuasão                    | Influência Enganadora                                                                                                                                                                                                                                                                                                                                                                                          | —                                                                                                                                                                                                                                             |
| Magia sempre preparada (o "sem espaço" é da mesa) | Armadura de Sombras, Idioma Bestial, Visão Mística, Vigor Abissal, Máscara das Muitas Faces, Visões nas Brumas, Larápio dos Cinco Destinos, Encharcar a Mente, Sinal de Mau Agouro, Escultor de Carne, Palavra Terrível, Sussurros Sedutores, Lacaios do Caos, Passo Ascendente, Salto Transcendental, Sussurros da Sepultura, Correntes de Cárceri, Mestre das Infindáveis Formas, Visões de Reinos Distantes | Armadura de Sombras, Vigor Ínfero, Máscara das Muitas Faces, Visões Nebulosas, Salto Sobrenatural, Passo Ascendente, Lamento das Sepulturas, Mestre das Infindáveis Formas, Visões de Reinos Distantes, Pacto da Corrente (Convocar Familiar) |
| Mesa                                              | as demais                                                                                                                                                                                                                                                                                                                                                                                                      | as demais                                                                                                                                                                                                                                     |

## Características

| Característica    | 2014                                                                   | 2024                                                |
| ----------------- | ---------------------------------------------------------------------- | --------------------------------------------------- |
| Magia de Pacto    | completa                                                               | completa                                            |
| Dádiva do Pacto   | escolha (Corrente: Convocar Familiar preparada; Lâmina e Tomo na mesa) | é Invocação                                         |
| Astúcia Mágica    | —                                                                      | 1×/descanso longo: metade dos espaços de pacto      |
| Contatar Patrono  | —                                                                      | Contato Extraplanar preparada + 1 sem espaço        |
| Mestre Místico    | 1×/descanso longo: todos os espaços de pacto                           | a Astúcia passa a recuperar todos                   |
| Bênção            | PV temporários = Car + nível (aplica)                                  | igual; também quando alguém a 3 m derruba o inimigo |
| Sorte             | +1d10, descanso curto                                                  | +1d10, usos = Car                                   |
| Resistência       | tipo à escolha                                                         | tipo à escolha, menos Energético                    |
| Lançar no Inferno | 10d10 psíquico                                                         | salvaguarda de Carisma (CD de magia), 8d10 Psíquico |

## Testes

- `packages/rules-engine/tests/warlock.test.ts` (7 casos):
  - Pacto da Corrente;
  - espaços de pacto recuperados (metade para cima e todos);
  - Contatar Patrono;
  - Bênção e Lançar no Inferno;
  - resistência escolhida, sem Energético em 2024.
- `apps/desktop/src/features/books/invocations.test.ts`: invocações lidas do livro fazem efeito (visão no escuro, perícias, magia preparada) e a Metamagia do livro não repete.
