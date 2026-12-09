# Importar PDFs dos livros — plano (M25, M26 e M28)

Prompt mestre §17. Status: **aprovado pelo usuário em 17/11/2026**, com as decisões abaixo.

## O que o jogador ganha

1. Importa o PDF do Livro do Jogador (ou outro livro que tenha) para a **biblioteca do app**. O app copia o arquivo e nunca mexe no original.
2. O app lê o texto de cada página, com o capítulo de cada uma.
3. **Busca** em português dentro dos seus livros, com o resultado em "LdJ 2024, cap. 7, p. 241".
4. **Na ficha**, cada magia, talento ou característica mostra o **texto completo do seu livro**, com a página, ao lado do resumo do app. Isso fecha a decisão do B-11: hoje o app só tem nome, números e um resumo próprio.
5. Cada trecho tem um estado visível: **extraído automaticamente** → **revisado** (você conferiu ou corrigiu) → **validado** (você confirmou que bate com o livro).

## O que não muda

- **As regras do app não mudam com a importação.** O texto do livro aparece para leitura; os números que o motor usa continuam os conferidos (SRD + livros). Se o texto importado divergir do que o app aplica, o app mostra a divergência e você decide (§17, "conflitos entre fontes") — nunca troca sozinho.
- **Os livros ficam só no seu computador.** Não vão para o código, nem para a ficha exportada (JSON/PDF). No backup, entram só se você marcar.
- **Funciona offline.**

## Técnica (proposta)

| Parte               | Proposta                                                                                                                      | Por quê                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Cópia e duplicatas  | Rust copia para a pasta do app e calcula SHA-256; o mesmo livro duas vezes é avisado                                          | o original fica intocado; hash detecta duplicatas e alterações    |
| Leitura do texto    | `pdf.js` (Mozilla) dentro do app, página por página, com a posição de cada trecho para separar as **duas colunas** dos livros | maduro, offline, testável; os LdJ são diagramados em duas colunas |
| Capítulos           | marcadores (sumário) do próprio PDF, quando existirem                                                                         | dá "cap. 7" sem adivinhar                                         |
| Edição              | o app sugere (título, ano, nomes como "Espécie" × "Raça"); **você confirma**                                                  | nunca misturar 2014 e 2024                                        |
| Banco               | tabelas novas no SQLite (livros, páginas, trechos ligados) com busca **FTS5**                                                 | busca rápida em português, sem servidor                           |
| Ligação com a ficha | por nome em português (magia, talento, característica) dentro do livro da **mesma edição**, com o trecho até o próximo título | você revisa as ligações; nada é tido como certo sem revisão       |
| OCR (PDF escaneado) | M28 (feito em 17/11/2026), só para páginas sem texto; OCR do Windows (decisão do usuário)                                     | a maioria dos PDFs de livro já tem texto; OCR é pesado            |

## Marcos

| Marco                                                                   | Entrega                                                                                                                                                                                        |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M25 Biblioteca de livros**                                            | Importar (cópia, hash, duplicatas), nome/edição/origem/data, lista e remoção; leitura do texto por página com colunas e capítulos; ver a página lida; tudo marcado "extraído automaticamente". |
| **M26 Busca e texto na ficha**                                          | Busca FTS5 com livro/capítulo/página; ligação de magias, talentos e características ao trecho do livro; texto do livro na ficha; revisar/corrigir/validar; divergências mostradas.             |
| **M28 OCR e tabelas** ✅ (`documentation/content/ocr-e-tabelas-m28.md`) | Páginas escaneadas com OCR; tabelas lidas para revisão (ex.: tabela de magias por nível).                                                                                                      |

## Testes

Os livros reais não entram nos testes nem no repositório. Os testes usam **PDFs de exemplo gerados pelo próprio app** (com duas colunas, sumário e uma página sem texto), e o usuário confere com os livros dele no Windows.

## Decisões do usuário (17/11/2026)

1. **Uma biblioteca só para o computador**, compartilhada pelos perfis (evita guardar o mesmo livro duas vezes). Fica separada dos dados dos perfis, como pede o §19 ("separar dados do usuário de conteúdo e biblioteca"): `library/library.db` e `library/books/<sha256>.pdf` na pasta de dados do app.
2. **Livros fora do backup** por padrão (são grandes). O backup de perfil continua só com os dados do perfil.
3. **OCR (17/11/2026):** quando chegar a vez, usar o **reconhecimento de texto do Windows** (não aumenta o instalador; o Windows em português já lê português). No celular, o equivalente do Android. Marco adiado porque os livros de referência já têm texto em quase todas as páginas.
