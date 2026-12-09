# Resistências, imunidades, vulnerabilidades, cobertura e ataque de oportunidade (0.5.7)

Conferido nos Livros do Jogador em português (2014, cap. 9 "Combate"; 2024, glossário de regras).

## Regras

- **Resistência:** metade do dano, arredondado para baixo. **Vulnerabilidade:** o dobro. **Imunidade:** nenhum dano.
- Várias resistências (ou vulnerabilidades) ao mesmo tipo contam **uma vez só**.
- Ordem: primeiro os modificadores (o jogador digita o total), depois a resistência e por último a vulnerabilidade.
- **Cobertura:** meia dá +2 na CA e nas resistências de Destreza, três quartos dá +5. Com cobertura total, o personagem não pode ser alvo direto, então a CA não muda.
- **Ataque de oportunidade:** quando um inimigo que você vê sai do seu alcance, você usa a reação para fazer um ataque corpo a corpo.

## Motor

- **Esquema de conteúdo:** novo efeito `damage_defense` (`defense`, `types` ou `"all"`, `when`). `when` é o texto da situação (ex.: "em Fúria"). Quando existe, a defesa só vale se o jogador marcar.
- **Estado do personagem:**
  - `damageDefenses` guarda as defesas anotadas (no máximo 40), cada uma com id, defesa, tipo ou "all", e nota.
  - `cover` guarda a cobertura e volta a `"none"` em `endCombat`.
- **`deriveSheet().damageDefenses`** junta três fontes:
  - as defesas que vêm dos efeitos;
  - Petrificado, que dá resistência a todos os tipos;
  - as anotadas, que aparecem como "Ajuste manual".

  Cada defesa tem uma `key` estável.

- **`adjustDamage(defenses, amount, type, active)`** faz a conta pura. `applyDamage(..., { type, active })` aplica a conta e põe no relatório `raw`, `type` e `applied`. Dano zerado não pede teste de Concentração.
- **Cobertura:** a contribuição `cover-*` entra em `armorClass` (depois da sobrescrita manual) e em `savingThrows.dex`.
- **Ações:**
  - `setCover`;
  - `addDamageDefense`, que recusa uma defesa repetida;
  - `removeDamageDefense`.
- **Ataques:** `AttackLine.melee` vale para o desarmado e para armas sem "à distância". A mão inábil (ação bônus) não oferece ataque de oportunidade.

## Conteúdo

| Origem                               | Defesa                                              |
| ------------------------------------ | --------------------------------------------------- |
| Draconato 2014 (ancestral escolhido) | resistência ao tipo do dragão                       |
| Draconato 2024 (cor)                 | resistência ao tipo do dragão                       |
| Anão 2014 e 2024                     | resistência a veneno                                |
| Tiferino 2014                        | resistência a fogo                                  |
| Tiferino 2024                        | abissal: veneno; ctônico: necrótico; infernal: fogo |
| Fúria 2014 e 2024                    | concussão, perfurante e cortante, "em Fúria"        |
| Petrificado                          | resistência a todos os tipos                        |

## Interface

- **"Dano e cura":**
  - um seletor de tipo;
  - caixinhas para as defesas de situação;
  - a prévia "9 → 4 (resistência: …)".

  A mensagem salva mostra o dano antes e depois.

- **Aba Combate, bloco "Defesas":**
  - o seletor de cobertura;
  - a lista das defesas com a origem;
  - "Anotar defesa" (tipo, defesa e "de onde vem") e o botão de remover nas anotadas.
- **Ataques em combate:** o botão "Oportunidade" gasta a reação e rola o ataque. Fica desabilitado depois que a reação foi usada ou se o personagem estiver incapacitado.

## Testes

- `packages/rules-engine/tests/damage-defenses.test.ts` (13 testes):
  - a conta: ordem, contar uma vez só, imunidade, defesa de situação;
  - as espécies;
  - a Fúria;
  - Petrificado;
  - as defesas anotadas;
  - Concentração;
  - a cobertura.
- `apps/desktop/src/features/combat/combat.test.tsx` (3 testes novos):
  - o ataque de oportunidade gasta a reação;
  - sem combate, não há botão;
  - cobertura e defesa anotada mudam o dano pela interface.
