# Verificação da progressão de classes (marco M9)

Data: 15/11/2026 · Ferramenta: `tools/verify-content.ts`

## O que foi incluído

- **Classes:** as 12 classes, nas duas edições, com as características de classe do nível 1 ao 20.
- **Aumentos de atributo:** os níveis de cada classe (`improvementLevels`).
  - Exemplos de 2014: o Guerreiro tem aumentos nos níveis 4, 6, 8, 12, 14, 16 e 19, e o Ladino tem um aumento extra no nível 10.
  - Em 2024, o nível 19 dá uma **Dádiva Épica** em vez de aumento de atributo.
- **Subclasses:** a subclasse do SRD de cada classe, com as características de todos os níveis.
- **Tabela de XP:** idêntica nas duas edições.
- **Fora deste marco:** só nomes, níveis e status entram aqui. Os efeitos mecânicos das características de nível 2 em diante ficam como **pendentes** até o M10. Nenhum texto dos livros foi copiado.

## Fontes

| O quê       | Fonte                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nomes pt-BR | Tabelas "O Guerreiro" e outras (2014) e "Características de <Classe>" (2024), mais os cabeçalhos das subclasses, nos Livros do Jogador do usuário |
| Níveis      | SRD 5.1 / 5.2.1, cruzados com a base comunitária 5e-bits/5e-database (`5e-SRD-Levels.json`) e com as mesmas tabelas dos livros                    |

## Resultado

| Verificação                                         | Resultado                                                         |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| Nível de cada característica comparado com a base   | **0 divergências**                                                |
| Níveis de aumento de atributo comparados com a base | **0 divergências**                                                |
| Nomes pt-BR encontrados no livro da edição          | **todos**                                                         |
| Características que a base escreve de outro jeito   | 11, conferidas uma a uma na tabela do livro, todas no nível certo |

As 11 características do último item:

- **Clérigo 2014:** Expulsar Mortos-Vivos (2).
- **Druida 2014:** Aprimoramento de Forma Selvagem (4 e 8) e Magias de Círculo (3).
- **Monge 2014:** Golpes de Chi (6) e Aprimoramento de Movimento sem Armadura (9).
- **Patrulheiro 2014:** aprimoramentos de Inimigo Favorito (6 e 14) e de Explorador Natural (6 e 10).
- **Mago 2014:** Assinatura Mágica (20).

## Divergências e decisões

1. **Patrulheiro 2014.** O livro de referência traz a **versão revisada** da classe, com Conclave, Inimigo Favorito Maior no nível 6 e Pés Rápidos no 8. O conteúdo segue o **SRD 5.1**, a regra oficial aberta:
   - Ataque Extra no nível 5;
   - aprimoramentos de Inimigo Favorito e de Explorador Natural;
   - Caminho da Floresta no nível 8, usando o nome que o livro dá à mesma característica do Druida;
   - Mimetismo no 10 e Desaparecer no 14.

   O rótulo "Conclave de Patrulheiro", aprovado na v0.1, foi mantido.

2. **Nível da subclasse em 2014:** Clérigo, Feiticeiro e Bruxo escolhem no nível 1; Druida e Mago no nível 2; as demais classes no nível 3. Em 2024, todas escolhem no nível 3.
3. **Características em escala** viram uma linha por degrau, como nas tabelas. Exemplo: Crítico Brutal (+1, +2 e +3 dados).
