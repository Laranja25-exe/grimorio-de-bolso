# Guia de design — visuais da ficha

Este guia registra as decisões visuais do D&D Companion, tomadas nos protótipos do canvas "D&D Companion — ficha temática (mockups)". A referência aprovada é a ficha **Bosque definitivo** (Brena Valdoro, Druida 5, Círculo da Lua, 2024).

O guia tem duas camadas:

1. **Regras comuns:** valem para todo visual e não mudam de um para outro.
2. **Ficha de cada visual:** material, fontes, cores e a "cara" de cada momento animado.

Visual novo não inventa comportamento. Ele só preenche a sua ficha na camada 2.

> A personalização visual nunca altera cálculos ou regras. Todo número exibido vem do motor de regras. Os protótipos têm números escritos à mão só porque o canvas não roda o código do app.

---

## 1. Regras comuns

### 1.1 Qualidade (o que não pode)

- **Nada de texto borrado.** Não girar nem aplicar filtro (blur, drop-shadow) em contêineres que tenham texto. Rotação e filtro só em desenho (SVG) sem texto.
- **Nada de "cara de robô".** Evitar quadradinhos genéricos, bolinhas soltas e cards idênticos com a mesma sombra. Cada peça usa o material do visual: tábua, folha, selo, placa etc.
- **Sem espaço sobrando.** O conteúdo fica centralizado e preenche o painel; nada de grupos "largados" num canto.
- **Nada fora da caixa.** Texto, dica ou número nunca vaza do seu contêiner.
- **Nomes simples.** Use "Res." e não "Teste de resistência" em botões; títulos curtos; explicações só onde ajudam.
- **Ícone para tudo ou para nada.** Se uma magia tem ícone, todas têm, pela escola. Se uma condição tem ícone, todas têm.
- **Nada de texto de livro.** Protótipos e app usam só nomes e fatos de regra; nenhum trecho dos livros.

### 1.2 Estrutura da ficha

**Cabeçalho**

- Retrato (vivo quando houver imagem), nome com o **escudo pequeno** do brasão ao lado, espécie, classe, subclasse e edição.
- Condições ativas como chips com ícone, mais o botão "Condições" que abre a lista completa.
- CA num anel, e Iniciativa, Deslocamento, Proficiência e Percepção passiva em blocos 2×2.

**Pontos de vida**

- Frasco que enche e esvazia, PV temporários e Dados de Vida.
- Botões de dano e cura, e os testes contra a morte quando estiver a 0 PV.

**Atributos e perícias**

- O atributo inteiro é clicável e rola o teste. O botão "Res." logo abaixo rola a resistência, também fora do modo de jogo.
- Proficiência é marcada por **forma** (folha cheia, borda), nunca só por cor.

**Rolagem**

- Painel do dado e cartão de resultado: medalhão com o total, título e subtítulo, e chips "d20 X", "+N origem", "contra CD".

**Magia e recursos**

- Espaços de magia por círculo, a lista de magias com ícone da escola e os recursos de classe ("munição").
- Descanso curto: ícone de alguém respirando. Descanso longo: fogueira.

**Modo de jogo**

- É a mesma ficha, compacta. Não é uma ficha separada.
- Ações agrupadas por tipo: ação, ação bônus, reação, uma vez por turno.

### 1.3 Momentos animados

O comportamento é igual em todos os visuais; cada um muda só a aparência (ver camada 2).

| Momento                   | Quando                                                               | Comportamento                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rolagem                   | clicar em teste, resistência, perícia ou ataque                      | O dado 3D gira e cai; o número sai do dado e voa somando: "natural + bônus = total".                                                                                                    |
| Crítico                   | **20 natural** em qualquer d20 (regra da mesa: 20 natural é crítico) | Clarão, explosão de partículas do tema, texto "CRÍTICO!" e selo no resultado.                                                                                                           |
| Falha crítica             | 1 natural                                                            | Véu vermelho, partículas caindo, "FALHA CRÍTICA".                                                                                                                                       |
| Dano / cura               | mudança de PV                                                        | O frasco anima; com PV baixo (¼ ou menos), borda vermelha pulsando.                                                                                                                     |
| Concentração              | magia de concentração ativa                                          | Anel girando no retrato; dano pede o teste com CD = máx(10, metade do dano); um × encerra.                                                                                              |
| Estabilização             | 3 sucessos nos testes contra a morte                                 | Símbolo de vida calmo e "Estável". O texto explica que fica inconsciente e volta com 1 PV depois de 1d4 horas.                                                                          |
| Morte                     | 3 falhas, ou dano massivo                                            | A ficha perde a cor, partículas caem devagar, "Morreu" com a causa e a opção de reviver.                                                                                                |
| Reviver                   | magia de reviver (ex.: Revivificar)                                  | Feixe de luz, partículas subindo, a cor volta, "De volta!".                                                                                                                             |
| Subir de nível            | botão de nível                                                       | Raios girando e uma janela com "o que muda" antes de confirmar.                                                                                                                         |
| Conjurar em círculo maior | magia de 1º círculo ou mais                                          | Janela com botões de círculo, "o que muda" (ex.: 2d8 + 4 → 6d8 + 4), a regra numa frase e o que continua igual. Os números vêm do motor (`spellEffect` no círculo base e no escolhido). |

**Como está feito (0.5.1).** `features/sheet/themed/moments/Moments.tsx` desenha uma camada por cima da ficha, sem cliques e escondida do leitor de tela (o que aconteceu já está escrito na ficha). As partículas são de `moments/particles.ts`, uma por pacote: folhas no Bosque, estrelas no Arcano, faíscas e cinzas na Forja, chamas verdes e gotas na Cripta. O texto usa a fonte de título do pacote. O crítico e a falha aparecem quando o dado para (1,3 s). O frasco brilha e treme no dano e brilha na cor do pacote na cura, e o líquido sobe e desce suavemente. A ficha fica em cinza enquanto o personagem está morto (`data-vital` em `.tk-page`), também com "reduzir animações". O anel de Concentração gira. Com "reduzir animações", os momentos não aparecem e nada se move.

**Regras técnicas das animações**

- Use valores calculados a partir do tempo (`requestAnimationFrame`), não keyframes CSS que reiniciam quando o elemento é recriado.
- Nenhum efeito determina resultado. O dado é sorteado antes e a animação só mostra.
- **Reduzir animações:** os efeitos em movimento somem. O que tem significado continua, parado: o cinza da morte, os olhos fechados do retrato, os selos de crítico.
- Galhos e enfeites dos painéis ficam presos ao próprio painel (`isolation: isolate`). Nunca passam por cima de janelas e efeitos.

### 1.4 Retrato vivo

- **Origem:** a imagem que o jogador importar.
- **Camadas:** corpo respirando e cabeça recortada balançando em torno do pescoço, com pálpebras na cor da pele piscando (às vezes duas vezes seguidas).
- **Reações ao estado:**
  - PV baixo: respiração rápida.
  - Caído a 0 PV: olhos fechados, cabeça inclinada, respiração lenta.
  - Morto: imóvel, olhos fechados e cinza.
- **Ajustes:** intensidade da respiração, do balanço e frequência da piscada (inclusive desligada).
- **No app (22/11/2026):** "Retrato vivo…" (ao lado de "Trocar retrato"; na ficha temática, no menu "⋯") abre a tela de marcação:
  - O jogador escolhe a marca (olho da esquerda, olho da direita, pescoço) e toca na imagem, ou arrasta. Pelo teclado, as marcas são botões que andam com as setas (Shift anda mais).
  - A cabeça é uma elipse calculada a partir dos olhos e do pescoço (mostrada tracejada), com borda suave. Ela gira em torno do pescoço.
  - A cor da pálpebra é tirada da pele logo acima dos olhos e pode ser trocada à mão.
  - Ajustes: respiração e balanço (0 a 100), piscar (desligado, raro, normal, frequente).
  - Prévia ao vivo, com os botões Normal, PV baixo, Caído e Morto.
  - Guardado na ficha (`portraitRig`, em frações do quadrado central da imagem) e vai junto na exportação JSON. Trocar a imagem desliga o retrato vivo, porque as marcas eram da outra imagem.
  - Código: `components/portraitMotion.ts` (cálculos), `components/LivingPortrait.tsx` (camadas) e `features/sheet/PortraitRigDialog.tsx` (tela de marcação).
- **Enquadrar (23/11/2026, 0.5.3):** "Enquadrar…" escolhe o quadrado da imagem que aparece no círculo (arrastar e "Aproximar", até 6×). Foi feito depois do teste com uma imagem de corpo inteiro, em que o rosto ocupava um décimo do círculo e a piscada não aparecia.
  - Guardado na ficha (`portraitFrame`, em frações da largura e da altura da imagem) e no resumo da biblioteca. O PDF recorta o mesmo quadrado.
  - As marcas do retrato vivo são frações desse quadrado e acompanham o mesmo ponto quando o enquadramento muda (`moveRig`). Trocar a imagem apaga os dois.
  - O recorte é feito com a imagem maior e deslocada (`frameStyle`), e não com `object-view-box`: no Chrome/WebView2 ele erra a escala dentro de cantos arredondados.
  - A cor da pálpebra vem da pele em volta dos olhos (`pickSkin`): fica com os pixels que parecem pele e deixa de fora cabelo, cílios e fundo.
  - **Conta-gotas (0.5.4):** "Pegar da imagem" espera um toque na imagem e pega a cor dali (`colorAt`: a média do meio de um pedacinho, sem os traços do desenho). "Automático" usa a pele em volta dos olhos.

### 1.5 Brasão

- Níveis 1–2: símbolo da classe.
- **No nível em que a subclasse chega:** ganha a carga da subclasse. Esse nível varia por classe e por edição; vem do motor.
- Multiclasse: escudo dividido entre as classes.
- Na ficha aparece só o escudo pequeno ao lado do nome. O brasão completo (elmo, manto, lema) fica para telas próprias.

### 1.6 Habilidades de classe — como cada tipo aparece

| Tipo                    | Exemplos                                        | Peça visual                                                                                                                                                                      |
| ----------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uma vez por turno       | Ataque Furtivo, Ataque Extra                    | Símbolo que fica "pronto" no começo do turno e "usado" depois. Ao acertar, oferece aplicar (ex.: "Aplicar Ataque Furtivo (3d6)?"). Os dados entram no dano com a mesma animação. |
| Usos limitados          | Retomar o Fôlego, Surto de Ação, Inspiração     | Cada uso é um objeto da classe (cantil, etc.), não uma bolinha. Mostra quando volta (descanso curto/longo).                                                                      |
| Estado ligado/desligado | Fúria, Forma Selvagem                           | A ficha reage (borda, números afetados marcados) e explica "por que mudou".                                                                                                      |
| Passiva                 | Evasão, Defesa sem Armadura                     | Selinho no lugar onde faz efeito; passar o mouse explica a regra e a origem.                                                                                                     |
| Reação                  | Esquiva Sobrenatural, Escudo Arcano             | Fica no quadro de reação do modo de jogo, com o gatilho escrito.                                                                                                                 |
| Recurso ("munição")     | Forma Selvagem, Cura pelas Mãos, Pontos de Foco | Perto dos espaços de magia, no material do tema; clicável para gastar e devolver.                                                                                                |

Valores e níveis de cada habilidade vêm do motor e do conteúdo, separados por edição (2014/2024).

### 1.7 Multiclasse

- **Recursos:** área por classe, com a cor e o ícone do brasão de cada uma.
- **Modo de jogo:** junta tudo por tipo de ação (o que posso fazer agora), não por classe.
- **Espaços de magia:** a tabela combinada aparece uma vez. Os espaços de Pacto ficam separados, porque voltam no descanso curto.
- **Benefícios que não acumulam** aparecem uma vez só, com o selo explicando.

### 1.8 Acessibilidade

- Tudo clicável é botão de verdade, com nome acessível (ex.: "Teste de Sabedoria, +4").
- Foco visível em todo controle.
- Estados nunca dependem só de cor: forma, ícone ou texto junto.
- Janelas usam `role="dialog"`/`alertdialog` com título.
- Contraste do texto de corpo de pelo menos 4,5:1.
- Respeitar "reduzir animações" (seção 1.3).

### 1.9 Fontes

As fontes ficam **embutidas no app**, nunca carregadas da internet, porque o app funciona offline. Todas as fontes usadas até agora são do Google Fonts, com licença OFL.

### 1.10 Ícones de ações e habilidades — **aprovado**

Referência de comportamento: jogos de RPG como Baldur's Gate 3 e Pathfinder. Nada visual deles é copiado.

**Desenho**

- Vem do **game-icons.net** (Lorc, Delapouite e outros, licença CC BY 3.0). O crédito vai numa tela de Créditos do app e os arquivos ficam embutidos, para o app continuar offline.
- Não desenhar ícones à mão: os que fizemos à mão ficaram com "cara de IA".
- **Nada de pessoas, rostos ou animais inteiros.** Usar objetos e símbolos: pegada no lugar do urso, ferradura no lugar do cavalo, faca no lugar da figura apunhalando. Mãos, pés, olhos e garras soltos podem.
- **Ataques por tipo, não por arma:**

  | Tipo de ataque           | Ícone            |
  | ------------------------ | ---------------- |
  | corpo a corpo            | espada           |
  | à distância              | arco             |
  | mão inábil corpo a corpo | faquinha pequena |
  | mão inábil à distância   | bestinha pequena |
  | arremesso                | adaga voando     |
  | desarmado                | punho            |

  O nome da arma aparece no texto ao lado.

- Silhueta primeiro: se o desenho não se entende em preto e branco, troca o desenho, não a cor.

**Acabamento** (igual em todos os ícones)

- **Fundo:** escuro, com mancha de cor tipo pincelada, brilho atrás do desenho, granulado e borda escurecida.
- **Desenho com volume:** luz quente de cima e da esquerda, cor da classe no meio e sombra embaixo, além de brilho de reflexo, contorno escuro e sombra projetada.
- **Moldura:** bronze fina e discreta.
- **Formato pelo tipo** (para não depender só de cor):
  - **quadrado:** você usa (ação, ação bônus, usos);
  - **redondo:** passiva;
  - **octógono:** reação.
- **Cor por classe:**

  | Classe      | Cor         |
  | ----------- | ----------- |
  | Bárbaro     | vermelho    |
  | Bardo       | rosa        |
  | Clérigo     | ouro        |
  | Druida      | verde       |
  | Guerreiro   | vermelho    |
  | Monge       | turquesa    |
  | Paladino    | ouro        |
  | Patrulheiro | verde-oliva |
  | Ladino      | violeta     |
  | Feiticeiro  | laranja     |
  | Bruxo       | roxo        |
  | Mago        | azul        |

  Ataques e ações comuns usam dourado (ataques) e cinza-azulado (ações gerais).

- **Uso no código:** o ícone é desenhado uma vez e reaproveitado em todos os lugares. No app, o formato vem do tipo de ação da habilidade nos dados, não de escolha manual.

O catálogo completo (222 habilidades das 12 classes, 2014 e 2024) está no canvas "D&D Companion — ficha temática (mockups)", quadro "Ícones das classes".

**CD na mesa:** o app não mostra CD que o mestre não revelou. Mostra só a CD que a própria regra fixa (ex.: Esconder, CD 15 em 2024) ou a que o jogador digitar porque o mestre falou. Em ataques, o jogador responde "Acertou/Errou".

### 1.11 Espaços de magia — **aprovado**

- **Desenho pela classe que deu a magia; material e brilho pelo tema.** Bardo: nota. Clérigo: sol. Druida: folha. Feiticeiro: chama. Mago: cristal. Paladino: escudo. Patrulheiro: ponta de flecha. Bruxo: olho.
- **Cavaleiro Arcano e Trapaceiro Arcano** usam os cristais do mago, porque conjuram da lista do mago.
- **Bruxo:** os espaços de Pacto ficam numa fileira à parte (todos do mesmo círculo, voltam no descanso curto).
- **Multiclasse:** a tabela combinada aparece uma vez, com um desenho neutro do tema (no Bosque, uma semente); cada magia mostra a cor da sua classe.
- **Magia que chega depois** (Paladino e Patrulheiro no nível 2 em 2014; Cavaleiro e Trapaceiro no nível 3): antes, o painel é só "Recursos"; ao subir de nível, a janela ganha o passo "Você ganhou Conjuração" (escolha de truques e magias, espaços, CD e ataque); depois, os espaços aparecem com animação.
- Quantidade, círculos e recuperação vêm do motor, por classe e edição.

Quadros no canvas: "Espaços de magia por classe" e a ficha da Nyx (subir para Guerreiro 3 · Cavaleiro Arcano).

### 1.12 Ícone do app — **aprovado (23/11/2026)**

- **Selo de cera vermelho com um d20 gravado**, a primeira versão do quadro 4 do canvas "Ícone do D&D Companion — conceitos" (escolhida pelo usuário entre brasão, d20-ficha, frasco e selo, e preferida às versões mais detalhadas).
- **Até 40 px** usa um desenho simplificado do mesmo selo (borda ondulada simples, d20 grande e claro), porque o selo detalhado vira uma bolinha no título da janela e nas listas do Windows. O `.ico` leva os dois e o Windows escolhe pelo tamanho.
- Fontes: `src-tauri/icons/source/selo.svg` e `selo-pequeno.svg`. Para gerar todos os tamanhos (`.ico`, `.png`, `.icns`): `python3 scripts/icon/build.py` em `apps/desktop`.
- Nada parecido com o logo oficial de D&D; o desenho cabe no centro, para o recorte redondo do Android no futuro.

---

## 2. Ficha de cada visual

### 2.1 Bosque Ancestral — **aprovado**

**Fontes**

| Papel   | Fonte                            |
| ------- | -------------------------------- |
| Títulos | Uncial Antiqua                   |
| Números | Cinzel 700/800                   |
| Nomes   | Fondamento                       |
| Corpo   | Alegreya (descrições em itálico) |

**Cores**

| Papel         | Cor                                        |
| ------------- | ------------------------------------------ |
| Fundo         | `#122016`                                  |
| Painel        | `#21301f` → `#1a2718`                      |
| Casca/madeira | `#3a2716`, `#4a3220`, `#6b4a2b`, `#a8804f` |
| Folha         | `#8fbf6a`, `#7fb05a`, claro `#c8f5a0`      |
| Ouro          | `#f0d27a`, `#d8b56a`                       |
| Texto         | `#eef0e2`, `#f6f2dc`; apagado `#b9c4a8`    |
| Perigo        | `#c46a5a`, `#ff9a8a`                       |

**Peças**

| Elemento                | Como é                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Painéis                 | Borda de casca de 6px, cantos irregulares, prego decorativo. Galhos com folhas e frutinhas em dois cantos opostos de cada painel. |
| Atributos               | Fatia de tronco (casca, anéis), plaquinha de casca com a sigla no topo, folha verde com o valor embaixo.                          |
| Perícias e resistências | Etiquetas em forma de folha.                                                                                                      |
| Botões de ação          | Tábuas lascadas, sem rotação.                                                                                                     |
| Dado                    | De madeira.                                                                                                                       |
| Espaços de magia        | Folhas por círculo.                                                                                                               |
| Forma Selvagem          | Patas.                                                                                                                            |

**Momentos**

| Momento       | Como é                                         |
| ------------- | ---------------------------------------------- |
| Crítico       | Clarão dourado, raios, folhas explodindo.      |
| Falha crítica | Véu vermelho, folhas secas caindo.             |
| Estável       | Broto crescendo com brilho verde.              |
| Morte         | Ficha em cinza, folhas secas caindo.           |
| Reviver       | Feixe de luz, folhas verdes e faíscas subindo. |

### 2.2 Arcano — **no app** como "Arcano Estelar" (quadro "Fantasia arcana: ficha definitiva")

- **Material:** céu noturno com estrelas; painéis com borda prateada dupla e brilho azul.
- **Cantos:** arcos prateados com estrela dourada de quatro pontas.
- **Atributos:** selo rúnico (anéis e marcas), número claro com brilho azul.
- **Fontes:** Cinzel Decorative (títulos), Cormorant Garamond (nomes), Alegreya Sans (texto), Cinzel (números).
- **Cores:** fundo #0e1324, painel #1a2138, destaque #8fa8ff, prata #c8d0e8, ouro #f0d27a.
- **Dado:** cristal azul-violeta. **PV:** fiala de cristal lapidado com tampa de estrela dourada, poção violeta.
- **Partículas:** estrelas de quatro pontas no lugar das folhas.

### 2.3 Forja Anã — **no app** como "Forja Anã" (quadro "Forja Anã: ficha definitiva")

- **Material:** ferro escovado com rebites de latão; brasa no pé da tela.
- **Cantos:** cantoneira de ferro rebitada.
- **Atributos:** escudinhos de metal com borda de latão.
- **Fontes:** Metamorphous (títulos), IM Fell English SC (nomes), Alegreya Sans (texto), Cinzel (números).
- **Cores:** fundo #16120f, painel #2a2420, ferro #5c524b, latão #c9a046, brasa #ff9a4a.
- **Dado:** aço com reflexo quente. **PV:** garrafa anã com gaiola de ferro, rebites e anéis de latão, cheia de metal derretido (laranja ao vermelho).
- **Partículas:** faíscas.

### 2.4 Cripta — **no app** como "Cripta" (quadro "Cripta: ficha definitiva")

- **Material:** pedra fria, ossos e luz verde de alma.
- **Cantos:** ossos com uma pequena caveira e chama verde.
- **Atributos:** medalhões de pedra rachada.
- **Fontes:** Pirata One (títulos), Alegreya (nomes), Alegreya Sans (texto), Cinzel (números).
- **Cores:** fundo #101211, painel #232622, osso #d8d2bc, chama #7fe0a0.
- **Dado:** osso. **PV:** garrafa em forma de crânio com rolha de osso e olhos de luz verde, sangue escuro (carmim).
- **Partículas:** chamas-fantasma.

Fontes no app: Cinzel Decorative, Metamorphous, IM Fell English SC e Pirata One estão embutidas (licença OFL, funcionam offline), como nas pranchas.

Nos três, o veneno continua deixando o PV verde, para o aviso ser o mesmo em qualquer visual. Os comportamentos (rolagem, crítico, morte, reviver, subir de nível, magia em círculo maior, modo de jogo) são os mesmos do Bosque: só a pele muda.

---

## 3. Próximos protótipos

1. ~~Ladino 3 / Guerreiro 2~~ — feito (quadro "Ladino 3 / Guerreiro 2" no canvas): turno (ação, ação bônus, reação, Furtivo), Ataque Furtivo com dados no dano, vantagem e desvantagem pelo estado da ficha, Mente Tática, usos limitados, passivas como selos, multiclasse e subida de nível escolhendo a classe.
2. ~~Fechar a ficha de Arcano, Forja e Cripta no mesmo nível do Bosque~~ — feito.
3. Levar para o app em etapas:
   1. sistema de visuais e o Bosque;
   2. dado 3D e momentos animados;
   3. ~~retrato vivo~~ — feito.
