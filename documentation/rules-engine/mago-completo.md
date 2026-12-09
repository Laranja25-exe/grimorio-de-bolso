# Mago completo (0.5.26)

Data: 09/12/2026.

## Fonte

- **2014:** SRD 5.1 e Livro do Jogador 2014 em português.
- **2024:** Livro do Jogador 2024 em português.

## Motor

Efeitos novos (content-schema):

| Efeito                 | Para quê                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spell_mark`           | Vagas de Maestria de Magias e Assinatura Mágica: círculo de cada vaga, recurso do uso sem espaço (se houver), sempre preparada, só magias de ação. |
| `spell_damage_ability` | Soma um atributo a uma jogada de dano das magias de uma escola da classe (Evocação Potencializada).                                                |
| `cantrip_half_damage`  | Aviso no resultado do truque: metade do dano em quem passa na salvaguarda (2024: ou quando o ataque erra).                                         |
| `spellbook_bonus`      | Magias extras no grimório (2024 Versado em Evocação).                                                                                              |
| `overchannel`          | Sobrecarga: dano máximo; custo em PV a partir do 2º uso.                                                                                           |

- Estado: cada magia do personagem pode ter `mark` (`spell-mastery` ou `signature-spells`).
- `setSpellMark` marca e desmarca. Recusa: círculo errado, vaga ocupada, característica ainda não alcançada e, na Maestria 2024, magia que não é de uma ação.
- `castSpell`:
  - `free: true` numa magia marcada sai sem espaço, só no círculo da própria magia. A Assinatura gasta o recurso da vaga (`signature-spell-1` ou `-2`, que voltam no descanso curto ou longo).
  - `overchannel: true` deixa o dano no máximo. Exige espaço do 1º ao 5º círculo. A partir do 2º uso, o resultado traz `selfDamage`: (1 + usos anteriores) × círculo d12 de dano Necrótico.

## Características

| Característica               | 2014                                                           | 2024                                              |
| ---------------------------- | -------------------------------------------------------------- | ------------------------------------------------- |
| Recuperação Arcana           | completa (botão na aba Magias)                                 | completa                                          |
| Ritual pelo grimório         | completa (Conjuração de Ritual)                                | completa (Adepto de Ritual)                       |
| Memorizar Magia              | —                                                              | completa (a ficha deixa trocar a magia preparada) |
| Dominar / Maestria de Magias | 1º e 2º círculo, sem espaço quando preparadas                  | sempre preparadas, só magias de uma ação          |
| Assinatura Mágica            | duas de 3º, sempre preparadas, 1×/descanso curto cada          | igual                                             |
| Evocação Instruída / Versado | mesa (metade do custo de copiar)                               | +2 magias no grimório, +1 a cada círculo novo     |
| Esculpir Magias              | mesa                                                           | mesa                                              |
| Truque Potente               | aviso: metade do dano em quem passa na salvaguarda             | também quando o ataque erra                       |
| Evocação Potencializada      | +Int numa jogada de dano de magia de evocação (truques também) | igual                                             |
| Sobrecarga                   | dano máximo; 2º uso 2d12/círculo, +1d12 por uso                | igual (com espaço do 1º ao 5º)                    |

## Interface

- Aba Magias, painel Conjuração: escolha das magias de domínio (Maestria e Assinatura) por vaga, com o uso disponível ou já gasto.
- Conjurar: opção "Sem espaço (Maestria de Magias / Assinatura Mágica)" e caixa "Sobrecarga: dano máximo", com o custo do próximo uso.
- O resultado mostra o dano em você da Sobrecarga, com botão para rolar. O dano é aplicado no painel de dano.

## Fica para depois

- As outras escolas lidas do livro (Abjuração, Adivinhação, Ilusão etc.) continuam só com a mecânica simples, como as outras subclasses de suplementos.

## Testes

- `packages/rules-engine/tests/wizard.test.ts` (10 casos): Assinatura, Maestria (2014 e 2024), Evocação Potencializada, Truque Potente, Sobrecarga, Versado em Evocação, nada pendente no Mago 20.
- `apps/desktop/src/features/spells/wizard.test.tsx`: marca a Assinatura, conjura sem espaço e a Sobrecarga cobra no 2º uso.
