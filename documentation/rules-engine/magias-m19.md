# Magias (marco M19)

## Catálogo (`content-srd/src/{2014,2024}/spells.ts` e `casting.ts`)

O catálogo é gerado por `tools/gen-spells.py` a partir de duas fontes:

- **Mecânica e texto em inglês do SRD** (5e-database): círculo, escola, tempo de conjuração, alcance, componentes, duração, Concentração, Ritual, listas de classe, ataque, resistência, dano e cura.
- **Nome em português do LdJ de cada edição:** `tools/pt14_dict.py` (319 magias, conferidas nas listas de magias de classe do LdJ 2014) e `tools/pt24_dict.py` (117 nomes que mudaram em 2024, conferidos na lista e no índice do LdJ 2024; o resto repete 2014).

Nenhum texto dos livros entra no app. A descrição exibida é o texto do SRD em inglês (CC-BY-4.0), mostrado só quando o jogador pede, como ele decidiu. Os dados mecânicos aparecem em português: o gerador converte tempo, alcance e duração. Pés viram metros como nos livros: 1,5 m a cada 5 pés, e 1 milha vira 1,5 km.

|                      | 2014       | 2024                         |
| -------------------- | ---------- | ---------------------------- |
| Magias               | 319        | 339                          |
| Com dano tabelado    | 63         | 89                           |
| Com cura tabelada    | 6          | 5                            |
| Escola "Conjuration" | Conjuração | Invocação (nome do LdJ 2024) |

### Correções e limites das fontes

- **Proteção contra o Bem e o Mal (2024):** o 5e-database marca "concentration: false", mas a duração diz Concentração, como no livro. O gerador usa a duração.
- **2024 sem campos de dano em nível superior:** o 5e-database 2024 só traz o dano no círculo base. O gerador lê "increases by XdY for each spell slot level above N" do texto do SRD e calcula a tabela. Curar Ferimentos fica 2d8, 4d8, 6d8…, Palavra Curativa 2d4, 4d4…, como no LdJ 2024.
- **Valores que não são dados** ("20" do Guardião da Fé, "4d6 OR 5d6" da Coluna de Chamas, "70" de Curar) não entram na tabela. O app mostra a descrição, e o jogador rola pela bandeja.
- **Ajuda e Vida Falsa** não contam como cura: aumentam o máximo de PV ou dão PV temporários.
- **Magias com dois tipos de dano** (Tempestade de Gelo, Chuva de Meteoros, Coluna de Chamas): só o primeiro tipo entra na tabela; o segundo está na descrição (B-20).

## Conjuração por classe (`casting.ts`)

As tabelas vêm do SRD de cada edição: truques, magias conhecidas ou preparadas e espaços do 1º ao 9º círculo, níveis 1 a 20.

| Quantas magias                        | 2014                                              | 2024                        |
| ------------------------------------- | ------------------------------------------------- | --------------------------- |
| Bardo, Feiticeiro, Patrulheiro, Bruxo | **conhecidas**, pela tabela                       | **preparadas**, pela tabela |
| Clérigo, Druida, Mago                 | **mod. + nível**, mínimo 1                        | idem                        |
| Paladino                              | **mod. + metade do nível** (para baixo), mínimo 1 | idem                        |
| Começa a conjurar                     | Paladino e Patrulheiro no 2º nível                | todos no 1º nível           |

A explicação do limite mostra cada parcela. Exemplo: Druida 2014 = Sabedoria +4, Nível de Druida +5.

## Regras aplicadas (conferidas nos dois LdJ: cap. 10 de 2014, cap. 7 de 2024)

| Regra                    | Como o app aplica                                                                                                                                                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CD e ataque de magia     | CD = 8 + proficiência + modificador; ataque = proficiência + modificador. Exaustão de 2024 subtrai do ataque, e condições dão vantagem ou desvantagem, como nos outros ataques                                                                                              |
| Lista da classe          | só se adiciona magia da lista da classe, de um círculo que a classe já conjura (pelo nível **na classe**). Truques têm limite próprio e não contam nas preparadas                                                                                                           |
| Preparar                 | nas classes que preparam, a magia pode ficar na lista sem estar preparada (o grimório do Mago). Preparar acima do limite é recusado, com o limite na mensagem                                                                                                               |
| Conjurar                 | precisa estar pronta: truque, magia conhecida ou preparada. Gasta um espaço do círculo escolhido, que precisa ser igual ou maior que o da magia. Sem espaço, o app recusa                                                                                                   |
| Nível superior           | o dano e a cura usam a tabela do círculo do espaço. Truques crescem pelo **nível do personagem** (5, 11, 17)                                                                                                                                                                |
| Magia de Pacto (Bruxo)   | espaços próprios, todos do mesmo círculo (o do pacto), separados da Conjuração. Voltam no **descanso curto** e no longo                                                                                                                                                     |
| Descanso longo           | devolve todos os espaços. O curto devolve só os de pacto. A prévia do descanso mostra os espaços                                                                                                                                                                            |
| Ritual                   | +10 minutos, sem espaço. **2014:** só Bardo, Clérigo, Druida e Mago (característica Conjuração de Ritual), com a magia pronta; o Mago pode usar qualquer magia Ritual do grimório. **2024:** qualquer classe, com a magia preparada; o Mago, do grimório (Adepto de Ritual) |
| Concentração             | uma por vez: conjurar outra magia de Concentração encerra a primeira, e o app avisa **antes** de confirmar. Termina se o personagem ficar Incapacitado (inclusive Atordoado, Paralisado, Petrificado, Inconsciente) ou cair a 0 PV                                          |
| Teste de Concentração    | ao sofrer dano concentrado, o app pede a resistência de Constituição: CD 10 ou metade do dano, o maior (2024: no máximo 30). Rolar pelo app usa a resistência da ficha, com condições; também dá para dizer "passei" ou "falhei"                                            |
| Armadura sem treinamento | impede conjurar nas duas edições ("Conjuração e Armaduras", LdJ 2024 p. 235; cap. 5 do LdJ 2014). A aba Magias avisa e o motor recusa                                                                                                                                       |
| Recuperação Arcana       | Mago, uma vez por descanso longo, ao terminar um descanso curto: espaços com soma de círculos até metade do nível de Mago (para cima), nenhum de 6º ou mais                                                                                                                 |
| Incapacitado             | não conjura (conjurar exige ação); a mensagem diz a condição                                                                                                                                                                                                                |

Multiclasse: com duas ou mais classes que conjuram, os espaços vêm da tabela de multiclasse (a do Mago no nível de conjurador combinado: classes completas + metade de Paladino e Patrulheiro; 2014 arredonda para baixo, 2024 para cima). O Bruxo continua com a Magia de Pacto à parte. O cenário 15 (M20) testa esse cálculo.

## Estado salvo (sem migração)

`spells` (magia, classe, preparada, favorita, anotação), `spellSlotsSpent` (gastos por círculo), `pactSlotsSpent` e `concentration`. Todos têm valor padrão, então fichas antigas continuam válidas.

## Interface

- **Aba Magias:**
  - CD e ataque com explicação e rolagem;
  - limites de truques e de magias, espaços com marcadores (cheio = disponível, vazado = gasto, sem depender só da cor) e gastar/devolver à mão;
  - Concentração em curso e Recuperação Arcana;
  - **Minhas magias** por círculo: conjurar (escolhe o espaço, ou Ritual), preparar, favoritar, detalhes e remover;
  - **Catálogo** com busca em português ou inglês e filtros por círculo, escola, lista da classe, Concentração e Ritual.
- **Detalhes:** dados mecânicos em português, o texto do SRD em inglês sob pedido e a anotação do jogador.
- **Depois de conjurar:** a CD da resistência, a rolagem de ataque de magia e o botão de dano ou cura já no círculo usado (ex.: "Rolar cura 4d8+4").
- **Modo de jogo:** espaços de magia, Concentração e magias favoritas, com conjurar direto.
- **Dano e cura:** depois de sofrer dano concentrado, aparece o teste de Concentração.

## Iniciado em Magia (B-21, 22/11/2026)

Regras conferidas no SRD 5.2 / LdJ 2024 e no LdJ 2014:

|                       | 2024                                                                                                                 | 2014                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Lista                 | Clérigo, Druida ou Mago (o antecedente já traz a lista: Acólito → Clérigo, Sábio → Mago…); repetível com outra lista | Bardo, Bruxo, Clérigo, Druida, Feiticeiro ou Mago                                      |
| Magias                | 2 truques e 1 magia de 1º círculo da lista                                                                           | 2 truques e 1 magia de 1º nível da lista                                               |
| Atributo              | Int, Sab ou Car, escolhido ao pegar o talento                                                                        | o da classe escolhida (Car: bardo, bruxo, feiticeiro; Sab: clérigo, druida; Int: mago) |
| A magia de 1º círculo | sempre preparada; uma vez sem espaço por descanso longo; também com os espaços que tiver (inclusive os de pacto)     | uma vez sem espaço, no nível mais baixo, por descanso longo                            |
| Ritual                | sim, se a magia tiver a marca Ritual                                                                                 | não (Ritual é característica de classe em 2014)                                        |

Como está no app:

- **Motor:** o talento tem `spellGrant` no conteúdo. Cada vez que o personagem tem o talento vira um "conjurador de talento" em `sheet.spellcasting.classes` (com `feat` preenchido), **depois** das contas de espaços — não muda a tabela de espaços nem a multiclasse. As magias ficam em `state.spells` com `classId` = a chave do talento (`magic-initiate`, ou a escolha que deu o talento, ex.: `fighter-feat-4`). A lista e o atributo ficam em `state.featSpells` (`setFeatSpells`); trocar a lista tira as magias da lista anterior.
- **Conjuração sem espaço:** recurso `<chave>-free-cast` (1 uso, volta no descanso longo), que aparece com os outros recursos e na prévia do descanso. `castSpell` aceita `free: true/false`; sem valor, usa a grátis se ainda tiver.
- **Fichas antigas:** faltar a lista ou o atributo é **aviso** (`feat-spells-missing`), não erro — a ficha salva e a aba Magias pede a escolha.
- **Tela:** a escolha aparece no painel de conjuração da aba Magias e na escolha de magias (criação e subir de nível). No catálogo, "Adicionar para" lista o talento. Ao conjurar a magia de 1º círculo: "Sem espaço (1 por descanso longo)" ou "Com espaço" (2024).

## Testes

- Motor: `rules-engine/tests/spells.test.ts`, com o cenário 14 completo e os itens de Ritual, armadura, Recuperação Arcana e ataque com condição; `rules-engine/tests/feat-spells.test.ts` (Iniciado em Magia nas duas edições).
- Interface: `features/spells/spells.test.tsx`, com o cenário 14 pela tela e o bloqueio por armadura; `features/spells/featSpells.test.tsx` (Iniciado em Magia pela tela).
- Ponta a ponta: o app real cria um Mago 2014, copia Mísseis Mágicos para o grimório, prepara e conjura, e o espaço gasto é gravado no banco.
