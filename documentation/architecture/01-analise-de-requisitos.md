# D&D Companion — Etapa 1: Análise de Requisitos

Versão 1 · 15/11/2026 · Status: **aguardando revisão do usuário**

---

## 1. Requisitos funcionais (RF)

Agrupados por módulo. A coluna "Versão" indica em qual versão do roadmap (seção 29 do prompt mestre) cada item entra.

| ID    | Módulo          | Requisito                                                                                                                                                                     | Versão                      |
| ----- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| RF-01 | Perfis          | Vários perfis locais isolados (nome, avatar, personagens, preferências, histórico, arquivos, backups)                                                                         | 0.1                         |
| RF-02 | Biblioteca      | Biblioteca de personagens com cards, lista e grade; pesquisa, filtros, duplicação, arquivamento, exclusão com confirmação; sem limite de personagens                          | 0.1                         |
| RF-03 | Criação         | Criação manual: edição, nível inicial, espécie/raça, classe, subclasse, atributos, antecedente, perícias, proficiências, magias, equipamento, personalidade/história, retrato | 0.1 a 0.2                   |
| RF-04 | Criação         | Criação assistida por IA a partir de linguagem natural, sem aplicação automática                                                                                              | depois da 1.0 (ver P-06)    |
| RF-05 | Validação       | Validar pré-requisitos, edição, progressão, limites de classe, proficiências e desbloqueios                                                                                   | 0.2                         |
| RF-06 | Ficha           | Ficha em abas (Principal, Combate, Magias, Inventário, Características, Personalidade/História), atualizada em tempo real                                                     | 0.2                         |
| RF-07 | Ficha           | Modo de jogo: visualização compacta da mesma ficha                                                                                                                            | 0.3                         |
| RF-08 | Ficha           | Explicar a origem de cada valor calculado (CA, ataques, perícias etc.)                                                                                                        | 0.2                         |
| RF-09 | Atributos       | 6 atributos com valor-base, bônus permanentes/temporários, penalidades e origem                                                                                               | 0.2                         |
| RF-10 | Perícias        | 18 perícias, proficiência, especialização, testes de resistência, valores passivos                                                                                            | 0.2                         |
| RF-11 | Proficiências   | Armas, armaduras, ferramentas, idiomas, sentidos                                                                                                                              | 0.2                         |
| RF-12 | Características | Catálogo por fonte (classe, subclasse, espécie, antecedente, talento), filtrado por nível e edição                                                                            | 0.4                         |
| RF-13 | Recursos        | Recursos de classe, cargas, limites por descanso                                                                                                                              | 0.3                         |
| RF-14 | Combate         | Iniciativa, turnos, economia de ações, ataques, dano, críticos, concentração, resistências/imunidades, cobertura — **sem mapa/grid**                                          | 0.3                         |
| RF-15 | Condições       | Condições com modificadores automáticos, duração e interações explicadas                                                                                                      | 0.3                         |
| RF-16 | Progressão      | XP, milestone e ajuste manual; fluxo de subida de nível com prévia, confirmação e registro                                                                                    | 0.2                         |
| RF-17 | Descansos       | Descanso curto e longo com prévia da recuperação                                                                                                                              | 0.3                         |
| RF-18 | Magias          | Catálogo pesquisável, conhecidas/preparadas por classe e edição, espaços, componentes, concentração, upcasting                                                                | 0.4                         |
| RF-19 | Inventário      | Itens, equipar/desequipar, peso, carga, sintonia, cargas, moedas, histórico de aquisição/descarte                                                                             | 0.4                         |
| RF-20 | Multiclasse     | Níveis por classe, espaços combinados, pré-requisitos, proficiências parciais, sem duplicar benefícios                                                                        | 0.4                         |
| RF-21 | Dados           | d4 a d100, expressões, vantagem/desvantagem, rolagens contextuais, animação opcional que não decide o resultado, histórico com privacidade                                    | 0.3                         |
| RF-22 | Morte           | Testes contra a morte, estabilização, dano enquanto inconsciente, morte instantânea, com diferenças entre 2014 e 2024                                                         | 0.3                         |
| RF-23 | Homebrew        | Características e itens personalizados, ajustes manuais, sobrescritas, com aviso de conflito e identificação da origem                                                        | 0.4                         |
| RF-24 | PDFs            | Importação por cópia com hash; extração de texto/tabelas; OCR; identificação de edição; fluxo extraído → revisado → validado; pesquisa local com referência de página         | 1.0                         |
| RF-25 | IA              | IA externa, local ou nenhuma; 4 níveis de autonomia; privacidade com prévia e consentimento                                                                                   | depois da 1.0 (ver P-06)    |
| RF-26 | Exportação      | PDF com identidade própria, JSON (exportar/importar), impressão                                                                                                               | 1.0 (JSON desde a 0.1)      |
| RF-27 | Backups         | Automáticos, em mídia externa, manuais; verificação de integridade, histórico, restauração                                                                                    | 1.0 (versão básica na 0.1)  |
| RF-28 | Segurança       | Criptografia real opcional, PIN/senha, bloqueio automático, chaves no Windows (DPAPI/Credential Manager)                                                                      | 1.0                         |
| RF-29 | Personalização  | Temas, claro/escuro, cores de destaque, layouts reorganizáveis, favoritos, atalhos                                                                                            | 1.0 (tema base na 0.1)      |
| RF-30 | Acessibilidade  | Fontes, contraste, teclado, leitor de tela, indicadores que não dependem só de cor, redução de animação                                                                       | desde a 0.1 (base)          |
| RF-31 | Diagnóstico     | Logs sem dados sensíveis, diagnóstico de banco e módulos, relatório exportável                                                                                                | 0.1 (logs) e 1.0 (completo) |
| RF-32 | Atualizações    | Verificar, notificar, instalar manual ou automaticamente, validar o pacote, recuperar de falhas                                                                               | 1.0                         |

## 2. Requisitos não funcionais (RNF)

| ID     | Categoria            | Requisito                                                                                                                                        |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| RNF-01 | Offline              | Tudo o que é essencial funciona sem internet. IA externa e atualizações são opcionais.                                                           |
| RNF-02 | Integridade          | Transações em toda escrita, migrações versionadas, nenhuma perda silenciosa, backup antes de cada migração                                       |
| RNF-03 | Separação de edições | Todo conteúdo e toda regra levam a etiqueta `edition: 2014 \| 2024 \| homebrew`. Personagem 2014 nunca usa conteúdo 2024 sem uma ação explícita. |
| RNF-04 | Arquitetura          | Motor de regras puro e independente da interface (testável sem a interface rodando)                                                              |
| RNF-05 | Determinismo         | Gerador de aleatoriedade (RNG) injetável: criptográfico em produção, com semente fixa nos testes                                                 |
| RNF-06 | Rastreabilidade      | Todo valor derivado carrega a lista das suas contribuições, com origem                                                                           |
| RNF-07 | Desempenho           | Meta: 8 GB de RAM, 4 núcleos, SSD, sem GPU. Abrir a ficha em menos de 300 ms e recalcular em menos de 16 ms (metas a medir)                      |
| RNF-08 | Segurança            | Sem segredos nos logs; um PIN não conta como criptografia; não prometer recuperação de chave perdida                                             |
| RNF-09 | Privacidade          | Nenhum envio para a rede sem consentimento; prévia dos dados enviados                                                                            |
| RNF-10 | i18n                 | pt-BR primeiro; textos externalizados; nomes originais em inglês opcionais                                                                       |
| RNF-11 | Manutenibilidade     | Regras orientadas a dados; ADRs; documentação viva                                                                                               |
| RNF-12 | Testabilidade        | 5 categorias de teste; cenários obrigatórios (Druida 5, Guerreiro 5, Druida 5/Guerreiro 3 etc.)                                                  |
| RNF-13 | Legal                | Não embutir nem redistribuir conteúdo protegido; conteúdo embutido apenas sob licença aberta (SRD/CC-BY)                                         |
| RNF-14 | Sincronização futura | IDs estáveis (UUID), carimbo de data/versão por registro e log de alterações desde a 0.1, mesmo sem sincronizar                                  |

## 3. Dependências entre módulos

```
Banco + Migrações ──► Perfis ──► Biblioteca ──► Criação ──► Ficha
        │                                         ▲
        ▼                                         │
Modelo de Conteúdo (catálogo etiquetado por edição)┘
        │
        ▼
Motor de Regras ◄── DiceEngine (RNG injetável)
   ├─ CharacterEngine (atributos, perícias, BP, CA, PV)
   ├─ ProgressionEngine ──► Multiclasse
   ├─ InventoryEngine ──► afeta CA, ataques e carga
   ├─ SpellEngine ──► depende de Progression e Recursos
   └─ CombatEngine ──► depende de Condições, Dice, Spell e Inventory
Importação de PDF ──► Modelo de Conteúdo (status: extraído/revisado/validado)
IA ──► só lê e propõe; toda escrita passa pelo motor
```

**Dependência crítica:** o **modelo de conteúdo**, ou seja, o formato de dados de classes, espécies, magias e itens, precisa estar definido antes da ficha funcional. Ele é a peça que mais custa refazer depois.

## 4. Riscos

| #    | Risco                                                                                                                                                                                    | Impacto | Mitigação                                                                                                                                                                                                                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | **Direitos autorais.** Os livros de regras são protegidos. O aplicativo não pode trazer o conteúdo deles embutido.                                                                       | Alto    | Só o SRD 5.1 (2014) e o SRD 5.2 (2024), que estão sob CC-BY-4.0, vêm embutidos. O resto entra pelo importador local, fica só na máquina do usuário e nunca é redistribuído. Os livros servem só como referência para conferir regras. |
| R-02 | **Qualidade da extração.** A amostra já mostra problemas: a capitular virou "EU PRIMEIRO PASSO" e o título apareceu como "I NTROD UÇÃO". Os PDFs têm 315 e 397 páginas e muitas tabelas. | Alto    | O fluxo extraído → revisado → validado é obrigatório, com interface de revisão. O motor nunca consome conteúdo que só foi extraído.                                                                                                   |
| R-03 | **Terminologia divergente.** O livro de 2014 diz "raça" e o de 2024 diz "espécie"; as traduções variam entre si.                                                                         | Médio   | IDs internos em inglês (`species.elf`, `spell.fireball`) e rótulos traduzidos por edição.                                                                                                                                             |
| R-04 | **Escopo enorme.** Ficha completa, motor, PDF, IA, criptografia e temas somam o trabalho de anos para uma pessoa.                                                                        | Alto    | Fatias verticais e 0.1 bem enxuta. IA e OCR ficam para o fim.                                                                                                                                                                         |
| R-05 | **Regras ambíguas ou com errata.**                                                                                                                                                       | Médio   | Cada regra cita a fonte (livro, página, errata). Os testes partem de fichas calculadas à mão e conferidas pelo usuário.                                                                                                               |
| R-06 | **Mistura de edições** em multiclasse, talentos e magias.                                                                                                                                | Alto    | Etiqueta de edição obrigatória e validação no carregamento.                                                                                                                                                                           |
| R-07 | **Criptografia e perda de dados.**                                                                                                                                                       | Alto    | Criptografia opcional e desligada por padrão; chave de recuperação exportável; avisos claros.                                                                                                                                         |
| R-08 | **Expressividade do modelo de efeitos.** Características como Forma Selvagem e Defesa sem Armadura são difíceis de representar só com dados.                                             | Alto    | Uma "linguagem de efeitos" declarativa, com módulos em código para os casos que ela não cobrir. Será definida na Etapa 3.                                                                                                             |
| R-09 | **Performance de IA local** num computador de 8 GB.                                                                                                                                      | Médio   | IA local fica opcional e separada do aplicativo principal.                                                                                                                                                                            |

## 5. Pontos que precisam de esclarecimento

**P-01. Qual conteúdo vem embutido?** Proposta: embutir só o SRD 5.1 (2014) e o SRD 5.2 (2024), ambos sob CC-BY-4.0, e trazer o resto pelo importador. Isso significa que, por exemplo, subclasses fora do SRD só aparecem depois de você importar e validar o PDF.

**P-02. Qual é o papel dos livros de regras no desenvolvimento?** Servem de referência para conferir as regras. Observação: eu não vou copiar texto protegido para o código, a documentação ou os testes do projeto. Os testes usarão valores numéricos e regras conferidas, sem reproduzir texto.

**P-03. Terminologia.** Usamos os termos das traduções oficiais da Galápagos (2014 e, se existir, 2024) ou os destes PDFs? Os testes e os rótulos dependem disso.

**P-04. Quanto o usuário pode fugir das regras?** "Editar livremente" e "validar regras" entram em conflito. Proposta: um modo "regras estritas", em que avisos bloqueiam, e um modo "livre", em que avisos só alertam. A configuração seria por personagem.

**P-05. Histórico compartilhado de rolagens.** Sem servidor e sem campanhas, "compartilhado" significa o quê? Entre perfis do mesmo computador, ou exportar ou colar o histórico? Proposta: compartilhar entre perfis locais, e deixar o compartilhamento em rede para quando houver sincronização.

**P-06. A IA entra em qual versão?** O roadmap não coloca a IA em nenhuma versão. Proposta: depois da 1.0, ou numa 0.5 opcional.

**P-07. Modo da 0.1.** A versão 0.1 inclui "criação inicial", mas o motor completo só chega na 0.2. Proposta: a 0.1 cria e salva um personagem com campos básicos e valores derivados simples (modificadores, BP, PV iniciais), já usando o motor real, mas ainda restrito a poucas opções do SRD.

**P-08. Ambiente de desenvolvimento.** Você vai compilar e rodar no seu Windows? Que experiência você tem com Rust, C# ou TypeScript? Isso pesa bastante na escolha da stack da Etapa 2.

**P-09. Versão do Windows.** Só Windows 10 e 11, 64 bits? Isso afeta o WebView2 (Tauri) e o WinUI/WPF (.NET).

## 6. Prévia da comparação tecnológica (Etapa 2)

Critérios e pesos propostos para a comparação, a validar com você:

| Critério                                                                   | Peso |
| -------------------------------------------------------------------------- | ---- |
| Correção e testabilidade do motor de regras                                | 3    |
| Facilidade de desenvolvimento com IA (ecossistema TS/React é o mais forte) | 3    |
| Integridade de dados e SQLite                                              | 2    |
| Desempenho e memória                                                       | 2    |
| Integração com Windows (DPAPI, instalador, atualização)                    | 2    |
| Segurança (superfície de ataque, isolamento)                               | 2    |
| Bibliotecas de PDF e OCR                                                   | 1    |
| Expansão para outros sistemas operacionais                                 | 1    |

A Etapa 2 vai trazer a tabela completa (Tauri 2, Electron e .NET) com nota por critério e uma recomendação fundamentada. A stack só será fixada com a sua aprovação.
