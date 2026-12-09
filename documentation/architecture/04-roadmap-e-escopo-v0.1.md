# D&D Companion — Etapas 4 e 5: Roadmap técnico e escopo da v0.1

Versão 1 · 15/11/2026 · Status: **aguardando aprovação final (Etapa 6)**

---

# PARTE A — Roadmap técnico (Etapa 4)

## A.1 Ajustes em relação ao roadmap original (seção 29 do prompt mestre)

| Ajuste                                                                                                                                                                                          | Motivo                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Valores derivados simples (modificadores, bônus de proficiência, testes de resistência, perícias, valores passivos, PV de nível 1, iniciativa, deslocamento, CA sem armadura) **entram na 0.1** | Custam pouco e provam desde o começo que o motor e a persistência funcionam juntos. Sem eles, a 0.1 seria só um formulário.               |
| **Exportação e importação em JSON e backup manual entram na 0.1** (o PDF continua na 1.0)                                                                                                       | Proteger os dados é prioridade. Ninguém deve criar personagens sem ter como salvá-los fora do app.                                        |
| A **0.1 cria personagens só no nível 1**. Níveis iniciais maiores ficam para a 0.2                                                                                                              | Para criar no nível 5, é preciso o ProgressionEngine completo (escolhas de cada nível). Fazer pela metade geraria personagens incorretos. |
| A **IA fica depois da 1.0**                                                                                                                                                                     | ADR-001, decisão D-05.                                                                                                                    |

## A.2 Versões e dependências

```
0.1 Fundação ──► 0.2 Ficha funcional ──► 0.3 Sistemas de jogo ──► 0.4 Conteúdo ──► 1.0 Completo
                        │                        ▲                        ▲
                        └── ProgressionEngine ───┘── Inventory/Spells ────┘
```

| Versão                   | Entrega principal                                                                                                                                                                                                 | Depende de | Critério de conclusão                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **0.1 Fundação**         | Monorepo, motor-base, banco, perfis, biblioteca, criação no nível 1 (2014 e 2024), aba Principal, JSON, backup manual, instalador                                                                                 | —          | Ver parte B, item B.6                                                                                                             |
| **0.2 Ficha funcional**  | ProgressionEngine (subir de nível, XP/milestone, criação em qualquer nível), todas as abas com dados reais, explicação de todos os cálculos, validação estrita completa                                           | 0.1        | Cenários **Druida 5** e **Guerreiro 5** passam nas duas edições                                                                   |
| **0.3 Sistemas de jogo** | Rolador de dados com interface e histórico, combate (turnos, ações, dano, críticos), condições, concentração, testes contra a morte, descansos com prévia, recursos de classe, modo de jogo                       | 0.2        | Cenários **envenenado**, **descanso longo**, **concentração** e **testes contra a morte** passam                                  |
| **0.4 Conteúdo**         | Inventário e equipamentos (CA com armadura, carga, sintonia), magias completas, catálogo de características, talentos, multiclasse, Homebrew                                                                      | 0.3        | Cenário **Druida 5 / Guerreiro 3** e cenários de diferenças entre edições passam                                                  |
| **1.0 Completo**         | Importação de PDF (extraído → revisado → validado), exportação da ficha em PDF, backups automáticos e agendados, criptografia, temas e layouts personalizáveis, acessibilidade completa, atualizador, diagnóstico | 0.4        | Todos os cenários obrigatórios passam, **restauração de backup** e **importação/exportação** testadas, nenhum erro crítico aberto |

## A.3 Ciclo de cada funcionalidade

1. Requisitos e plano curto.
2. Testes de regra escritos primeiro, com valores conferidos por você.
3. Motor.
4. Persistência.
5. Interface.
6. Testes de integração.
7. Documentação.
8. Demonstração para você.
9. Sua validação.

---

# PARTE B — Escopo exato da v0.1 (Etapa 5)

## B.1 Marcos internos da 0.1

| Marco                        | Conteúdo                                                                                                                                                                                                                                                                                                                           | Pronto quando                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **M0 Esqueleto**             | Monorepo pnpm, TypeScript estrito, lint, Vitest, app Tauri abrindo uma janela, docs base (README, CHANGELOG, ROADMAP, BACKLOG)                                                                                                                                                                                                     | O app compila, os testes rodam e o lint passa                                                |
| **M1 Conteúdo**              | Schemas do conteúdo (Zod) e dados do SRD 5.1 e do SRD 5.2 para raças, classes (só o nível 1), antecedentes, perícias e atributos, com nomes em pt-BR e atribuição CC-BY                                                                                                                                                            | Todo o conteúdo passa na validação dos schemas, e nenhum item está sem edição definida       |
| **M2 Motor-base**            | Pipeline de modificadores com contribuições; atributos (array padrão, compra de pontos, manual, 4d6 descartando o menor); bônus de proficiência; testes de resistência; 18 perícias; passivas; PV no nível 1; iniciativa; deslocamento; CA sem armadura; validação de criação no modo estrito; DiceEngine básico com RNG injetável | Testes unitários passam e os cenários de nível 1 batem com os valores que você conferiu      |
| **M3 Dados**                 | Rust: `app.db`, um `profile.db` por perfil, migrações versionadas com backup antes de migrar, transações, WAL, logs com censura de segredos                                                                                                                                                                                        | Testes de integração passam, incluindo migração simulada e falha simulada sem perda de dados |
| **M4 Perfis e biblioteca**   | Criar, renomear e excluir perfis (nome e avatar); biblioteca de personagens em cards, lista e grade; pesquisa, filtros (edição, classe, nível), duplicação, arquivamento, exclusão com confirmação                                                                                                                                 | Fluxos testados; dados de perfis diferentes não se misturam                                  |
| **M5 Criação**               | Assistente passo a passo: edição → raça → classe → atributos → antecedente → perícias e proficiências → nome, retrato, personalidade e história → revisão → salvar                                                                                                                                                                 | Personagens criados nas duas edições ficam salvos e reabrem idênticos                        |
| **M6 Ficha (aba Principal)** | Painel com retrato, identidade, PV (atual, máximo, temporário, editáveis), CA, iniciativa, deslocamento, bônus de proficiência, atributos, resistências, perícias, passivas; **cada valor mostra como foi calculado**; edição dos campos livres                                                                                    | Os valores na tela são iguais aos dos testes do motor                                        |
| **M7 Proteção dos dados**    | Exportar e importar personagem em JSON (com versão e validação); backup manual do perfil para uma pasta à sua escolha (pendrive ou HD externo) com verificação de integridade; restauração                                                                                                                                         | Testes de exportar, importar e restaurar com ida e volta perfeitas                           |
| **M8 Instalador**            | GitHub Actions gera o instalador do Windows (NSIS); guia de instalação                                                                                                                                                                                                                                                             | Instalado e testado por você no Windows 10. **Precisa da conta no GitHub.**                  |

## B.2 Diferenças de edição já tratadas na 0.1

| Item                            | 2014                     | 2024                                                                                                                      |
| ------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Aumento de atributos na criação | Vem da raça              | Vem do antecedente (+2/+1 ou +1/+1/+1)                                                                                    |
| Antecedente                     | Perícias e proficiências | Perícias, proficiências e talento de origem                                                                               |
| Talento de origem               | —                        | **Escolhido e salvo na 0.1. O efeito mecânico entra na 0.4**, e até lá a ficha mostra o aviso "efeito ainda não aplicado" |
| Rótulo na interface             | "Raça"                   | "Raça" (ADR-001, decisão D-03)                                                                                            |

## B.3 Fora da 0.1 (explícito)

- Níveis acima de 1 e subir de nível.
- Equipamentos e inventário (o equipamento inicial fica anotado como texto livre).
- Magias: a classe mostra que conjura magias, mas a escolha de magias vem na 0.4.
- Combate, condições, descansos e rolador com interface.
- Multiclasse e Homebrew.
- PDFs, temas extras, criptografia e atualizador.
- As outras abas da ficha aparecem como "disponível na versão X", em vez de ficarem vazias sem explicação.

## B.4 Interface e acessibilidade na 0.1

- Um tema base, "fantasia arcana", nos modos claro e escuro. Os demais temas vêm na 1.0.
- Navegação completa por teclado, foco visível, rótulos ARIA, contraste AA e indicadores que não dependem só de cor desde o primeiro componente.
- Todos os textos ficam em `i18n/pt-BR`.

## B.5 Cenários de teste da 0.1

Os valores esperados serão calculados por mim a partir do SRD e **conferidos por você** antes de virarem teste:

1. Guerreiro humano nível 1 (2014), compra de pontos.
2. Druida nível 1 (2024), array padrão, aumento vindo do antecedente.
3. Mesmo conjunto de escolhas em 2014 e em 2024, para provar que as edições dão resultados diferentes onde devem.
4. Exportar → importar → comparar (os dois têm que sair idênticos).
5. Backup → apagar → restaurar.
6. Migração de banco com falha simulada, sem perda de dados.

## B.6 Critério de conclusão da 0.1

- [ ] Todos os marcos de M0 a M8 concluídos.
- [ ] Todos os testes passando, sem erro crítico aberto.
- [ ] Cenários de B.5 aprovados por você.
- [ ] Instalado e usado por você no Windows 10.
- [ ] Documentação atualizada: README, guias de instalação, execução e compilação, banco, motor, ADRs, CHANGELOG.
- [ ] Desempenho medido e registrado (RAM em repouso, tempo para abrir o app, tempo para abrir a ficha).

## B.7 Pendências para o início

| Pendência                                                                                                                                       | Quando bloqueia |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Conta no GitHub                                                                                                                                 | Só no M8        |
| Texto do SRD 5.1 e do 5.2: vou tentar baixar dos sites oficiais. Se não conseguir, peço que você envie os PDFs (são gratuitos)                  | M1              |
| Nomes em pt-BR de classes, raças e perícias: proponho seguir os termos dos seus PDFs, que você conhece. São só nomes, nenhum texto será copiado | M1              |
