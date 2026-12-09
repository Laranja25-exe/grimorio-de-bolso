# Druida completo e Forma Selvagem (0.5.11)

As regras foram conferidas nos Livros do Jogador em português:

- **2014:** cap. 3, Druida e Círculo da Terra.
- **2024:** cap. 3, Druida e Círculo da Terra.

## Feras do SRD

- `tools/gen-beasts.py` gera `content-srd/src/{2014,2024}/beasts.ts` a partir do 5e-database: 87 feras do SRD 5.1 e 83 do SRD 5.2. A licença é CC-BY-4.0, a mesma origem das magias.
- **Números:** CA, PV, deslocamentos, atributos, sentidos, perícias, salvaguardas e ataques.
- **Nome em português:**
  - Quando a fera aparece no apêndice de criaturas do livro, usamos o nome do livro (Lobo, Cavalo de Montaria, Urso Pardo; em 2014, Urso Marrom e Falcão).
  - As outras levam tradução nossa.
- Os nomes das ações e dos traços também foram traduzidos. O texto de cada um fica em inglês (SRD).
- **Limitação:** quando um ataque tem dois tipos de dano (por exemplo, o Dilacerar da Águia Gigante 2024), a ficha rola o primeiro. O resto fica no texto do ataque.

## Forma Selvagem

|         | 2014                                                                                                                                      | 2024                                                           |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Uso     | Ação; 2 usos; voltam no descanso curto; ilimitada no 20º                                                                                  | Ação Bônus; 2/3/4 usos; volta 1 no descanso curto              |
| Limites | ND 1/4 sem voo e sem natação (2º); 1/2 sem voo (4º); 1 (8º)                                                                               | ND 1/4 (2º); 1/2 (4º); 1 com voo (8º)                          |
| Formas  | Qualquer fera dentro do limite                                                                                                            | Formas conhecidas: 4, 6 e 8 (2º, 4º e 8º)                      |
| PV      | PV da fera, separados. O dano sai primeiro deles; ao zerarem, você volta e o excesso passa para os seus. A cura na forma vai para a fera. | Os seus PV, mais PV temporários iguais ao nível de Druida      |
| Fim     | Inconsciente, 0 PV, voltar por vontade própria, descanso longo                                                                            | Incapacitado, 0 PV, voltar por vontade própria, descanso longo |

Nas duas edições, na forma:

- FOR, DES e CON da fera; INT, SAB e CAR continuam os seus.
- CA e deslocamento da fera.
- Os ataques da fera substituem os seus.
- Nas perícias e salvaguardas, vale o maior bônus entre o seu e o do bloco da fera.
- Não conjura, a menos que tenha Magias da Besta (18º). A Concentração continua.

## Outras características

- **2014:**
  - Truque Adicional (Terra): +1 truque.
  - Proteção Natural: imune a veneno e à condição Envenenado.
  - Arquidruida: usos ilimitados.
  - Na mesa: Corpo Atemporal, Caminho da Floresta e Santuário Natural.
- **2024:**
  - Companheiro Selvagem e Santuário Natural: ações que gastam um uso de Forma Selvagem.
  - Ressurgimento Selvagem: um espaço de magia vira um uso de Forma Selvagem.
  - Fúria Elemental: Ataque Primal (+1d8, 2d8 no 15º, inclusive nos ataques da forma) ou Conjuração Poderosa.
  - Auxílio da Terra: 2d6, 3d6 no 10º, 4d6 no 14º, com a CD de magia.
  - Proteção Natural: imune a Envenenado e resistência pelo terreno escolhido (Árido: Ígneo; Polar: Gélido; Temperado: Elétrico; Tropical: Venenoso).
  - Arquidruida: ao rolar iniciativa sem nenhum uso, recupera um.
  - Na mesa: a magia de Círculo sem espaço da Recuperação Natural, Natureza Xamânica e Longevidade.

## Motor

- **Esquema:**
  - `BeastSchema`;
  - campo `beasts` no pacote de conteúdo;
  - efeitos `wild_shape`, `beast_spells`, `condition_immunity` e `damage_defense_by_choice`.
- **Estado:** `wildShape` (a fera e os PV da forma em 2014) e `knownForms`.
- **Módulo `wild-shape.ts`:**
  - `deriveWildShape`
  - `assumeWildShape`
  - `revertWildShape`
  - `setKnownForms`
  - `beastAttacks`

  O `deriveSheet` troca atributos, CA, deslocamento e ataques enquanto a forma está ativa.

## Testes

- `packages/rules-engine/tests/druid.test.ts` (11 testes).
- `apps/desktop/src/features/combat/druid.test.tsx` (1 teste): procurar, assumir, sofrer dano e voltar.
