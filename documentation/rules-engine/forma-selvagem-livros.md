# Forma Selvagem: trilha, feras dos livros e Círculo da Lua (0.5.12)

Data: 04/12/2026. Regras conferidas no Livro do Jogador 2014 em português (Círculo da Lua) e nos blocos de estatísticas do Manual dos Monstros e do Guia de Volo do usuário. Nenhum texto de livro foi copiado para o código: só números de regra nos patches de mecânica.

## Trilha e listas (motor: `deriveWildShape`)

- `tiers`: um degrau por nível em que algo muda (tabela da classe, formas conhecidas em 2024, melhorias da subclasse). Cada degrau tem ND máximo, voo, natação, formas conhecidas, elementais e `current`.
- `later`: feras que ainda não dá para assumir, com `unlockAt` (nível em que liberam, ou `null`) e o motivo. Elementais só aparecem para quem um dia vai poder virar um.
- As melhorias futuras da subclasse são lidas do conteúdo (características de nível acima do atual), para que a trilha e o "vem depois" mostrem o caminho completo.

## Efeito `wild_shape_upgrade`

| Campo        | Uso                                                                            |
| ------------ | ------------------------------------------------------------------------------ |
| `slot`       | troca a ação de transformar (Círculo da Lua: Ação Bônus)                       |
| `cr`         | `[nível, ND]` por degrau (Lua: ND 1 no 2º)                                     |
| `crDivisor`  | a partir de `from`, ND = nível ÷ `by` para baixo (Lua: do 6º, ÷ 3)             |
| `elementals` | a partir de `from`, os quatro elementais gastando `uses` usos (Lua: 10º, 2)    |
| `slotHeal`   | na forma, Ação Bônus + espaço de magia = 1d8 por círculo (`wildShapeSlotHeal`) |

As limitações de voo e natação da tabela continuam valendo. Elementais ignoram ND e movimento.

## Círculo da Lua 2014 (`BOOK_SUBCLASS_MECHANICS`)

- Forma Selvagem de Combate (2º): `slot: bonus`, `slotHeal`. Completo.
- Formas de Círculo (2º): `cr [[2,1]]`, `crDivisor {from 6, by 3}`. Completo.
- Ataque Primordial (6º): manual ("você aplica na mesa").
- Forma Selvagem de Elemental (10º): `elementals {from 10, uses 2}`. Completo.
- Mil Formas (14º): Alterar-se sempre preparada; o "à vontade" (sem gastar espaço) fica com o jogador. Parcial.

## Feras dos livros (`features/books/beasts.ts`)

- Lidas na hora do "ler o livro", guardadas como `kind: "beast"` na biblioteca local (migração 6 da library.db).
- Bloco: nome (título), linha de tipo (`Besta|Fera|Elemental` + tamanho), CA, PV e dados, deslocamento em metros convertido para pés, atributos, perícias, testes, sentidos, ND, traços e ações.
- Não repete o conteúdo aberto: mesmo nome normalizado, ou mesmos CA, PV, ND e seis atributos.
- Só os quatro elementais da Forma Selvagem entram como `creatureType: "elemental"`.
- Id `livro-<slug>`; o painel mostra a etiqueta "do seu livro".

## Limitações conhecidas

- Alguns tipos de dano do Guia de Volo saem vazios por causa do layout do PDF.
- Ataque com dois tipos de dano rola só o primeiro.
- Círculos do Xanathar e do Tasha: próxima etapa.

## Testes

`apps/desktop/src/features/books/beasts.test.ts`: leitor com blocos inventados, deduplicação, títulos triplicados, Círculo da Lua (ND por nível, trilha, Ação Bônus, cura com espaço, elemental gastando dois usos, Ataque Primordial manual, druida de outro círculo sem elementais).
