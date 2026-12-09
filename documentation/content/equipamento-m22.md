# Equipamento de aventura e ferramentas (M22 / B-17)

Catálogo de itens sem efeito mecânico na ficha: equipamento de aventura, munição, focos de conjuração, símbolos sagrados e ferramentas. Código: `packages/content-srd/src/gear.ts`.

## Fontes

- **Nome em português e peso (kg):** tabelas "Equipamento" e "Ferramentas" do LdJ 2014 e "Equipamento de Aventura", "Munição", "Focos Arcanos", "Focos Druídicos", "Símbolos Sagrados" e a lista de ferramentas do LdJ 2024.
- **Preço:** tabela do livro de cada edição. Em 2014, quando a tradução diverge do original em inglês (e do SRD 5.1), vale o original (mesma regra das magias e talentos).
- **Ferramentas:** o nome vem do catálogo de proficiências (`catalogs.ts`), que já usa o nome de cada livro. O id do item é o mesmo da proficiência.
- Nenhuma descrição dos livros foi copiada: só nome, peso e preço.

## Quantidade

| Edição | Itens de aventura, munição e focos | Ferramentas | Total |
| ------ | ---------------------------------- | ----------- | ----- |
| 2014   | 99                                 | 37          | 136   |
| 2024   | 87                                 | 37          | 124   |

Munição vem em pacote (Flechas: 20). O peso fica por unidade, então 20 flechas pesam 0,5 kg. O botão "+" do catálogo adiciona o pacote inteiro.

## Divergências do LdJ 2014 em português (vale o original)

| Item                  | Tradução       | Original / SRD |
| --------------------- | -------------- | -------------- |
| Algibeira             | 5 po           | 5 PP           |
| Apito de advertência  | 25 po, 0,5 kg  | 5 PC, sem peso |
| Pregos de ferro (10)  | 1 po           | 1 PP           |
| Garrafa de vidro      | 1 po           | 2 PO           |
| Jarra                 | 4 pc           | 2 PC           |
| Algemas               | 2 kg           | 3 kg (6 lb)    |
| Pedra de amolar       | sem peso       | 0,5 kg (1 lb)  |
| Violino               | 3 kg           | 0,5 kg (1 lb)  |
| Jogo dos três dragões | 5 po           | 1 PO           |
| Kit de refeição       | fora da tabela | 2 PP, 0,5 kg   |
| Frasco (vial)         | 2 pc, 1 kg     | 1 PO, sem peso |

## Fora deste catálogo

- **Pacotes de equipamento** (M31, B-22): os 7 de cada edição, com conteúdo e preço do texto de cada Livro do Jogador (em 2024 o livro chama de "Kit": o Kit de Aventureiro é o Explorer's Pack e o Kit de Explorador de Masmorras é o Dungeoneer's Pack). No catálogo, filtro "Pacotes de equipamento"; o botão abre o pacote e adiciona o conteúdo (somando a itens iguais já guardados). Itens que não são vendidos à parte (ex.: incensário do Pacote de Sacerdote 2014) entram como itens personalizados sem peso.
- **Itens mágicos:** continuam como item personalizado (M21), exceto Poção de Cura e os Pergaminhos Mágicos de 2024, que estão na tabela de equipamento.
- **Montarias e veículos.**
