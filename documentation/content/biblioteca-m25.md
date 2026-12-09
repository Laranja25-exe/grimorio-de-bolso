# Biblioteca de livros (M25)

Plano e decisões: [importacao-pdf-plano.md](importacao-pdf-plano.md). Prompt mestre §17.

## O que funciona

- **Botão "Livros"** no topo (com ou sem perfil aberto): a biblioteca é do computador.
- **Importar PDF:** o Rust copia o arquivo para `library/books/<sha256>.pdf`, calculando o SHA-256 durante a cópia (sem carregar o livro inteiro na memória). O original não é tocado. O mesmo PDF não entra duas vezes ("já está na biblioteca como …"). Só aceita arquivos que começam com `%PDF-`, até 600 MB.
- **Leitura do texto** logo depois da importação (e em "Ler de novo"), com barra de progresso. O pdf.js roda num worker dentro do app, sem internet.
  - Separa as **duas colunas**: em cada faixa da página, coluna da esquerda e depois a da direita; títulos e tabelas que atravessam a página ficam no lugar certo.
  - **Capítulo** de cada página pelos marcadores (sumário) do PDF.
  - Páginas sem texto (só imagem) ficam marcadas; a leitura delas (OCR) é do M27.
- **Edição:** o app sugere (o livro cita 2014/2024, ou usa "Espécie" × "Raça"), mas o livro fica como **"Edição não confirmada"** até o jogador escolher.
- **Ver páginas:** página por página, com capítulo e o selo **"Extraído automaticamente"** — ainda não revisado e sem valor de regra.
- **Remover** pede confirmação e apaga a cópia e o texto (o arquivo original fica).
- A cópia é conferida pelo hash toda vez que o app lê o livro: se mudou ou corrompeu, o app avisa.

## Banco

`library/library.db` (separado do `app.db` e dos perfis), migração `migrations/library/0001_init.sql`:

- `books`: id, sha256 (único), título, nome original, origem, edição (NULL = não confirmada), tamanho, data, páginas, páginas com texto, data da leitura.
- `pages`: texto de cada página, capítulo e `status` (`extracted` → `reviewed` → `validated`).

O FTS5 (busca do M26) já foi conferido no SQLite embutido.

## Teste com os livros de referência (só local; nada dos livros entra no repositório)

| Livro                      | Páginas | Com texto | Tempo de leitura | Capítulos (marcadores) | Edição sugerida          |
| -------------------------- | ------- | --------- | ---------------- | ---------------------- | ------------------------ |
| Livro do Jogador 2024 (PT) | 397     | 389       | 5,3 s            | 13 (Cap. 1 a Ap. C)    | 2024 ("Espécie")         |
| Livro do Jogador 2014 (PT) | 315     | 314       | 4,8 s            | nenhum no PDF          | 2014 (o livro cita 2014) |

Numa página de magias do LdJ 2024 o texto saiu na ordem certa das colunas, com tabela e blocos de magia inteiros.

## Para o M26 (anotado na leitura dos livros reais)

- **Número da página impressa** × posição no PDF: a referência deve usar o número impresso (rótulos do PDF ou o número no rodapé).
- **Palavras hifenizadas** no fim da linha ("Desvan-\ntagem"): juntar na busca.
- **Créditos de arte** aparecem no meio do texto (nome do ilustrador): não atrapalham a busca, mas devem ficar fora do trecho ligado à ficha.
- O PDF do LdJ 2014 **não tem marcadores**: capítulo a partir dos títulos das páginas.

## Testes

- Rust (`storage/library.rs`): importar e copiar, duplicata, não-PDF, sem arquivo temporário sobrando, título/edição, páginas substituem a leitura anterior, remover, cópia alterada detectada, FTS5 disponível.
- `features/books/extract.test.ts`: ordem das colunas, uma coluna, parágrafos, capítulos, sugestão de edição e um PDF de exemplo de verdade (gerado pelo app, com duas colunas, marcadores e página vazia).
- `features/books/books.test.tsx`: importar, confirmar edição, ver páginas, duplicata, remover.
- Ponta a ponta: no app compilado, importa pelo Rust, lê com o pdf.js e mostra a página (16/16 passos).
