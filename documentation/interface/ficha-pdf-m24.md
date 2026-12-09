# Ficha em PDF e impressão (M24)

Prompt mestre §22. Decisão técnica: [ADR-004](../adr/ADR-004-ficha-em-pdf.md).

## Onde fica

Na ficha, ao lado de "Subir de nível": **Salvar em PDF** (pergunta onde salvar) e **Imprimir** (abre o PDF no leitor do Windows; de lá, Ctrl+P).

## O que vai no PDF (A4, retrato)

1. **Cabeçalho:** retrato (ou a inicial num selo), nome, raça/espécie, classes e subclasses, antecedente, nível, tendência, XP (se usar XP) e a edição.
2. **Valores:** CA (com a fórmula), PV atuais/máximos, PV temporários, iniciativa, deslocamento, proficiência, Dados de Vida, Visão no Escuro.
3. **Situação atual:** morrendo/estável/morto, condições (com o que as trouxe e as rodadas), Exaustão e Concentração.
4. **Atributos** (valor, modificador, resistência), **passivas** e **perícias** (círculo vazio, cheio ou duplo: sem, com proficiência ou especialização — não depende de cor).
5. **Proficiências** (armaduras, armas, ferramentas, idiomas, talentos), **ataques** e **recursos** (usos e como recuperam).
6. **Magias:** CD, ataque e limites por classe, espaços (e Pacto), magias por círculo com escola, tempo, alcance, componentes, duração, Concentração/Ritual e o estado (preparada, sempre preparada pela subclasse, conhecida, no grimório, favorita).
7. **Inventário:** moedas, carga, sintonia e cada item (quantidade, peso, equipado, sintonizado, cargas).
8. **Características** por origem e nível, com as escolhas feitas; Homebrew e ajustes manuais identificados.
9. **Personalidade e história** (só os campos preenchidos).
10. **Rodapé** em todas as páginas: app, personagem, edição, data e "página X de Y".

Nada é recalculado para o PDF: o modelo usa os valores do motor, os mesmos da tela.

## Identidade visual

**Visual do PDF** (escolha ao lado de "Salvar em PDF"; começa no visual que o jogador está usando, e nos estilos simples no Clássico):

| Visual           | Papel e cores                                    | Títulos e nomes                  | Peças                                                                                           |
| ---------------- | ------------------------------------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Clássico         | Branco, tinta escura, cor da edição nos detalhes | Alegreya                         | —                                                                                               |
| Bosque Ancestral | Pergaminho claro, verde-folha e madeira          | Uncial Antiqua, Fondamento       | Galhos com folhas nos cantos, folha nos títulos, fatia de tronco nos atributos, frasco de seiva |
| Arcano Estelar   | Branco azulado, azul-violeta e ouro              | Cinzel Decorative, Cormorant     | Arcos com estrela nos cantos, estrela nos títulos, selo rúnico, fiala de cristal                |
| Forja Anã        | Branco quente, brasa e ferro                     | Metamorphous, IM Fell English SC | Cantoneira de ferro rebitada, rebite nos títulos, escudinho, garrafa com gaiola                 |
| Cripta           | Cor de osso, verde de alma e carmim              | Pirata One, Alegreya             | Ossos com caveira nos cantos, caveira nos títulos, medalhão de pedra, garrafa-crânio            |

- Em todos, o papel continua claro (gasta pouca tinta), o texto corrido é Alegreya Sans e as marcas das perícias continuam sendo de forma (círculo vazio, cheio, duplo), não só de cor.
- Os visuais ganham uma moldura com os cantos do pacote em todas as páginas e o recipiente de PV com o líquido na altura dos PV atuais (o mesmo desenho da tela, `features/sheet/themed/vesselShapes.ts`).
- O conteúdo é o mesmo em todos: o visual só muda a aparência. Código: `features/pdf/looks.tsx`.

## Testes

- `features/pdf/pdf.test.tsx`: o modelo da Druida 5 (2024) e o PDF gerado de verdade (A4, texto pesquisável, rodapé, sem caracteres faltando), também nos quatro visuais (com as fontes de cada um embutidas).
- `features/pdf/pdfActions.test.tsx`: os botões salvam e mandam imprimir; nome de arquivo seguro no Windows.
- `src-tauri/src/storage/pdf.rs`: só aceita PDF, grava de forma atômica e troca a cópia de impressão.
- Ponta a ponta: no app compilado, "Imprimir" gera o PDF e grava a cópia (15/15 passos).
