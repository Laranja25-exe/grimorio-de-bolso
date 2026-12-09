# M33 — Conteúdo dos livros

Pedido do usuário (17/11/2026): "queria que a leitura dos PDFs identificasse os livros e adicionasse todas as regras que faltam".

## Decisões (usuário: "como você acha melhor")

- O conteúdo lido do livro **entra em uso na hora**, marcado **"Do seu livro — não revisado"**, com o botão **"Marcar como conferida"**. Extração automática nunca vira conteúdo validado sozinha (prompt mestre §17): o estado fica `extracted` até o usuário conferir (`reviewed`).
- O M33 vem **antes** do M32 (Proteção dos dados).
- Ordem: (1) identificar o livro; (2) magias, talentos, antecedentes; (3) espécies; (4) subclasses (texto + nível certo; só mecânica simples).

## Direitos autorais

- O texto do livro fica **só no computador do usuário**, no banco da biblioteca (`library.db`, tabela `content`). Nada do livro é colocado no código, nos testes ou no repositório.
- Os testes usam magias **inventadas** ("Raio de Teste", "Faísca Inventada", "Escudo de Névoa").
- Uma magia do livro **nunca substitui** uma do conteúdo aberto (SRD): se o nome já existe no SRD, ela é ignorada; se o id coincidir, o SRD vence.

## Etapa 1 — Magias (pronta)

### Como funciona

1. Ao "ler o livro" (M26), `linkBook` chama `bookSpells(pages, edição, srd, listas)` (`features/books/content.ts`).
2. Cada magia é achada pelo bloco: título, linha "N° círculo, escola" (ou "Truque de …") e a linha "Tempo de Conjuração".
3. O bloco vira uma `Spell` válida (`SpellSchema`): círculo, escola, tempo, alcance, componentes (com o material), duração, ritual, concentração, dano (tipo e dados, inclusive "igual a 1d8 + seu modificador"), aumento por círculo e progressão de truque (5°/11°/17°).
4. Classes: no de 2024 vêm do cabeçalho da própria magia; no de 2014, das listas "Magias de <Classe>". Essas listas são de três colunas, então as páginas de lista são relidas **coluna a coluna** (`orderByColumns` em `extract.ts`, `readColumns` em `reader.ts`).
5. O resultado é gravado com `library_save_content` (Rust) e lido por edição com `library_content`, que só devolve conteúdo de livros com a **edição confirmada**. `library_set_content_status` marca/desmarca conferida. Ler o livro de novo troca o que está `extracted` e **mantém** o que foi conferido.
6. Ao abrir o app (e depois de ler um livro), `ServicesProvider` junta o SRD com o conteúdo dos livros (`mergeBookContent`) e entrega os pacotes à ficha, criação, subir de nível e magias.

### Na tela

- No catálogo e na ficha, a magia tem o selo **"Do seu livro"**.
- Nos detalhes: livro e página, "não revisado"/"conferida" e o botão para marcar ou desfazer. O botão do texto em inglês do SRD some (não existe para essas magias).
- Ao ler o livro, a mensagem diz quantas magias novas foram trazidas.

### Acerto medido nos livros de referência

Comparando, nas magias que também estão no SRD, o que o leitor tirou do livro com o SRD conferido:

| Campo                                 | 2024 (298 magias) | 2014 (317 magias)             |
| ------------------------------------- | ----------------- | ----------------------------- |
| Círculo, escola, ritual, concentração | 100%              | ~99%                          |
| Classes                               | 100%              | 97% (307/317)                 |
| Dano (tipo e dados)                   | ~95%              | ~93%                          |
| Magias novas trazidas                 | 45                | 44 (todas válidas no esquema) |

As diferenças restantes no de 2014 são, em boa parte, erros da própria tradução (ex.: uma magia de 2º círculo impressa como 1º). Por isso o selo "não revisado" e o botão de conferir.

### Testes

- `content.test.ts`: cabeçalho, bloco, dano, aumento, listas de classe, nomes do SRD ignorados (magias inventadas).
- `books.test.tsx`: ler um livro com uma magia inventada grava o conteúdo e mostra "1 magias novas".
- `spells.test.tsx`: selo, adicionar a magia do livro, nota nos detalhes, marcar como conferida.
- Rust `conteudo_do_livro_so_na_edicao_confirmada_e_revisado_fica`.
- Ponta a ponta (passo M28): comandos Rust de conteúdo no app real (gravar, filtro de edição, estado).

## Etapa 2 — Talentos e antecedentes (pronta)

`features/books/origins.ts`, gravados no mesmo banco local (`kind` `feat` e `background`) e juntados ao SRD por `mergeBookContent`.

### Talentos (só 2024 — os 42 talentos do LdJ 2014 já estão no app desde o M22)

- Achados pela linha de categoria logo abaixo do nome: "Talento de Origem", "Talento Geral (Pré-requisito: …)", "Talento de Estilo de Luta (…)", "Talento de Dádiva Épica (…)" — mesmo quando o pré-requisito quebra em duas linhas.
- Viram campos: categoria, nível mínimo, atributo mínimo ("Força ou Destreza 13"), Conjuração/Magia de Pacto, treinamento com armadura ou escudo, "Repetível".
- Mecânica simples reconhecida **pelo texto** (não pelo nome): aumento de +1 em atributo (até 20, ou 30 nas Dádivas), proficiência na salvaguarda do atributo escolhido, PV máximos +2 por nível, proficiência em três ferramentas de artesão ou instrumentos à escolha. O resto do talento aparece como texto do livro, com o aviso de efeito ainda não aplicado.
- Livro de referência: **58 talentos novos** (75 no livro, 17 já no SRD), todos válidos no esquema.

### Antecedentes

- 2024: nome + "Valores de Atributo", "Talento", "Proficiência(s) em Perícia(s)", "Proficiência com Ferramentas". O talento de origem é ligado ao do SRD ou ao do livro (com a variante, ex.: Iniciado em Magia (Druida)).
- 2014: título em caixa alta + "Proficiência em Perícias", "Proficiência em Ferramentas", "Idiomas".
- "Um tipo de kit de jogo / instrumento musical / ferramenta de artesão" vira escolha; "Dois à sua escolha" em Idiomas vira escolha de idiomas. Veículos não existem no app ainda e ficam de fora.
- Livro de referência: **12 antecedentes novos em cada edição** (2024: 16 no livro, 4 no SRD; 2014: 13 no livro, 1 no SRD). Conferidos um a um contra o livro: atributos, talento, perícias e ferramentas corretos.
- Na criação, aparecem como "Nome (do seu livro)"; o talento de origem também.

### Correção encontrada no caminho

- O talento Grappler do SRD 2024 estava com o nome "Agressor", mas no LdJ 2024 em português "Agressor" é o Charger; o Grappler é **"Imobilizador"**. O nome foi corrigido (o id não mudou, as fichas continuam iguais) e o "Agressor" verdadeiro agora vem do livro.

### Testes da etapa 2

- `origins.test.ts` (talentos e antecedentes inventados, nas duas edições).
- `wizard.test.tsx`: antecedente e talento do livro aparecem marcados na criação.

## Etapa 3 — Espécies e sub-raças (pronta)

`features/books/classes.ts` (`bookRaces`), `kind` `species` no banco local.

- 2024: "Traços de X" + "Tipo de Criatura", "Tamanho" (Médio/Pequeno), "Deslocamento" (metros → pés) e os traços "Nome. Texto". Opções de um traço (depois de uma linha que termina em ":") não viram traços. No livro de referência: **Aasimar** (a única espécie do LdJ 2024 fora do SRD).
- 2014: sub-raças das raças que o app já tem: título em caixa alta + "Aumento no Valor de Habilidade. Seu valor de X aumenta em N." A raça-mãe vem do "TRAÇOS RACIAIS DOS …" anterior. No livro de referência: **Anão da Montanha, Elfo da Floresta, Elfo Negro (Drow), Robusto e Gnomo da Floresta** (as cinco do LdJ 2014 fora do SRD).
- Mecânica simples reconhecida pelo texto: aumento de atributo da sub-raça, visão no escuro (alcance), deslocamento novo, proficiência em armaduras leves/médias. Traço com o mesmo nome de um que o app já tem na raça (ex.: Treinamento Élfico com Armas) usa a mecânica já conferida.
- O texto de cada traço aparece na ficha (vínculo `feature` com chave `raca/<traço>`).

## Etapa 4 — Subclasses (pronta)

`bookSubclasses`, `kind` `subclass`; juntadas às subclasses da classe por `mergeBookContent`.

- 2024: o livro lista as subclasses de cada classe ("Esta seção apresenta as subclasses A, B, C e D"); cada uma é achada pelo nome + frase de efeito, e as características pelas linhas "Nível N: Nome" (com o nome quebrado em duas linhas juntado). No livro de referência: **36 subclasses** (48 no livro, 12 no SRD) — todas.
- 2014: títulos em caixa alta depois do título do grupo da classe ("COLÉGIOS DE BARDO", "DOMÍNIOS DIVINOS"…); o nível de cada característica vem da frase "No 6° nível…"; quadros sem nível depois das características altas ficam de fora; uma subclasse precisa dar características em pelo menos 3 níveis (isso descarta listas como as Invocações Místicas). No livro de referência: **29 subclasses**, incluindo os conclaves de patrulheiro desta tradução. Com menos de 3 níveis de característica, a subclasse só entra se o nome segue o padrão das outras da classe ("Caminho dos Quatro Elementos" × "Caminho da Sombra") — assim entra o Caminho dos Quatro Elementos (as disciplinas ficam no texto) e as Invocações Místicas continuam de fora. "(11° nível Requerido)" e "Pré-requisito: …" não contam como nível da característica.
- Subclasse que o app já tem (mesmo nome, ou metade das características com o mesmo nome) não é duplicada.
- As características entram como texto do livro, no nível certo — na ficha, na criação e ao subir de nível.

### Magias das subclasses (18/11/2026)

- A tabela de magias de cada subclasse ("Nível de Clérigo | Magias", linhas "1° comando, identificação" ou "3 Heroísmo, Raio Guia") vira `SubclassSpells`, o mesmo formato das magias de subclasse do SRD (B-19): **sempre preparadas**; no bruxo 2014 ("Nível de Magia"), **lista expandida** a partir do nível de bruxo que conjura aquele círculo (2n − 1).
- Os nomes são achados entre as magias do app **e as lidas do livro** (ex.: Fonte do Luar, Presença Régia de Yolande), ignorando artigos ("Proteção contra o Bem e Mal" = "Proteção Contra o Bem e o Mal"); nomes quebrados em duas linhas são juntados.
- No livro de referência: **15 subclasses de 2024** (domínios, círculos, juramentos, patronos, feitiçarias, guardiões) e **11 de 2014** (domínios, juramentos, patronos, Rastreador Subterrâneo). Só um nome não foi achado: "Mãos Ardentes" no Domínio da Luz 2024 (no capítulo de magias do mesmo livro ela se chama "Mãos Flamejantes").
- Conferido montando fichas reais: Clérigo 5 Domínio da Luz (2024), Bruxo 5 Arquifada (2014, expandidas), Paladino 9 Vingança (2014).

### Testes das etapas 3 e 4

- `classes.test.ts`: espécie 2024, sub-raça 2014, subclasse 2024 e 2014 (tudo inventado), e a subclasse entrando no conteúdo da edição sem mudar o SRD.
- Conferido também com os livros de referência montando fichas reais (Anão da Montanha Mago 6 Escola de Ilusão; Aasimar Bardo 6 Colégio da Dança).

## Listas de opções de classe (18/11/2026)

Pedido do usuário: "tem as manobras do guerreiro de batalha, invocações místicas etc". O app tinha essas características só como texto ("efeito ainda não aplicado"), sem a lista para escolher.

- `features/books/options.ts` (`bookOptionLists`) lê do livro **Invocações Místicas** e **Metamagia** (2014 e 2024), **Manobras** do Mestre da Batalha (2014 e 2024) e **Disciplinas Elementais** do Caminho dos Quatro Elementos (2014). Manobras e Disciplinas ficam presas à subclasse do livro onde aparecem.
- Formatos: "Nome. Texto" (manobras, disciplinas, com "(11° nível Requerido)"), títulos em caixa alta (2014) e título numa linha com "Pré-requisito(s):" / "Custo:" (2024). As listas vêm em ordem alfabética: um "título" fora de ordem é pedaço de texto; créditos de ilustração em caixa alta no meio da lista são ignorados; uma opção que não fala da palavra da lista ("superioridade", "pontos de feitiçaria", "chi") ou que é característica de classe ("No 4° nível…") encerra a lista.
- Pré-requisitos viram `prerequisite: { minLevel, text }` (nível na classe + o resto em texto, ex.: "Pacto da Lâmina"); "Repetível." vira `repeatable`.
- **Quantas escolher** vem das regras, em `content-srd/src/option-lists.ts` (`OPTION_LIST_RULES`), conferido nos livros de referência: Invocações 2014 (2/3/4/5/6/7/8 nos níveis 2/5/7/9/12/15/18 — coluna "Invocações Conhecidas") e 2024 (1/3/5/6/7/8/9/10 nos níveis 1/2/5/7/9/12/15/18); Metamagia 2014 (2 no 3°, +1 no 10° e 17°) e 2024 (2 no 2, +2 no 10 e 17); Manobras (3 no 3°, +2 no 7°, 10° e 15°, nas duas edições); Disciplinas (2 no 3°, contando a Sintonia Elemental, +1 no 6°, 11° e 17°).
- Na junção (`mergeBookContent`), cada degrau vira uma característica "Invocações Místicas: escolha 2", "…: mais 1" no nível certo, com uma escolha `option` de `choose` N. Assim a criação e o subir de nível já pedem as escolhas.
- Motor: a escolha `option` ganhou `choose` (padrão 1) e `classId`; `choiceOptions` só oferece opções cujo `minLevel` a classe já tem; a mesma opção em dois degraus dá `option-repeated`, menos se for repetível. Na aba Características, cada opção escolhida mostra o texto do livro.
- Banco da biblioteca **v5**: o tipo `options` no conteúdo (a tabela é recriada com os mesmos dados, testado de v4 → v5).
- No livro de referência: 2014 — 32 invocações, 8 metamágicas, 16 manobras, 16 de 17 disciplinas (a "Golpe de Varredura Cauterizante" está sem o ponto depois do nome no livro e fica no texto da anterior); 2024 — 28 invocações, 10 metamagias, 20 manobras.
- Ainda não: o efeito de cada opção é aplicado só como texto (o jogador lê e usa); trocar uma opção ao subir de nível é feito editando a escolha.

## Magias na criação e ao subir de nível; regras que faltavam (18/11/2026)

Pedido do usuário: "tem que ter aqueles limites de magia por nível de cada classe… para a galera não precisar fazer conta… cada regra de magia para as classes que conjuram é diferente".

Os limites por classe e edição já existiam desde o M19 (truques, conhecidas/preparadas, círculo máximo), mas só na aba Magias. Agora:

- **Escolha de magias na criação (passo "Magias") e ao subir de nível** (`features/spells/SpellPicker.tsx`): para cada classe que conjura, "Truques: 1 de 2 — faltam 1", "Magias preparadas/conhecidas: x de y — faltam n", o que o nível acrescenta ("+1 neste nível", "Novo: magias de 2º círculo") e a lista da classe até o círculo que ela conjura. Quem passa do limite recebe a mensagem do motor; a conta é sempre do motor.
- **Grimório do Mago** (as duas edições, conferido nos livros: "seis magias de 1º círculo" no nível 1 e "duas magias" a cada nível de Mago): `CastingClass.spellbook = { count, fromLevels }`; na escolha, o Mago marca o que vai para o grimório e o que fica preparado. Cópias de pergaminhos/grimórios são extras (não há bloqueio).
- **Arcana Mística do Bruxo** (níveis 11/13/15/17 → 6º/7º/8º/9º círculo, as duas edições): uma magia por círculo, fora das magias conhecidas, sempre pronta, conjurada **sem espaço** e uma vez por descanso longo (recurso `mystic-arcanum-N`, recuperado no descanso longo).
- **Cavaleiro Arcano / Cavaleiro Místico e Trapaceiro Arcano**: a subclasse do livro com "Conjuração" no nível 3 recebe a conjuração das regras (`content-srd/src/subclass-casters.ts`, conferida nas tabelas dos livros): Inteligência, lista de Mago, truques 2→3 (Cavaleiro) / 3→4 (Trapaceiro, um deles Mãos Mágicas), magias 3…13 e espaços até o 4º círculo; 2014 conhecidas e só abjuração/evocação (Cavaleiro) ou encantamento/ilusão (Trapaceiro), salvo uma de qualquer escola nos níveis 3, 8, 14 e 20; 2024 preparadas, qualquer magia de Mago. Na multiclasse contam **um terço do nível, arredondado para baixo** (as duas edições). O motor ganhou `casterRules` (classe ou subclasse) e `CastingClass.spellList/slotKind/schools/third`.
- Testes: `rules-engine/tests/spells-m33.test.ts` (grimório, Arcana, conjurador de subclasse, escolas, multiclasse) e o passo Magias no assistente (Druida 2024: 2 truques e 4 preparadas).
- **Segredos Mágicos** (conferido nos livros): `SPELL_GRANTS` no motor — 2014 Segredos Mágicos (Bardo 10/14/18, duas de qualquer classe cada, contadas nas conhecidas) e Segredos Mágicos Adicionais (Conhecimento 6, duas que não contam); 2024 Descobertas Mágicas (Conhecimento 6, duas de Clérigo/Druida/Mago, sempre preparadas, fora da conta). `EXTRA_LISTS`: 2024 Segredos Mágicos (Bardo 10) abre as listas de Clérigo, Druida e Mago. A magia guarda de onde veio (`grant` na entrada da magia; campo opcional, fichas antigas seguem válidas).

## Reconhecer o livro (18/11/2026)

- `features/books/identify.ts` (`identifyBook`): pelo texto inteiro, conta as marcas de cada edição (2024: "Xº círculo", "Aumento no Valor de Atributo", "Dádiva Épica", "Talento de Origem", "Valores de Atributo:", "Tipo de Criatura:", "Espécie"; 2014: "magia de X° nível", "Incremento no Valor de Habilidade", "Raça") e só sugere quando uma tem pelo menos 30 pontos e o triplo da outra. É "Livro do Jogador" quando tem os capítulos de pelo menos 10 classes e 100 magias. Com pouco texto, fica a pista simples do M25 (o título cita o ano; "Raça" × "Espécie").
- Nos livros de referência: 2014 → 12 classes, 377 magias, edição 2014; 2024 → 12 classes, 401 magias, edição 2024.
- Na tela: "Parece ser o Livro do Jogador (2024)" com o motivo e o botão "Sim, é da edição 2024", que grava a edição (o jogador continua decidindo, com um clique), troca o nome se ainda era o do arquivo e já liga o conteúdo do livro. Livros já lidos sem edição também são reconhecidos ao abrir a tela.

## Próximas etapas

- Conferir à mão os nomes de magia que não foram achados (hoje: 1).
