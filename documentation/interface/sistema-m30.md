# M30 — Sistema: atualização, diagnóstico e registros

Botão **Sistema** no topo (sempre visível, mesmo sem perfil ou com erro no armazenamento; atalho Alt+S).

## Sobre e atualização

- Versão, sistema operacional e pasta de dados.
- Ao abrir uma versão diferente da última aberta: aviso "Atualizado da versão X para a Y. Seus dados foram mantidos." e registro no log.
- **Atualizar o app** (decisão em `documentation/adr/ADR-005-atualizacao.md`): escolher o instalador baixado (com o `.sig` ao lado). O app mostra se a assinatura confere e compara a versão. Só com assinatura válida e versão igual ou mais nova aparece **"Fazer backup e instalar"**: backup conferido de todos os perfis → abre o instalador → fecha o app.

## Diagnóstico ("Conferir agora")

Só lê, nada é alterado.

| Item                 | O que confere                                                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conteúdo 2014 e 2024 | pacotes SRD carregados e validados (espécies, 12 classes, antecedentes, talentos, itens, magias)                                                                                                                                                                                 |
| Motor de regras      | recalcula o **cenário 1 aprovado** (`documentation/tests/cenarios-v0.1.md`) e compara 8 valores de referência (PV 12, CA 12, Iniciativa +2, 30 pés, BP +2, FOR 16, Atletismo +5, Percepção passiva 13)                                                                           |
| Aleatoriedade        | `crypto.getRandomValues` disponível para as rolagens                                                                                                                                                                                                                             |
| Bancos               | `app.db`, `library.db` e o banco de cada perfil (inclusive arquivados): `PRAGMA integrity_check`, `foreign_key_check`, versão do esquema × versão suportada, número de registros e tamanho (com o diário WAL). Um banco que não abre aparece como problema, sem derrubar o resto |
| Pastas               | perfis, livros, backups do app e lixeira: arquivos e tamanho                                                                                                                                                                                                                     |

## Registros (logs)

- Arquivo na pasta de logs do app (`tauri-plugin-log`), 5 MB por arquivo, guarda 5. Toda linha passa pela censura (`logging.rs`: senhas, chaves, tokens).
- Nível padrão **detalhado** (Info). **Depuração ampliada** (Debug) liga/desliga na hora e fica salva (`settings` do `app.db`).
- Erros inesperados da interface (`error`, `unhandledrejection`) vão para o log com o alvo `interface`, sem dados das fichas.
- "Mostrar últimos registros": as 200 linhas mais recentes.
- **Exportar relatório técnico** (.txt): versão, sistema, módulos, bancos, pastas e os 300 últimos registros. Sem nomes de perfis/personagens (IDs cortados em 8 caracteres) e com a pasta do usuário do Windows trocada por `%USERPROFILE%`.

## Testes

- Rust: `storage::diagnostics` (todos os bancos, banco estragado não derruba, depuração, versão, leitura dos logs) e `update` (instalador de teste assinado com a chave real aceito; sem `.sig`, alterado, outra chave e versão antiga recusados; backup de todos os perfis antes).
- TypeScript: `selfTest`, `report` (privacidade), `system.test.tsx` (diagnóstico, depuração, relatório, recusas e instalação, Alt+S) e o Sistema na auditoria axe.
- Ponta a ponta: diagnóstico dos bancos reais "Tudo certo.", log com a linha do diagnóstico e o comando Rust conferindo a assinatura do instalador de teste.
