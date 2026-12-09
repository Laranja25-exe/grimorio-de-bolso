# D&D Companion — Etapa 2: Comparação tecnológica

Versão 1 · 15/11/2026 · Status: **aguardando aprovação do usuário**

## 1. Contexto que pesa na decisão

- **Windows 10 é o alvo mínimo.** O Windows 10 saiu do suporte em outubro de 2025, mas a Microsoft garante atualizações do Edge e do **WebView2** no Windows 10 22H2 até pelo menos outubro de 2028, sem exigir o ESU. O WebView2 é o motor de páginas que o Tauri usa, então essa garantia importa.
- **Você não programa**, então quem escreve e testa o código sou eu. Por isso conta muito poder testar o motor de regras aqui no meu ambiente, que é Linux, sem depender do seu Windows.
- **Você não deve precisar instalar compilador.** O instalador do Windows pode ser gerado automaticamente na nuvem (com GitHub Actions); você só baixa e instala.

## 2. As três alternativas

**A — Tauri 2 + React + TypeScript + Rust + SQLite.** A interface é web e roda no WebView2 que já vem no Windows. O "núcleo" nativo é escrito em Rust e cuida do banco, dos arquivos, da criptografia e do Windows. É um projeto maduro: a versão 2 está estável e recebeu atualizações frequentes ao longo de 2026.

**B — Electron + React + TypeScript + SQLite.** A interface também é web, mas o aplicativo leva o próprio Chromium e o Node.js dentro dele. Tudo é escrito numa só linguagem, TypeScript. A versão atual é a 45, lançada em outubro de 2026, e cada versão principal recebe suporte por cerca de seis meses.

**C — C# + .NET + SQLite (com WPF ou WinUI 3).** Aplicativo nativo do Windows: a interface é feita em XAML, a linguagem de layout do Windows, e tudo o mais em C#.

## 3. Tabela comparativa

Notas de 1 (pior) a 5 (melhor). Os números de memória e tamanho são **estimativas típicas** e serão medidos de verdade na 0.1.

| Critério                                                                             | Peso | Tauri 2                                                                                   | Electron                                                                          | .NET (WPF/WinUI)                                                              |
| ------------------------------------------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Motor de regras correto e testável                                                   | 3    | 5 — motor em TS puro, com testes rápidos que rodam em qualquer sistema                    | 5 — idem                                                                          | 5 — C# é excelente para lógica e testes                                       |
| Desenvolvimento com IA                                                               | 3    | 4 — TS e React são o ecossistema mais forte; o Rust adiciona um pouco de atrito           | 5 — uma linguagem só, o maior ecossistema                                         | 4 — C# é muito bem suportado, mas o XAML com temas complexos dá mais trabalho |
| Integridade de dados e SQLite                                                        | 2    | 4 — `rusqlite` no núcleo, com transações e API de backup                                  | 4 — `better-sqlite3` é bom, mas precisa ser recompilado a cada versão do Electron | 5 — `Microsoft.Data.Sqlite` e EF Core são muito maduros                       |
| Desempenho e memória                                                                 | 2    | 5 — instalador com cerca de 5 a 15 MB, uns 60 a 150 MB de RAM                             | 2 — instalador com 80 a 150 MB, uns 150 a 300 MB de RAM                           | 4 — 60 a 150 MB de RAM                                                        |
| Integração com Windows (DPAPI, instalador, atualizador)                              | 2    | 4 — instalador MSI/NSIS e atualizador assinado nativos; DPAPI via Rust                    | 3 — tudo existe, mas depende de pacotes de terceiros                              | 5 — é a plataforma nativa                                                     |
| Segurança                                                                            | 2    | 5 — permissões explícitas (ACL) por comando; a interface não acessa o sistema diretamente | 3 — seguro só se for bem endurecido (isolamento, sandbox); é fácil errar          | 4 — nativo, com superfície de ataque pequena                                  |
| Interface personalizável e acessível (temas, layouts reorganizáveis, leitor de tela) | 2    | 5 — CSS, ARIA e bibliotecas maduras de arrastar e soltar                                  | 5 — idem                                                                          | 3 — dá para fazer, mas temas e layouts dinâmicos custam bem mais em XAML      |
| PDF e OCR                                                                            | 1    | 4 — pdf.js e Tesseract (WASM ou nativo)                                                   | 4 — idem                                                                          | 4 — PdfPig e o wrapper do Tesseract                                           |
| Expansão futura (macOS, Linux)                                                       | 1    | 5                                                                                         | 5                                                                                 | 2 — WPF e WinUI só rodam no Windows; precisaria migrar para Avalonia          |
| **Total ponderado (máx. 90)**                                                        |      | **82**                                                                                    | **73**                                                                            | **75**                                                                        |

Acrescentei o critério "Interface personalizável e acessível", com peso 2, porque as seções 23 e 24 do prompt mestre tornam isso central. Sem esse critério, a ordem de classificação continua a mesma.

## 4. Riscos de cada alternativa

|          | Principal risco                                                                                                  | Mitigação                                                                                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tauri    | O Rust tem uma curva de aprendizado alta, e erros de compilação no Windows seriam difíceis de resolver para você | Manter o Rust **fino** (só banco, arquivos, criptografia e diálogos) e gerar o instalador na nuvem, para que você nunca precise compilar. A lógica toda fica em TypeScript. |
| Electron | O aplicativo fica pesado e é fácil configurar a segurança errado                                                 | Endurecer a configuração desde o primeiro dia                                                                                                                               |
| .NET     | A interface rica e personalizável fica muito mais cara; o aplicativo fica preso ao Windows                       | —                                                                                                                                                                           |
| Todas    | Chromium e WebView2 podem deixar de suportar o Windows 10 depois de 2028                                         | O .NET resistiria mais tempo. Mesmo assim, isso fica fora do horizonte da 1.0.                                                                                              |

## 5. Recomendação: Tauri 2 + React + TypeScript (com um núcleo fino em Rust) + SQLite

1. **O motor de regras fica em TypeScript puro**, num pacote separado sem nenhuma dependência da interface nem do Tauri. Isso cumpre a exigência de independência da seção 3 e permite que eu rode centenas de testes de regra a cada mudança aqui no meu ambiente.
2. **A diferença entre Tauri e Electron fica pequena e reversível.** Como o motor e a interface serão os mesmos, migrar para Electron no futuro significaria reescrever só a camada nativa fina, e não o aplicativo.
3. **O Tauri ganha onde o Electron perde:** é leve (a meta é rodar bem com 8 GB), é seguro por padrão e já traz instalador e atualizador assinados.
4. **O .NET perde na personalização visual**, que é um requisito forte do projeto, e na possibilidade de expandir para outros sistemas.

**Segunda opção:** Electron. Eu o escolheria se o atrito com o Rust se mostrar sério durante a 0.1.

## 6. O que preciso de você

1. **Você aprova o Tauri 2 + React + TypeScript + SQLite?** Ou prefere outra opção?
2. **Você tem conta no GitHub, ou pode criar uma (é grátis)?** Ela serviria para guardar o código e gerar automaticamente os instaladores do Windows, sem você precisar instalar nenhuma ferramenta de programação. Se você preferir não usar GitHub, a alternativa é instalar o Rust e o Visual Studio Build Tools no seu Windows; eu te guio passo a passo, mas são alguns GB e mais etapas.

Com a aprovação, sigo para a Etapa 3 (arquitetura detalhada).

## Fontes

- Suporte ao Edge e ao WebView2 no Windows 10 até 2028: [Windows Central](https://www.windowscentral.com/microsoft/windows-10/microsoft-edge-support-windows-10-until-2028-for-free) e [Windows Latest](https://windowslatest.com//2025/08/10/microsoft-wont-end-support-for-chromium-edge-and-pwas-on-windows-10-until-october-2028/)
- Versões do Tauri 2: [v2.tauri.app/release](https://v2.tauri.app/ja/release/)
- Ciclo de vida do Electron: [endoflife.date/electron](https://endoflife.date/electron)
