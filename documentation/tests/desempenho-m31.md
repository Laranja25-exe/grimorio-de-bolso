# Desempenho medido no Windows (M31, pendência B-03)

Prompt mestre §25: metas de 8 GB de RAM, 4 núcleos, SSD, sem GPU dedicada — **a validar com medições reais**.

## Como é medido

- A cada envio ao GitHub, o CI (Windows) gera o app de release e roda `tests/perf/measure-app.ps1`:
  abre o app em **modo de medição** (`DNDC_PERF_OUT`, pasta de dados limpa em `DNDC_DATA_DIR`), espera a primeira tela
  pintada, deixa o app parado 5 s e soma a memória do processo do app e de todos os processos do WebView2 que ele abriu. Três rodadas: a 1ª é a primeira abertura num computador "novo"; as outras reabrem.
- `tests/perf/engine.perf.ts` mede o motor de regras com o cenário 15 (Druida 5 / Guerreiro 3).
- O resultado aparece no resumo da execução do CI e fica como artefato `desempenho-windows`.

## Primeira medição (17/11/2026, versão 0.4.0)

Máquina do CI: Windows Server 2025, AMD EPYC 7763 (máquina virtual do GitHub), **8 GB** de RAM, sem GPU.

| Rodada      | Até a 1ª tela | Memória privada (app + WebView2) | Conjunto de trabalho | Só o processo do app |
| ----------- | ------------- | -------------------------------- | -------------------- | -------------------- |
| 1ª abertura | 8,3 s         | 123 MB                           | 339 MB               | 28 MB                |
| 2ª          | 1,3 s         | 124 MB                           | 336 MB               | 28 MB                |
| 3ª          | 1,0 s         | 119 MB                           | 331 MB               | 28 MB                |

- **Memória:** cerca de 120 MB de memória própria (o "conjunto de trabalho" de 330 MB conta também bibliotecas do Windows compartilhadas entre os 7 processos do WebView2). Cabe com folga nos 8 GB da meta.
- **Abertura:** ~1 s nas aberturas normais. A **primeira abertura** num computador é mais lenta (8,3 s): o WebView2 prepara a pasta de dados dele (só 1,1 s desses 8,3 s são da interface do app). Acontece uma vez.
- **Motor:** a ficha inteira do Druida 5 / Guerreiro 3 é recalculada em **0,37 ms** (mediana; p95 0,59 ms); rolar 8d6+3 leva 0,015 ms. Recalcular a cada clique não pesa.

## Segunda medição (mesmo dia, pasta de dados limpa via `DNDC_DATA_DIR`)

1ª abertura 3,6 s · 2ª 0,9 s · 3ª 0,6 s; memória privada 118–122 MB. A primeira abertura varia entre execuções (3,6 a 8,3 s) conforme o disco e o WebView2 da máquina; as reaberturas ficam abaixo de 1,5 s.

A medição anterior em Linux (~150 MB) não vale como referência para Windows; esta substitui.

## Tela "Preparando…" na primeira abertura (B-24, 23/11/2026)

A espera da primeira abertura é do WebView2 (antes de existir qualquer página), então uma tela em HTML só apareceria no fim. A solução é uma janelinha desenhada pelo próprio Windows (`src-tauri/src/splash.rs`, GDI, linha de execução própria):

- só aparece se a interface não ficar pronta em meio segundo (as aberturas normais, ~1 s, quase nunca a mostram);
- diz "D&D Companion — Preparando o aplicativo…" e que a primeira abertura leva alguns segundos;
- fecha quando a página do app termina de carregar. A janela principal nasce escondida e aparece nesse momento, sem mostrar uma tela vazia (garantia: aparece de qualquer jeito depois de 20 s).

Medição do CI com a mudança: 1ª abertura 6,6 s · 2ª 1,4 s · 3ª 1,3 s — o app chegou à tela pronta nas três, então a janela principal aparece normalmente. A janelinha em si não aparece nas capturas do CI; conferir na próxima instalação.
