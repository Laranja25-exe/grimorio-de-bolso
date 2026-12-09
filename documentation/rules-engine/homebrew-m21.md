# Homebrew e ajustes manuais (marco M21)

Prompt mestre §16: permitir personalização, **avisar quando ela foge da regra oficial** e identificar claramente a origem de cada valor: Oficial D&D 2014, Oficial D&D 2024, Homebrew ou Ajuste manual.

## O que existe

| Peça                        | Onde                                              | Como funciona                                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Item Homebrew**           | Inventário → Item personalizado → Efeitos         | Efeitos numéricos (ex.: +1 na CA) que valem com o item **equipado** e, se ele exige sintonia, **sintonizado**                                                                                 |
| **Característica Homebrew** | Características → Homebrew e ajustes manuais      | Nome, descrição, efeitos numéricos e **usos** opcionais. Os usos entram no painel de Recursos e seguem as regras de descanso: só o longo recupera, ou também o curto, como o jogador escolher |
| **Ajuste manual**           | Características → Bônus e penalidades manuais     | Bônus ou penalidade avulsa num valor, com o motivo ("bênção do mestre")                                                                                                                       |
| **Sobrescrita**             | Características → Sobrescrever valores calculados | PV máximos, CA, Iniciativa e Deslocamento. O valor oficial **continua calculado** e aparece ao lado; "Voltar ao cálculo" desfaz                                                               |

### Valores que efeitos e ajustes podem mudar

CA, Iniciativa, Deslocamento (digitado em metros, de 1,5 em 1,5; o motor guarda em pés), PV máximos, cada atributo, todas as resistências ou uma delas, cada perícia, ataques, dano, CD de magia e ataque de magia.

- **Atributo:** entra antes dos modificadores, então tudo que depende dele muda junto. Por exemplo, +2 de Força muda Atletismo e os ataques.
- **Perícia:** soma também no valor passivo (Percepção, Investigação e Intuição passivas).
- **Ataque e dano:** valem para todas as armas e para o ataque desarmado.
- **Deslocamento zerado** por uma condição (Agarrado, Impedido…) continua zero. O bônus não "solta" o personagem.

## Como a origem aparece

- Na explicação de cada valor, cada linha mostra a sua origem: "Anel caseiro — Homebrew" com a marca **Homebrew**, ou "Ajuste manual: bênção do mestre" com a marca **Ajuste manual**. As marcas são texto, não só cor.
- Abaixo da tabela, o app lembra que o resto é regra oficial: "As demais origens são regras oficiais (D&D 2014)".
- Um valor sobrescrito mostra **"50 (Ajuste manual)"** na ficha e "O valor oficial seria 44" na explicação.

## Avisos (sem bloquear)

Os avisos aparecem no topo do painel Homebrew e na lista de avisos da ficha. Nenhum deles bloqueia a gravação: a personalização foi autorizada pelo jogador.

- `manual-override`: "PV máximos: 50 (Ajuste manual) — o valor oficial seria 44."
- `homebrew-in-use`: "Fora das regras oficiais: Anel caseiro — Homebrew; Ajuste manual: bênção do mestre."

## Estado salvo (sem migração)

- `homebrew.features`, `homebrew.adjustments` e `homebrew.overrides`.
- `effects` nos itens personalizados.

Todos têm valor padrão vazio, então fichas antigas continuam válidas. Uma característica removida leva junto os usos gastos do seu recurso.

## Limites

- Efeitos Homebrew são números. Vantagem, resistência a dano e coisas parecidas ficam na descrição, e o jogador aplica. Isso combina com a pendência B-12 (vantagens que não são números).
- A sobrescrita vale para os quatro valores principais. Os outros mudam por ajuste manual, que mantém a explicação do cálculo.
- Os PV máximos Homebrew entram depois da metade da Exaustão de 2014. Sobrescrever ignora a Exaustão: o valor digitado é o que vale.

## Testes

- Motor: `rules-engine/tests/homebrew.test.ts` (11 testes). Cobre o cenário 16:
  - anel +1 de CA, que faz Aldric ir de 19 para 20, com e sem sintonia;
  - PV máximos sobrescritos para 50 contra os 44 oficiais, e desfazer;
  - "Sopro de gelo" com 2 usos por descanso longo: o descanso curto não recupera, o longo recupera.

  Também cobre atributo com efeito em cascata, perícia mais passiva, iniciativa, ataque e dano, e deslocamento com condição.

- Interface: `features/homebrew/homebrew.test.tsx` faz o cenário 16 pela tela.
- Ponta a ponta: o app real sobrescreve os PV máximos de Merlin, mostra o aviso e volta ao cálculo (14/14 passos).
