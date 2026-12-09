# Busca e texto do livro na ficha (M26)

Plano: [importacao-pdf-plano.md](importacao-pdf-plano.md). Prompt mestre §17. Antes: [biblioteca-m25.md](biblioteca-m25.md).

## O que funciona

- **Busca nos livros** (tela Livros): sem acento e com prefixo ("explosao", "bola de fog"), ordenada por relevância, com o trecho achado destacado e "Livro · capítulo · p. 248". Clicar abre a página.
- **Página impressa:** a referência usa o número impresso no livro (rótulo do PDF, ou o número do rodapé/cabeçalho; no LdJ 2014 as páginas sem número achado ganham o número pelas vizinhas). O visualizador mostra "Página impressa: 248".
- **Palavras quebradas** no fim da linha são juntadas ("Desvan-\ntagem" → "Desvantagem").
- **Texto do livro na ficha:** botão "Texto do livro: <nome>" em cada magia (detalhes, aba Magias), característica de classe/subclasse e talento (aba Características). Mostra o trecho do livro **da mesma edição do personagem**, a página e o estado.
- **Revisar e validar:** "Corrigir o texto" (salvar vira **Revisado**), "Marcar como revisado" e "Validar". Uma nova leitura do livro troca só os trechos ainda "Extraído automaticamente"; o que o jogador revisou ou validou fica (§17: nunca sobrescrever em silêncio).
- **Divergências** (magias): se o cabeçalho do livro não bater com o app em **círculo, Concentração ou Ritual**, aparece "livro diz X, app usa Y". O app continua usando o valor dele; o jogador decide.
- **Edição primeiro:** o texto só é ligado depois que o jogador confirma a edição do livro (nunca misturar 2014 e 2024). Confirmar ou trocar a edição liga de novo.

## Como a ligação acha o trecho (`features/books/link.ts`)

1. O nome em português aparece sozinho numa linha (o título).
2. A linha de baixo confirma: magia → "3º Círculo…"/"3° nível de…"/"Truque de…"; talento 2024 → "Talento de Origem/Geral…"; talento 2014 → estar entre outros talentos (a lista do capítulo); característica → não ser linha de tabela, de preferência "Nível 3: …" (2024) ou "A partir do 3º nível…" (2014).
3. Nomes repetidos entre classes ("Conjuração") ficam com a **região da classe** (páginas onde aparecem as características só dela).
4. O trecho vai até o próximo título conhecido ou com cara de título (inclusive talentos e magias que o SRD não traz), no máximo até a página seguinte; cabeçalhos corridos ("CAPÍTULO 3 | …") são pulados.

## Resultado nos livros de referência (só local)

| Livro    | Magias    | Talentos | Características |
| -------- | --------- | -------- | --------------- |
| LdJ 2024 | 337 / 339 | 16 / 16  | 214 / 218       |
| LdJ 2014 | 317 / 319 | 42 / 42  | 180 / 195       |

Faltam nomes que o livro escreve diferente do app (ex.: "Infligir"/"Infringir Ferimentos") e características do 2014 com sufixo de nível ("Canção do Descanso (d8)") cujo título no livro cai numa tabela. Tudo fica "Extraído automaticamente" até o jogador revisar.

## Banco (`library.db` v2)

- `pages.label`: número impresso.
- `pages_fts`: FTS5 (`unicode61 remove_diacritics 2`) com gatilhos que seguem as páginas; a migração reconstrói o índice das páginas já lidas.
- `links`: trecho por livro/tipo/entidade, com `status` e data. A busca do trecho para a ficha só olha livros com a edição confirmada igual à do personagem e prefere validado > revisado > extraído.

## Testes

- Rust: busca sem acento/prefixo/consulta maliciosa, índice segue a releitura, trechos revisados mantidos, edição obrigatória, migração v1 → v2 preserva as páginas.
- `link.test.ts`: formatos 2014 e 2024 (texto inventado), menção em lista ignorada, região da classe, linhas de tabela, divergências.
- `extract.test.ts`: palavras quebradas, número impresso, números pelas vizinhas.
- Interface: busca e ligação na tela Livros; "Texto do livro" na ficha com divergência, correção e validação; sem livro.
- Ponta a ponta: busca no app compilado (16/16 passos).
