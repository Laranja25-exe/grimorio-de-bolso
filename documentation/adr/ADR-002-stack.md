# ADR-002 — Stack tecnológica

Data: 15/11/2026 · Status: **Aceito** (aprovado pelo usuário)

## Decisão

- **Tauri 2** como casca desktop.
- **React + TypeScript + Vite** na interface.
- **Motor de regras em TypeScript puro**, num pacote isolado e sem dependência de Tauri nem de React.
- **Rust fino**, restrito a persistência (SQLite), arquivos, criptografia, diálogos e integração com o Windows.
- **SQLite** como banco de dados.

## Motivos

Ver `documentation/02-comparacao-tecnologica.md`. Nota ponderada: Tauri 82, .NET 75, Electron 73.

## Consequências

- Os testes do motor rodam em qualquer sistema operacional, sem precisar do Windows.
- Trocar para Electron no futuro significaria reescrever apenas a camada nativa.
- **Pendência:** o usuário ainda não tem conta no GitHub. Ela só será necessária para gerar o instalador do Windows na nuvem (CI). Até lá, o desenvolvimento e os testes ficam no ambiente do Claude.
