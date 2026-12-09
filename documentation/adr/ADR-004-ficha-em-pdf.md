# ADR-004 — Como gerar a ficha em PDF

- **Status:** aceito (M24, 17/11/2026)
- **Contexto:** o prompt mestre (§22) pede exportação em PDF e impressão, com identidade própria, offline. O app é Tauri 2 (WebView2 no Windows) + React.

## Alternativas

| Opção                                                | Prós                                                                                                | Contras                                                                                                            |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| HTML de impressão + `PrintToPdf` do WebView2 (Rust)  | mesma tecnologia das telas                                                                          | só existe no Windows; não dá para testar no CI Linux nem gerar o PDF nos testes                                    |
| `window.print()` de uma página de impressão          | simples                                                                                             | depende do diálogo de impressão para virar PDF; resultado varia por sistema                                        |
| **`@react-pdf/renderer` (PDF montado em JS no app)** | offline; o mesmo código gera o PDF no app e nos testes (Node); layout com flexbox; fontes embutidas | biblioteca pesada (~1 MB, carregada só ao pedir o PDF); usa WebAssembly (yoga) — exige `'wasm-unsafe-eval'` no CSP |
| Gerar em Rust (printpdf/typst)                       | binário nativo                                                                                      | layout manual extenso; duplicaria a formatação que já existe em TypeScript                                         |

## Decisão

`@react-pdf/renderer`, com um **modelo** (`features/pdf/sheetModel.ts`) que só formata o que o motor já calculou, e um **documento** (`SheetPdf.tsx`) que só desenha o modelo.

- O Rust apenas grava: `pdf_write` (caminho escolhido, precisa terminar em `.pdf` e começar com `%PDF-`, gravação atômica) e `pdf_print` (cópia na pasta `impressao` do app, apagando as anteriores, e abre no leitor de PDF do sistema com `tauri-plugin-opener`, chamado só pelo Rust — sem permissão nova para a interface).
- **Imprimir** abre o PDF no leitor do Windows (Edge, por padrão), onde está o diálogo de impressão. Assim o papel sai igual ao PDF salvo.

## Consequências

- CSP: `script-src` ganhou `'wasm-unsafe-eval'` (só compilar WebAssembly; continua proibido `eval` de JavaScript) e `connect-src` ganhou `'self'` (ler as fontes embutidas). O teste ponta a ponta pegou a falta dos dois.
- Fontes no PDF: Alegreya e Alegreya Sans (subconjunto latino, OFL), embutidas no app. Desde 22/11/2026, os visuais do PDF usam também as fontes dos pacotes (Uncial Antiqua, Fondamento, Cinzel, Cinzel Decorative, Cormorant Garamond, Metamorphous, IM Fell English SC, Pirata One — todas OFL), lidas só quando o PDF daquele visual é gerado.
- Testes: o PDF é gerado de verdade no Node (`pdf.test.tsx`), conferido com `pdftotext` quando disponível; a interface é testada com o gerador simulado; o teste ponta a ponta gera o PDF no app compilado.
