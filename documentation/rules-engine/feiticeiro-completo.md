# Feiticeiro completo (0.5.18)

Data: 05/12/2026.

## Fonte

- **2014:** SRD 5.1.
- **2024:** Livro do Jogador 2024 em português.

## Motor

- `font_of_magic { resource, costs, minLevel?, createSlot, convertSlot }` → `sheet.fontOfMagic`.
  - `slotToPoints`: gasta um espaço (comum ou de pacto) e ganha pontos iguais ao círculo, até o máximo.
  - `pointsToSlot`: paga o custo e recupera um espaço gasto daquele círculo.
  - `slotCost` dá o custo ou o motivo de não poder (círculo acima do 5º, nível mínimo em 2024).
  - Gasta a Ação Bônus do turno quando a regra pede.
  - **Limitação:** a ficha não guarda espaços acima do máximo. Criar um espaço exige ter um daquele círculo gasto; se todos estiverem cheios, a criação é recusada com o motivo.
- `short_rest_regain { resource, amount? | halfLevel?, gate? }`: aplicado em `planShortRest`, então aparece na prévia do descanso. O `gate` é um recurso gasto para limitar a uma vez por descanso longo.
- `resource_action.choosePoints`: o jogador digita quantos pontos gastar, sem cura (Magia Duplicada 2014).
- Painel: quadro "Fonte de Magia" em Ações de classe.

## 2014

| Característica      | Na ficha                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fonte de Magia      | pontos = nível; conversões com Ação Bônus; custo 2/3/5/6/7                                                                                                |
| Metamágica          | escolha 2 (3º) +1 (10º) +1 (17º); Cuidadosa, Distante, Potencializada, Estendida (1), Elevada (3), Acelerada (2), Sutil (1), Duplicada (círculo da magia) |
| Restauração Mística | 4 pontos no descanso curto (20º)                                                                                                                          |
| Ancestral Dracônico | parcial (o dobro da proficiência com dragões é da mesa)                                                                                                   |
| Afinidade Elemental | 1 ponto para a resistência (ação); +Car no dano na mesa                                                                                                   |
| Asas de Dragão      | Ação Bônus (voo na mesa)                                                                                                                                  |
| Presença Dracônica  | 5 pontos, ação, CD de magia                                                                                                                               |

## 2024

| Característica         | Na ficha                                                                                                                                                                                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feitiçaria Inata       | 2 usos, Ação Bônus (CD +1 e Vantagem ficam com a mesa)                                                                                                                                   |
| Fonte de Magia         | espaço → pontos sem ação; pontos → espaço com Ação Bônus e nível mínimo 2/3/5/7/9                                                                                                        |
| Metamagia              | 2 (2º) +2 (10º) +2 (17º); Acelerada e Agravada 2; as outras 1                                                                                                                            |
| Restauração Feiticeira | metade do nível no descanso curto, 1×/descanso longo                                                                                                                                     |
| Feitiçaria Encarnada   | 2 pontos, Ação Bônus                                                                                                                                                                     |
| Apoteose Arcana        | mesa                                                                                                                                                                                     |
| Dracônica              | magias sempre preparadas; Afinidade Elemental (resistência ao tipo escolhido); Asas (1×/descanso longo ou 3 pontos); Companheiro Dracônico (Invocar Dragão sem espaço 1×/descanso longo) |

## Testes

- `packages/rules-engine/tests/sorcerer.test.ts` (10 casos):
  - conversões nos dois sentidos;
  - recusa sem espaço gasto;
  - nível mínimo em 2024;
  - Metamágica escolhida vira ação;
  - Duplicada com pontos digitados;
  - Restauração 2014 e 2024 (1×/descanso longo);
  - resistência escolhida;
  - pendências no 20º.
- `apps/desktop/src/features/combat/sorcerer.test.tsx`: converte um espaço pela interface e confere o que foi salvo.
