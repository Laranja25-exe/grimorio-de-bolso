# D&D Companion — Etapa 3: Arquitetura

Versão 1 · 15/11/2026 · Status: **aguardando revisão do usuário**
Stack: Tauri 2 + React + TypeScript + Rust (camada fina) + SQLite (ADR-002)

---

## 1. Princípio central: guardar as escolhas, calcular os valores

A ficha **não guarda números calculados**, como CA 17 ou Atletismo +5. Ela guarda **as escolhas e o estado do personagem**: raça, classes e níveis, valores-base dos atributos, itens equipados, PV atuais, condições ativas, ajustes manuais. Todos os números são **calculados pelo motor**, e cada um vem acompanhado da lista de contribuições que o formaram.

Isso tem quatro consequências:

- não existe valor desatualizado nem inconsistente;
- explicar de onde veio cada número é natural ("CA 17 = 10 + Armadura de Couro 1 + Des +3 + Escudo +2 + Anel +1");
- uma correção de regra ou uma errata vale para todos os personagens automaticamente;
- o que é mais difícil de reconstruir fica protegido: as escolhas do jogador.

## 2. Arquitetura lógica

```
┌──────────────────────────── INTERFACE (React, dentro do WebView2) ─┐
│ Telas · Ficha · Modo de Jogo · Biblioteca · Temas · Acessibilidade │
│ Só exibe dados e envia COMANDOS. Não calcula regra nenhuma.        │
└───────────────┬────────────────────────────────────────────────────┘
                │  comandos ("equipar item X", "subir nível")
┌───────────────▼──────────── APLICAÇÃO (TypeScript) ────────────────┐
│ Casos de uso: valida o comando com o motor → grava em transação    │
│ → registra o evento no histórico → atualiza a tela                 │
└───────┬──────────────────────────────────────────┬─────────────────┘
        │ funções puras                            │ repositórios (interfaces)
┌───────▼──────── MOTOR DE REGRAS ──────┐  ┌───────▼──────── DADOS ───────┐
│ TypeScript puro, sem I/O              │  │ Implementação via comandos   │
│ Character · Progression · Inventory   │  │ Tauri → Rust → SQLite        │
│ Spell · Combat · Dice · Conditions    │  │ (nos testes: implementação   │
│ Rulesets: 2014 | 2024 (separados)     │  │  em memória)                 │
└───────────────────────────────────────┘  └───────┬──────────────────────┘
                                                   │
┌──────────────────────────── SERVIÇOS (Rust) ─────▼─────────────────┐
│ SQLite e migrações · Arquivos e PDFs (cópia + hash) · Backups      │
│ Criptografia (SQLCipher + DPAPI) · Logs com censura de segredos    │
│ Atualizador · Futuramente: OCR e IA                                │
└────────────────────────────────────────────────────────────────────┘
```

**Regra de dependência:** o motor não importa nada das outras camadas. A interface não acessa o banco diretamente. O Rust não contém regras de D&D.

## 3. Estrutura de diretórios (monorepo com pnpm workspaces)

```
dnd-companion/
├─ apps/
│  └─ desktop/
│     ├─ src/                     # interface React
│     │  ├─ app/                  # roteamento, providers, shell da janela
│     │  ├─ features/
│     │  │  ├─ profiles/
│     │  │  ├─ library/           # biblioteca (cards/lista/grade)
│     │  │  ├─ character-creation/
│     │  │  ├─ sheet/             # abas da ficha + modo de jogo
│     │  │  ├─ combat/  spells/  inventory/  dice/  progression/  rest/
│     │  │  └─ content-library/   # PDFs, revisão, homebrew
│     │  ├─ components/           # componentes acessíveis reutilizáveis
│     │  ├─ application/          # casos de uso e comandos
│     │  ├─ data/                 # repositórios (cliente dos comandos Tauri)
│     │  ├─ themes/               # temas em CSS variables
│     │  └─ i18n/pt-BR/           # todos os textos da interface
│     └─ src-tauri/               # Rust fino
│        ├─ src/
│        │  ├─ db/                # conexão, migrações, backup
│        │  ├─ commands/          # comandos expostos à interface (ACL)
│        │  ├─ files/             # biblioteca de PDFs e retratos
│        │  ├─ crypto/            # chaves, DPAPI
│        │  └─ logging/
│        ├─ migrations/           # SQL versionado (0001_init.sql …)
│        └─ capabilities/         # permissões do Tauri
├─ packages/
│  ├─ rules-engine/               # MOTOR — TS puro
│  │  ├─ src/
│  │  │  ├─ core/                 # modificadores, contribuições, pipeline
│  │  │  ├─ character/  progression/  inventory/  spells/
│  │  │  ├─ combat/  conditions/  rest/  death/
│  │  │  ├─ dice/                 # parser de expressões + RNG injetável
│  │  │  └─ rulesets/
│  │  │     ├─ 2014/              # regras específicas da edição 2014
│  │  │     └─ 2024/              # regras específicas da edição 2024
│  │  └─ tests/                   # unitários + cenários de regra
│  ├─ content-schema/             # formato do conteúdo (schemas Zod + tipos)
│  └─ content-srd/                # dados do SRD 5.1 e 5.2 (CC-BY-4.0) + atribuição
│     ├─ 2014/  └─ 2024/
├─ tests/
│  ├─ scenarios/                  # cenários obrigatórios (Druida 5, Guerreiro 5…)
│  └─ e2e/                        # testes de interface (rodam no Windows/CI)
└─ documentation/
   ├─ adr/  architecture/  rules-engine/  database/
   └─ README, CHANGELOG, ROADMAP, BACKLOG, guias
```

O diretório `rules/homebrew/` previsto no prompt mestre não existe como pasta de código: o Homebrew é **conteúdo do usuário**, guardado no banco com a origem marcada como `homebrew`.

## 4. Motor de regras

### 4.1 Modelo de modificadores

Toda característica, item, condição ou ajuste vira uma lista de **efeitos declarativos**, por exemplo:

```ts
{ target: "ac", op: "add", value: 2, source: { kind: "item", id: "shield" },
  when: { equipped: true } }

{ target: "skill.stealth", op: "disadvantage", source: { kind: "item", id: "plate" } }

{ target: "ac.formula", op: "candidate",
  value: "10 + DEX + CON", source: { kind: "feature", id: "barbarian.unarmored-defense" },
  when: { armor: "none" } }
```

As operações previstas são: `add`, `set`, `max`, `min`, `advantage`, `disadvantage`, `proficiency`, `expertise`, `grant` (dá uma magia, um idioma ou uma ação), `resistance`, `immunity`, `candidate` (fórmulas alternativas, como as várias fórmulas de CA), `override` (ajuste manual).

Os casos que não cabem nesses efeitos (Forma Selvagem, Ataque Furtivo, tabelas de espaços de magia de multiclasse) viram **módulos de regra em código**, registrados por ID e versionados por edição.

### 4.2 Pipeline de cálculo

```
CharacterState (escolhas)
  → 1. resolver o conteúdo (busca raça/classe/itens no catálogo da EDIÇÃO do personagem)
  → 2. coletar efeitos (raça → antecedente → classes/níveis → talentos → itens equipados
                        → condições → efeitos temporários → ajustes manuais)
  → 3. calcular em ordem de dependência
        (atributos → modificadores → BP → perícias e resistências → CA → PV → ataques → CD de magia …)
  → DerivedSheet { valores + contribuições + avisos de validação }
```

O cálculo é uma função pura: o mesmo estado sempre produz o mesmo resultado. Isso o torna fácil de testar e de memorizar (guardar em cache para não recalcular à toa).

### 4.3 Rulesets por edição

Existe uma interface `Ruleset`, com duas implementações: `rulesets/2014` e `rulesets/2024`. Tudo o que muda entre edições passa por ela: pontos de origem dos atributos (raça em 2014, antecedente em 2024), talentos de origem, regras de exaustão, testes contra a morte, preparação de magias, multiclasse, Maestria em Armas (2024).

O personagem guarda `edition`. O carregador **rejeita** conteúdo de outra edição. Usar conteúdo de outra edição só é possível por uma ação explícita, e o item passa a ser tratado como `homebrew`.

### 4.4 Comandos e histórico

Toda alteração é um **comando** (`EquipItem`, `LevelUp`, `ApplyDamage`, `TakeLongRest`…). O fluxo é sempre o mesmo:

1. O motor valida o comando. No modo estrito, uma violação bloqueia o comando (ADR-001, D-04).
2. O motor gera uma **prévia** do resultado, que serve para subir de nível e para descansos.
3. O jogador confirma.
4. O comando é gravado numa transação, junto com um registro em `character_events`.

Esse histórico permite desfazer alterações, registrar a evolução do personagem e, no futuro, sincronizar entre dispositivos.

### 4.5 Dados (DiceEngine)

- O parser de expressões entende `2d6+3`, `1d20+5 vant`, `4d6kh3` (rola 4d6 e mantém os 3 maiores) e `d100`.
- A interface `Rng` tem duas implementações: `CryptoRng` (usa `crypto.getRandomValues`, sem viés de módulo) e `SeededRng` (xoshiro128**, para testes).
- O resultado é calculado **antes** da animação. A animação só mostra um resultado que já existe.

## 5. Banco de dados

### 5.1 Arquivos

```
%APPDATA%/DnDCompanion/
├─ app.db                         # lista de perfis, configurações globais
├─ content/
│  ├─ content.db                  # catálogo: SRD, importado, homebrew compartilhado + índice FTS5
│  └─ pdfs/<sha256>.pdf           # cópias dos PDFs importados
├─ profiles/<profile-uuid>/
│  ├─ profile.db                  # personagens, eventos, rolagens, preferências (pode ser criptografado)
│  ├─ portraits/
│  └─ backups/
└─ logs/
```

**Cada perfil tem o próprio arquivo de banco.** O isolamento entre perfis fica físico, cada perfil pode ter criptografia própria, e o backup e a restauração podem ser feitos por perfil.

### 5.2 Tabelas principais (esboço)

**Banco do perfil (`profile.db`)**

| Tabela             | Propósito                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `characters`       | `id` (UUID), `name`, `edition`, `state_json` (as escolhas, validadas por schema), `schema_version`, `revision`, `created_at`, `updated_at`, `archived_at` |
| `character_events` | Histórico de comandos: `character_id`, `revision`, `type`, `payload_json`, `at`                                                                           |
| `dice_rolls`       | Histórico de rolagens: expressão, resultados, contexto, visibilidade                                                                                      |
| `preferences`      | Tema, layout e atalhos do perfil                                                                                                                          |

**Banco de conteúdo (`content.db`)**

| Tabela          | Propósito                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `sources`       | Livros e documentos: título, edição, tipo (SRD / PDF importado / homebrew), hash, data de importação |
| `content_items` | `id`, `type` (race/class/spell/item…), `edition`, `source_id`, `status`, `data_json`, `ref_page`     |
| `content_fts`   | Índice FTS5 para pesquisa local                                                                      |

O campo `status` de `content_items` assume um destes valores: `official_srd`, `extracted`, `reviewed`, `validated`, `homebrew`. O motor **só consome** itens com status `official_srd`, `validated` ou `homebrew`.

**Por que o estado do personagem fica em JSON:** ele é um documento aninhado e cheio de variações entre classes e edições. Guardar em JSON validado por schema evita dezenas de tabelas frágeis. As colunas usadas em buscas e filtros (nome, edição, classe principal, nível) ficam em colunas próprias, indexadas.

### 5.3 Integridade

- `PRAGMA journal_mode=WAL`, `foreign_keys=ON` e toda escrita dentro de uma transação.
- Migrações SQL numeradas, com **backup automático antes de cada migração**. Se a migração falhar, o banco volta ao estado anterior.
- Migrações do JSON do personagem são versionadas com `schema_version` e testadas com fixtures.
- `PRAGMA integrity_check` roda no diagnóstico e antes de cada backup.
- Exclusão faz primeiro um arquivamento (soft delete). A exclusão definitiva só acontece com confirmação explícita.

## 6. Armazenamento de conteúdo e PDFs

1. O PDF é copiado para `pdfs/<sha256>.pdf`. O hash detecta duplicatas e o arquivo original não é alterado.
2. A extração (texto e tabelas com pdf.js, e OCR com Tesseract quando necessário) gera itens com status `extracted` e com referência de página.
3. A tela de revisão permite corrigir os itens, que passam a `reviewed`, e validá-los, que os leva a `validated`.
4. Conflitos entre fontes nunca são resolvidos em silêncio. O app mostra as fontes e o usuário escolhe.

O conteúdo do SRD vem embutido no pacote `content-srd` e é carregado em `content.db` com status `official_srd` e a atribuição CC-BY.

## 7. Segurança

| Tema                                          | Decisão                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Superfície do Tauri                           | `capabilities` com o mínimo necessário. A interface só chama comandos listados. Uma CSP restritiva impede carregar páginas remotas. Nenhum conteúdo remoto é carregado.                                                                                                                                              |
| Criptografia (opcional, desligada por padrão) | O banco do perfil é criptografado com **SQLCipher**. A chave aleatória (DEK) é protegida por: (a) **DPAPI** do Windows (destrava automaticamente para o seu usuário do Windows) e/ou (b) uma **senha** que passa pelo Argon2id. Ao ativar a criptografia, o app gera uma **chave de recuperação** para você guardar. |
| PIN                                           | O PIN só **bloqueia a interface** (bloqueio de tela/sessão). A documentação e a interface dizem claramente que um PIN sozinho não é criptografia.                                                                                                                                                                    |
| Perda de chaves                               | Sem a senha e sem a chave de recuperação, os dados ficam **irrecuperáveis**. O app avisa isso antes de ativar a criptografia.                                                                                                                                                                                        |
| Logs                                          | Censura automática de segredos (senhas, chaves) e do conteúdo privado. Nível padrão: detalhado. Modo de depuração opcional.                                                                                                                                                                                          |
| Atualizações                                  | Usam o atualizador oficial do Tauri, com pacotes assinados.                                                                                                                                                                                                                                                          |

## 8. Comunicação entre os componentes

- **Interface → aplicação:** chamadas a casos de uso (funções TypeScript).
- **Aplicação → motor:** chamadas a funções puras, na mesma thread. Se algum cálculo pesar, ele pode ir para um Web Worker.
- **Aplicação → dados:** interfaces de repositório. A implementação real chama comandos Tauri com `invoke`. Nos testes, a implementação é em memória.
- **Estado da interface:** Zustand para o estado de tela. O personagem calculado é memorizado por `revision`.
- **Bibliotecas de interface:** Radix UI (componentes acessíveis: teclado, ARIA, foco), dnd-kit (layouts reorganizáveis), i18next (pt-BR), temas com CSS variables.

## 9. Estratégia de testes

| Categoria                             | Ferramenta                                                                                             | Onde roda            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------- |
| Unitários                             | Vitest                                                                                                 | Aqui, a cada mudança |
| Regras (cenários)                     | Vitest + fixtures JSON com valores esperados **e a fonte de cada um** (livro e página/SRD)             | Aqui                 |
| Integração (banco, migrações, backup) | `cargo test` com SQLite temporário + Vitest com o repositório em memória                               | Aqui                 |
| Interface                             | Testing Library (componentes) aqui; Playwright via tauri-driver (fluxos completos) no Windows ou na CI | Aqui e na CI         |
| Regressão                             | Snapshots da `DerivedSheet` calculada para os personagens dos cenários obrigatórios                    | Aqui                 |

- Nos testes, os dados usam sempre `SeededRng`, para que os resultados sejam reproduzíveis.
- **Os valores esperados de cada cenário obrigatório são calculados à mão a partir do SRD ou do livro e conferidos por você antes de virar teste.** Nenhum valor é inventado para fazer um teste passar.
- **Critério para dar uma funcionalidade por pronta:** todos os testes passam, o cenário correspondente passa e a documentação está atualizada.

## 10. Preparação para sincronização futura

Desde a primeira versão, o projeto já usa: UUIDs em tudo, `revision` e `updated_at` em cada personagem, o histórico de eventos em `character_events` e nenhum dado guardado só na memória. Isso basta para sincronizar no futuro sem reescrever o app. Nenhum servidor será construído agora.

## 11. Decisões menores tomadas (reversíveis)

- Monorepo com **pnpm**.
- Validação de schemas com **Zod**.
- Testes com **Vitest**.
- Componentes acessíveis com **Radix UI**.
- Estado de tela com **Zustand**.
- **Criptografia desligada por padrão**: protege contra perda de dados por esquecimento de senha.
