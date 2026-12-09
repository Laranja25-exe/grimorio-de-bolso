# Ladino completo (0.5.17)

Data: 05/12/2026.

## Fonte

- **2014:** SRD 5.1.
- **2024:** Livro do Jogador 2024 em português.

## Motor

- `weapon_extra_damage.finesseOrRanged`: só armas de acuidade ou à distância. A linha de ataque ganhou `finesse`.
- `evasion` → `sheet.evasion`. O painel de dano tem "Resistência de Destreza para metade" (passou/falhou):
  - sem Evasão: passar = metade;
  - com Evasão: passar = 0, falhar = metade.
    A metade é arredondada para baixo e vem antes das resistências por tipo. Vale também para o Monge e para o Caçador 2014 (opção Evasão).
- `reliable_talent { value }` → `sheet.reliableTalent`. Em teste de perícia proficiente, `checkContext` põe um piso de `value + modificador` no total, que é o mesmo que d20 mínimo 10. Usa o piso que já existia na Força Indomável e fica com o maior dos dois.

## 2014

| Característica        | Na ficha                                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ataque Furtivo        | botão na arma (acuidade/distância), 1d6 a cada nível ímpar                                                                                        |
| Ação Ardilosa         | Disparada, Desengajar, Esconder (Ação Bônus)                                                                                                      |
| Esquiva Sobrenatural  | reação                                                                                                                                            |
| Evasão                | painel de dano                                                                                                                                    |
| Talento Confiável     | d20 mínimo 10 em perícia proficiente                                                                                                              |
| Sentido Cego, Elusivo | mesa                                                                                                                                              |
| Mente Escorregadia    | já existia (resistência de Sabedoria)                                                                                                             |
| Golpe de Sorte        | 1 por descanso curto, ação de classe                                                                                                              |
| Ladrão                | Mãos Rápidas (Ação Bônus); Furtividade Suprema (lembrete de vantagem); Andarilho de Telhados, Usar Instrumento Mágico, Reflexos de Ladrão na mesa |

## 2024

| Característica                                              | Na ficha                                                                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ataque Furtivo, Ação Ardilosa, Esquiva Sobrenatural, Evasão | como em 2014                                                                                                                                     |
| Mira Firme                                                  | Ação Bônus                                                                                                                                       |
| Golpe Astuto                                                | CD 8 + Des + PB; Envenenar, Tropeço, Retirada (−1d6)                                                                                             |
| Talento Confiável                                           | 7º nível                                                                                                                                         |
| Golpe Astuto Aprimorado                                     | mesa (dois efeitos no mesmo golpe)                                                                                                               |
| Golpes Sujos                                                | Aturdir (−2d6), Nocaute (−6d6), Obscurecer (−3d6)                                                                                                |
| Elusivo                                                     | mesa                                                                                                                                             |
| Golpe de Sorte                                              | falha num Teste de D20 → 20                                                                                                                      |
| Ladrão                                                      | Mão Leve (Ação Bônus); Furtividade Suprema = Ataque Escondido (−1d6); Andarilho de Telhados, Usar Dispositivo Mágico, Reflexos de Ladrão na mesa |

## Testes

`packages/rules-engine/tests/rogue.test.ts` (8 casos):

- dados do Furtivo por nível;
- Furtivo só em arma de acuidade;
- ações;
- Evasão a partir do 7º;
- Talento Confiável com d20 = 3 (vale 10 no 11º, não vale no 10º);
- CD e Golpes Sujos no 14º;
- pendências no 20º.
