# Plano e cenários de teste da v0.4 — Conteúdo

Status: **aprovado pelo usuário em 15/11/2026**, com as duas decisões abaixo respondidas · cenário 13 automatizado no M18

A v0.4 completa a ficha com o que veio dos livros: equipamento, magias, multiclasse e personalização. Todas as regras abaixo foram conferidas nos dois Livros do Jogador do usuário (texto em português) e no SRD (5.1 para 2014, 5.2 para 2024). O conteúdo incluído no app continua sendo **só o do SRD** (ADR-003).

## Marcos

| Marco                              | Conteúdo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M18 Inventário e equipamento**   | Catálogo SRD de armas, armaduras, escudos e equipamento de aventura, por edição. Equipar e desequipar. CA pela armadura de verdade: limite de DES, escudo, Defesa, Defesa sem Armadura "sem armadura" passa a valer. Força mínima. Desvantagem em Furtividade. Armadura sem proficiência. Ataques com as armas equipadas (acuidade, versátil, distância, munição), substituindo os ataques manuais. Peso e capacidade de carga. Moedas. Sintonia (máx. 3). Cargas de itens. Itens personalizados.                             |
| **M19 Magias**                     | Catálogo SRD de magias por edição, com pesquisa e filtros (nível, escola, classe, concentração, ritual). Magias conhecidas ou preparadas, conforme a classe e a edição. Truques. Espaços de magia, incluindo a Magia de Pacto do Bruxo, que volta no descanso curto. Conjurar gastando o espaço. Conjurar em nível superior. CD e ataque de magia. Concentração: só uma por vez, com teste ao sofrer dano (a regra do M16) e fim quando o personagem fica Incapacitado. Recuperação Arcana. Magias favoritas no modo de jogo. |
| **M20 Multiclasse**                | Subir de nível escolhendo a classe. Pré-requisitos de atributo. Proficiências parciais da nova classe. PV e dados de vida por classe. Espaços de magia do conjurador multiclasse. Características que não acumulam (Ataque Extra, Defesa sem Armadura, Canalizar Divindade).                                                                                                                                                                                                                                                  |
| **M21 Homebrew e ajustes manuais** | Características, itens e bônus personalizados, com efeitos (atributo, CA, perícia, PV, deslocamento, recurso). Sobrescrever um valor calculado. Marcas visíveis: "Oficial 2014", "Oficial 2024", "Homebrew" e "Ajuste manual". Aviso quando a mudança conflita com a regra oficial, sem bloquear.                                                                                                                                                                                                                             |
| **M22 Pendências de conteúdo**     | Talentos opcionais de 2014 (B-11). Vantagens que não são números, como Instinto Selvagem (B-12). Recursos de subclasse (B-14). Rolar a cura do Retomar Fôlego (B-15). Revisão geral da ficha completa.                                                                                                                                                                                                                                                                                                                        |

## Cenário 13 — Inventário e CA (M18)

**Aldric, Guerreiro 5 (2014)**, com FOR 18, DES 14 e o estilo de luta Defesa:

| Equipamento            | CA     | Por quê                                                  |
| ---------------------- | ------ | -------------------------------------------------------- |
| Nada                   | **12** | 10 + DES 2                                               |
| Cota de Malha          | **17** | 16 (pesada: sem DES) + 1 da Defesa ("vestindo armadura") |
| Cota de Malha + Escudo | **19** | + 2 do escudo                                            |

- **Cota de Malha:** exige FOR 13. O Aldric tem 18, então o deslocamento continua 9 m. Ela dá **desvantagem em Furtividade**, e o motivo aparece na rolagem.
- **Espada Longa** (marcial, proficiente): acerto **+7** (FOR 4 + proficiência 3). Dano **1d8 + 4** cortante, ou **1d10 + 4** com as duas mãos, que fica indisponível com o escudo equipado. Crítico com 19–20 (Campeão).
- **Armadura sem proficiência:** um Mago 2014 que veste Cota de Malha recebe desvantagem em testes, resistências e ataques de FOR e DES e não pode conjurar magias. Como a FOR dele é menor que 13, o deslocamento cai **3 m**.
- **Carga:**
  - 2014: FOR × 7,5 kg. O Aldric carrega até **135 kg**.
  - 2024 (criatura Média): FOR × 7 kg. O Druida, com FOR 8, carrega até **56 kg**.
- **Sintonia:** no máximo 3 itens. O quarto é recusado.

## Cenário 14 — Magias e concentração (M19, cenário obrigatório "Magia com concentração")

**Druida Elfo 5 (2024)**, o do cenário 5, com SAB 18 (+4), CON 16 (+3) e proficiência +3:

- **Valores de magia:** CD **15** (8 + 3 + 4) e ataque de magia **+7**. Espaços **4 / 3 / 2**. **9** magias preparadas (coluna da tabela de Druida no nível 5).
- **Concentração:**
  1. Conjura **Raio Lunar** (2º círculo, Concentração) e fica com espaços de 2º círculo **3 → 2**.
  2. Sofre **22** de dano: teste de Concentração **CD 11** (metade de 22). A resistência de CON é **+3** (o Druida não é proficiente em CON). Tira **7**, total **10**: **falha**, e o Raio Lunar termina.
  3. Se conjurar outra magia de concentração com o Raio Lunar ativo, o app avisa que a primeira vai terminar.
- **Nível superior, a diferença entre as edições:** Curar Ferimentos num espaço de 2º círculo cura:
  - **2024:** **4d8 + 4** (2d8, mais 2d8 por círculo acima do 1º);
  - **2014** (Druida do cenário 15): **2d8 + 4** (1d8, mais 1d8 por nível acima do 1º).
- **Magia de Pacto:** a AURA, Bruxa 2 (2014), tem **2 espaços de 1º nível**, que voltam no **descanso curto**.

## Cenário 15 — Druida 5 / Guerreiro 3 (M20, cenário obrigatório)

**Edição 2014.** Humano com array padrão: SAB 15, CON 14, FOR 13, DES 12, INT 10, CAR 8, e +1 em tudo. O ASI do Druida 4 vai em SAB +2, chegando a **SAB 18, CON 15, FOR 14, DES 13**. Começa como Druida, chega ao Druida 5 e depois pega 3 níveis de Guerreiro (Campeão).

| Item                 | Resultado                                                                                                             | Regra                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Pré-requisito        | Permitido: SAB 13+ (Druida) e FOR ou DES 13+ (Guerreiro)                                                              | Tabela de pré-requisitos de multiclasse |
| Nível e proficiência | Nível **8**, proficiência **+3**                                                                                      | Nível total                             |
| PV                   | **62** = 8 + 4 × 5 (Druida) + 3 × 6 (Guerreiro) + CON 2 × 8                                                           | PV de 1º nível só da primeira classe    |
| Dados de vida        | **5d8 + 3d10**, separados                                                                                             | Tipos diferentes ficam separados        |
| Proficiências ganhas | armadura leve e média, escudos, armas simples e marciais. **Não** ganha armadura pesada nem resistências do Guerreiro | Tabela de proficiências de multiclasse  |
| Resistências         | só as do Druida (INT, SAB)                                                                                            | Primeira classe                         |
| Magia                | Espaços **4 / 3 / 2** (só o Druida conjura). **9** preparadas (SAB 4 + Druida 5). CD **15**                           | O Campeão não conjura                   |
| Guerreiro            | Estilo de Luta, Retomar o Fôlego, Surto de Ação e Crítico Aprimorado (19–20)                                          | Nível 3 de Guerreiro                    |

- **Pré-requisito não atendido:** com FOR 12 e DES 12, o Guerreiro é **recusado**, e o app explica o motivo.
- **Diferença em 2024:** o Guerreiro como segunda classe dá armas marciais, armadura leve e média e escudos. As armas simples já vêm de qualquer classe. O pré-requisito é 13 no **atributo primário** de cada classe.

## Cenário 16 — Homebrew e ajuste manual (M21)

- **Anel de proteção caseiro (+1 CA)**, criado como item Homebrew: a CA do Aldric vai de 19 para **20**, e a explicação mostra "Anel caseiro — Homebrew +1".
- **Sobrescrever os PV máximos** para 50: a ficha mostra **50 (Ajuste manual)** e o aviso "o valor oficial seria 44". Desfazer volta ao cálculo.
- **Característica Homebrew com usos** (ex.: "Sopro de gelo: 2 por descanso longo"): aparece em Recursos e segue as regras de descanso.

## Decisões (respondidas em 15/11/2026)

1. **Peso em kg.** Os livros em português convertem de jeitos diferentes: o de 2014 usa FOR × 7,5 kg para a carga; o de 2024, FOR × 7 kg. **Recomendo seguir o livro de cada edição**, como no resto do app. → **Decidido: seguir cada livro.**
2. **Texto das magias.** O app não pode copiar o texto dos seus livros. **Recomendo:**
   - todos os dados mecânicos em português (nome, círculo, escola, tempo, alcance, componentes, duração, concentração, dados de dano e de cura), que é o que o app usa nos cálculos;
   - o texto completo do SRD em **inglês**, permitido pela licença, mostrado quando você pedir;
   - um campo de anotação seu em cada magia.

   → **Decidido: dados em português + texto do SRD em inglês + anotação.**
