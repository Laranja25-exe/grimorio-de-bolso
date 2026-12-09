# Monge completo (0.5.14)

Data: 04/12/2026. Conferido nos Livros do Jogador 2014 e 2024 em português. Só números de regra no código.

## Motor (novidades em `resource_action`)

- `cost`: pontos gastos de uma vez (Corpo Vazio 4/8, Palma Vibrante 3/4, Defesa Superior 3).
- `expr.plusLevel`: soma o nível da classe (Defletir, Metabolismo Incomum).
- `selfRoll`: o resultado vira cura ou PV temporários seus. O painel aplica com `applyHealing` / `gainTemporaryHitPoints`.
- `restores`: o recurso volta inteiro ao usar (Metabolismo Incomum → Pontos de Foco).
- `dcFeature`: mostra uma CD de característica (`ki-dc`, `focus-dc` = 8 + proficiência + Sabedoria).
- `pool.kind`: `reduce` (Queda Lenta) e `self-heal` (Integridade Corporal 2014).
- `initiative_restore.whenEmpty`: só com o recurso zerado (Autoaperfeiçoamento 2014).
- Helper compartilhado `classAction` em `content-srd/src/resources.ts`.

## 2014

| Característica                                                  | Na ficha                                                                                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Artes Marciais                                                  | dado d4→d10, Des/For, armas de monge; golpe desarmado bônus (Ação Bônus)                                                                   |
| Chi                                                             | pontos = nível (curto/longo); CD de Chi; Rajada de Golpes, Defesa Paciente, Passo do Vento (1 chi, Ação Bônus)                             |
| Movimento sem Armadura                                          | +3 m … +9 m; paredes e líquidos (9º) na mesa                                                                                               |
| Defletir Projéteis                                              | reação, 1d10 + Des + nível; devolver o projétil (1 chi)                                                                                    |
| Queda Lenta                                                     | reação, reduz 5 × nível                                                                                                                    |
| Ataque Atordoante                                               | 1 chi, Constituição contra a CD de Chi                                                                                                     |
| Golpes de Chi, Evasão, Idiomas do Sol e da Lua, Corpo Atemporal | mesa                                                                                                                                       |
| Mente Tranquila                                                 | ação                                                                                                                                       |
| Pureza Corporal                                                 | imune a Envenenado e a dano venenoso                                                                                                       |
| Alma de Diamante                                                | proficiência em todas as resistências; rolar de novo (1 chi)                                                                               |
| Corpo Vazio                                                     | 4 chi (invisível + resistência); 8 chi Projeção Astral                                                                                     |
| Autoaperfeiçoamento                                             | iniciativa sem chi → 4                                                                                                                     |
| Mão Aberta                                                      | Técnica e Tranquilidade na mesa; Integridade Corporal 3 × nível (1/descanso longo, aplica); Palma Vibrante 3 chi, encerrar 10d10 necrótico |

## 2024

| Característica                                                         | Na ficha                                                                                                                                                                |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Artes Marciais                                                         | d6→d12; golpe desarmado bônus                                                                                                                                           |
| Foco do Monge                                                          | pontos = nível; CD de Foco; Defesa Paciente e Passo do Vento grátis (Desengajar/Correr) ou com 1 ponto; Torrente de Golpes                                              |
| Metabolismo Incomum                                                    | 1/descanso longo: dado de Artes Marciais + nível em PV (aplica) e todos os Pontos de Foco                                                                               |
| Defletir Ataques / Energia (13º)                                       | reação 1d10 + Des + nível; redirecionar 1 ponto, 2 dados de Artes Marciais + Des, CD de Foco                                                                            |
| Queda Lenta                                                            | reação, 5 × nível                                                                                                                                                       |
| Golpe Atordoante                                                       | 1 ponto, 1×/turno                                                                                                                                                       |
| Foco Aprimorado (10º)                                                  | três golpes; Defesa Paciente dá 2 dados de Artes Marciais de PV temporários (aplica); Passo do Vento leva aliado                                                        |
| Sobrevivente Disciplinado                                              | todas as salvaguardas; rolar de novo (1 ponto)                                                                                                                          |
| Foco Perfeito                                                          | iniciativa com 3 ou menos → 4                                                                                                                                           |
| Defesa Superior                                                        | 3 pontos                                                                                                                                                                |
| Golpes Potencializados, Evasão, Movimento Acrobático, Restauro Pessoal | mesa                                                                                                                                                                    |
| Mão Espalmada                                                          | Técnica e Passo Veloz na mesa; Integridade Corporal (Ação Bônus, dado + Sab, usos = Sab, aplica); Palma Vibrante 4 pontos, encerrar 10d12 Energético (metade se passar) |

Metabolismo Incomum e Foco Perfeito: a regra de "não usar os dois na mesma iniciativa" fica com o jogador (a ficha não sabe se você usou o Metabolismo antes de rolar).

## Testes

`packages/rules-engine/tests/monk.test.ts` (13 casos):

- ações e CD;
- expressões por nível;
- custo em pontos;
- iniciativa (zerado × 3 ou menos);
- Metabolismo devolvendo o Foco;
- troca das ações no 10º;
- imunidades;
- nada pendente no 20º.
