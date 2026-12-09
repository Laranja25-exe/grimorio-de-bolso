# ADR-005 — Como o app se atualiza

- **Status:** aceito (M30, 17/11/2026)
- **Contexto:** o prompt mestre (§27) pede verificar versões novas, notificar, instalar manual ou automaticamente, validar a integridade dos pacotes, preservar os dados e se recuperar de falhas. O repositório do projeto no GitHub é **privado**: um app instalado só enxerga as versões de lá com uma credencial, e guardar senha ou token dentro do app não é seguro.

## Alternativas apresentadas ao usuário

| Opção                                                   | Prós                                                     | Contras                                         |
| ------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| Repositório público só com os instaladores              | atualização automática possível; código continua privado | um repositório a mais para publicar cada versão |
| Tornar o repositório do código público                  | um lugar só                                              | expõe o código                                  |
| **Sem atualização automática por enquanto (escolhida)** | nada sai do privado; nenhuma credencial no app           | o jogador baixa o instalador à mão              |

## Decisão

1. **Assinatura em todos os instaladores.** Chave minisign gerada com `tauri signer` (17/11/2026; trocada em 08/12/2026, sem senha, porque a primeira nunca chegou aos segredos). A **pública** está em `src-tauri/src/update.rs`; a **privada** e a senha ficam só nos segredos do GitHub (`TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`) e com o dono do projeto. Com os segredos presentes, o CI gera `…-setup.exe.sig` ao lado do instalador (artefato e Release). Sem eles, o build continua, com aviso.
2. **Atualização manual conferida** (tela Sistema): o jogador escolhe o instalador baixado; o app (Rust) confere a assinatura do `.exe` com o `.sig` ao lado e lê a versão do nome do arquivo. Recusa: sem `.sig`, assinatura que não confere (arquivo alterado ou de outra chave) e **versão mais antiga** (o banco de uma versão nova é recusado por uma antiga — `NewerSchema`). Aceita versão mais nova ou a mesma (reinstalar).
3. **Antes de instalar:** backup conferido de **todos** os perfis, inclusive arquivados e com backup automático desligado. Se algum falhar, não instala. Depois abre o instalador e fecha o app.
4. **Dados preservados:** a pasta de dados não é tocada pelo instalador; as migrações do banco fazem backup antes de migrar e voltam atrás se falharem (M3). Ao abrir, o app compara a versão com a última aberta (`settings` do `app.db`), registra "app atualizado: X → Y" e avisa o jogador.
5. **Atualização automática depois:** basta publicar os instaladores num lugar público (decisão futura do usuário) e ligar o `tauri-plugin-updater` com a mesma chave pública — os instaladores já saem assinados.

## Consequências

- Perder a chave privada impede conferir versões futuras com esta chave: seria preciso trocar a chave pública numa versão instalada à mão. O usuário guarda uma cópia.
- Sem certificado de assinatura de código do Windows (pago), o SmartScreen pode avisar ao abrir o instalador; a assinatura minisign é conferida pelo próprio app.
