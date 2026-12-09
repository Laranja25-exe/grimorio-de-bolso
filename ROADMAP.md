# Roadmap

Detalhes e critérios de conclusão: [`documentation/architecture/04-roadmap-e-escopo-v0.1.md`](documentation/architecture/04-roadmap-e-escopo-v0.1.md).

## v0.1 — Fundação

| Marco                                                | Status                      |
| ---------------------------------------------------- | --------------------------- |
| M0 Esqueleto                                         | ✅ Concluído                |
| M1 Conteúdo SRD (raças, classes nv. 1, antecedentes) | ✅ Concluído                |
| M2 Motor-base                                        | ✅ Concluído                |
| M3 Banco de dados e migrações                        | ✅ Concluído                |
| M4 Perfis e biblioteca                               | ✅ Concluído                |
| M5 Criação de personagem (nível 1)                   | ✅ Concluído (retrato → M6) |
| M6 Ficha: aba Principal                              | ✅ Concluído (com retrato)  |
| M7 JSON e backup manual                              | ✅ Concluído                |
| M8 Instalador Windows (precisa de conta no GitHub)   | ✅ Concluído                |

## v0.2 — Ficha funcional (progressão) ✅

Cenários: [`documentation/tests/cenarios-v0.2.md`](documentation/tests/cenarios-v0.2.md).

| Marco                                | Conteúdo                                                                                                                                                                                    | Status       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| M9 Conteúdo de progressão            | As 12 classes, níveis 1–20, nas duas edições: características por nível, níveis de aumento de atributo, subclasse do SRD de cada classe, tabela de XP. Nomes e níveis conferidos nos livros | ✅ Concluído |
| M10 Motor multinível                 | PV por nível (fixo ou rolado, CON retroativo), características desbloqueadas por nível, aumentos/talentos, subclasse no nível certo, validação estrita                                      | ✅ Concluído |
| M11 Subir de nível                   | Tela com prévia do que muda, escolhas, confirmação e histórico; criar personagem já em nível alto; voltar um nível                                                                          | ✅ Concluído |
| M12 XP, marcos e aba Características | XP ou marco por personagem, ajuste manual autorizado, aba Características com tudo por nível e por origem                                                                                   | ✅ Concluído |

## v0.3 — Sistemas de jogo ✅ concluída em 15/11/2026

Cenários: [`documentation/tests/cenarios-v0.3.md`](documentation/tests/cenarios-v0.3.md).

| Marco                      | Conteúdo                                                                                                                                                                                                                              | Status       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| M13 Rolagens               | Rolar qualquer teste da ficha (perícias, resistências, atributos, iniciativa), vantagem e desvantagem, expressões livres, histórico por personagem e por perfil (com opção de limpar), animação opcional que nunca decide o resultado | ✅ Concluído |
| M14 Recursos e descansos   | Usos por nível e recuperação de cada recurso de classe por edição; dados de vida; descanso curto e longo com prévia                                                                                                                   | ✅ Concluído |
| M15 Condições              | As condições de cada edição (com Exaustão 2014 × 2024), efeitos aplicados nas rolagens e valores, duração, condições que trazem outras (Inconsciente → Incapacitado, Caído), explicação de cada efeito                                | ✅ Concluído |
| M16 Dano, cura e morte     | Dano, cura e PV temporários; 0 PV, testes contra a morte, estabilização, morte instantânea; teste de concentração                                                                                                                     | ✅ Concluído |
| M17 Combate e modo de jogo | Iniciativa, rodadas, ação/ação bônus/reação/movimento do turno, ataque desarmado e ataques personalizados, modo de jogo compacto da mesma ficha                                                                                       | ✅ Concluído |

## v0.4 — Conteúdo

Plano e cenários: [`documentation/tests/cenarios-v0.4.md`](documentation/tests/cenarios-v0.4.md) (aprovados em 15/11/2026).

| Marco                          | Conteúdo                                                                                                                                                              | Status       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| M18 Inventário e equipamento   | Catálogo SRD, equipar, CA pela armadura, Força mínima, Furtividade, sem proficiência, ataques com armas, peso e carga, moedas, sintonia, cargas, itens personalizados | ✅ Concluído |
| M19 Magias                     | Catálogo e filtros, conhecidas/preparadas por classe e edição, truques, espaços (e Magia de Pacto), conjurar e nível superior, CD/ataque, concentração, favoritas     | ✅ Concluído |
| M20 Multiclasse                | Pré-requisitos, proficiências parciais, PV e dados de vida, espaços do conjurador multiclasse, características que não acumulam                                       | ✅ Concluído |
| M21 Homebrew e ajustes manuais | Características, itens e bônus personalizados; sobrescrever valores; marcas Oficial/Homebrew/Ajuste manual; avisos de conflito                                        | ✅ Concluído |
| M22 Pendências de conteúdo     | Talentos opcionais 2014, vantagens não numéricas, recursos de subclasse, cura do Retomar Fôlego, magias de subclasse, equipamento de aventura e ferramentas           | ✅ Concluído |

## v1.0 — Aplicativo completo

Ordem aprovada pelo usuário em 17/11/2026: temas, ficha em PDF e impressão, importação de PDF; o resto depois. Também em 17/11: "primeiro fazer funcionar" — o visual mais elaborado dos temas (texturas, molduras, peças temáticas, dados e efeitos) e reordenar/esconder abas ficam para o bloco de personalização visual.

| Marco                           | Conteúdo                                                                                                                                                                                                                                                                                                                                                                                                                            | Status        |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| M23 Temas e cores               | Quatro estilos (Fantasia arcana, medieval, moderna e Dark Fantasy), modo claro/escuro/automático, cor de destaque, cores personalizadas, por perfil                                                                                                                                                                                                                                                                                 | ✅ Concluído  |
| M24 Ficha em PDF e impressão    | PDF com identidade própria (retrato, atributos, magias, inventário, características, efeitos, edição), em páginas; impressão                                                                                                                                                                                                                                                                                                        | ✅ Concluído  |
| M25 Biblioteca de livros        | Importar PDF (cópia, hash, duplicatas), leitura do texto em duas colunas, capítulos, edição confirmada pelo jogador, ver páginas                                                                                                                                                                                                                                                                                                    | ✅ Concluído  |
| M26 Busca e texto na ficha      | Busca FTS5 com livro/capítulo/página impressa; texto do livro em magias, talentos e características; revisar, corrigir e validar; divergências                                                                                                                                                                                                                                                                                      | ✅ Concluído  |
| M27 Backups automáticos         | Backup automático por perfil (frequência, quantos guardar), só quando muda, conferido; cópia extra em pendrive/HD com pendência; histórico com conferir e restaurar                                                                                                                                                                                                                                                                 | ✅ Concluído  |
| M28 Livros escaneados e tabelas | Páginas sem texto lidas com o reconhecimento de texto do Windows (decisão do usuário), gravadas como "lido de imagem" para revisão; tabelas da página achadas pelas posições do texto, com cópia; página como imagem para conferir                                                                                                                                                                                                  | ✅ Concluído  |
| M29 Acessibilidade completa     | Tamanho do texto, alto contraste, reduzir animações, atalhos de teclado configuráveis, pular para o conteúdo, auditoria automática para leitor de tela (axe) em todas as telas                                                                                                                                                                                                                                                      | ✅ Concluído  |
| M30 Atualizador e diagnóstico   | Atualização manual conferida (assinatura, versão, backup de todos os perfis antes; sem atualização automática por decisão do usuário — ADR-005); diagnóstico de bancos e módulos; registros; relatório técnico                                                                                                                                                                                                                      | ✅ Concluído  |
| M31 Estabilização               | Desempenho medido no Windows a cada build (B-03), relatório de testes com os cenários obrigatórios, pendências revisadas; resolvidas B-09 (retratos sem uso) e B-22 (pacotes de equipamento)                                                                                                                                                                                                                                        | ✅ Concluído  |
| M33 Conteúdo dos livros         | O app lê livros de regras em PDF importados pelo jogador e traz o que falta no conteúdo aberto, marcado "Do seu livro — não revisado" e com "Marcar como conferida". Prontos: **magias** (44 de 2014, 45 de 2024), **talentos** (58 de 2024), **antecedentes** (12 em cada edição), **espécies/sub-raças** (1 + 5) e **subclasses** (36 de 2024, 28 de 2014); o livro é reconhecido sozinho (edição e Livro do Jogador, 18/11/2026) | ✅ 18/11/2026 |
| M32 Proteção dos dados          | Senha ou PIN por perfil (opcional), banco e retratos criptografados (SQLCipher + AES-256-GCM), chave presa à conta do Windows, código de recuperação, backups criptografados, trancar sozinho (15 min). Ver ADR-006                                                                                                                                                                                                                 | ✅ 18/11/2026 |
| Personalização visual           | Feito em 22/11/2026: pacotes Bosque, Arcano, Forja e Cripta (molduras, peças, dados, poções, fontes), retrato vivo, PDF com o visual de cada estilo e organização das abas e seções por perfil                                                                                                                                                                                                                                      | ✅ 22/11/2026 |

## Versões seguintes

| Versão          | Conteúdo                                                                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v0.2            | Ficha funcional: progressão, todas as abas, explicação de todos os cálculos                                                                                                                                                                                                                            |
| v0.3            | Sistemas de jogo: dados, combate, condições, descansos, morte, modo de jogo                                                                                                                                                                                                                            |
| v0.4 ✅         | Conteúdo: inventário, magias, características, talentos, multiclasse, Homebrew                                                                                                                                                                                                                         |
| v1.0 ⏳ próxima | PDFs, exportação em PDF, backups automáticos, criptografia, temas, acessibilidade completa, atualizador                                                                                                                                                                                                |
| Depois da v1.0  | App para celular (Tauri 2): primeiro **Android**, depois iPhone (exige Mac e conta de desenvolvedor da Apple); ficha adaptada para tela pequena, partindo do modo de jogo. Sincronização entre PC e celular (até lá, levar a ficha exportando e importando o arquivo). Pedido do usuário em 17/11/2026 |
| Depois da v1.0  | Inteligência artificial                                                                                                                                                                                                                                                                                |
