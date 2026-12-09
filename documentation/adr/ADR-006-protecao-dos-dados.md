# ADR-006 — Proteção dos dados do perfil

- **Status:** aceito (M32, 18/11/2026)
- **Contexto:** o prompt mestre (§19) pede criptografia real, PIN ou senha opcionais, integração com os mecanismos seguros do Windows, bloqueio automático configurável, gerenciamento seguro de chaves e recuperação configurada antes, e proíbe tratar PIN como criptografia ou prometer recuperação impossível.

## Escolhas do usuário (18/11/2026)

| Pergunta                | Escolha                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| Como trancar            | **Senha ou PIN, por perfil**, opcional                            |
| Se esquecer             | **Código de recuperação** mostrado uma vez                        |
| Criptografar os livros? | **Não, só os perfis** (os livros são compartilhados entre perfis) |
| Trancar sozinho         | **15 minutos** parado (configurável)                              |

## Decisão

1. **Chave de dados (DEK)** aleatória de 256 bits por perfil (`getrandom`, fonte do sistema).
2. **Banco do perfil** criptografado pelo **SQLCipher** (AES-256, via `rusqlite` com `bundled-sqlcipher-vendored-openssl`), aberto com `PRAGMA key` em formato hexadecimal (sem derivação extra, porque a chave já é aleatória). O `app.db` e o `library.db` continuam sem criptografia: guardam nomes de perfis, configurações e os livros.
3. **Retratos** criptografados com **AES-256-GCM** (marca `DNDCENC1`, nonce de 12 bytes, texto cifrado e etiqueta). Arquivo alterado ou chave errada = erro de integridade, nunca uma imagem errada.
4. **`key.json`** na pasta do perfil guarda a DEK em duas cópias trancadas, nunca aberta:
   - pela **senha/PIN**: Argon2id (64 MiB, 3 passagens) → AES-256-GCM e, **no Windows, também a DPAPI** da conta do usuário. Assim, um PIN de 6 números copiado para outra máquina não pode ser adivinhado por força bruta fora daquela conta do Windows;
   - pelo **código de recuperação**: 24 caracteres Crockford base32 (120 bits) → Argon2id → AES-256-GCM, **sem** DPAPI, para funcionar em qualquer computador (por exemplo, para abrir um backup restaurado em outra máquina).
5. **Chaves só na memória** enquanto o perfil está destrancado (`KeyRing`, `Zeroizing`: zeradas ao trancar e ao fechar). Nada secreto vai para registros (logs), preferências ou mensagens de erro.
6. **PIN não é criptografia**: é só o segredo que destranca a DEK. Depois de 5 erros seguidos o app espera 30 s, 1 min, 2 min… até 15 min entre tentativas (`lock-state.json`).
7. **Ligar/desligar** converte, numa cópia conferida que só então substitui o original: `profile.db`, os retratos, os backups pré-migração e os **backups automáticos deste computador** (manifesto refeito e conferido). Cópias antigas no pendrive e backups manuais ficam como estão; a tela avisa.
8. **Backups** de perfil protegido: formato 2, `encrypted: true`, com o `key.json` junto. Sem a chave, a conferência usa os hashes; com a chave, também a integridade do SQLite. Restaurar cria um perfil **trancado**, que migra quando for destrancado. Backups sem criptografia continuam no formato 1 (versões antigas do app ainda os leem).
9. **Bloqueio automático** é da interface (sem tecla, clique, toque ou rolagem por N minutos → tranca). O tempo é uma preferência do próprio perfil (`protection.auto-lock-minutes`, padrão 15; 0 = nunca).

## Limites assumidos (ditos ao usuário)

- Esquecer a senha/PIN **e** perder o código = dados perdidos. Não existe porta dos fundos.
- Enquanto o perfil está destrancado, outro programa rodando na mesma conta do Windows poderia, em tese, ler a memória do app. A proteção cobre o computador desligado, os arquivos copiados e o perfil trancado.
- O nome do perfil e as configurações de backup ficam visíveis (estão no `app.db`).

## Consequências

- O binário fica maior (SQLCipher + OpenSSL embutidos) e a compilação do Rust leva mais tempo no CI.
- Todo acesso aos dados de um perfil passa por `Storage::profile_conn`, que agora devolve `locked` quando falta a chave: um único ponto de controle.
