# Suplementos 2014 e círculos de druida (0.5.13)

Data: 04/12/2026. Regras conferidas nos livros (Guia de Xanathar para Todas as Coisas e Caldeirão de Tasha para Tudo, em português). Nenhum texto de livro entra no código: só nomes, níveis e números de regra.

## Leitura das subclasses dos suplementos (`features/books/supplements.ts`)

Os Livros do Jogador põem as subclasses logo depois do título do grupo ("CÍRCULOS DRUÍDICOS"). Os suplementos não, então há dois leitores, usados depois do leitor do Livro do Jogador:

- **Tabela (Xanathar):** "CARACTERÍSTICAS DO …" + "Nível de <Classe> Característica" (às vezes em duas linhas).
  - O "º" sai como algarismo ("22" = 2º, "19" = 1º, "3!!" = 3º). A sequência crescente a partir do nível da subclasse decide.
  - Linha sem número que não continua a anterior é outra linha da tabela. O nível vem do texto da característica ("No 7º nível").
  - O nome vem de um título limpo parecido logo antes. Títulos com espaços quebrados são remontados com as palavras do próprio livro (`respace`), e palavras partidas são juntadas (`fixWords`).
- **Etiqueta (Tasha):** "Nome" / "Característica de 2º nível do Círculo das Estrelas".
  - A classe é a do capítulo (página que começa com o nome da classe; "Guardião" = Patrulheiro).
  - Palavra única em minúscula é nome de classe na frase, não subclasse.
- **Tabela de magias:** lida do texto das características (`spellTable`), com nomes de outras traduções (`SPELL_ALIASES`).
- **Correção conferida:** quando a regra está conferida, `BOOK_SUBCLASS_MECHANICS[…].spells` substitui a tabela lida. Motivo: a tradução do Tasha chama Doença Plena de "Praga", que no SRD é outra magia.

Resultado nos livros: 26 subclasses do Xanathar e 26 do Tasha. Ainda perdidas por causa do PDF:

- algumas características do Cavaleiro, do Espadachim e do Domínio da Forja;
- a magia Aura de Vida do Fogo Selvagem, que não está no conteúdo aberto.

## Identificação

`identifyBook`: Xanathar, Tasha, Volo, Manual dos Monstros e Mordenkainen são 2014 pelo nome. Vale primeiro o nome do arquivo e, depois, o que aparece antes nas primeiras páginas. A tradução do Tasha usa "círculo" e "Espécie", que pareciam 2024.

## Motor

- Máximo de recurso `{ kind: "proficiency" }`.
- `resource_action`:
  - `resource: "none"` (sem limite de usos);
  - `expr.sidesSteps` (dado por nível);
  - `pool.plus` e `pool.kind` (`split`, `temp-hp`, `self-temp-hp` aplicado na hora, `each`);
  - `variable` (dados à escolha, até nível ÷ N, +1 PV temporário por dado);
  - `performClassAction(…, { amount })`.

## Círculos (`BOOK_SUBCLASS_MECHANICS`, 2014)

| Círculo       | Característica                                                                                                                           | Situação                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Sonhos        | Bálsamo: d6 = nível, Ação Bônus, até metade do nível por vez, +1 PV temp./dado, descanso longo                                           | completo                                          |
| Sonhos        | Lareira de Sombra e Luar                                                                                                                 | mesa                                              |
| Sonhos        | Caminhos Ocultos: Sabedoria usos (mín. 1); Ação Bônus 18 m você / ação 9 m aliado                                                        | completo                                          |
| Sonhos        | Caminhante dos Sonhos: 1 por descanso longo                                                                                              | completo                                          |
| Pastor        | Voz da Natureza: Silvestre                                                                                                               | parcial (falar com feras é da mesa)               |
| Pastor        | Espírito Totêmico: Ação Bônus, 1 por descanso curto; Urso 5 + nível PV temp.; Unicórnio cura = nível                                     | completo                                          |
| Pastor        | Invocador Poderoso, Espírito Guardião                                                                                                    | mesa                                              |
| Pastor        | Chamado de Fidelidade: 1 por descanso longo                                                                                              | completo                                          |
| Esporos       | Magias: Toque Arrepiante; Cegueira/Surdez, Repouso Tranquilo; Animar Mortos, Forma Gasosa; Malogro, Confusão; Névoa Mortal, Doença Plena | completo                                          |
| Esporos       | Aura de Esporos: reação, d4/d6/d8/d10 (2º/6º/10º/14º), CD de magia                                                                       | completo                                          |
| Esporos       | Entidade Simbiótica: ação, gasta Forma Selvagem, 4 × nível PV temp.                                                                      | parcial (+1d6 e dado dobrado são da mesa)         |
| Esporos       | Infestação Fúngica: Sabedoria usos, reação                                                                                               | completo                                          |
| Esporos       | Expansão de Esporos                                                                                                                      | mesa                                              |
| Esporos       | Corpo Fúngico: imune a Cego, Surdo, Amedrontado, Envenenado                                                                              | parcial (crítico vira acerto normal)              |
| Estrelas      | Mapa Estelar: Orientação e Raio Guiador sempre preparadas; Raio Guiador grátis = bônus de proficiência                                   | completo                                          |
| Estrelas      | Forma Estelar: Ação Bônus, gasta Forma Selvagem; Arqueiro e Cálice 1d8 + Sab (2d8 no 10º)                                                | completo                                          |
| Estrelas      | Presságio Cósmico: reação, d6, usos = bônus de proficiência                                                                              | completo                                          |
| Estrelas      | Constelações Cintilantes                                                                                                                 | parcial (2d8 automático; voo do Dragão é da mesa) |
| Estrelas      | Totalmente Estrelado                                                                                                                     | mesa                                              |
| Fogo Selvagem | Magias de círculo (sem Aura de Vida, fora do conteúdo aberto)                                                                            | parcial                                           |
| Fogo Selvagem | Invocar Espírito: ação, gasta Forma Selvagem, 2d6 de fogo, CD                                                                            | parcial (o espírito é da mesa)                    |
| Fogo Selvagem | Vínculo Aprimorado: +1d8                                                                                                                 | completo                                          |
| Fogo Selvagem | Cauterizar Chamas: reação, 2d10 + Sab, usos = bônus de proficiência                                                                      | completo                                          |
| Fogo Selvagem | Renovação Ardente: 1 por descanso longo                                                                                                  | completo                                          |

## Testes

`apps/desktop/src/features/books/druid-circles.test.ts` cobre:

- recursos e ações de cada círculo;
- dados à escolha;
- PV temporários;
- magias conferidas e imunidades;
- leitor de tabela e de etiqueta com texto inventado;
- identificação dos suplementos.
