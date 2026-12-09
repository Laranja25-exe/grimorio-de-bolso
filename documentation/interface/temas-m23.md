# Temas e cores (M23)

Prompt mestre §23. Ordem da v1.0 aprovada pelo usuário em 17/11/2026: temas primeiro.

## O que o jogador escolhe (por perfil)

Na tela **Aparência** (botão no topo, com um perfil aberto):

| Escolha              | Opções                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------- |
| Estilo               | Fantasia arcana (o visual original), Fantasia medieval, Fantasia moderna, Dark Fantasy |
| Claro ou escuro      | Automático (segue o Windows), Claro, Escuro                                            |
| Cor de destaque      | A do estilo, Lápis-lazúli, Esmeralda, Carmesim, Ametista, Âmbar, Verde-azulado         |
| Cores personalizadas | Fundo, superfície, texto e destaque, separadas para o modo claro e o escuro            |

Tudo vale na hora — o próprio app é a prévia — e fica gravado na preferência `appearance` do perfil. A tela Aparência abre por cima da tela atual, sem desmontá-la (um rascunho de criação não se perde).

## Como funciona

- `apps/desktop/src/themes/themes.ts`: cada estilo é um conjunto de variáveis CSS (cores, fonte de título, fonte do texto, cantos) para o modo claro e o escuro. `base.css` continua com os valores do estilo arcana, usados até o perfil abrir.
- `app/appearance.ts`: carrega a preferência do perfil, aplica no `<html>` (`data-theme`, `data-mode`, variáveis e `color-scheme`) e acompanha o modo do Windows no "Automático". O último visual usado fica no armazenamento do navegador do app só para a tela de perfis.
- Os temas não tocam no motor de regras: só variáveis CSS.

## Fontes

Embutidas no app (funcionam offline), licença SIL Open Font License:

| Estilo            | Títulos                                                | Texto              |
| ----------------- | ------------------------------------------------------ | ------------------ |
| Fantasia arcana   | Alegreya                                               | Alegreya Sans      |
| Fantasia medieval | IM Fell English                                        | Alegreya Sans      |
| Fantasia moderna  | Segoe UI (Windows)                                     | Segoe UI (Windows) |
| Dark Fantasy      | Cormorant Garamond                                     | Alegreya Sans      |
| Bosque Ancestral  | Uncial Antiqua (títulos), Fondamento, Cinzel (números) | Alegreya           |
| Arcano Estelar    | Cinzel Decorative (títulos), Cormorant Garamond        | Alegreya Sans      |
| Forja Anã         | Metamorphous (títulos), IM Fell English SC (nomes)     | Alegreya Sans      |
| Cripta            | Pirata One (títulos), Alegreya (nomes)                 | Alegreya Sans      |

O negrito falso foi desligado (`font-synthesis-weight: none`) para a IM Fell, que só tem um peso.

## Contraste

Todo par de texto e fundo dos 4 estilos × 2 modos × 7 destaques passa em WCAG AA (4,5:1), conferido em `themes.test.ts`. Nas cores personalizadas, o app mostra quais pares ficaram abaixo de 4,5:1, com o valor, mas deixa o jogador decidir.

## Organização da ficha (B-23, 22/11/2026)

Na tela **Aparência**, seção "Ficha: abas e seções" (por perfil, preferência `sheet-layout`):

- **Abas:** ordem com os botões ↑ e ↓ (teclado e leitor de tela; não depende de arrastar) e "Mostrar" para cada uma. A Principal fica sempre à mostra. Se a aba aberta for escondida, a ficha volta para a Principal; o atalho de uma aba escondida não faz nada.
- **Seções** que podem sair sem deixar buraco: painel de rolagem (nos visuais com pacote — some na Principal e a faixa das outras abas; as perícias ocupam a linha), habilidades no painel de magia, valores passivos/proficiências/idiomas e "Ainda sem efeito aplicado".
- "Voltar ao padrão" desfaz tudo. Nada disso muda valores: é só o que aparece.
- Código: `app/sheetPrefs.ts` (regras e leitura segura), `features/appearance/SheetPrefsEditor.tsx`; teste `features/appearance/sheetPrefs.test.tsx`.

## Pacotes temáticos (visuais da ficha)

Além das variáveis, um estilo pode ter **peças próprias**, desenhadas no canvas e descritas no guia de design (`documentation/interface/guia-de-design.md`). Elas ficam em `apps/desktop/src/themes/packs/<estilo>.css`, valem só com `:root[data-theme="<estilo>"]` e usam imagens SVG da pasta do pacote (embutidas no app, offline).

| Pacote           | Etapa                   | Peças                                                                                                                      |
| ---------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Bosque Ancestral | 1 (feita em 22/11/2026) | Molduras de casca com galhos nos cantos, atributos em fatia de tronco, botões de tábua, abas em folha                      |
| Arcano Estelar   | feito em 22/11/2026     | Céu noturno, borda prateada dupla, cantos de arco com estrela, selo rúnico, botões de gema, dado de cristal, poção violeta |
| Forja Anã        | feito em 22/11/2026     | Ferro escovado com rebites, cantoneiras de ferro, escudinhos de metal, dado de aço, PV em metal derretido                  |
| Cripta           | feito em 22/11/2026     | Pedra fria, cantos de osso com caveira, medalhões de pedra, luz verde de alma, dado de osso, PV carmim                     |

**Espaços de magia:** o desenho vem da classe (`sharedSlotShape`, guia de design §1.11): nota, sol, folha, chama, cristal (Mago, Cavaleiro e Trapaceiro), escudo, ponta de flecha; olho no Pacto; semente na tabela combinada da multiclasse. Os estilos sem pacote continuam com bolinhas.

Próximas etapas do Bosque: perícias em etiqueta de folha, dado 3D e momentos animados. Arcano, Forja e Cripta já usam o mesmo sistema.

**Gerador de pacotes:** `scripts/theme-packs/mkpack.py <id> <prancha.css> <config.json>` (rodar em `apps/desktop/src/themes`) cria `packs/<id>-kit.css`, `packs/<id>.css` e os SVGs de canto e selo a partir da prancha e do mapa de cores. Forja e Cripta foram feitos assim (`forja.json`, `cripta.json`).

## Pacotes: o que é comum e o que é de cada um

- **Comum a todos** (`themes/packs/layout.css`, `themed-tabs.css` e os componentes de `features/sheet/themed/`): layout, comportamento e todas as funções. As cores e fontes vêm de variáveis `--tk-*` (tinta, destaque, linhas, ouro, madeira/metal, pedra, plaquinha, tabuleiro do dado, poção, fonte de título e de nome), definidas por pacote.
- **De cada pacote:** `packs/<pacote>-kit.css` (variáveis e o material das peças da prancha: painel, tábua/botão, etiqueta, cartão de descanso), `packs/<pacote>.css` (peças da ficha em blocos que ainda aparecem: modo de jogo, diálogos, botões) e as peças desenhadas que mudam de forma (cantos e atributos em `kit.tsx`, escolhidas por `usePack()`; material do dado em `RollPanel.tsx`).
- **Como foi feito o Arcano:** a prancha do Arcano tem a mesma estrutura da do Bosque; comparando as duas, saiu a tabela de cores (folha verde → azul-violeta, madeira → aço azulado…) e as três peças que mudam de forma (cantos, selo dos atributos e partículas dos momentos). O mesmo vale para Forja e Cripta.
- O Arcano é um visual de noite: claro e escuro iguais (como a prancha). O "Fantasia arcana" original continua como estilo simples.
- As fontes das pranchas (Cinzel Decorative, Metamorphous, IM Fell English SC e Pirata One) foram embutidas em 22/11/2026, com a aprovação do usuário.

## Ficha temática (formato dos protótipos)

Decisão do usuário (22/11/2026): os estilos com pacote temático usam a ficha no formato dos protótipos; os estilos simples continuam com a ficha em blocos. Todas as funções continuam disponíveis.

- `ThemeDef.layout = "themed"` liga o formato (hoje só o Bosque). `app/layout.ts` passa isso para a ficha.
- Peças em `features/sheet/themed/`: `kit.tsx` (painel de casca com cipós, título de seção, selo, anéis, tronco, ícones de descanso), `icons.ts` (ícones das condições, escolas e espaços), `Header.tsx` (cabeçalho), `Panels.tsx` (PV com frasco, atributos em troncos, perícias em folhas, magia e recursos) e `RollPanel.tsx` (painel de rolagem com o d20 de madeira e o resultado em medalha).
- `ThemedSheet.tsx` monta a aba Principal em três colunas: PV | atributos + (perícias, rolagem) | magia e recursos. Estilos em `themes/packs/layout.css` (geometria) e `themes/packs/bosque-kit.css` (material do Bosque).
- A lógica não foi duplicada: `HealthPanel` e `ResourcesPanel` têm `variant="themed"`; "Conjurar" abre o mesmo formulário de conjuração; os valores continuam com a explicação de origem (clique no número).
- O que era formulário à mostra abre ao clicar: "Condições" (grade de condições + duração, rodadas e Exaustão), "Editar PV à mão", "⋯" (retrato, voltar nível, PDF/imprimir, progressão), "Dados e histórico" (bandeja completa) e "Valores passivos, proficiências e idiomas".
- Na aba Principal a bandeja completa fica dentro de "Dados e histórico"; nas outras abas ela aparece logo abaixo do cabeçalho (`DiceTraySlot`).
- **Brasão** (`themed/crest.tsx`), no padrão da prancha "Brasão e sua evolução": escudo com borda de metal, campo com padrão losangulado e a carga da classe desenhada como peça de metal (corpo, nervuras e reflexo). Cargas: machado (Bárbaro), lira (Bardo), sol em esplendor (Clérigo), carvalho (Druida), espadas cruzadas (Guerreiro), lótus (Monge), espada erguida (Paladino), arco e flecha (Guardião), máscara sobre a adaga (Ladino), chama (Feiticeiro), olho (Bruxo), livro com estrela (Mago). Com subclasse, ganha o chefe com três estrelas (Círculo da Lua: lua e estrelas). Multiclasse: escudo partido, classe de maior nível à esquerda.
- **Perícias:** as proficientes primeiro (especialista em folha dourada), depois as outras sob "Sem proficiência"; a lista ocupa a altura do painel e rola se não couber.
- **Sem espaços vazios:** o painel de PV mostra a **Defesa** (anel da CA e a conta à mostra: armadura, Destreza, escudo, efeitos, com a fórmula embaixo) e termina com os Dados de Vida (um dado por dado, cheio se disponível) e os testes contra a morte em repouso; o painel de Rolagem mostra as últimas rolagens do personagem abaixo do resultado.
- **Bosque de dia** (`themes/packs/bosque-day.css`): no modo claro, fundo de clareira, miolo dos painéis claro e tinta escura; madeira, troncos e tabuleiro iguais.
- **Outras abas** com as mesmas peças da Principal (`Panel` com galhos em SVG, `SectionHead`, tábuas, etiquetas de folha), estilos em `themes/packs/themed-tabs.css`:
  - Topo: faixa de rolagem (`RollPanel strip`) com o d20 de madeira e a medalha do resultado; a bandeja completa fica em "Dados e histórico".
  - Combate: tábuas de arma com a placa do item, maestria em etiqueta, bônus grande com explicação, "Atacar" e "Dano"; painel de turno com fichas de ação/ação bônus/reação, trilha de movimento e iniciativa.
  - Magias: conjuração (CD e ataque em caixas), espaços em folhas (as mesmas peças da Principal, `themed/pieces.tsx`), magias por círculo com o selo da escola, etiquetas e botões redondos; catálogo com os mesmos selos.
  - Inventário: itens com ícone (arma, armadura, escudo, mochila, ferramenta, poção, foco…), quantidade em pedra, Equipar em tábua; carga em trilha e sintonia em gemas; moedas em medalhões.
  - Características: grupos em dois painéis lado a lado, nível em selo verde e o estado do efeito em folha (cheia, meia, tracejada).
  - Homebrew, Talentos e História: mesmo painel de casca; a História em linhas de pergaminho.
- **Ícones (pranchas do canvas):** as placas das pranchas "Ícones das classes" e "Ícones de espécies e talentos" e as do protótipo do Ladino/Guerreiro, com o mesmo acabamento (desenho do game-icons.net em relevo, cor da classe, fundo pintado, aro dourado; quadrado = você usa, redondo = passiva, octógono = reação). Componente `themed/gameicons/GameIcon.tsx` (filtros uma vez por página em `GameIconDefs`); dados gerados em `gameicons/glyphs.ts` e `gameicons/map.ts` pelo script `apps/desktop/scripts/game-icons/gen.py` (lê as pranchas e o repositório github.com/game-icons/icons). Usados nas características (classe, subclasse, espécie, talentos), nas tábuas de ataque e nos itens do inventário. Características que a prancha não tem (Conjuração, Maestria em Arma, Estilo de Luta, Dádiva Épica, Ordens, Aumento no Valor de Atributo) usam o mesmo molde com desenhos do mesmo acervo; armas e itens também.
- **Habilidades na aba Principal** (`themed/Abilities.tsx`): as habilidades que você usa (placas quadradas e octogonais), por classe, com a borda na cor da classe, como no painel "Combate e habilidades" do protótipo do Ladino/Guerreiro; tocar abre os detalhes (nível, estado do efeito e o texto do livro, se importado). As que têm usos aparecem nos recursos, com a mesma placa (`resourceIcon`), e não se repetem. Quem não conjura vê o painel "Combate e habilidades", com as tábuas de arma no topo.
- **Peso:** os desenhos (`gameicons/glyphs.ts`, ~0,5 MB) ficam num arquivo à parte, carregado só quando a primeira placa aparece; os autores (`authors.ts`) e o mapa (`map.ts`) são pequenos. Scripts: `scripts/game-icons/gen.py` e `write_ts.py`.
- **Créditos:** CC BY 3.0 pede o nome de cada autor; a tela Sistema tem "Créditos dos ícones", com os autores e os desenhos de cada um, gerada do mesmo arquivo de dados (teste garante que todo desenho usado tem autor).
- Os componentes têm `variant="themed"` ou leem `useSheetLayout()`; a lógica (motor, salvamento) é a mesma da ficha em blocos.
- A demonstração do navegador (`?demo`) ganhou itens, magias e uma segunda personagem (Nyx, Ladina 3 / Guerreira 2) para conferir as abas e o brasão partido.
- Teste: `features/sheet/themed.test.tsx` (formato, funções pela interface e auditoria axe).
