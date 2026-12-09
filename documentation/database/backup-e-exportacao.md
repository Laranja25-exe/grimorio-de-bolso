# Backup, restauração, exportação e importação (marco M7)

## Backup manual de perfil

**Como fazer:** na tela de perfis, abra o menu ⋯ do perfil, escolha **Fazer backup** e indique a pasta de destino (pendrive, HD externo…).

O app cria a pasta `DnDCompanion-<perfil>-<AAAAMMDD-HHMMSS>` (horário UTC) com:

| Arquivo         | Conteúdo                                                                                           |
| --------------- | -------------------------------------------------------------------------------------------------- |
| `profile.db`    | cópia consistente do banco do perfil (API de backup do SQLite), conferida com `integrity_check`    |
| `portraits/`    | retratos do perfil                                                                                 |
| `manifest.json` | formato, versão do app, versão do banco, nº de personagens e **SHA-256 + tamanho de cada arquivo** |

**Garantias:**

- **O backup só existe completo.** Ele é escrito numa pasta temporária, relido e conferido, e só então recebe o nome final.
- **Restaurar nunca sobrescreve nada.** O backup volta sempre como um perfil **novo**, chamado "\<nome\> (restaurado)".
- **Tudo é conferido antes de restaurar:** o formato, a versão (backups de uma versão mais nova do app são recusados), o hash de cada arquivo e a integridade do banco. Se algo falhar, nenhum perfil é criado.
- **O manifesto não pode apontar para fora da pasta.** Só são aceitos `profile.db` e `portraits/<uuid>.<ext>`.
- **Backups de versões antigas são atualizados ao restaurar.** As migrações rodam normalmente, com o backup pré-migração de sempre.

## Exportação de personagem (JSON)

**Como fazer:** na biblioteca, abra o menu ⋯ do personagem e escolha **Exportar ficha (JSON)**. O nome sugerido é `Aldric (D&D 2014).json`.

```json
{
  "format": "dnd-companion/character",
  "formatVersion": 1,
  "exportedAt": "2026-11-15T16:00:00.000Z",
  "appVersion": "0.0.1",
  "edition": "2014",
  "checksum": "sha256:…",
  "character": { "…estado completo (somente escolhas)…": "" },
  "portrait": "data:image/png;base64,… | null"
}
```

O `checksum` é o SHA-256 do texto JSON de `{ character, portrait }`, gerado com as chaves em ordem estável.

## Importação

**Como fazer:** na biblioteca, clique em **Importar personagem**. A ficha passa por estas verificações, na ordem:

1. É um JSON válido e no formato `dnd-companion/character`, numa versão suportada.
2. O código de verificação confere. Qualquer alteração no arquivo é detectada.
3. O estado passa no schema.
4. **As regras da edição passam no motor, no modo estrito.** Uma ficha íntegra, mas com escolhas ilegais, é recusada.
5. Se o perfil já tiver um personagem com o mesmo ID, a ficha entra como **cópia** "(importado)". Nunca por cima.

Se qualquer verificação falhar, nada é gravado, e o motivo aparece na tela.

## Limites

| Item                  | Limite                                                                       |
| --------------------- | ---------------------------------------------------------------------------- |
| Arquivo de importação | 25 MB                                                                        |
| Retrato               | 10 MB, somente PNG, JPEG ou WebP (o tipo é conferido pelos bytes do arquivo) |

Criptografia dos backups chega com a proteção dos dados (v1.0).

## Backup automático (marco M27)

**Onde:** botão **Backups** no topo, com o perfil aberto.

| Opção              | Padrão   | Valores                                            |
| ------------------ | -------- | -------------------------------------------------- |
| Backup automático  | ligado   | liga/desliga por perfil                            |
| Frequência         | todo dia | 6 h, todo dia, 3 dias, semana (1 a 720 h no banco) |
| Guardar os últimos | 10       | 5, 10, 20, 30 (1 a 100 no banco)                   |
| Cópia extra        | nenhuma  | pasta escolhida (pendrive, HD externo)             |

**Como funciona:**

- O app confere **2 minutos depois de abrir e depois a cada 15 minutos** (thread em segundo plano no Rust). Cada perfil só ganha backup no intervalo dele **e se algo mudou** — a "impressão digital" é o SHA-256 de todas as tabelas do perfil (em ordem estável) e dos retratos, então reorganizar o arquivo do banco não conta como mudança.
- Cada backup é o mesmo backup verificado do M7, em `auto-backups/<perfil>/DnDCompanion-<perfil>-<data>-auto` na pasta de dados do app.
- **Limpeza:** só apaga pastas terminadas em `-auto` **deste perfil**, além do limite. Backups manuais nunca são apagados.
- **Cópia extra:** um segundo backup verificado na pasta escolhida. Se ela não estiver disponível (pendrive fora), o backup local vale, o aviso aparece na tela e a cópia fica **pendente** até a pasta voltar — mesmo que o perfil não mude.
- **Fazer backup agora:** local + cópia extra, sem esperar o intervalo nem precisar de mudança.
- **Histórico:** backups deste perfil (neste computador e na cópia extra), do mais novo ao mais antigo, com **Conferir** (todos os hashes e a integridade do banco) e **Restaurar** (como perfil novo, depois de conferir).
- Os **livros da biblioteca não entram** (decisão do usuário, 17/11/2026).

Banco: tabela `auto_backup` no `app.db` (migração v2); sem linha = padrão. Remover o perfil remove a configuração.

Testes: Rust (padrão, intervalo, sem mudança, forçado, desligado, limpeza só dos automáticos, pendrive fora e de volta, configuração inválida, backup estragado, todos os perfis), interface (configurar, backup agora, histórico, conferir, restaurar, pendrive fora, estragado) e ponta a ponta (backup agora e conferir no app compilado).
