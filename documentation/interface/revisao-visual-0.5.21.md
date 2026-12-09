# Revisão visual (0.5.21)

Feita a partir dos quadros "Borda C1 em cada tema", "Frascos dos quatro temas" e "Aba Combate unificada" do canvas de design. Só aparência: nenhuma regra muda.

## Bordas (frame.tsx, frameArt.ts, frames.css)

- A linha da borda é desenhada por `PanelFrame` com um padrão SVG do pacote (`FrameDefs`, uma vez por página). Cantos, enfeite de cima e de baixo ficam centrados na linha.
- O enfeite de cima (runas, buquê, fornalha, velas) só aparece em painéis com `ornament` (hoje: o cabeçalho), porque precisa de espaço acima.
- Animações: runas andando (Arcano), folhas e flores balançando (Bosque), fogo e brasas (Forja), chamas e olhos (Cripta). Param com "Reduzir animações".
- `frameArt.ts` é gerado a partir do quadro de design; não editar à mão.

## Recipiente de PV (flasks.tsx, vesselFx.ts)

- O líquido é um grupo que desce com transição (1,9 s); ondas e bolhas por CSS. O brilho de dano/cura alterna `data-hit` (`damage-a`/`damage-b`) em vez de remontar o SVG.
- Rachaduras: 0 a 3 conforme o quarto de vida perdido; em 0 PV, 3 + falhas (até 6). Sucessos contra a morte pintam de dourado as últimas abertas. Morto: cacos que caem e ficam no chão (sem cair de novo ao reabrir a ficha). Forja: a gaiola fica.
- `cracksOpen` tem teste.

## Aba Combate

- O "modo de jogo" saiu. Na ficha temática a aba Combate tem duas colunas (`ThemedCombat`); na ficha em blocos usa o conteúdo do antigo modo de jogo.

## Dados (features/dice)

- `dice3d.tsx`: sólidos d4, d6, d8, d10 (trapezoedro), d12 e d20, com faces planas e numeração em faces opostas (teste em `dice3d.test.ts`).
- Preferência `dice-animation` do perfil: `3d` (DiceOverlay por cima da ficha), `board` (quadrinho de rolagem) ou `off`.
