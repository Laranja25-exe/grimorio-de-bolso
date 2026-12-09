# Guerreiro completo (0.5.6, 04/12/2026)

Primeiro item da ordem combinada na auditoria de 23/11/2026: deixar o Guerreiro (inclusive o Mestre da Batalha do livro) sem nada esquecido em "Ainda sem efeito aplicado". As regras foram conferidas nos Livros do Jogador em português.

## O que passou a ter efeito

| Característica               | Edição  | O que a ficha faz                                                                                                                                                                        |
| ---------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Combate com Armas Grandes    | 2014    | Nos dados de dano de arma corpo a corpo a duas mãos (Duas Mãos, ou Versátil a duas mãos), 1 e 2 rolam de novo uma vez e vale o novo.                                                     |
| Combate com Armas Grandes    | 2024    | Na mesma situação, 1 e 2 contam como 3.                                                                                                                                                  |
| Combate com Duas Armas       | as duas | Com duas armas leves corpo a corpo equipadas, aparece o ataque "(mão inábil)" como ação bônus. Sem o estilo, o modificador só entra no dano se for negativo; com o estilo, entra sempre. |
| Ataque Extra                 | as duas | "Ação de Ataque: 2 ataques" nos Ataques. Guerreiro 11º: 3; 20º: 4. Vale também para Bárbaro, Monge, Paladino e Patrulheiro, e não acumula entre classes.                                 |
| Retomar / Recuperar o Fôlego | as duas | Já curava pelo botão do recurso (B-15); só estava marcado como pendente.                                                                                                                 |
| Estilo de Luta               | as duas | O efeito vem da opção (2014) ou do talento (2024) escolhido. Proteção fica em "você aplica na mesa".                                                                                     |
| Mestre de Armas Grandes      | 2014    | Botão "−5 no ataque, +10 no dano" nos ataques corpo a corpo com arma Pesada proficiente. O ataque bônus depois de crítico ou de derrubar fica no texto.                                  |

## Mestre da Batalha (subclasse do livro)

Os nomes e os níveis vêm do livro do jogador. As regras estão em `content-srd/src/book-mechanics.ts` e são juntadas pelo nome em `mergeBookContent`.

- **Dados de Superioridade:** quatro d8 no 3º nível, cinco no 7º e seis no 15º. Viram d10 no 10º e d12 no 18º. Voltam todos no descanso curto ou longo.
- **CD das manobras:** 8 + proficiência + o maior entre Força e Destreza, com a conta explicada.
- **Manobras:** as escolhidas aparecem num painel na aba Combate e no modo de jogo. "Usar" gasta um dado e rola, e o resultado fica no histórico. O efeito de cada manobra está no texto do livro.
- **Estudioso da Guerra:** em 2014, uma Ferramenta de Artesão; em 2024, também uma perícia da lista do Guerreiro.
- **Conheça Seu Inimigo** e **Implacável:** "você aplica na mesa".

## "Você aplica na mesa" (status novo `manual`)

São características que dependem do mestre, do alvo ou do momento do turno. Não viram conta, mas também não são "ainda não feitas". A ficha mostra uma lista separada, e a regra fica na aba Características.

- **Guerreiro 2024:** Mente Tática, Ajuste Tático, Mestre Tático, Ataques Estudados; do Campeão, Combatente Heroico e Sobrevivente.
- **2014:** Sobrevivente (Campeão) e o estilo Proteção.

## Formato (content-schema)

- **Efeitos novos:**
  - `great_weapon_fighting` (`reroll` | `min3`);
  - `two_weapon_fighting`;
  - `extra_attack` (2–4);
  - `heavy_weapon_power`;
  - `feature_dc`;
  - `maneuver`.
- **Recurso com dado:** o recurso pode ter `die` (lados por nível da classe); a ficha mostra "(d8)" no nome.
- **Motor:**
  - `sheet.attacksPerAction`, `sheet.featureDcs`, `sheet.maneuvers` e `sheet.manual`;
  - nos ataques: `damage.lowDice`, `power` e `bonusAction`;
  - `withPowerAttack(attack)`.

## Testes

- `rules-engine/tests/fighter-combat.test.ts`: os dois modos de Armas Grandes (com dados fixos), a mão inábil com e sem o estilo, o Ataque Extra por nível, o −5/+10 e a lista "na mesa".
- `apps/desktop/src/features/books/battle-master.test.ts`: dados e CD por nível, as manobras escolhidas e o Estudioso da Guerra nas duas edições.
- `apps/desktop/src/features/combat/maneuvers.test.tsx`: "Usar" gasta, rola e guarda; sem dados, o botão desliga.
