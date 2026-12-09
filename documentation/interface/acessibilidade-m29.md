# M29 — Acessibilidade

Prompt mestre §24. Ajustes **por perfil**, numa preferência só (`accessibility`). Eles mudam
apresentação e navegação, **nunca** regras ou cálculos.

## Ajustes

| Ajuste           | Opções                       | Como funciona                                                                                                                                                                                                                                                                                                             |
| ---------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tamanho do texto | 90%, 100%, 115%, 130%, 150%  | Muda o `font-size` do `<html>`; o app inteiro usa `rem`/`em`, então tudo cresce junto (inclusive caixas de seleção).                                                                                                                                                                                                      |
| Alto contraste   | ligado/desligado             | Paleta própria (`HIGH_CONTRAST` em `themes.ts`) por cima do tema, do destaque e das cores personalizadas: todo par de texto ≥ 7:1 (WCAG AAA, conferido em teste). Bordas de 2px, foco de 4px, links sublinhados, contorno nas caixas de seleção. A tela Aparência avisa que as cores dela estão guardadas mas sem efeito. |
| Animações        | Automático, Reduzir, Mostrar | `data-motion` no `<html>`. "Automático" segue `prefers-reduced-motion` do Windows; "Reduzir" desliga sempre; "Mostrar" vale mesmo com o Windows pedindo menos movimento.                                                                                                                                                  |

O último ajuste usado fica também no `localStorage`, para a tela de perfis já abrir legível.

## Atalhos de teclado

| Ação                                                                                   | Padrão                     |
| -------------------------------------------------------------------------------------- | -------------------------- |
| Abas Principal, Combate, Magias, Inventário, Características, Personalidade e História | Alt+1 … Alt+6              |
| Modo de jogo / ficha completa                                                          | Alt+J                      |
| Livros, Backups, Aparência, Acessibilidade                                             | Alt+L, Alt+B, Alt+P, Alt+K |

- Combinações precisam de **Ctrl ou Alt** (para não atrapalhar a digitação); F1–F12 podem ser usadas sozinhas.
- A tecla é lida pelo **código físico** (`KeyA`, `Digit1`), porque Alt+número gera caracteres diferentes em alguns teclados; sem código (teclado virtual, automação) vale a própria tecla.
- **Recusados:** combinações do Windows e da edição de texto (`RESERVED`: Alt+F4, Ctrl+C/V/X/Z/Y/A/F/P…) e uma combinação já usada por outra ação (a mensagem diz qual).
- Uma preferência gravada com atalhos repetidos volta aos padrões; valores desconhecidos são ignorados.
- Enquanto se escolhe uma combinação nova, nenhum atalho do app dispara; Esc cancela; sair do campo cancela.
- Com uma tela por cima (Livros, Aparência…), os atalhos da ficha não mexem na ficha escondida.
- Botões e abas têm `aria-keyshortcuts` e a dica (`title`) com o atalho.

## Leitor de tela

- **"Pular para o conteúdo"** é o primeiro item do Tab; leva a `#conteudo`.
- **Nome acessível = texto visível** (WCAG 2.5.3): os botões "como foi calculado" (`Explain`) e "Abrir o perfil" não usam mais `aria-label`; o nome vem do próprio conteúdo mais um texto oculto (ex.: "Deslocamento: 10,5 m. Ver como foi calculado"). O botão de rolar ataque passou a "Rolar acerto do ataque: …", que contém o "Acerto" visível.
- **Indicadores sem depender só de cor:** usado/disponível, equipado, natural 1/20, edição 2014/2024, mudanças na subida de nível e espaços de magia têm texto ou forma (● ○ ▲) além da cor.

## Testes

- `src/a11y.test.tsx`: **axe-core** em todas as telas (perfis, biblioteca, as seis abas, modo de jogo, livros, backups, aparência, acessibilidade) — zero violações. O contraste de cor não é medido no jsdom; é conferido em `themes.test.ts` (AA) e `accessibility-model.test.ts` (AAA no alto contraste).
- `src/app/accessibility-model.test.ts`: combinações, reservas, conflitos, leitura da preferência, aplicação no documento.
- `src/features/accessibility/accessibility.test.tsx`: ajustes aplicados e salvos, pular para o conteúdo, atalhos (abas, modo de jogo, telas), troca/remoção/restauração e Esc.
- Ponta a ponta (WebView real): Alt+K abre a tela; 130% dá 20,8px de fonte e o alto contraste é aplicado.

`src/test/visible-text.ts` ajuda os testes a comparar só o texto visível (sem o texto oculto para leitores de tela).
