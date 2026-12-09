# M28 — Livros escaneados e tabelas

Prompt mestre §17: OCR quando necessário e extração de tabelas, sempre como "extraído automaticamente".

## Páginas escaneadas (reconhecimento de texto do Windows)

- **Decisão do usuário (17/11/2026):** usar o reconhecimento de texto que já vem no Windows (`Windows.Media.Ocr`), sem aumentar o instalador.
- **Quando aparece:** na lista de livros, um livro com páginas sem texto mostra "N páginas sem texto" e o botão **Ler páginas sem texto**. Fora do app para Windows, a tela explica que o recurso é do Windows.
- **Como funciona:**
  1. O pdf.js desenha a página numa imagem (~200 pontos por polegada, sem passar do maior lado aceito pelo Windows).
  2. O Rust (`src-tauri/src/ocr.rs`) entrega o PNG ao Windows e devolve as palavras com a posição de cada uma.
  3. A interface reaproveita a mesma separação de colunas do texto do PDF (`ocrPageText` → `orderPageText`) e junta palavras quebradas.
  4. Cada página é gravada assim que é lida (`library_save_ocr_page`): uma leitura longa não se perde se o app fechar; o botão **Parar** interrompe.
  5. No fim, as magias, talentos e características são ligadas de novo ao texto (M26), agora incluindo as páginas lidas de imagem.
- **Idioma:** português se estiver instalado no Windows (pt-BR, pt-PT); senão, os idiomas do usuário no Windows, com aviso de que acentos saem piores e de como instalar o português.
- **Segurança das regras:** a página fica com `source = 'ocr'` (library.db v3) e o visualizador mostra "Lido de imagem — pode ter erros de leitura (ex.: “Id8” no lugar de “1d8”). Revise.". Só páginas **sem texto** e ainda **não revisadas** podem receber texto lido de imagem; o texto do próprio PDF nunca é trocado. "Ler de novo" o PDF mantém o que foi lido de imagem.
- **Busca:** o texto lido de imagem entra na busca (FTS5) como qualquer página.

## Tabelas

- No visualizador de páginas: **Tabelas desta página** acha tabelas pelas posições do texto do PDF (`detectTables`):
  - linhas com duas ou mais células (vão largo entre trechos) e colunas alinhadas em pelo menos metade das linhas;
  - primeiro as tabelas largas, que atravessam as duas colunas da página (3+ colunas de células curtas, para não confundir com texto corrido); depois as tabelas dentro de uma coluna;
  - unidade solta numa coluna própria ("0,5" | "kg") volta para a coluna do número.
- Cada tabela aparece com o aviso de leitura automática e o botão **Copiar** (texto separado por tabulação: cola direto numa planilha).
- **Ver a página como imagem** mostra a página desenhada, para conferir a tabela ou o texto lido de imagem.
- Conferido nos livros de referência (só localmente; nada dos livros vai para o projeto): tabela de armas de 2014 (5 colunas, atravessando as duas colunas da página), Vestir e Remover Armadura de 2014, equipamento de aventura de 2024 (Item | Peso | Custo, duas tabelas lado a lado) e tabelas de classe de 2024. Listas de magias lado a lado podem sair juntas numa tabela só — por isso a revisão.

## Testes

- Rust: `windows_reads_the_sample_image` roda **no Windows do CI** com uma imagem de exemplo em duas colunas (`tests/fixtures/ocr-amostra.png`, criada para o teste) e confere as palavras e a posição da coluna da direita; fora do Windows, o recurso aparece como indisponível. `pagina_lida_de_imagem_so_preenche_pagina_sem_texto` confere que o texto do PDF nunca é trocado e que a busca acha o texto lido de imagem.
- TypeScript: ordem das palavras lidas de imagem; tabela larga com unidade; texto em duas colunas não vira tabela; tela (ler, aviso de idioma, lido de imagem, reler sem perder, indisponível fora do Windows, imagem da página, tabela e cópia).
- Ponta a ponta (app real, Linux): com `DNDC_OCR_FAKE` o "reconhecimento" devolve as medidas do PNG recebido — prova que o WebView desenhou a página com o CSP do app, mandou ao Rust e gravou no SQLite; depois mostra a imagem da página e procura tabelas.
