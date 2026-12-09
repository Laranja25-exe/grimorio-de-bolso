# Pendências

Revisadas no M31 (17/11/2026).

## Abertas

| #    | Pendência                                                                                                                                                                                                                                                                                                                                 | Bloqueia | Responsável        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------ |
| B-05 | Certificado de assinatura de código do Windows (evita o aviso do SmartScreen ao abrir o instalador). Pago; a assinatura do próprio projeto já é conferida pelo app (ADR-005)                                                                                                                                                              | —        | Decisão do usuário |
| B-07 | Ponta a ponta também no Windows. Tentado no M31: o tauri-driver com o msedgedriver da versão do WebView2 abre o app, mas a sessão falha com "DevToolsActivePort file doesn't exist" (o WebView2 não abre a porta de depuração para o driver). Enquanto isso, a medição de desempenho no CI prova que o app abre e pinta a tela no Windows | —        | Claude             |

## Resolvidas

| #    | Pendência                                                     | Resolvida em                                                                                                                       |
| ---- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| B-01 | Conta no GitHub                                               | M8                                                                                                                                 |
| B-02 | Texto do SRD 5.1 e 5.2                                        | M1 — conteúdo conferido em três fontes (`documentation/content/verificacao-srd-m1.md`)                                             |
| B-03 | Medir RAM e tempo de abertura no Windows                      | M31 — medido a cada build no CI (`documentation/tests/desempenho-m31.md`)                                                          |
| B-06 | Teste ponta a ponta `TauriStorage` ↔ Rust pela interface      | M4 (tauri-driver/WebDriver)                                                                                                        |
| B-08 | Importar retrato do personagem                                | M6                                                                                                                                 |
| B-09 | Limpar retratos órfãos                                        | M31 — Sistema → Diagnóstico move para a lixeira do app os sem uso há mais de um dia                                                |
| B-10 | Teste intermitente de importação                              | M10                                                                                                                                |
| B-11 | Talentos de 2014 no lugar do aumento de atributo              | M22 (`documentation/content/talentos-2014-m22.md`)                                                                                 |
| B-12 | Vantagens que não são números                                 | M22                                                                                                                                |
| B-13 | Painel de rolagens compacto                                   | M17                                                                                                                                |
| B-14 | Recursos de subclasse e espaços de Magia de Pacto             | M19 / M22                                                                                                                          |
| B-15 | Rolar a cura de Retomar/Recuperar o Fôlego pelo botão         | M22                                                                                                                                |
| B-16 | Duração de condições em rodadas e condições nos ataques       | M17                                                                                                                                |
| B-17 | Equipamento de aventura e ferramentas                         | M22 (`documentation/content/equipamento-m22.md`)                                                                                   |
| B-18 | Armas de monge com Artes Marciais                             | M22                                                                                                                                |
| B-19 | Magias sempre preparadas de subclasse                         | M22 (o resto virou B-21)                                                                                                           |
| B-20 | Segundo tipo de dano em magias                                | M22                                                                                                                                |
| B-21 | Iniciado em Magia e Arcana Mística                            | Arcana Mística em 18/11/2026 (M33); Iniciado em Magia em 22/11/2026, nas duas edições (`documentation/rules-engine/magias-m19.md`) |
| B-22 | Pacotes de equipamento: abrir o pacote e adicionar o conteúdo | M31 — os 7 pacotes de cada edição, conferidos nos livros                                                                           |
