# Guia de compilação

O caminho recomendado para o usuário final é **baixar o instalador** gerado automaticamente (CI no GitHub, marco M8). Este guia é para quem quiser compilar localmente.

## Windows 10/11

1. Instale o **Node.js 22 LTS** (nodejs.org).
2. Ative o pnpm: `corepack enable`.
3. Instale o **Rust** (rustup.rs). Durante a instalação, aceite o **Visual Studio Build Tools** com a carga de trabalho "Desenvolvimento para desktop com C++".
4. O **WebView2** já vem no Windows 10 atualizado e no Windows 11.
5. Na pasta do projeto:
   ```
   pnpm install
   pnpm check
   pnpm dev                                   # abre o app em modo de desenvolvimento
   pnpm --filter @dnd/desktop tauri build     # gera o instalador em apps/desktop/src-tauri/target/release/bundle/nsis/
   ```

## Linux (ambiente de desenvolvimento do Claude)

Dependências do sistema: `libwebkit2gtk-4.1-dev libsoup-3.0-dev librsvg2-dev build-essential libssl-dev`.
O instalador NSIS do Windows **não** é gerado no Linux; para validar a compilação, use `pnpm --filter @dnd/desktop tauri build --no-bundle`.

## Teste ponta a ponta (app real)

```
pnpm --filter @dnd/desktop tauri build --no-bundle
cargo install tauri-driver --locked
# Linux: sudo apt install webkit2gtk-driver   ·   Windows: msedgedriver compatível com o WebView2
pnpm e2e
```

O teste usa uma pasta de dados temporária (nunca toca nos seus perfis) e salva capturas de tela em `E2E_SHOTS` (padrão: pasta temporária do sistema).
