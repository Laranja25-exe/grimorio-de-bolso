# Equipamento inicial (0.5.5)

Pedido do usuário (23/11/2026): "eu vi q a gente começa sem equipamento / cade o equipamento inicial de cada classe".

## O que entrou

- Cada classe (12 por edição) e cada antecedente do SRD (Acólito em 2014; Acólito, Criminoso, Sábio e Soldado em 2024) tem o seu equipamento inicial.
- **Na criação:** passo novo "Equipamento", entre Magias e Detalhes. O que estiver todo escolhido entra na ficha ao criar. O que faltar fica de fora, com aviso. Também dá para pular.
- **Em quem já existe:** botão "Equipamento inicial…" no Inventário. Os itens se somam ao que já está lá.
- Pacotes de equipamento entram abertos (como o "+" do catálogo). Nada vem equipado.
- Antecedentes lidos dos livros (M33) não têm equipamento inicial no app. A tela avisa e o jogador adiciona pelo catálogo.

## Formato (content-schema `StartingEquipment`)

- Lista de **grupos**. Cada grupo é uma escolha entre **opções**; um grupo com uma opção só é fixo.
- Cada opção tem itens e ouro (`gp`). Um item pode ser:
  - do catálogo (`item`);
  - "à sua escolha" de um grupo (`any`: arma simples, marcial, corpo a corpo, instrumento, ferramenta de artesão, jogo, foco arcano ou druídico, símbolo sagrado);
  - só com nome (`name`): item que não é vendido à parte e vira item personalizado sem peso.
- **2024:** um grupo com as opções A/B (Guerreiro: A/B/C); a última é só ouro.
- **2014:** vários grupos "(a) ou (b)" mais os itens fixos. Na classe há também `wealth`, a riqueza inicial (tabela "Riqueza Inicial por Classe", ex.: Guerreiro 5d4 × 10 po, Monge 5d4 po). Ela substitui o equipamento da classe, mas não o do antecedente. Na tela há um botão "Rolar".
- Motor: `kitCandidates`, `kitSlots`, `kitProblem` e `applyStartingKit` (`rules-engine/src/character/starting-kit.ts`).

## Fontes e conferência

- Gerado por `packages/content-srd/scripts/starting-equipment.py` a partir do banco do SRD (5e-database, CC BY 4.0) para `src/starting-equipment.ts`. Não editar o arquivo gerado.
- Conferido com o texto dos Livros do Jogador em português. Só ids e quantidades; nenhum texto do livro.
- **Correções onde o banco do SRD diverge do livro:**

  | Origem              | Banco do SRD                           | Livro (vale este)                                   |
  | ------------------- | -------------------------------------- | --------------------------------------------------- |
  | Ladino 2014         | arco curto e 20 flechas                | "um arco curto e uma aljava com 20 flechas"         |
  | Patrulheiro 2014    | arco longo e 20 flechas                | "Um arco longo e uma aljava com 20 flechas"         |
  | Bardo 2024          | sem o instrumento                      | "Instrumento Musical à sua escolha"                 |
  | Feiticeiro 2024 (A) | Armadura de Couro                      | "Lança"                                             |
  | Acólito 2014        | só roupas, algibeira e símbolo sagrado | também livro de orações, 5 incensos, vestes e 15 po |

- O catálogo de 2024 ganhou o **Livro de Magias** (50 PO, 1,5 kg; SRD 5.2), que vem no kit do Mago.
- Focos que também são arma: Druida 2024 "Foco Druídico (Cajado)" e Mago 2024 "Foco Arcano (Cajado)" entram como o Bordão (a arma), para atacar com ele.

## Testes

- `rules-engine/tests/starting-kit.test.ts`: todo item existe no catálogo; Guerreiro 2024 A e C; Guerreiro 2014 com duas armas marciais; riqueza inicial e seus limites; Acólito 2014; as correções acima.
- Interface: criação (cenários 1 e 2 com o passo novo) e o botão do Inventário (riqueza rolada e o kit do Acólito).
