# Patrulheiro completo (0.5.16)

Data: 05/12/2026.

## Fonte

- **2014:** SRD 5.1 (Patrulheiro oficial do Livro do Jogador). O livro de 2014 usado como referência traz o Patrulheiro Revisado (Arcanos Revelados), uma variante com outras regras, e por isso não foi usado como referência. Isso fica registrado para não haver mistura.
- **2024:** Livro do Jogador 2024 em português.

## Motor

`resource_action.spendSlot`: gasta um espaço de magia à escolha sem rolar (Consciência Primitiva). A Destruição Divina usa o mesmo caminho, com `slotDice`.

## 2014

| Característica                                                          | Na ficha                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inimigo Favorito (1º, 6º, 14º)                                          | escolha de tipo + idioma; vantagens de rastrear e lembrar na mesa                                                                                                                                                                                                                          |
| Explorador Natural (1º, 6º, 10º)                                        | escolha de terreno; benefícios na mesa                                                                                                                                                                                                                                                     |
| Conjuração                                                              | já existia; marcada completa                                                                                                                                                                                                                                                               |
| Consciência Primitiva                                                   | ação + espaço à escolha                                                                                                                                                                                                                                                                    |
| Caminho da Floresta, Mimetismo, Sentidos Selvagens, Matador de Inimigos | mesa                                                                                                                                                                                                                                                                                       |
| Desaparecer                                                             | Esconder como Ação Bônus                                                                                                                                                                                                                                                                   |
| Caçador                                                                 | Presa (Assassino de Colossos +1d8 por botão; Matador de Gigantes reação; Destruidor de Hordas); Táticas (Vontade de Ferro = vantagem; as outras na mesa); Ataque Múltiplo (Saraivada / Ataque Giratório); Defesa Superior (Evasão na mesa; Resistir à Maré e Esquiva Sobrenatural reações) |

## 2024

| Característica                                                                          | Na ficha                                                                                                                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Inimigo Favorito                                                                        | Marca do Predador sempre preparada; 2/3/4/5/6 conjurações sem espaço (1º/5º/9º/13º/17º)                                                    |
| Errante                                                                                 | +3 m sem Armadura Pesada; Escalada/Natação iguais ao Deslocamento na mesa (parcial)                                                        |
| Incansável                                                                              | Sab usos; ação; 1d8 + Sab de PV temporários (aplica); Exaustão no descanso curto na mesa                                                   |
| Véu da Natureza                                                                         | Sab usos; Ação Bônus                                                                                                                       |
| Predador Implacável, Caçador Preciso, Sentidos Selvagens, Matador de Inimigos Favoritos | mesa                                                                                                                                       |
| Caçador                                                                                 | Conhecimento do Caçador na mesa; Presa (Colossos / Hordas); Táticas (na mesa); Presa Superior na mesa; Defesa do Caçador Superior (reação) |

## Testes

`packages/rules-engine/tests/ranger.test.ts` (8 casos):

- escolhas por nível;
- espaço gasto;
- opções do Caçador viram ações;
- usos sem espaço por nível;
- +3 m;
- Incansável;
- pendências no 20º.
