# Grimório de Bolso

Aplicativo desktop para Windows que gerencia fichas de personagem de **Dungeons & Dragons 5ª edição**, nas regras de **2014** e de **2024**, sempre separadas. Funciona sem internet e guarda tudo no computador do jogador.

> **Projeto de fã, não oficial.** Não tem aprovação nem patrocínio da Wizards of the Coast. Dungeons & Dragons e D&D são marcas da Wizards of the Coast LLC. O app usa somente o conteúdo aberto do SRD 5.1 e do SRD 5.2.1 (CC-BY-4.0).

**Versão atual: 1.0.** Veja o [CHANGELOG](CHANGELOG.md) e o [ROADMAP](ROADMAP.md).

## O que ele faz

- **Personagens:** vários perfis no mesmo computador; criação do nível 1 ao 20 com validação das escolhas; subir de nível com prévia; multiclasse, talentos e equipamento inicial.
- **Ficha:** as 12 classes com as características aplicadas nas duas edições; cada número mostra de onde veio (atributo, item, característica).
- **Jogo:** ataques, dano, cura, resistências, cobertura, condições, concentração, testes contra a morte, descansos com prévia.
- **Magias:** catálogo, preparação, espaços, rituais, conjuração em círculo maior e grimório do Mago.
- **Dados:** d4 a d100 com vantagem/desvantagem e expressões livres; animação 3D opcional que nunca decide o resultado.
- **PDFs próprios:** importação local de PDFs que o usuário pode usar (o SRD, material de terceiros, homebrew), com OCR; o que vem deles fica marcado como "não revisado" até o jogador conferir.
- **Dados seguros:** senha/PIN opcional por perfil com criptografia (SQLCipher + AES-256-GCM), backups automáticos e manuais, exportação em PDF e JSON.
- **Visual e acessibilidade:** quatro temas próprios, modo claro e escuro, tamanho de texto, alto contraste, redução de animações, atalhos configuráveis e leitor de tela.
- **Atualização:** o app só instala versões assinadas com a chave do projeto e faz backup de todos os perfis antes.

## Stack

| Camada          | Tecnologia                                                              |
| --------------- | ----------------------------------------------------------------------- |
| Casca desktop   | Tauri 2 (WebView2 no Windows)                                           |
| Interface       | React 19 + TypeScript + Vite                                            |
| Motor de regras | TypeScript puro, em `packages/rules-engine` (sem I/O, sem interface)    |
| Camada nativa   | Rust: banco, arquivos, criptografia, backups, conferência de assinatura |
| Banco           | SQLite (SQLCipher), com migrações versionadas                           |

O motor de regras é orientado a dados: as características de cada classe são declaradas como efeitos (`packages/content-srd`), e o motor só sabe aplicar efeitos. Decisões em [`documentation/adr/`](documentation/adr/); arquitetura em [`documentation/architecture/03-arquitetura.md`](documentation/architecture/03-arquitetura.md).

## Qualidade

- Mais de 900 testes automáticos: motor de regras, interface (Testing Library), camada nativa (Rust) e cenários de regra conferidos nos livros.
- A cada envio, o GitHub Actions roda tipos, lint, formatação e testes, gera o instalador assinado e mede abertura e memória do app no Windows.

## Estrutura

```
apps/desktop/            interface React (src/) + camada nativa Rust (src-tauri/)
packages/rules-engine/   motor de regras — TS puro
packages/content-schema/ formato do conteúdo (Zod)
packages/content-srd/    conteúdo do SRD 5.1 e 5.2.1 em pt-BR (CC-BY-4.0)
tools/                   verificação de conteúdo
tests/                   cenários de regra e testes ponta a ponta
documentation/           arquitetura, ADRs, banco, motor
```

## Comandos

Pré-requisitos para desenvolvimento: Node 22+, pnpm 10, Rust (stable). No Windows, também o Visual Studio Build Tools (C++). Veja [GUIA-DE-COMPILACAO](documentation/GUIA-DE-COMPILACAO.md).

| Comando                                    | O que faz                                                       |
| ------------------------------------------ | --------------------------------------------------------------- |
| `pnpm install`                             | Instala as dependências                                         |
| `pnpm dev`                                 | Abre o app em modo de desenvolvimento                           |
| `pnpm check`                               | Tipos + lint + formatação + testes (rodar antes de todo commit) |
| `pnpm test`                                | Testes do motor e da interface                                  |
| `cargo test` (em `apps/desktop/src-tauri`) | Testes da camada nativa                                         |
| `pnpm --filter @dnd/desktop tauri build`   | Gera o instalador                                               |

## Conteúdo e direitos autorais

O app inclui somente conteúdo do **SRD 5.1 e do SRD 5.2.1** (CC-BY-4.0, Wizards of the Coast); a atribuição completa está em `packages/content-srd/src/index.ts` (`SRD_ATTRIBUTION`). Outros conteúdos só entram pela importação local de PDFs do próprio usuário, que nunca é redistribuída; o app não acompanha nenhum livro e não indica onde obter um. PDFs de livros nunca são versionados neste repositório.

Os ícones dos visuais temáticos são do [game-icons.net](https://game-icons.net) (CC BY 3.0).

O nome interno do código (`dnd-companion`, `br.dndcompanion.app`) vem do nome provisório do projeto e foi mantido para não mudar a pasta de dados de quem já usa o app.
