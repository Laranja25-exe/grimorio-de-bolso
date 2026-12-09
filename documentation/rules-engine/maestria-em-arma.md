# Maestria em Arma (D&D 2024)

Regra nova do Livro do Jogador 2024 (cap. 3, característica "Maestria em Arma"; cap. 6, "Propriedades de Maestria"). Não existe em 2014: personagens de 2014 não têm a escolha nem efeito nos ataques.

## Conteúdo

- Cada arma do conteúdo 2024 tem uma das 8 propriedades (`WeaponItem.mastery`).
- A característica de classe traz uma escolha `weapon_mastery` com a quantidade, se é só corpo a corpo e se exige proficiência.

| Classe    | Armas                                | Restrição                      |
| --------- | ------------------------------------ | ------------------------------ |
| Bárbaro   | 2 → 3 (nv 4) → 4 (nv 10)             | corpo a corpo, simples/marcial |
| Guerreiro | 3 → 4 (nv 4) → 5 (nv 10) → 6 (nv 16) | simples ou marcial             |
| Ladino    | 2                                    | com proficiência               |
| Paladino  | 2                                    | com proficiência               |
| Guardião  | 2                                    | com proficiência               |

Números conferidos nas tabelas de classe do livro de referência (coluna "Maestria em Arma").

## Motor (`character/mastery.ts`)

- `collect` resolve `chooseByLevel` pelo nível da classe (vale o maior degrau).
- `choiceOptions` → `masteryWeaponOptions`: armas com maestria, filtradas por corpo a corpo e proficiência.
- `masteredWeapons`: tipos de arma liberados. Na multiclasse cada classe traz a sua escolha; o livro só impede acumular Ataque Extra e formas de calcular a CA.
- `AttackLine.mastery` (só armas cuja maestria o personagem liberou): nome, quando acontece (`hit`, `hit-damage`, `miss`, `light-extra`), resumo com os números, salvaguarda e dano.

| Propriedade | Inglês | Quando                | Efeito no app                                               |
| ----------- | ------ | --------------------- | ----------------------------------------------------------- |
| Afligir     | Vex    | acertou e causou dano | vantagem no próximo ataque contra a criatura                |
| Ágil        | Nick   | ataque extra da Leve  | vem na ação Atacar, sem Ação Bônus                          |
| Derrubar    | Topple | acertou               | salvaguarda de CON, CD 8 + mod. do ataque + proficiência    |
| Drenar      | Sap    | acertou               | desvantagem no próximo ataque da criatura                   |
| Empurrar    | Push   | acertou               | empurra até 3 m (Grande ou menor)                           |
| Garantido   | Graze  | errou                 | dano igual ao mod. do ataque (0 se não for positivo)        |
| Lentidão    | Slow   | acertou e causou dano | −3 m de deslocamento, não acumula                           |
| Trespassar  | Cleave | acertou corpo a corpo | ataque numa 2ª criatura a 1,5 m, sem mod. no dano, 1×/turno |

## Validação

- Faltar a escolha é **aviso** (`weapon-mastery-missing`), não erro: fichas 2024 criadas antes da regra continuam abrindo e salvando.
- Arma fora da lista ou escolhas demais são erro.

## Interface

- Criação e subida de nível: a escolha aparece no passo da classe ("Rapieira — Afligir").
- Aba Características: botão "Trocar armas da maestria" (o livro permite trocar ao terminar um Descanso Longo).
- Ataques: selo "Maestria: Afligir" e a regra com os números.

Ainda não automático: marcar sozinho a vantagem do Afligir no próximo ataque, aplicar Caído ao alvo etc. O app não acompanha a criatura alvo; o efeito aparece como instrução. O talento Mestre das Armas (+1 maestria) só entra quando vier do livro de referência.

## Testes

`packages/rules-engine/tests/mastery.test.ts` (27) e `apps/desktop/src/features/combat/mastery.test.tsx`.
