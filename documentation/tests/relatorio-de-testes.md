# Relatório de testes (M31 — 17/11/2026)

Tudo roda a cada envio ao GitHub (CI Windows) e localmente com `pnpm check`, `cargo test` e `pnpm e2e`.
Nenhuma funcionalidade conta como pronta com teste obrigatório falhando (prompt mestre §30).

## Números

| Camada                                                                                       | Onde                                                                                       | Testes                    |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------- |
| Motor de regras (unitários e de regras)                                                      | `packages/rules-engine/tests` (19 arquivos)                                                | 281                       |
| Conteúdo SRD 2014/2024 (integridade e fatos conferidos nos livros)                           | `packages/content-srd/tests`                                                               | 67                        |
| Interface e integração com o armazenamento                                                   | `apps/desktop/src/**/*.test.ts(x)` (35 arquivos, inclui a auditoria axe de acessibilidade) | 161                       |
| Armazenamento nativo (Rust: bancos, migrações, backups, biblioteca, diagnóstico, assinatura) | `apps/desktop/src-tauri`                                                                   | 57                        |
| Ponta a ponta no app real (Tauri + Rust + SQLite + WebView)                                  | `tests/e2e/app.e2e.ts`, Linux (Windows: pendência B-07)                                    | 19 passos                 |
| Desempenho no Windows                                                                        | `tests/perf` (CI)                                                                          | abertura, memória e motor |

As cinco categorias do §30:

1. **Unitários:** funções puras do motor (dados, contribuições, inventário, magias), modelos da interface (temas, acessibilidade, relatório) e módulos Rust.
2. **Integração:** serviços da interface com o armazenamento em memória (mesmas regras do Rust), e o e2e com o armazenamento real.
3. **Regras:** os 16 cenários aprovados (`documentation/tests/cenarios-v0.*.md`), com valores de referência conferidos nos livros/SRD — nunca ajustados para o teste passar.
4. **Interface:** Testing Library (cliques, teclado, leitor de tela pelos nomes acessíveis) e axe-core em todas as telas.
5. **Regressão:** toda a suíte em cada envio; o diagnóstico do app (Sistema) ainda recalcula o cenário 1 no computador do jogador.

## Cenários obrigatórios do §30

| Cenário obrigatório      | Cenário aprovado                     | Testes                                                                                                  |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Druida nível 5           | 5 (Druida Elfo Silvestre 5, 2024)    | `scenarios-v0.2.test.ts`, `spells.test.ts`, `facts.test.ts`                                             |
| Guerreiro nível 5        | 4 (Aldric, Guerreiro Humano 5, 2014) | `scenarios-v0.2.test.ts`, `progression.test.ts`, telas de combate, condições, inventário, recursos e PV |
| Druida 5 / Guerreiro 3   | 15                                   | `multiclass.test.ts`; e2e (multiclasse M20); medição de desempenho                                      |
| Personagem envenenado    | 7                                    | `conditions.test.ts`, `rolls.test.ts`, `conditions.test.tsx`                                            |
| Descanso longo           | 10 (e 9, curto)                      | `rest.test.ts`, `conditions.test.ts`, `resources.test.tsx`                                              |
| Magia com concentração   | 14                                   | `spells.test.ts`, `spells.test.tsx`, `pdf.test.tsx`                                                     |
| Testes contra a morte    | 11                                   | `health.test.ts`, `health.test.tsx`                                                                     |
| Importação e exportação  | —                                    | `transfer.test.ts`, `transfer.ui.test.tsx`; e2e                                                         |
| Recuperação de backup    | —                                    | Rust `backup.rs` (backup → apagar → restaurar), `autobackup.rs`; `backups.test.tsx`; e2e                |
| Diferenças entre edições | 3, 8 (Exaustão 2014 × 2024)          | `scenarios.test.ts`, `conditions.test.ts`, `facts.test.ts`                                              |

## Desempenho medido

Ver `documentation/tests/desempenho-m31.md`.
