# Banco de dados — v0.1 (marco M3)

Código: `apps/desktop/src-tauri/src/storage/` (Rust) · Migrações: `apps/desktop/src-tauri/migrations/`

## Arquivos

Pasta de dados do app (Windows: `%APPDATA%\br.dndcompanion.app\`):

```
app.db                         perfis e configurações globais
backups/                       backups automáticos do app.db (antes de migrações)
logs/                          logs (5 MB por arquivo, últimos 5 mantidos, segredos censurados)
profiles/<uuid>/profile.db     personagens e histórico de UM perfil — isolamento físico entre perfis
profiles/<uuid>/backups/       backups automáticos desse perfil
trash/                         perfis excluídos (pasta movida, não apagada)
```

## Esquema (versão 1)

**app.db**

| Tabela     | Colunas                                                      |
| ---------- | ------------------------------------------------------------ |
| `profiles` | id (UUID), name, avatar, created_at, updated_at, archived_at |
| `settings` | key, value_json                                              |

**profile.db**

| Tabela             | Colunas                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `characters`       | id (UUID), name, edition (`2014`/`2024`), summary_json, state_json, schema_version, revision, created_at, updated_at, archived_at |
| `character_events` | character_id, revision, type, payload_json, at — um registro por revisão                                                          |
| `preferences`      | key, value_json                                                                                                                   |

Todas as tabelas são `STRICT`; JSON validado com `json_valid`; datas em milissegundos (Unix).

## Garantias

| Garantia                      | Como                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nada se perde em atualizações | Migrações numeradas, cada uma numa transação; **backup verificado antes de migrar** um banco com dados; falha = banco volta ao estado anterior (testado) |
| Banco de versão mais nova     | O app **recusa abrir** e mostra o motivo (testado na tela) — nunca sobrescreve                                                                           |
| Integridade                   | `PRAGMA integrity_check` antes de migrar e em cada backup; WAL; chaves estrangeiras ativas                                                               |
| Sem sobrescrita silenciosa    | Concorrência otimista: salvar exige a revisão atual (`revision-conflict` se desatualizada)                                                               |
| Histórico                     | Cada gravação registra um evento na mesma transação                                                                                                      |
| Exclusão segura               | Personagem/perfil precisa ser arquivado antes; perfil excluído vai para `trash/`                                                                         |
| Isolamento                    | Um arquivo por perfil; IDs validados como UUID (impede caminhos maliciosos)                                                                              |
| Edição fixa                   | A edição de um personagem não pode ser trocada depois de criado                                                                                          |
| Consistência com as regras    | O Rust não conhece regras de D&D: o `CharacterService` (TypeScript) valida o estado no motor (modo estrito) **antes** de gravar                          |

## Como acrescentar uma migração

1. Criar `migrations/<app|profile>/000N_descricao.sql` (nunca editar uma migração já publicada).
2. Registrar em `APP_MIGRATIONS` / `PROFILE_MIGRATIONS` (`storage/db.rs`).
3. Teste: banco na versão anterior com dados → migra → dados preservados.
