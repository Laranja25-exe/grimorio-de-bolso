# ADR-003 — Conteúdo do SRD: fonte, formato e terminologia

Data: 15/11/2026 · Status: **Aceito**

## Contexto

O marco M1 precisa do conteúdo do SRD 5.1 e do SRD 5.2.1 com nomes em português. Os sites oficiais não são acessíveis no ambiente de desenvolvimento.

## Decisões

1. **O conteúdo é escrito à mão em TypeScript tipado** (`packages/content-srd`) e validado pelo schema Zod no carregamento. Não há etapa de geração automática: o arquivo-fonte é o próprio dado, fácil de revisar e de testar.
2. **A conferência usa duas fontes independentes.** A primeira são os Livros do Jogador do usuário. A segunda é a base comunitária 5e-bits/5e-database (MIT), que serve só para conferir e não é empacotada. Quando as duas divergem, vale o livro.
3. **Cada edição usa a terminologia do seu próprio livro em pt-BR.** Exemplos: Patrulheiro (2014) e Guardião (2024); Adestrar Animais (2014) e Lidar com Animais (2024). O rótulo da categoria continua "Raça" nas duas edições (ADR-001, D-03).
4. **Distâncias são guardadas em pés**, a unidade do SRD, **e exibidas em metros** (5 pés = 1,5 m), como nos livros em pt-BR. A conversão acontece só na exibição.
5. **Só o SRD vem embutido.** Sub-raças, antecedentes e subclasses que estão no livro mas fora do SRD entram apenas pela importação de PDF (ADR-001, D-01).
6. **Os efeitos mecânicos ainda não implementados ficam marcados** (`mechanics: "pending"`) e aparecem para o usuário como "efeito ainda não aplicado". Nunca ficam escondidos.

## Consequências

- `tools/verify-content.ts` precisa ser executado (e o relatório atualizado) sempre que o conteúdo mudar.
- Os nomes em português seguem os livros de referência. Se as traduções mudarem no futuro, basta trocar os nomes; os IDs e os dados não mudam.
