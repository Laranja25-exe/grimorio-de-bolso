# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento semântico.

## [Não lançado]

## [1.0.0] — 09/12/2026

Primeira versão pública do **Grimório de Bolso**: fichas de D&D 5e (2014 e 2024) para Windows, com as 12 classes completas, combate, magias, inventário, dados 3D, criptografia, backups e atualização assinada. Projeto de fã, não oficial.

- Interface de Livros: o convite é para importar PDFs que o usuário pode usar (SRD, terceiros, homebrew).

### 0.5.27

- O app passa a se chamar **Grimório de Bolso**: na janela, no instalador, no PDF da ficha, nos relatórios e no README. "D&D" é marca da Wizards of the Coast, e o projeto é de fã, não oficial.
- A pasta de dados, o formato dos backups e o das fichas exportadas não mudam: personagens, backups e fichas antigas continuam valendo.

### 0.5.26

- Mago completo nas duas edições: Maestria de Magias e Assinatura Mágica (escolha das magias e conjuração sem espaço), Recuperação Arcana, Ritual pelo grimório e Memorizar Magia marcados como aplicados.
- Evocação: Evocação Potencializada soma a Inteligência no dano, Truque Potente avisa a metade do dano, Sobrecarga deixa o dano no máximo e calcula o dano em você a partir do 2º uso, e o Versado em Evocação (2024) aumenta o grimório.

### 0.5.25

- O dado do quadro de rolagem não mostra mais o número enquanto os dados 3D ainda rolam.
- Recipiente quebrado: os cacos caem menores e ficam espalhados ao pé do recipiente, em vez de um monte por cima do outro. Na Forja a gaiola de ferro fica de pé, como uma lanterna com o vidro quebrado.

### 0.5.24

- O resultado da rolagem (total, chips e aviso de crítico/falha) só aparece quando os dados 3D param.
- Telas estreitas: barra do topo, cabeçalho da ficha, painel de rolagem, descansos e seletores quebram linha em vez de espremer palavras.

### Visual (0.5.23)

- Dados 3D de verdade por cima da ficha (física, sombra, quicando), com a biblioteca dice-box-threejs (MIT, empacotada, offline). O número é sorteado pelo app; o dado só cai mostrando esse número. Agora é a animação padrão; sem WebGL, volta para os dados em SVG.
- Fornalha e velas do cabeçalho não cobrem mais as abas.
- Descansos e "Subir de nível" com a mesma altura; em painel estreito ficam um embaixo do outro.
- Testes de resistência sem o ícone de dado.
- Manobras: uma linha por manobra, com ícone, nome e o botão "Usar · d8" à direita.

### Corrigido (0.5.22)

- Dano, cura e qualquer outra alteração não gravavam ("Algo deu errado: …") quando a ficha já tinha uma pendência antiga, como uma escolha de subclasse que chegou depois com o livro. Agora só um erro novo impede de gravar; as pendências antigas continuam avisadas na ficha.
- Bordas: painéis vizinhos não se sobrepõem mais (espaço entre eles e cantos menores). As engrenagens da Forja giram devagar.
- Aba Combate: painel "Testes de resistência" com os seis testes, cada um rola ao tocar (também na ficha em blocos).
- Rolagem sem dados (dano fixo, como o ataque desarmado): o quadrinho mostra "valor fixo, sem dados" em vez de ficar vazio.

### Visual (0.5.21)

- Bordas novas na ficha temática, uma por pacote: prata com runas andando (Arcano), galho com cipó, folhas e flores nos cantos (Bosque), ferro com rebites e fornalha (Forja), pedra com caveiras e velas de monstros (Cripta). Cantos, topo e base ficam em cima da linha.
- Recipiente de PV: o líquido ondula, sobe bolhas e desce devagar; o vidro racha a cada quarto de vida perdido e a cada falha contra a morte, costura em dourado a cada sucesso e estilhaça com três falhas (na Forja a gaiola fica de pé). Antes o líquido pulava porque o desenho era refeito a cada golpe.
- Aba Combate única: o antigo "Modo de jogo" saiu; Ataques, Dano e cura, Condições, magias favoritas, Combate, Recursos e Manobras ficam nela. O atalho do modo de jogo agora abre a aba Combate.
- Cabeçalho: Iniciativa, Deslocamento, Proficiência e Percepção passiva viraram selos com ícone.
- Ícones das características do livro escolhidos pelo nome (sem repetir as espadas cruzadas em tudo).
- "Resistência de Destreza para metade" virou três botões (Não pedida, Passou, Falhou).
- Dados animados para todos os tipos (d4 a d20; d100 vira dois d10) e opção "Animação dos dados": 3D por cima da ficha, no quadrinho de rolagem ou sem animação (fica salva no perfil).

### Corrigido (0.5.20)

- Equipamento inicial: com alguma escolha "à sua escolha" faltando, o personagem era criado sem os itens, sem aviso. Agora isso é uma pendência na Revisão e o "Criar" só libera escolhendo ou marcando "pular".
- Vantagem e desvantagem: o seletor só valia para os botões 🎲 de perícias e testes. Agora vale também para ataque, iniciativa do combate, teste de concentração e teste contra a morte.
- Talentos (regra opcional 2014): o quadro fica fechado em Características; cada nível tem uma lista suspensa e o resumo do talento aparece logo abaixo.
- Características na ficha temática: o texto do livro aparece direto (três linhas e "Ler tudo"), sem o botão "Texto do livro: …" em cada item; talentos mostram o resumo do app.

### Versão 0.5.19 — Bruxo completo; Invocações com mecânica (06/12/2026)

- **Invocações Místicas do seu Livro do Jogador agora fazem efeito:** Explosão Agonizante soma o Carisma ao dano da Rajada Mística; Visão Diabólica dá visão no escuro de 36 m; Influência Enganadora dá Enganação e Persuasão; as invocações de magia "à vontade" (Armadura de Sombras, Vigor Abissal/Ínfero, Máscara das Muitas Faces, Passo Ascendente…) deixam a magia sempre preparada. As que dependem da cena ficam marcadas "você aplica na mesa".
- **Metamagia:** se você leu o Livro do Jogador, a lista do livro não aparece mais repetida ao lado da do app (fica só a que tem os botões e os custos).
- **2014:** Dádiva do Pacto (Corrente deixa Convocar Familiar preparada), Mestre Místico (recupera todos os espaços de pacto). **2024:** Astúcia Mágica (metade dos espaços de pacto, para cima), Contatar Patrono, Mestre Místico (a Astúcia recupera todos).
- **Corruptor / Ínfero:** Bênção (Carisma + nível de PV temporários direto na ficha), Sorte (+1d10), Resistência (escolha o tipo de dano na ficha; em 2024 sem Energético), Lançar no Inferno (10d10 em 2014; 8d10 com salvaguarda de Carisma em 2024).

### Versão 0.5.18 — Feiticeiro completo (05/12/2026)

- **Fonte de Magia:** um quadro nas Ações de classe com os Pontos de Feitiçaria e dois botões: "Espaço → pontos" (o círculo vira pontos, sem passar do máximo) e "Pontos → espaço" (2/3/5/6/7 pontos até o 5º círculo; em 2024 com o nível mínimo de Feiticeiro de cada círculo). O espaço criado recupera um espaço gasto daquele círculo.
- **Metamágica/Metamagia:** as opções viram escolhas (2014: 2 no 3º, +1 no 10º e 17º; 2024: 2 no 2º, +2 no 10º e 17º) e a escolhida aparece como ação com o custo em pontos. Magia Duplicada 2014: você digita o círculo.
- **Restauração Mística (2014, 20º):** 4 pontos de volta em cada descanso curto. **Restauração Feiticeira (2024, 5º):** até metade do nível, uma vez por descanso longo, já na prévia do descanso.
- **2024:** Feitiçaria Inata (Ação Bônus, 2 usos) e Feitiçaria Encarnada (2 pontos).
- **Dracônica:** Presença Dracônica (5 pontos, CD), Afinidade Elemental (2014: resistência gastando 1 ponto; 2024: resistência ao tipo escolhido na ficha), Asas de Dragão (2024: uso do descanso longo ou 3 pontos), Companheiro Dracônico.

### Versão 0.5.17 — Ladino completo; Evasão de verdade (05/12/2026)

- **Ataque Furtivo:** botão na linha de armas de acuidade ou à distância, com os dados certos para o nível (1d6 a 10d6).
- **Ação Ardilosa** (Disparada, Desengajar, Esconder), **Esquiva Sobrenatural**, **Golpe de Sorte**, **Mãos Rápidas / Mão Leve** e **Mira Firme (2024)** nas Ações de classe.
- **Talento Confiável:** em perícia proficiente, um d20 abaixo de 10 conta como 10 (a rolagem mostra o valor original).
- **Golpe Astuto e Golpes Sujos (2024):** Envenenar, Tropeço, Retirada, Aturdir, Nocaute, Obscurecer e Ataque Escondido, cada um com o custo em dados e a CD (8 + Destreza + proficiência).
- **Evasão (Ladino, Monge, Caçador):** o painel de dano ganhou "Resistência de Destreza para metade" (passou/falhou). Com Evasão, passar zera o dano e falhar corta pela metade; sem Evasão, passar corta pela metade.
- **Furtividade Suprema (2014):** lembrete de vantagem em Furtividade movendo até metade do deslocamento.

### Versão 0.5.16 — Patrulheiro completo (05/12/2026)

- **2014 (regras oficiais do SRD 5.1):** escolha de inimigo favorito (com idioma) no 1º, 6º e 14º e de terreno favorito no 1º, 6º e 10º; Consciência Primitiva gasta o espaço que você escolher; Desaparecer como Ação Bônus. O seu Livro do Jogador traz o "Patrulheiro Revisado" (uma variante), por isso o app segue o oficial.
- **Caçador (2014):** Presa do Caçador, Táticas Defensivas, Ataque Múltiplo e Defesa de Caçador Superior viram escolhas; a opção escolhida aparece como ação, reação ou dano extra (Assassino de Colossos +1d8). Vontade de Ferro dá vantagem contra ficar amedrontado.
- **Guardião 2024:** Marca do Predador sempre preparada e 2–6 conjurações sem espaço; Errante (+3 m sem Armadura Pesada); Incansável (1d8 + Sabedoria de PV temporários direto na ficha); Véu da Natureza. Caçador: Presa do Caçador, Táticas Defensivas e Defesa do Caçador Superior.

### Versão 0.5.15 — Paladino completo (04/12/2026)

- **Destruição Divina (2014):** escolha o círculo do espaço e marque "corruptor ou morto-vivo"; a ficha gasta o espaço e rola 2d8 + 1d8 por círculo acima (até 5d8, +1d8 no bônus).
- **Destruição do Paladino (2024):** Destruição Divina sempre preparada e uma vez por descanso longo sem espaço.
- **Cura pelas Mãos / Mãos Consagradas:** você escolhe quantos pontos gastar (e se a cura é em você); doença/veneno (2014) ou Envenenado (2024) custa 5. Toque Restaurador (2024) também.
- **Sentido Divino**, **Toque Purificador**, **Expulsar o Profano**, **Repudiar Inimigos**, **Arma Sagrada**, **Halo/Resplendor Sagrado** e **Montaria Fiel** nas Ações de classe, com usos e CD.
- **Destruição Divina Aprimorada (2014) e Golpes Radiantes (2024):** o +1d8 radiante entra sozinho no dano corpo a corpo a partir do 11º.
- **Aura de Coragem e Aura de Devoção:** você fica imune a Amedrontado e Enfeitiçado (os aliados na aura ficam com a mesa).

### Versão 0.5.14 — Monge completo (04/12/2026)

- **Chi (2014) e Foco (2024) nas Ações de classe:** Rajada/Torrente de Golpes, Defesa Paciente e Passo do Vento, com o gasto e a Ação Bônus. Em 2024, as versões sem Foco (Desengajar, Correr) e o Foco Aprimorado no 10º (três golpes, PV temporários). A CD de Chi/Foco aparece em quem pede salvaguarda.
- **Reações:** Defletir Projéteis/Ataques com o total certo (1d10 + Destreza + nível), redirecionar (2024) e Queda Lenta (5 × nível).
- **Golpe/Ataque Atordoante**, **Palma Vibrante** (começar e encerrar, 10d10 ou 10d12) e **Corpo Vazio** / **Defesa Superior**, com o custo em pontos.
- **Metabolismo Incomum (2024):** ao usar, a ficha cura você e devolve todos os Pontos de Foco.
- **Autoaperfeiçoamento (2014)** e **Foco Perfeito (2024)** ao rolar iniciativa.
- **Integridade Corporal:** a cura entra direto nos seus PV.
- **Pureza Corporal:** imune a Envenenado e a dano venenoso. **Alma de Diamante / Sobrevivente Disciplinado:** rolar de novo gastando um ponto.
- Evasão, Golpes de Chi/Potencializados, Movimento Acrobático, Tranquilidade e Passo Veloz ficam marcados como "você aplica na mesa".

### Versão 0.5.13 — Subclasses do Xanathar e do Tasha; círculos de druida (04/12/2026)

- **Leitura dos suplementos:** o app agora acha as subclasses do Guia de Xanathar e do Caldeirão de Tasha (antes, só as dos Livros do Jogador). São 26 subclasses do Xanathar e 26 do Tasha, com o nível de cada característica e as tabelas de magias.
  - Títulos e palavras partidos pelo PDF são remontados com as palavras do próprio livro.
  - Os suplementos são reconhecidos como 2014 pelo nome, mesmo quando a tradução usa termos de 2024.
- **Círculo dos Sonhos:** Bálsamo da Corte de Verão (você escolhe quantos d6 gastar, até metade do nível, e ganha os PV temporários por dado), Caminhos Ocultos e Caminhante dos Sonhos nas Ações de classe.
- **Círculo do Pastor:** Silvestre; Espírito Totêmico (Urso, Falcão, Unicórnio) com os PV certos para o nível; Chamado de Fidelidade.
- **Círculo dos Esporos:** magias de círculo; Aura de Esporos com o dado certo para o nível e a CD; Entidade Simbiótica gasta Forma Selvagem e já põe os PV temporários na ficha; Infestação Fúngica; imunidades do Corpo Fúngico.
- **Círculo das Estrelas:** Orientação e Raio Guiador sempre preparadas, Raio Guiador grátis (usos = bônus de proficiência), Forma Estelar com Arqueiro e Cálice (1d8 ou 2d8 + Sabedoria), Presságio Cósmico.
- **Círculo do Fogo Selvagem:** magias de círculo, Invocar Espírito (2d6 de fogo, CD), Vínculo Aprimorado, Cauterizar Chamas, Renovação Ardente.
- **Motor:** recursos com usos iguais ao bônus de proficiência; ações sem limite de usos; dado que cresce por nível; dados à escolha.

### Versão 0.5.12 — Feras dos seus livros e Círculo da Lua (04/12/2026)

- **Trilha da Forma Selvagem:** o painel mostra, nível a nível, o ND máximo, voo, natação e formas conhecidas, com o degrau atual marcado.
- **"Posso virar agora" e "Vem depois":** duas listas separadas. Em "Vem depois" cada fera diz em que nível libera (ou que não libera) e por quê. Filtros por movimento (nada, voa, escala, cava) e comparação com a sua CA e PV.
- **Feras do Manual dos Monstros e do Guia de Volo:** ao "ler o livro" no app, as feras que não estão no conteúdo aberto entram na Forma Selvagem, com a etiqueta "do seu livro". O texto fica só no seu computador.
- **Círculo da Lua (2014, do seu Livro do Jogador):**
  - Forma Selvagem como Ação Bônus e "Curar na forma" gastando um espaço de magia (1d8 por círculo);
  - ND 1 no 2º nível e nível ÷ 3 a partir do 6º, mantendo as regras de voo e natação;
  - elementais do ar, terra, fogo e água no 10º, gastando dois usos;
  - Mil Formas deixa Alterar-se sempre preparada; Ataque Primordial fica para a mesa.
- **Banco da biblioteca:** migração 6 aceita feras dos livros, sem mexer no que já existe.

### Versão 0.5.11 — Druida completo e Forma Selvagem (04/12/2026)

- **Forma Selvagem de verdade.** Na aba Combate você procura a fera e clica em "Assumir". Na forma, a ficha passa a usar a FOR, DES e CON da fera, a CA, o deslocamento e os ataques dela.
  - **2014:** os PV da forma ficam separados. O dano sai primeiro deles e, se zerarem, você volta e o excesso passa para os seus PV.
  - **2024:** você escolhe as formas conhecidas e ganha PV temporários iguais ao nível.
  - **Limites:** a ficha respeita o ND máximo e as regras de voo e natação de cada nível.
- **Feras do SRD:** 87 (2014) e 83 (2024), com nome em português.
- **Druida 2024:**
  - Companheiro Selvagem, Auxílio da Terra e Santuário Natural nas Ações de classe;
  - Ressurgimento Selvagem;
  - Fúria Elemental: Ataque Primal ou Conjuração Poderosa;
  - Arquidruida.
- **Proteção Natural:** imunidade a Envenenado; em 2024, mais a resistência pelo terreno.
- **Truque Adicional do Círculo da Terra (2014).**

### Versão 0.5.10 — Clérigo completo (04/12/2026)

- **Canalizar Divindade** nas Ações de classe:
  - Expulsar Mortos-Vivos, com a CD de magia e o ND que é destruído em cada nível;
  - Centelha Divina (2024), com o dado certo para o nível;
  - Fulminar Mortos-Vivos (2024);
  - Preservar a Vida, com o total para dividir.
- **Intervenção Divina:** em 2014 rola d100 e diz se a divindade interveio; em 2024 é um uso por descanso longo.
- **Cura do Domínio da Vida:**
  - Discípulo da Vida (+2 + círculo);
  - Cura Suprema (dados no máximo);
  - aviso do Curandeiro Abençoado.
- **Golpe Divino:** opção de dado extra nos ataques com arma.
- **Golpes Abençoados (2024):** Golpe Divino ou Conjuração Poderosa.
- **Taumaturgo (Clérigo 2024)** e **Xamã (Druida 2024):** ganham o truque a mais.
- **Idioma Druídico (2024):** Falar com Animais fica sempre preparada.

### Versão 0.5.9 — Bardo completo (04/12/2026)

- **Ações de classe:** bloco novo na aba Combate. Cada ação gasta o uso, ocupa a ação bônus ou a reação no combate e rola o dado quando precisa. No Bardo:
  - Dar Inspiração de Bardo;
  - Palavras de Interrupção;
  - Perícia Inigualável. Em 2024 ela pergunta se deu certo antes de gastar.
- **Dado de Inspiração** por nível: d6, d8, d10 e d12.
- **Inspiração Superior:** volta sozinha ao rolar iniciativa.
- **Fonte de Inspiração 2024:** dá para trocar um espaço de magia por um uso.
- **Canção do Descanso (2014):** aparece no descanso curto.
- **Palavras de Criação (2024):** as duas Palavras de Poder ficam sempre preparadas.
- "Conjuração" não aparece mais como pendente em nenhuma classe.

### Versão 0.5.8 — Bárbaro completo (04/12/2026)

- **Fúria de verdade:** na aba Combate, "Entrar em Fúria" gasta um uso e ocupa a ação bônus. Enquanto ela dura:
  - o Dano de Fúria entra nos ataques;
  - a resistência a concussão, cortante e perfurante vale sozinha;
  - testes e resistências de Força têm vantagem;
  - não dá para conjurar.

  Ela termina com armadura pesada, a 0 PV, no fim do tempo ou num descanso.

- **Ataque Descuidado / Imprudente:** botão em combate que dá vantagem nos ataques com Força na rodada.
- **Crítico Brutal (2014)** e **Golpe Brutal (2024)**:
  - o Crítico Brutal soma os dados a mais no crítico;
  - o Golpe Brutal é uma opção no ataque que troca a vantagem por +1d10 (ou 2d10) e mostra os efeitos que dá para escolher.
- **Fúria Implacável:** ao cair a 0 PV em Fúria, a ficha pede a resistência de Constituição com a CD certa (10, 15, 20…) e devolve 1 PV (2014) ou o dobro do nível (2024).
- **Força Indomável**, **Fúria Persistente** (2024: recuperar as Fúrias) e **Berserker**:
  - frenesi com Exaustão (2014) ou d6 extras (2024);
  - Amedrontado e Enfeitiçado suspensos ou encerrados;
  - CD da Presença Intimidante.
- Corrigido: o Golpe Poderoso do Mestre de Armas Grandes era aplicado duas vezes no ataque.
- Corrigido: o "Rodada N" desmontava na ficha temática.

### Versão 0.5.7 — Resistências, cobertura e ataque de oportunidade (04/12/2026)

- **Tipo de dano:** em "Dano e cura" dá para escolher o tipo (fogo, veneno, cortante…). Resistência corta pela metade, vulnerabilidade dobra, imunidade zera, e aparece a conta antes de confirmar ("9 → 4").
- **Defesas das regras:** a resistência do Draconato (pelo ancestral), do Anão (veneno), do Tiferino (fogo) e das linhagens de 2024 entram sozinhas. A Fúria aparece como caixinha "em Fúria" na hora do dano. Petrificado dá resistência a tudo.
- **Defesas anotadas:** na aba Combate, "Anotar defesa" para as que vêm de magias, itens ou do mestre. Entram na conta do mesmo jeito e podem ser removidas.
- **Cobertura:** meia (+2) e três quartos (+5) somam na CA e na resistência de Destreza; volta a "nenhuma" quando o combate termina.
- **Ataque de oportunidade:** durante o combate, as armas corpo a corpo e o desarmado ganham o botão "Oportunidade", que gasta a reação e rola o ataque.

### Versão 0.5.6 — Guerreiro completo (04/12/2026)

- **Combate com Armas Grandes:** em 2014, 1 e 2 no dano rolam de novo; em 2024, contam como 3. Vale nas armas a duas mãos.
- **Combate com Duas Armas:** com duas armas leves aparece o ataque da mão inábil (ação bônus), e com o estilo ele soma o modificador ao dano.
- **Ataque Extra:** "Ação de Ataque: 2 ataques" (3 no 11º e 4 no 20º do Guerreiro), também para Bárbaro, Monge, Paladino e Patrulheiro.
- **Mestre de Armas Grandes (2014):** botão "−5 no ataque, +10 no dano" nas armas pesadas.
- **Mestre da Batalha** (do seu livro): Dados de Superioridade (d8, d10 no 10º, d12 no 18º) e CD das manobras. As manobras escolhidas viram botões "Usar" na aba Combate, que gastam e rolam o dado. O Estudioso da Guerra pede a ferramenta (e a perícia em 2024).
- **"Você aplica na mesa":** lista nova para o que depende do mestre ou da cena (Mente Tática, Ataques Estudados, Conheça Seu Inimigo, Sobrevivente…). Sai de "Ainda sem efeito aplicado".
- Retomar o Fôlego e Estilo de Luta não aparecem mais como pendentes: já funcionavam.

### Versão 0.5.5 — Equipamento inicial (23/11/2026)

- Cada classe e cada antecedente do SRD tem o equipamento inicial do Livro do Jogador:
  - **2024:** as opções A/B (o Guerreiro tem A/B/C), a última só em ouro.
  - **2014:** as escolhas (a)/(b), ou a riqueza inicial da classe no lugar, com botão "Rolar".
- **Criação:** passo novo "Equipamento". O que estiver escolhido entra na ficha ao criar.
- **Inventário:** botão "Equipamento inicial…" para quem já foi criado. Os itens se somam ao que já está lá.
- Pacotes entram abertos e nada vem equipado.
- Itens "à sua escolha" (arma marcial, instrumento, símbolo sagrado…) aparecem numa lista.
- Conferido com os livros em português. Corrigidos cinco pontos em que o banco do SRD divergia (aljava do Ladino e do Patrulheiro 2014, instrumento do Bardo e lança do Feiticeiro 2024, kit do Acólito 2014).
- O catálogo de 2024 ganhou o Livro de Magias.

### Versão 0.5.4 (23/11/2026)

- Retrato vivo, cor da pálpebra:
  - **"Pegar da imagem" virou conta-gotas:** clique no botão e depois num pedaço de pele na imagem, e a cor dali vira a da pálpebra. A imagem ganha uma borda tracejada enquanto ele está ligado.
  - Antes, o botão escolhia a cor sozinho e não deixava escolher o lugar. Isso continua no botão **"Automático"**.

### Versão 0.5.3 — Enquadrar retrato (23/11/2026)

- **Enquadrar…** (ao lado de "Retrato vivo…"): escolhe que parte da imagem aparece no círculo. Arraste o quadrado e use "Aproximar"; pelo teclado, as setas movem.
  - Em imagens de corpo inteiro, o rosto agora pode ocupar o retrato, e a piscada e o balanço do retrato vivo passam a aparecer.
  - O enquadramento vale na ficha, na biblioteca e no PDF.
  - As marcas do retrato vivo acompanham o mesmo ponto da imagem.
  - Trocar a imagem volta ao quadrado central.
- Retrato vivo:
  - Avisa quando o rosto está pequeno e oferece "Aproximar o rosto…".
  - A cor da pálpebra vem só da pele em volta dos olhos (acima, abaixo e entre eles). Antes, ela pegava o cabelo quando a franja cobria os olhos.
  - A pálpebra fechada cobre o olho inteiro.

### Versão 0.5.2 (23/11/2026)

- A moldura da CA tem o material de cada visual: escudo de ferro com borda de latão na Forja, selo prateado com estrelas no Arcano, medalhão de pedra rachada na Cripta e fatia de tronco no Bosque.
- Botões Dano e Curar: fora do Bosque, o espinho e o broto viraram um coração rachado e um coração com cruz, na cor do visual.
- "Acerto crítico" na caixa de PV só aparece a 0 PV, com o nome "Foi crítico (2 falhas)". Só ali ele muda algo: um crítico em quem está caído conta 2 falhas nos testes contra a morte. Acima de 0 PV, o dano digitado já é o total, e o crítico do ataque é dobrado na rolagem de dano.

### Versão 0.5.1 — Momentos animados (23/11/2026)

- Nos quatro visuais com ficha própria (Bosque, Arcano, Forja e Cripta), a ficha agora reage ao que acontece, cada uma do seu jeito (folhas, estrelas, faíscas, chamas verdes):
  - **20 natural:** clarão, partículas e "Crítico!".
  - **1 natural:** véu vermelho e "Falha crítica".
  - **Dano e cura:** o frasco de PV brilha e o líquido desce ou sobe.
  - **Estável, Morreu e De volta!:** a ficha fica cinza enquanto o personagem está morto.
  - **Subir de nível:** "Nível N!".
- O dado mostra a soma "natural + bônus = total" quando para.
- O anel de Concentração gira em volta do retrato.
- Com "reduzir animações" nada disso aparece, e nenhuma animação decide resultado.

### Versão 0.5.0 (23/11/2026)

- **Correção:** Arcano Estelar, Forja Anã e Cripta não apareciam na tela Aparência para escolher (só dava para vê-los pela demonstração). Agora aparecem; e a cor de destaque escolhida nesses visuais usa sempre a versão para fundo escuro.

- **Correção:** ao subir de nível, as escolhas não oferecem mais o que o personagem já tem e não pode repetir. Exemplos: as manobras do Mestre da Batalha (7º, 10º e 15º nível) não mostram as já escolhidas; o Estilo de Luta Adicional do Campeão não mostra o estilo que ele já tem; e um talento não repetível não aparece de novo. Antes eles apareciam, e escolher um travava a subida de nível com erro.

- O app passa a se chamar versão **0.5.0** (todas as builds anteriores diziam 0.4.0, o que deixava instalar um instalador antigo sem perceber).
- A tela Sistema mostra também qual build está instalada: o código curto do commit e a data (ex.: "0.5.0 (build 944d173 de 23/11/2026)").

### Ícone novo (23/11/2026)

- O app ganhou o ícone definitivo: um selo de cera vermelho com um d20 gravado. Nos tamanhos pequenos (título da janela, listas) aparece uma versão mais simples do mesmo selo, com o dado maior, para continuar legível.

### Primeira abertura mais clara no Windows (23/11/2026)

- Na primeira abertura num computador, enquanto o Windows prepara o componente que mostra as telas, aparece uma janelinha "D&D Companion — Preparando o aplicativo…" em vez de nada. Ela some quando o app fica pronto e não aparece nas aberturas normais.
- A janela do app só aparece quando a tela está pronta, sem ficar em branco antes.

### Correções

- O CI no Windows voltou a passar: dois arquivos do retrato vivo tinham o mesmo nome, mudando só maiúsculas e minúsculas (o Windows não diferencia), e havia ajustes de lint e formatação.

### Organizar as abas e seções da ficha (22/11/2026)

- A tela Aparência tem agora a seção "Ficha: abas e seções". Nela você muda a ordem das abas (botões ↑ e ↓), esconde as que não usa (a Principal fica sempre) e esconde seções opcionais: o painel de rolagem, as habilidades no painel de magia, os valores passivos e "Ainda sem efeito aplicado".
- Vale para todas as fichas do perfil, aparece na hora e não muda nenhum valor. "Voltar ao padrão" desfaz tudo.

### Iniciado em Magia funcionando (22/11/2026)

- O talento Iniciado em Magia agora dá as magias de verdade, nas duas edições. Na aba Magias, você escolhe o atributo de conjuração (2024: Inteligência, Sabedoria ou Carisma) e, quando o talento não vem com a lista, a lista de magias. A ficha passa a mostrar a CD e o ataque do talento.
- **2024:** dois truques e uma magia de 1º círculo da lista. A magia fica sempre preparada, sai uma vez sem espaço por descanso longo e também com os seus espaços (até em círculo maior). Magias com a marca Ritual saem como Ritual.
- **2014:** dois truques e uma magia de 1º nível. O atributo é o da classe escolhida, e a magia sai uma vez por descanso longo, sem espaço.
- Ao conjurar, você escolhe "Sem espaço (1 por descanso longo)" ou "Com espaço". A conjuração grátis aparece nos recursos e volta no descanso longo.
- Fichas que já tinham o talento continuam abrindo e salvando: a aba Magias só pede a escolha que falta.
- A Arcana Mística do Bruxo já estava pronta desde 18/11, e a pendência B-21 foi fechada.

### Ficha em PDF com o visual de cada estilo (22/11/2026)

- Nova escolha "Visual do PDF" ao lado de "Salvar em PDF": Clássico, Bosque Ancestral, Arcano Estelar, Forja Anã ou Cripta. Ela começa no visual que você está usando.
- Cada visual leva para o papel as fontes e cores do estilo, uma moldura com os cantos do estilo em todas as páginas, o símbolo do estilo nos títulos, os atributos na moldura do estilo e o recipiente de PV com o líquido na altura dos PV atuais.
- O papel continua claro, para gastar pouca tinta, e o conteúdo é o mesmo do PDF clássico.

### Retrato vivo (22/11/2026)

- Novo botão "Retrato vivo…" (ao lado de "Trocar retrato"; na ficha temática, no menu "⋯"). Nele você marca os olhos e o pescoço na sua imagem, e o retrato passa a respirar, balançar a cabeça e piscar.
- O retrato reage ao personagem: com PV baixo respira mais rápido; caído fica de olhos fechados, com a cabeça tombada e respiração lenta; morto fica parado, de olhos fechados e cinza.
- Ajustes: força da respiração e do balanço, frequência da piscada (ou desligada) e a cor da pálpebra, que já vem da pele da imagem. Uma prévia mostra os quatro estados antes de salvar.
- Funciona em todos os visuais. Com "reduzir animações", o retrato fica parado, mas continua de olhos fechados e cinza quando caído ou morto.
- As marcações ficam na ficha e vão junto na exportação. Trocar a imagem desliga o retrato vivo, porque as marcas eram da imagem anterior.

### Fontes das pranchas (22/11/2026)

- Os títulos do Arcano Estelar, da Forja Anã e da Cripta agora usam as fontes das pranchas: Cinzel Decorative, Metamorphous e Pirata One; os nomes na Forja usam IM Fell English SC.
- As fontes ficam dentro do app (funcionam sem internet), com licença livre SIL Open Font License.

### Poção de PV própria em cada visual (22/11/2026)

- Cada visual tem o seu recipiente de PV: frasco de seiva com galhos (Bosque), fiala de cristal com tampa de estrela (Arcano), garrafa anã com gaiola de ferro (Forja) e garrafa em forma de crânio (Cripta).
- O funcionamento é o mesmo nos quatro: o líquido sobe e desce com os PV, os PV temporários ficam numa faixa por cima, o veneno deixa tudo verde e o vidro racha com PV baixo.

### Visuais Forja Anã e Cripta (22/11/2026)

- Dois novos estilos na tela Aparência, com a ficha temática das pranchas:
  - **Forja Anã:** ferro escovado com rebites de latão, cantoneiras de ferro, atributos em escudinho de metal, dado de aço com reflexo quente e PV em metal derretido.
  - **Cripta:** pedra fria, cantos de osso com caveira, atributos em medalhão de pedra, luz verde de alma, dado de osso e PV carmim.
- Todas as abas e funções são as mesmas do Bosque e do Arcano. O veneno continua deixando o PV verde em qualquer visual.
- Por dentro: novo gerador de pacotes (`scripts/theme-packs/mkpack.py`) monta as cores e as peças a partir da prancha.

### Visual Arcano Estelar (22/11/2026)

- Novo estilo "Arcano Estelar" na tela Aparência, com a ficha temática da prancha do Arcano: céu noturno, borda prateada dupla, cantos de arco com estrela dourada, atributos em selo rúnico, botões de gema, espaços de magia em cristal, poção violeta e dado de cristal. Todas as abas e funções são as mesmas do Bosque.
- Por dentro: as peças comuns passaram a ler a paleta do pacote (variáveis), e só o que muda de forma é escolhido por pacote. Forja e Cripta entram do mesmo jeito.

### Visual Bosque Ancestral — sem espaços vazios na aba Principal (22/11/2026)

- Pontos de vida: Defesa (CA com a conta de armadura, Destreza e escudo), Dados de Vida e testes contra a morte no pé do painel.
- Perícias: todas, com as proficientes primeiro e as outras sob "Sem proficiência".
- Rolagem: lista das últimas rolagens abaixo do resultado.

### Visual Bosque Ancestral — ícones das pranchas (22/11/2026)

- Características, armas e itens passam a usar as placas das pranchas de ícones aprovadas no canvas (desenhos do game-icons.net com cor da classe, relevo e aro dourado; quadrado, redondo ou octógono conforme o uso).
- Aba Principal: habilidades que você usa, com as placas, por classe (como no protótipo do Ladino/Guerreiro); recursos com a placa da habilidade; quem não conjura vê "Combate e habilidades" com as tábuas de arma.
- Os desenhos dos ícones só carregam quando aparecem (a abertura do app não fica mais pesada).
- Nova seção "Créditos dos ícones" na tela Sistema, com cada autor e seus desenhos (licença CC BY 3.0).

### Visual Bosque Ancestral — brasões do protótipo e abas com as peças do Bosque (22/11/2026)

- Brasões refeitos no padrão da prancha do brasão: borda de metal, campo com padrão, carga da classe com nervuras e reflexo; chefe com estrelas ao ganhar a subclasse (lua no Círculo da Lua); escudo partido na multiclasse.
- Combate, Magias, Inventário, Características e História refeitos com as peças da aba Principal: tábuas de arma com ícone, fichas de turno, selos de escola nas magias, espaços em folha, ícones de item, moedas em medalhões e características com selo de nível.
- No topo das outras abas, a faixa de rolagem com o d20 de madeira.

### Visual Bosque Ancestral — brasões, perícias, Bosque de dia e todas as abas (22/11/2026)

- Brasão com o emblema da classe (a de maior nível na multiclasse).
- Perícias mostram as proficientes; "Ver todas as 18 perícias" abre o resto.
- Modo claro do Bosque: clareira de dia, com a mesma madeira.
- Combate, Magias, Inventário, Características e História no mesmo estilo da aba Principal, sem mudar nenhuma função.

### Visual Bosque Ancestral — ficha no formato do protótipo (22/11/2026)

- No Bosque, a aba Principal ficou igual ao protótipo: cabeçalho com retrato, selo, condições em selos e CA no anel; três colunas com o frasco de PV, atributos em troncos, perícias em folhas, painel de rolagem com o d20 de madeira, espaços de magia, magias favoritas com "Conjurar", recursos e cartões de descanso.
- Nada foi tirado: "Condições" abre a grade de condições, "Editar PV à mão" e "⋯" (retrato, voltar nível, PDF, progressão) continuam, e a bandeja completa de dados fica em "Dados e histórico".
- Os outros estilos continuam com a ficha em blocos.

### Visual Bosque Ancestral — etapa 2 (22/11/2026)

- **Frasco de PV** ao lado dos Pontos de vida: o líquido sobe e desce com os PV, os temporários aparecem numa faixa dourada, fica verde com Envenenado e o painel pulsa com PV baixo.
- **Espaços de magia com o desenho da classe** (folhas na Druida, cristais no Mago, escudos no Paladino, pontas de flecha no Guardião…); na multiclasse, sementes; o Pacto do Bruxo, olhos.
- Fontes do Bosque embutidas: Uncial Antiqua, Fondamento e Cinzel (licença OFL).

### Visual Bosque Ancestral — etapa 1 (22/11/2026)

- Novo estilo em **Aparência → Bosque Ancestral**, claro e escuro: painéis com moldura de casca e galhos nos cantos, atributos numa fatia de tronco, botões de tábua.
- Só aparência: nenhum número da ficha muda. Contraste de texto AA conferido por teste em todas as cores de destaque.

### Maestria em Arma — D&D 2024 (22/11/2026)

- **Bárbaro, Guerreiro, Ladino, Paladino e Guardião** escolhem as armas cuja maestria usam, na criação e ao subir de nível, com a quantidade certa (Bárbaro 2→4, Guerreiro 3→6, os outros 2) e as restrições de cada classe.
- **As 8 maestrias** com os nomes do livro: Afligir, Ágil, Derrubar, Drenar, Empurrar, Garantido, Lentidão e Trespassar. No ataque aparece o selo e o que acontece, já com os números (ex.: Derrubar, CD 13).
- **Trocar as armas** depois de um Descanso Longo: aba Características.
- Fichas de 2024 que já existiam continuam abrindo e salvando: a falta da escolha vira um aviso.

### M32 — Proteção dos dados (18/11/2026)

- **Senha ou PIN por perfil, opcional** (botão "Proteção" no topo): com a proteção ligada, personagens, rolagens, preferências e retratos do perfil ficam **criptografados** no computador. Copiar os arquivos não adianta sem o segredo.
- **Código de recuperação** de 24 caracteres, mostrado uma única vez ao ligar (dá para copiar ou salvar em arquivo). Ele abre o perfil se você esquecer a senha ou o PIN, inclusive em outro computador. Esquecer a senha **e** perder o código = os dados não abrem mais (o app avisa antes de ligar).
- **A senha fica presa à sua conta do Windows**: num PIN curto, quem copiar os arquivos para outra máquina não consegue ficar chutando. O código de recuperação funciona em qualquer lugar.
- **Trancar:** botão "Trancar", ao trocar de perfil, ao fechar o app e **sozinho depois de 15 minutos parado** (5, 15, 30, 60 min ou nunca). Muitas tentativas erradas fazem esperar cada vez mais.
- **Backups** de perfil protegido saem criptografados (com a chave trancada junto); restaurar cria um perfil trancado. Os backups automáticos deste computador são convertidos ao ligar ou desligar.
- Os livros da biblioteca não entram (continuam abertos para todos os perfis).
- Trocar a senha/PIN, gerar código novo e desligar a proteção pedem a senha/PIN atual.

### Segredos Mágicos e livro reconhecido sozinho (18/11/2026)

- **Segredos Mágicos do Bardo:** 2014 — duas magias de qualquer classe nos níveis 10, 14 e 18 (contam nas conhecidas) e, no Colégio do Conhecimento, Segredos Mágicos Adicionais no 6 (duas que não contam); 2024 — Descobertas Mágicas no 6 (duas de Clérigo, Druida ou Mago, sempre preparadas e fora da conta) e, no 10, a lista do Bardo passa a incluir Clérigo, Druida e Mago. Na escolha de magias aparece uma seção para cada uma, com a conta.
- **O app reconhece o livro:** depois de ler, ele diz "Parece ser o Livro do Jogador (2024)" e por quê (os capítulos das 12 classes, "círculo" nas magias, "Espécie", "Talento de Origem"… ou "nível", "Raça", "Incremento" no de 2014). Um clique em "Sim, é da edição 2024" confirma a edição, dá o nome ao livro (se ainda era o nome do arquivo) e já traz o conteúdo dele para as fichas.

### Talento no nível de Incremento (2014) direto ao subir de nível (18/11/2026)

- No D&D 2014, trocar o Incremento no Valor de Habilidade por um talento é **regra opcional** (o mestre decide), por isso vinha desligada. Agora, ao subir para um nível de Incremento, a própria tela tem a caixa "Usar talentos no lugar do Incremento": marcou, aparece a lista de talentos. (Antes ela só existia no painel de Progressão da ficha.)
- No D&D 2024 nada muda: o nível 4 já é a escolha de um talento (o Aumento no Valor de Atributo é um deles).

### M33 — Escolha de magias com a conta pronta (18/11/2026)

- **Passo "Magias" na criação e seção "Magias" ao subir de nível:** o app mostra quantos truques e magias cada classe pode ter naquele nível ("faltam 2"), o que o nível acrescenta e a lista da classe até o círculo certo. Não deixa passar do limite.
- **Grimório do Mago:** 6 magias no nível 1 e +2 por nível, com a conta à vista.
- **Arcana Mística do Bruxo:** uma magia de 6º, 7º, 8º e 9º círculo nos níveis 11, 13, 15 e 17, conjurada sem espaço uma vez por descanso longo.
- **Cavaleiro Arcano/Místico e Trapaceiro Arcano** (do seu livro) agora conjuram: tabela própria, lista de Mago, escolas de 2014 e um terço do nível na multiclasse.

### M33 — Invocações, Metamagia, Manobras e Disciplinas do seu livro (18/11/2026)

- O app lê do seu livro as **Invocações Místicas**, a **Metamagia**, as **Manobras** do Mestre da Batalha e as **Disciplinas Elementais** (Quatro Elementos) e pede as escolhas nos níveis certos, na criação e ao subir de nível — com pré-requisitos de nível (ex.: Lâmina Sedenta só a partir do Bruxo 5) e sem repetir opção.
- Na aba Características, cada opção escolhida mostra o texto do livro.
- Banco da biblioteca atualizado para a versão 5 (sem perder nada do que já estava lá).

### M33 — Magias das subclasses do seu livro (18/11/2026)

- As magias de domínio, juramento, círculo, patrono e feitiçaria das subclasses lidas do livro agora entram sozinhas: **sempre preparadas** (ou, no bruxo 2014, na lista expandida) a partir do nível certo. 15 subclasses de 2024 e 11 de 2014.
- **Caminho dos Quatro Elementos** (Monge 2014) agora entra.

### M33 — Conteúdo dos livros, etapas 3 e 4: espécies e subclasses (17/11/2026)

- **Espécies do seu livro:** Aasimar (2024) e as sub-raças de 2014 que faltavam (Anão da Montanha, Elfo da Floresta, Elfo Negro, Robusto, Gnomo da Floresta), com tamanho, deslocamento, aumento de atributo, visão no escuro e armaduras aplicados.
- **Subclasses do seu livro:** 36 em 2024 (todas as que faltavam) e 28 em 2014, cada característica no nível certo, com o texto do livro na ficha. Aparecem como "(do seu livro)" na criação e ao subir de nível.
- Ainda não: as magias de domínio/juramento/círculo dessas subclasses entram só como texto.

### M33 — Conteúdo dos livros, etapa 2: talentos e antecedentes (17/11/2026)

- **Antecedentes do seu livro:** 12 novos em cada edição (2024: Andarilho, Artesão, Artista, Charlatão, Eremita, Escriba, Fazendeiro, Guarda, Guia, Marinheiro, Mercador, Nobre; 2014: os 12 que faltavam). Perícias, ferramentas, escolhas (kit de jogo, instrumento, ferramenta de artesão, idiomas), atributos e talento de origem de 2024.
- **Talentos do seu livro (2024):** 58 novos, com categoria e pré-requisitos; aplicados o aumento de atributo, a salvaguarda do Resiliente, os PV do Vigoroso e as ferramentas do Artifista e do Músico. O resto aparece como texto do livro.
- Na criação, no subir de nível e na ficha aparecem como "(do seu livro)".
- **Correção:** o talento Grappler de 2024 se chama "Imobilizador" no livro em português (estava "Agressor", que é outro talento).
- Detalhes em `documentation/content/conteudo-dos-livros-m33.md`.

### M33 — Conteúdo dos livros, etapa 1: magias (17/11/2026)

- **Magias do seu livro:** ao ler o Livro do Jogador, o app agora encontra as magias que não estão no conteúdo aberto (44 no de 2014, 45 no de 2024) e as coloca no catálogo da edição certa: círculo, escola, tempo, alcance, componentes, duração, ritual, concentração, classes, dano e aumento por círculo.
- Cada uma aparece com o selo **"Do seu livro"** e o aviso "não revisado"; nos detalhes, **"Marcar como conferida"** (e desfazer). Uma magia do livro nunca substitui uma do conteúdo aberto.
- O texto fica só no seu computador (banco da biblioteca); nada do livro vai para o código.
- Acerto medido na leitura de teste: no de 2024, círculo, escola, ritual, concentração e classes 100%, dano ~95%; no de 2014, classes 97% (as listas de 3 colunas agora são lidas coluna a coluna), dano ~93%. Detalhes em `documentation/content/conteudo-dos-livros-m33.md`.
- Próximas etapas: identificar o livro, talentos, antecedentes, espécies e subclasses.

### M28 — Livros escaneados e tabelas (17/11/2026)

- **Páginas escaneadas:** livros com páginas sem texto ganham o botão "Ler páginas sem texto". O app desenha a página e usa o **reconhecimento de texto do Windows** (decisão do usuário, nada a mais no instalador), separando as duas colunas. O texto vira busca e aparece na ficha como os outros, marcado "Lido de imagem — pode ter erros de leitura. Revise." Português quando instalado no Windows; senão avisa e explica como instalar.
- Cada página é salva assim que é lida (dá para parar); o texto do próprio PDF nunca é trocado; "Ler de novo" não perde o que foi lido de imagem.
- **Tabelas:** no visualizador de páginas, "Tabelas desta página" mostra as tabelas achadas (inclusive as que atravessam as duas colunas, como a de armas), com aviso de leitura automática e botão Copiar para planilha.
- **Ver a página como imagem**, para conferir tabela ou texto lido de imagem.
- Teste real do reconhecimento no Windows do CI; ponta a ponta 20/20 passos. Detalhes em `documentation/content/ocr-e-tabelas-m28.md`.

### M31 — Estabilização (17/11/2026)

- **Desempenho medido no Windows a cada build** (pendência B-03): o GitHub abre o app de verdade 3 vezes e mede. Primeira abertura num computador de 3,6 a 8,3 s (o WebView2 prepara a pasta dele, uma vez só); as seguintes abaixo de 1,5 s; cerca de **120 MB** de memória própria (app + WebView2) numa máquina de 8 GB; a ficha inteira do Druida 5 / Guerreiro 3 recalculada em 0,37 ms. Detalhes em `documentation/tests/desempenho-m31.md`.
- **Relatório de testes** (`documentation/tests/relatorio-de-testes.md`): 281 testes do motor, 67 do conteúdo, 161 da interface, 57 do Rust e 19 passos ponta a ponta; cada cenário obrigatório do prompt mestre ligado aos seus testes.
- **Pacotes de equipamento** (B-22): os 7 pacotes de cada edição, conferidos nos livros; no catálogo, o botão abre o pacote e coloca o conteúdo no inventário.
- **Retratos sem uso** (B-09): o Sistema mostra os retratos que nenhuma ficha usa há mais de um dia e os move para a lixeira do app.
- **Pendências revisadas** (`BACKLOG.md`): abertas B-04 (ícone), B-05 (certificado do Windows), B-07 (ponta a ponta no Windows — tentado, falta a conexão do driver com o WebView2), B-21 (Iniciado em Magia 2024 e Arcana Mística), B-23 (visual) e B-24 (tela de "Preparando…" na primeira abertura).

### M30 — Sistema: atualização, diagnóstico e registros (17/11/2026)

- **Botão "Sistema"** no topo (Alt+S), disponível mesmo sem perfil: versão, sistema e pasta de dados.
- **Atualização manual conferida:** escolha o instalador baixado; o app confere a assinatura digital do projeto e a versão, recusa arquivo alterado, sem assinatura ou mais antigo, faz backup de todos os perfis e só então abre o instalador. Sem atualização automática por enquanto (decisão do usuário: o repositório é privado). Detalhes em `documentation/adr/ADR-005-atualizacao.md`.
- **Instaladores assinados** no GitHub, assim que a chave for cadastrada nos segredos do repositório.
- **Aviso depois de atualizar:** "Atualizado da versão X para a Y. Seus dados foram mantidos."
- **Diagnóstico:** integridade e versão de todos os bancos (inclusive de perfis arquivados), conteúdo 2014/2024, motor de regras conferido com o cenário 1 e aleatoriedade; pastas e tamanhos.
- **Registros:** depuração ampliada liga/desliga na hora; últimos registros na tela; erros inesperados da interface também registrados; **relatório técnico** exportável sem nomes de perfis ou personagens.
- Detalhes em `documentation/interface/sistema-m30.md`. Ponta a ponta: 19/19 passos.

### M29 — Acessibilidade (17/11/2026)

- **Botão "Acessibilidade"** no topo (com o perfil aberto), ajustes por perfil: **tamanho do texto** (90% a 150%), **alto contraste** (preto e branco puros, contraste 7:1, bordas grossas e links sublinhados, por cima de qualquer tema) e **animações** (seguir o Windows, reduzir ou mostrar).
- **Atalhos de teclado configuráveis:** Alt+1…6 para as abas da ficha, Alt+J para o modo de jogo, Alt+L Livros, Alt+B Backups, Alt+P Aparência, Alt+K Acessibilidade. Dá para trocar, remover e restaurar; combinações do Windows (Ctrl+C, Alt+F4…) e atalhos repetidos são recusados. As dicas mostram o atalho e o leitor de tela o anuncia.
- **"Pular para o conteúdo"** como primeiro item do teclado.
- **Nomes para leitor de tela** iguais ao que aparece na tela (ex.: "Deslocamento: 10,5 m", "Força: +3 16").
- **Auditoria automática (axe)** em todas as telas: perfis, biblioteca, as seis abas, modo de jogo, livros, backups, aparência e acessibilidade, sem nenhuma falha.
- Detalhes em `documentation/interface/acessibilidade-m29.md`. Ponta a ponta: 18/18 passos.

### M27 — Backups automáticos (17/11/2026)

- **Botão "Backups"** no topo (com o perfil aberto): backup automático ligado por padrão, todo dia, guardando os 10 últimos; dá para mudar a frequência, quantos guardar ou desligar.
- **Só quando algo mudou**, conferido depois de gravado, em segundo plano enquanto o app está aberto.
- **Cópia extra** em pendrive ou HD externo; com o pendrive fora, a cópia fica pendente e sai quando ele voltar.
- **Histórico** com "Conferir" e "Restaurar como perfil novo"; "Fazer backup agora".
- A limpeza só apaga backups automáticos; os manuais ficam. Os livros não entram. Detalhes em `documentation/database/backup-e-exportacao.md`.
- Ponta a ponta: 17/17 passos.

### M26 — Busca e texto do livro na ficha (17/11/2026)

- **Busca nos seus livros** (tela Livros), sem acento, com o trecho destacado e a página impressa.
- **Texto do livro na ficha:** magias, características de classe e talentos mostram o trecho do livro importado da mesma edição, com a página.
- **Revisar, corrigir e validar** cada trecho; uma nova leitura não apaga o que você revisou.
- **Divergências** entre o livro e o app (círculo, Concentração, Ritual da magia) aparecem para você decidir; as regras do app não mudam sozinhas.
- Número impresso da página e palavras quebradas juntadas na leitura. Detalhes: `documentation/content/texto-do-livro-m26.md`.

### M25 — Biblioteca de livros (17/11/2026)

- **Botão "Livros"** no topo: biblioteca de PDFs do computador, para todos os perfis (decisão do usuário), fora dos backups.
- **Importar PDF:** cópia para a biblioteca com SHA-256 (o original não é tocado), aviso de livro repetido e conferência da cópia a cada leitura.
- **Leitura do texto no app** (pdf.js, sem internet): duas colunas na ordem certa, capítulo pelos marcadores do PDF, páginas sem texto marcadas, barra de progresso. No LdJ 2024 do usuário: 397 páginas em 5,3 s.
- **Edição sugerida, confirmada pelo jogador;** cada página mostra "Extraído automaticamente" e não vale como regra.
- Detalhes e o que fica para o M26: `documentation/content/biblioteca-m25.md`. Teste ponta a ponta: 16/16 passos.

### M24 — Ficha em PDF e impressão (17/11/2026)

- **Salvar em PDF** e **Imprimir** na ficha. O PDF é gerado no próprio app, sem internet, em A4 e com identidade própria: cabeçalho com retrato e edição, valores principais, situação atual, atributos, perícias, proficiências, ataques, recursos, magias, inventário, características (com Homebrew identificado) e história, com rodapé "página X de Y".
- Imprimir abre o PDF no leitor do Windows, onde fica o Ctrl+P; o papel sai igual ao PDF.
- Decisão técnica em `documentation/adr/ADR-004-ficha-em-pdf.md`. O teste ponta a ponta agora gera o PDF no app compilado (15/15 passos) e pegou um bloqueio de segurança (CSP) que teria quebrado o PDF no app instalado.
- O visual mais elaborado do PDF (moldura, brasões, campos para lápis) foi para o bloco de personalização visual, junto com os temas (B-23, decisão do usuário).

### M23 — Temas e cores (17/11/2026)

- **Tela Aparência** (botão no topo): quatro estilos — Fantasia arcana (o visual original), Fantasia medieval, Fantasia moderna e Dark Fantasy —, cada um com fonte de título, cores e cantos próprios.
- **Claro, escuro ou automático** (segue o Windows) em todos os estilos.
- **Cor de destaque:** a do estilo ou uma de seis prontas.
- **Cores personalizadas** de fundo, superfície, texto e destaque, por modo, com aviso quando o contraste fica baixo.
- **Por perfil:** cada perfil guarda o seu visual. As mudanças valem na hora, e a tela de baixo continua aberta.
- Todos os estilos e destaques passam no teste de contraste WCAG AA. Detalhes em `documentation/interface/temas-m23.md`.

## [0.4.0] — 17/11/2026

v0.4 completa: inventário, magias, multiclasse, Homebrew e pendências de conteúdo (marcos M18–M22).

### M22 — Pendências de conteúdo (17/11/2026) · v0.4 completa

- **Talentos de 2014 (B-11):** regra opcional por ficha ("Usar talentos no lugar do Incremento"), desligada por padrão. Traz os 42 talentos do LdJ 2014, com nome em português, pré-requisitos (inclusive proficiência em armadura) e efeitos em números; o resumo é do app, sem o texto do livro.
  - Ligar mantém os Incrementos já escolhidos. Desligar com um talento na ficha é recusado, com o motivo.
  - Os talentos dos níveis já alcançados mudam na aba Características.
  - Efeitos novos no motor: bônus de iniciativa, bônus em passivas, Maestria em Armadura Média, cura mínima por Dado de Vida, resistência ligada ao aumento de atributo e "perícia ou ferramenta".
- **Vantagens que não são números (B-12):** Fúria, Sentido de Perigo, Instinto Selvagem, Atleta Extraordinário 2024, Resiliência Anã, Ancestralidade Feérica, Bravura e Esperteza Gnômica aparecem como Vantagem (ou lembrete) na própria rolagem.
- **Recursos de subclasse (B-14):** usos e recuperação no descanso das subclasses das duas edições.
- **Cura pelo botão (B-15):** Retomar o Fôlego (2014) e Recuperar o Fôlego (2024) rolam a cura e gastam o uso.
- **Armas de monge (B-18):** Artes Marciais vale para as armas de monge, sem armadura nem escudo.
- **Segundo tipo de dano (B-20):** Tempestade de Gelo, Chuva de Meteoros e Coluna de Chamas mostram as duas partes do dano.
- **Magias de subclasse (B-19):** sempre preparadas, sem contar no limite — Domínio da Vida, Círculo da Terra (com o terreno escolhido na aba Magias; em 2024 ele pode mudar a cada Descanso Longo), Juramento de Devoção, Patrono Ínfero e Feitiçaria Dracônica 2024. O Corruptor 2014 ganha a lista expandida no catálogo. Listas conferidas nos dois livros (o 5e-database esquece Guardião da Fé no Domínio da Vida 2014).
- **Equipamento de aventura e ferramentas (B-17):** 136 itens em 2014 e 124 em 2024, com nome, peso e preço do livro de cada edição. A munição entra em pacote (20 flechas de uma vez). Filtros novos no catálogo do inventário. Divergências da tradução de 2014 em `documentation/content/equipamento-m22.md`.
- **Pendências novas:** B-21 (Iniciado em Magia 2024 e Arcana Mística) e B-22 (abrir pacotes de equipamento).
- **Testes:** 451 testes em TypeScript; o teste ponta a ponta continua com 14/14 passos.

### M21 — Homebrew e ajustes manuais (16/11/2026)

- **Itens Homebrew:** item personalizado com efeitos numéricos (ex.: +1 na CA), que valem com o item equipado (e sintonizado, se exigir). Itens personalizados agora podem ser equipados.
- **Características Homebrew:** nome, descrição, efeitos e usos. Os usos aparecem em Recursos e seguem as regras de descanso (curto ou só longo).
- **Bônus e penalidades manuais** em qualquer valor principal da ficha, com motivo: CA, iniciativa, deslocamento, PV, atributos, resistências, perícias (e passivas), ataque, dano e magia.
- **Sobrescrever** PV máximos, CA, iniciativa e deslocamento. A ficha mostra "50 (Ajuste manual)" e avisa "o valor oficial seria 44"; "Voltar ao cálculo" desfaz.
- **Origem identificada:** a explicação de cada valor marca as linhas Homebrew e Ajuste manual e lembra que o resto é regra oficial da edição da ficha.
- **Testes:** cenário 16 automatizado. São 405 testes em TypeScript, e o teste ponta a ponta sobrescreve e desfaz os PV máximos (14/14 passos).

### M20 — Multiclasse (16/11/2026)

- **Subir de nível pergunta em qual classe:** uma das atuais ou uma nova. A lista mostra as classes que não cumprem o pré-requisito e explica o motivo.
- **Pré-requisito** das duas edições: 13 no atributo primário da nova classe e de todas as atuais. Fichas importadas que quebram a regra recebem um erro.
- **Proficiências parciais** pela tabela de multiclasse de cada edição (Druida 2024 só dá armadura leve e escudos, por exemplo), com escolhas de perícia e instrumento quando a tabela pede. As resistências continuam só as da primeira classe.
- **PV, dados de vida e proficiência:** o máximo do dado só no 1º nível do personagem; dados de vida separados por tipo; proficiência pelo nível total.
- **Espaços de magia de multiclasse** (já calculados no M19) agora são testados no app; cada classe tem suas magias, CD e ataque.
- **Ficha:** "Druida 5 (Círculo da Terra) / Guerreiro 3 (Campeão)" e "Voltar um nível" por classe (o nível 1 de uma classe secundária remove a classe).
- **Testes:** cenário 15 automatizado. São 391 testes em TypeScript, e o teste ponta a ponta faz um Mago entrar em Clérigo (13/13 passos).
- Correção nos testes do M19: duas fichas de teste usavam ids de subclasse de 2024 em personagens de 2014.

### M19 — Magias (16/11/2026)

- **Catálogo do SRD por edição:** 319 magias em 2014 e 339 em 2024.
  - Nome em português do livro de cada edição; tempo, alcance (em metros) e duração em português.
  - Texto do SRD em inglês só quando o jogador pede, mais uma anotação própria por magia.
  - Busca em português ou inglês e filtros por círculo, escola, lista da classe, Concentração e Ritual.
- **Conjuração por classe e edição:** CD e ataque de magia com explicação; truques e magias conhecidas (2014) ou preparadas, com o limite de cada classe; grimório do Mago.
- **Espaços de magia:** gastos ao conjurar, com escolha de círculo maior (dano e cura sobem junto); Magia de Pacto do Bruxo à parte, de volta no descanso curto; descanso longo devolve todos, com prévia.
- **Concentração:** uma por vez, com aviso antes de trocar; teste de Constituição depois de sofrer dano; termina com Incapacitado ou 0 PV.
- **Também:** Ritual (regras de cada edição), armadura sem treinamento impede conjurar, Recuperação Arcana, favoritas no modo de jogo.
- **Correções nas fontes:** Proteção contra o Bem e o Mal (2024) volta a ser Concentração; o dano em nível superior de 2024 é calculado a partir do texto do SRD.
- **Testes:** cenário 14 automatizado. São 374 testes em TypeScript, e o teste ponta a ponta cria um Mago, prepara e conjura Mísseis Mágicos.

### M18 — Inventário e equipamento (16/11/2026)

- **Catálogo do SRD por edição:** 37 armas em 2014 e 38 em 2024, mais 13 armaduras e escudo.
  - Nome, peso em kg e preço vêm do livro de cada edição.
  - O dano foi conferido contra o livro: o Tridente de 2024 corrigido para 1d8, e os preços de 2024 vêm do livro.
- **Aba Inventário:**
  - adicionar do catálogo, com busca e filtro, ou criar um item personalizado;
  - quantidade, equipar e desequipar, sintonia (máx. 3), cargas e moedas;
  - peso carregado e capacidade de carga.
- **Equipar muda a ficha:**
  - CA com armadura, limite de DES e escudo;
  - Defesa, Arquearia e Duelismo;
  - Força mínima (−3 m, exceto o Anão de 2014) e desvantagem em Furtividade;
  - armadura sem proficiência dá desvantagem em FOR e DES;
  - Defesa e Movimento sem Armadura passam a depender do que está vestido;
  - armas equipadas viram ataques (versátil e duas mãos, acuidade, distância, proficiência).
- **Testes:** cenário 13 automatizado. São 352 testes em TypeScript, e o teste ponta a ponta adiciona e equipa a Cota de Malha e confere a CA.

## [0.3.0] — 15/11/2026

Primeira versão com instalador publicado (rascunho privado no GitHub). Inclui tudo da v0.1, v0.2 e v0.3 (marcos M0–M17) descritos abaixo.

### M17 — Combate e modo de jogo (15/11/2026) · v0.3 completa

- **Aba Combate:**
  - **Começar:** com a iniciativa rolada pelo app (com condições e Exaustão) ou digitada.
  - **Cada turno:** rodada, ação, ação bônus, reação e movimento em metros.
  - **Encerrar turno:** desconta a duração das condições, que agora aceitam um número de rodadas, e avisa quais terminaram.
  - **Incapacitado:** bloqueia ações e ataques, mostrando o motivo.
- **Ataques:**
  - **Desarmado das regras:** 1 + FOR. Com Artes Marciais do Monge, usa FOR ou DES e o dado da tabela.
  - **Ataques personalizados:** ficam marcados como "Ajuste manual" até o inventário. O app calcula o bônus e o dano.
  - **Crítico:** com 20, ou 19 e 18 para o Campeão; dobra os dados.
  - **1 natural:** erra.
  - **Vantagem e desvantagem:** vêm das condições e da Exaustão, que finalmente valem nos ataques.
- **Modo de jogo:** a mesma ficha em vista compacta (PV, dano e cura, CA, combate, ataques, condições, recursos e descansos). A escolha fica salva no perfil.
- **Painel de rolagens:** os dados avulsos, a expressão, as opções e o histórico ficam recolhidos (B-13).
- **Testes:** 340 testes em TypeScript. O teste ponta a ponta entra no modo de jogo, começa o combate pela iniciativa e confere o ataque bloqueado por Inconsciente.

### M16 — Dano, cura e morte (15/11/2026)

- **Painel "Dano e cura":** sofrer dano (com a opção de acerto crítico), curar e ganhar PV temporários.
  - Os PV temporários são perdidos primeiro e não acumulam: fica o maior.
  - A cura vai só até o máximo.
- **Cair a 0 PV:** o personagem fica Inconsciente "por 0 PV", e com isso também Caído e Incapacitado. Se o dano que sobrar for ≥ PV máximos, é morte instantânea.
- **Testes contra a morte:**
  - pelo dado do app (vai para o histórico de rolagens) ou pelo valor de um dado físico;
  - 1 natural conta duas falhas, e 20 natural devolve 1 PV;
  - 3 sucessos deixam estável, e 3 falhas, morto;
  - dano com 0 PV soma 1 falha, ou 2 no crítico;
  - botão Estabilizar.
- **Acordar:** a cura, os dados de vida e o ajuste manual acordam o personagem a partir de 0 PV, que continua Caído, e zeram os testes.
- **Morte:** fica gravada e bloqueia dano, cura e ajuste de PV. "Desfazer morte" pede confirmação.
- **Concentração:** a regra da CD está pronta (2024 limita a 30) e entra na ficha com as magias.
- **Testes:** cenário 11 automatizado inteiro. São 327 testes em TypeScript, e o teste ponta a ponta derruba o Aldric a 0 PV, rola um teste contra a morte e confere que tudo persiste depois de reabrir o app.

### M15 — Condições (15/11/2026)

- **As 14 condições das duas edições,** com os nomes de cada livro (Impedido/Contido, Agarrado/Imobilizado):
  - adicionar e remover, com uma nota livre de duração ou origem;
  - um resumo do efeito, escrito pelo app;
  - as condições trazidas por outras aparecem como "por Paralisado".
- **Efeitos automáticos com o motivo:**
  - desvantagem nos testes de atributo e na iniciativa (Envenenado, Amedrontado);
  - desvantagem em resistência de Destreza (Impedido/Contido);
  - falha automática em resistências de FOR e DES (Paralisado, Atordoado, Inconsciente, Petrificado);
  - deslocamento 0;
  - vantagem ou desvantagem na iniciativa (Invisível e Incapacitado, só em 2024);
  - passivos −5 com desvantagem.
- **Exaustão nas duas versões:**
  - **2014:** cumulativa, com desvantagens, deslocamento à metade e depois 0, e PV máximos à metade;
  - **2024:** −2 por nível em todo Teste de D20 e −1,5 m de deslocamento;
  - nas duas, o nível 6 pede confirmação e marca morte, e o descanso longo tira 1 nível.
- **Testes:** cenários 7 e 8 e a parte de exaustão do cenário 10 automatizados. São 310 testes em TypeScript, e o teste ponta a ponta envenena o personagem e confere o motivo na rolagem.

### M14 — Recursos e descansos (15/11/2026)

- **Recursos de classe com contador**, pelas regras de cada edição:
  - **2014:** Fúria, Inspiração de Bardo, Canalizar Divindade, Forma Selvagem, Retomar o Fôlego, Surto de Ação, Indomável, Chi, Sentido Divino, Cura pelas Mãos, Toque Purificador, Pontos de Feitiçaria, Recuperação Arcana e Golpe de Sorte.
  - **2024:** os equivalentes, mais Feitiçaria Inata e Pontos de Foco.
  - **Máximo:** vem do nível da classe ou de um modificador, com explicação.
  - **Usar e recuperar:** passam pelo motor e ficam no histórico; usar sem usos disponíveis é recusado.
- **Dados de vida:** a ficha mostra os disponíveis e os totais.
- **Descanso curto:** gasta dados de vida um a um, pelo dado do app ou com o valor de um dado físico. Recupera os recursos de descanso curto: tudo, ou 1 uso em vários recursos de 2024.
- **Descanso longo:** todos os PV; os dados de vida voltam pela metade em 2014 e todos em 2024; os PV temporários acabam; todos os recursos voltam. É recusado com 0 PV.
- **Prévia:** os dois descansos mostram "antes → depois" e só gravam depois da confirmação.
- **Ficha:** a ficha guarda só o que foi gasto; fichas antigas continuam válidas, sem migração.
- **Testes:** cenários 9, 10 e 12 automatizados (falta a parte de exaustão do cenário 10, que fica para o M15). São 289 testes em TypeScript, e o teste ponta a ponta agora gasta o Surto de Ação e faz um descanso curto no app real.

### M13 — Rolagens (15/11/2026)

- **🎲 em cada valor rolável da ficha:** as 18 perícias, as 6 resistências, os 6 testes de atributo e a iniciativa. O modificador vem do motor, com a explicação de sempre.
- **Vantagem e desvantagem:** escolhidas antes da rolagem e voltando para Normal depois. O resultado mostra os dois dados, o descartado riscado, o motivo do modo e o 20 ou 1 natural. Vantagem e desvantagem juntas se anulam.
- **Dados avulsos:** botões de d4 a d100 e expressões livres (`2d6+3`, `4d6kh3`). Uma expressão inválida explica o erro.
- **Histórico gravado no banco:**
  - pessoal (do personagem) e compartilhado (do perfil, sem as rolagens privadas);
  - limpeza com confirmação;
  - guarda as 1000 rolagens mais recentes.
- **Animação opcional:** o resultado é decidido antes da animação, e ela respeita a opção "reduzir movimento" do sistema.
- **Banco:** migração `profile.db` v1 → v2 (tabela `rolls`), com backup antes. O teste confirma que um banco antigo com personagem sobe sem perder dados.
- Testes: 30 em Rust, 269 em TypeScript e 11 de 11 passos no ponta a ponta, que agora inclui uma rolagem.

### M12 — XP, marcos e aba Características (15/11/2026): v0.2 completa

- **Progressão por marco ou por XP**, escolhida por personagem:
  - no modo XP: total de XP, quanto falta para o próximo nível, aviso quando o XP já permite subir e campo para adicionar XP (número negativo corrige, sem passar de zero);
  - tabela de XP dos livros, idêntica nas duas edições.
- **Ajuste manual de nível:** no modo XP, subir sem XP suficiente exige marcar "O mestre autorizou". O histórico registra `manual: true`, e a ficha mostra um aviso permanente enquanto o nível estiver acima do XP.
- **Aba Características:**
  - tudo o que o personagem tem, por origem (classe, subclasse, raça, sub-raça, antecedente, talentos) e por nível;
  - o status do efeito de cada uma, com texto e marcador, sem depender só de cor;
  - as escolhas feitas, por exemplo "Escolha: Força +2";
  - o que vem no próximo nível.
- Motor: `xpStatus`, `levelUpNeedsAuthorization` e `featureGroups`, com testes. São 257 testes no total, e o ponta a ponta tem 11 de 11 passos.
- Correção: a soma dos PV na tela de subir de nível agora mostra o valor do dado ("5 + modificador de Constituição (−1) = 4 PV").

### M11 — Subir de nível (15/11/2026)

- **Tela "Subir de nível"** na ficha:
  - mostra o que o nível concede: características de classe e de subclasse, aumento ou talento e bônus de proficiência;
  - PV do nível: valor fixo, rolagem com o dado do app ou resultado de um dado físico;
  - escolhas do nível: subclasse, aumento de atributo com contadores (+2 em um ou +1 em dois), talentos e especializações;
  - prévia "agora → depois" dos valores que mudam;
  - a confirmação fica bloqueada até não haver pendências, e o histórico registra cada subida.
- **Voltar um nível**, com confirmação: desfaz exatamente o último nível (PV, escolhas e subclasse, se for o caso). A versão anterior fica no histórico.
- **Criação em nível alto:** o assistente ganhou o campo "Nível inicial" e emenda as subidas até o nível escolhido.
- **ProgressionEngine** no motor (`planLevelUp`, `applyLevelUp`, `applyLevelDown`, `newChoices`), com testes. Um deles sobe do 1 ao 5 e chega aos 44 PV do cenário 4.
- **Rolagens:** a fonte de aleatoriedade passou a ser um serviço (criptográfica no app, controlável nos testes).
- **Correções:**
  - a etapa de classe do assistente voltou a listar só as características de nível 1, depois que o M9 passou a incluir todos os níveis;
  - a mensagem de sucesso piscava ao voltar para a ficha.
- O teste ponta a ponta no app real ganhou o passo de subir de nível (11/11).

### M10 — Motor de vários níveis (15/11/2026)

- **PV em todos os níveis:** fixos ou rolados (a rolagem fica gravada), com a regra retroativa da Constituição. A explicação mostra nível a nível.
- **Aumentos por nível:** em 2014, Incremento no Valor de Habilidade (+2 em um atributo ou +1 em dois, até 20). Em 2024, talento geral (Aumento no Valor de Atributo ou Agressor) e Dádiva Épica no nível 19 (7 dádivas do SRD, +1 até 30).
- **Pré-requisitos de talento:** nível, atributo (Agressor exige FOR ou DES 13, como no livro; a base de referência omite essa exigência) e Conjuração.
- **Características de nível alto com efeito na aba Principal:**
  - deslocamento: Movimento Rápido e Movimento sem Armadura;
  - metade da proficiência: Versatilidade, Pau pra Toda Obra e Atletismo Extraordinário 2014;
  - resistências: Aura de Proteção, Mente Escorregadia, Alma de Diamante e Sobrevivente Disciplinado;
  - atributos acima de 20: Campeão Primitivo e Corpo e Mente;
  - Resiliência Dracônica 2024.
- **Escolhas de nível alto:**
  - especializações (Bardo, Ladino, Patrulheiro e o Acadêmico do Mago);
  - Estilos de Luta (Paladino, Patrulheiro e o adicional do Campeão);
  - Conhecimento Primordial, Explorador Hábil e Proficiência Adicional do Colégio do Conhecimento.
- **Validação estrita da progressão:** subclasse no nível certo, escolhas obrigatórias, tetos de atributo e itens que não podem se repetir.
- Os cenários aprovados 4, 5 e 6 viraram testes e passam com os números calculados à mão: 44, 43 e 43 PV.
- Corrigido o teste intermitente de importação (B-10).

### M9 — Conteúdo de progressão (15/11/2026)

- As 12 classes nas duas edições, com as características do nível 1 ao 20 e a subclasse do SRD de cada classe em todos os níveis.
- Níveis de aumento de atributo por classe e edição, Dádiva Épica no nível 19 em 2024 e tabela de XP.
- Verificação automática: 0 divergências de nível com a base de referência, e todos os nomes pt-BR encontrados nos livros (`documentation/content/verificacao-progressao-m9.md`).
- Novos testes de integridade e de fatos. Um deles confirma que as edições não se misturam: o Berserker de 2014 e o de 2024 trocam a ordem de Retaliação e Presença Intimidante.

### M8 — Instalador Windows (15/11/2026)

- Repositório no GitHub.
- GitHub Actions (`.github/workflows/windows.yml`): a cada envio roda, num Windows real, todas as verificações (tipos, lint, formatação, 189 testes TS, 26 testes e clippy do Rust) e gera o instalador NSIS em pt-BR como artefato. Tags `v*` publicam uma Release (rascunho) com o `.exe`.
- `.gitattributes` fixa LF: o checkout no Windows convertia para CRLF e quebrava a verificação de formatação (achado no primeiro build).

### M7 — Proteção dos dados (15/11/2026)

- **Backup manual de perfil** para uma pasta à escolha. O banco é copiado de forma consistente e entram também os retratos e um manifesto com o SHA-256 de cada arquivo. A gravação é atômica (pasta temporária + renomeação) e o backup é relido e conferido antes de ser dado por concluído.
- **Restauração**: o backup é conferido inteiro antes (hashes, integridade do banco, versão, caminhos) e volta sempre como um **perfil novo**, sem sobrescrever nada.
- **Exportar ficha (JSON)** com formato versionado, retrato embutido e verificação de integridade (SHA-256 com JSON de chaves em ordem estável).
- **Importar personagem**: confere formato, versão, integridade, schema e **regras (motor, modo estrito)**. Um ID repetido vira cópia "(importado)". Se algo falhar, nada é gravado.
- Cenários obrigatórios **"Importação e exportação de personagens"** e **"Recuperação de backup"** automatizados: em Rust com arquivos reais (incluindo adulteração e caminhos maliciosos), na interface, e no ponta a ponta do app real (10/10 passos).
- Documentação: `documentation/database/backup-e-exportacao.md`.

### M6 — Ficha: aba Principal e retrato (15/11/2026)

- Ficha com 6 abas. A **Principal** traz CA, iniciativa, deslocamento, bônus de proficiência, dados de vida, visão no escuro, PV, os 6 atributos com resistências, as 18 perícias (proficiência ● e especialização ◆), os valores passivos, as proficiências, os idiomas, os talentos e a lista do que ainda não tem efeito aplicado.
- **Explicador de valores**: todo número é um botão que mostra de onde veio, por exemplo "CA 12 = Base sem armadura 10 + Destreza +2".
- PV atuais e temporários editáveis. O motor recusa PV fora de 0 até o máximo, e cada alteração fica no histórico.
- Aba **Personalidade e História** editável (nome, tendência, aparência, traços, ideais, vínculos, defeitos, história, anotações).
- Abas Combate, Magias, Inventário e Características informam em que versão chegam.
- **Retrato** (pendência B-08 resolvida): seletor de imagem nativo; o Rust valida o tipo pelos bytes (PNG, JPEG ou WebP), limita a 10 MB, copia para a pasta do perfil com um nome gerado pelo app e nunca altera o original. Aparece na ficha, na biblioteca e no assistente de criação; pode ser trocado ou removido.
- Conflito de revisão na ficha: a alteração não é gravada por cima, e o app oferece recarregar.
- Biblioteca: clicar no personagem abre a ficha (o diálogo de resumo foi substituído pela ficha).
- Testes: 3 novos em Rust (retratos: tipo real, tamanho, nomes maliciosos), 9 de interface da ficha, 1 de regra (faixa de PV). O ponta a ponta no app real agora abre a ficha, confere a explicação da CA, salva PV e verifica que eles continuam salvos depois de reabrir o app.

### M5 — Criação de personagem (15/11/2026)

- Assistente em 7 passos: Edição → Raça → Antecedente → Classe → Atributos → Detalhes → Revisão. O antecedente vem antes da classe para que as perícias já concedidas apareçam desativadas.
- Toda mudança passa pelo motor; o painel "Ficha em tempo real" mostra CA, PV, iniciativa, deslocamento, atributos e perícias.
- Escolhas renderizadas de forma genérica a partir do conteúdo (perícias, idiomas, ferramentas, talentos, opções, especialização); as opções válidas vêm do motor (`choiceOptions`), sem duplicar regras.
- Opções que o personagem já tem aparecem desativadas, com o motivo ("já tem: Acólito").
- Atributos: compra de pontos (com orçamento), array padrão (cada valor usado uma vez), rolagem 4d6 descartando o menor (CryptoRng, dados exibidos), manual (aviso de ajuste manual); 2024: aumentos do antecedente +2/+1 ou +1/+1/+1.
- Modo estrito: "Criar personagem" só fica disponível sem pendências; a revisão lista cada pendência com um botão para o passo certo.
- Trocar a raça, a classe ou o antecedente descarta as escolhas que deixaram de existir; cancelar pede confirmação.
- Acessibilidade: o foco vai ao título de cada passo, os grupos têm rótulos e o estado de cada passo aparece em texto.
- Corrigido: condição de corrida no foco entre passos, encontrada pelos testes.
- Testes: os cenários 1 e 2 criados pela interface reproduzem os valores aprovados. O ponta a ponta no app real agora cria o personagem pelo assistente (9/9 passos).

### M4 — Perfis e biblioteca (15/11/2026)

- Identidade visual "Grimório": pedra lunar, tinta índigo, lápis-lazúli e ouro velho; fontes Alegreya e Alegreya Sans embutidas (offline); modo claro e escuro.
- Tela de perfis: criar, abrir, renomear, arquivar, restaurar e excluir (só perfis arquivados, com confirmação).
- Biblioteca: cards, lista e grade, com a escolha salva por perfil. Busca por nome, raça e classe ignorando acentos, filtros por edição e classe, ordenação por nome ou data, e opção de mostrar arquivados.
- Ações sobre personagens: ver resumo (valores calculados pelo motor), duplicar, arquivar, restaurar e excluir (só arquivados, com confirmação).
- Selo (ex-libris) com a inicial do personagem; a edição aparece pela cor do anel e também por escrito.
- Acessibilidade: componentes Radix (teclado, foco, ARIA), rótulos em todos os campos, foco inicial em "Cancelar" nas exclusões, mensagens anunciadas a leitores de tela.
- Preferências por perfil no banco (`preferences`).
- Testes de interface (Testing Library) e **teste ponta a ponta no app real** (`pnpm e2e`, via tauri-driver): 9 passos, incluindo a persistência depois de reabrir o app. Pendência B-06 resolvida.

### M3 — Banco de dados (15/11/2026)

- SQLite (rusqlite, embutido): `app.db` para perfis e um `profile.db` por perfil (isolamento físico).
- Migrações versionadas com backup verificado antes de migrar, transação por migração e recusa de bancos de versão mais nova.
- Perfis: criar, renomear, arquivar e excluir (só depois de arquivar; a pasta vai para a lixeira interna).
- Personagens: criar, atualizar com controle de revisão (sem sobrescrita silenciosa), arquivar, excluir e histórico de eventos.
- Logs em arquivo com rotação e censura automática de senhas, chaves e tokens.
- Camada de dados TypeScript: `TauriStorage` (comandos Rust) e `MemoryStorage` (mesmas regras, para testes), com testes de contrato.
- `CharacterService`: todo personagem passa pelo motor de regras (modo estrito) antes de ser gravado; respostas órfãs são descartadas.
- Verificado no app real: banco criado (v1, WAL), log gravado, erro de banco mais novo exibido na tela.
- Testes: 17 em Rust e 14 novos em TypeScript (total de 160).

### M2 — Motor-base (15/11/2026)

- Estado do personagem versionado (`CharacterStateSchema` v1): guarda só escolhas, nunca valores calculados.
- `deriveSheet`: atributos, bônus de proficiência, resistências, 18 perícias (com especialização), valores passivos, PV de nível 1, CA (maior fórmula aplicável), iniciativa, deslocamento, visão no escuro, proficiências e idiomas. Cada valor explica sua origem.
- Validação no modo estrito, com mensagens em pt-BR (17 tipos de erro e aviso).
- Rulesets separados para 2014 e 2024 (aumentos de atributo, idiomas da criação).
- Conteúdo: características de nível 1 das 24 classes e subclasses de nível 1 de 2014 (Domínio da Vida, Linhagem Dracônica, O Corruptor). Efeitos aplicados: Defesa sem Armadura, Especialização, Resiliência Dracônica, Proficiência Adicional, Ordem Divina e Ordem Primal (2024), Druídico e Gíria de Ladrão. Os demais ficam pendentes e visíveis.
- DiceEngine: `CryptoRng`, `SeededRng`, expressões (`4d6kh3`, `2d20kl1`…), vantagem e desvantagem.
- Testes: os 3 cenários aprovados pelo usuário, regras de nível 1, validação e dados. Total: 129 testes.

### M1 — Conteúdo do SRD (15/11/2026)

- Schema do conteúdo (Zod): raças e sub-raças, classes (nível 1), antecedentes, talentos, perícias, proficiências e idiomas, com efeitos e escolhas declarativos.
- Pacote `@dnd/content-srd` com o SRD 5.1 (2014) e o SRD 5.2.1 (2024): 9 + 9 raças, 12 + 12 classes, 1 + 4 antecedentes, 4 talentos de origem (2024).
- Nomes em pt-BR tirados dos Livros do Jogador do usuário, com a terminologia de cada edição (ADR-003).
- Efeitos ainda não implementados ficam marcados como pendentes, nunca escondidos.
- `tools/verify-content.ts` confere o conteúdo com a base comunitária 5e-database e com os livros de referência. Encontrou 3 erros na base comunitária (classes de 2024) e o projeto segue o livro. Relatório em `documentation/content/verificacao-srd-m1.md`.
- 47 testes novos: integridade (edição, IDs, referências, escolhas), diferenças entre edições e regressão das correções.

### M0 — Esqueleto (15/11/2026)

- Monorepo pnpm com `apps/desktop`, `packages/rules-engine` e `packages/content-schema`.
- TypeScript estrito, ESLint, Prettier e Vitest configurados; `pnpm check` roda tudo.
- Regra de lint que **impede o motor de regras de importar interface, Tauri ou I/O** (ADR-002).
- App Tauri 2 + React abrindo a janela inicial; CSP restritiva; permissões mínimas.
- Instalador NSIS configurado em pt-BR, com o bootstrapper do WebView2 embutido (Windows 10).
- Motor: tipo `Edition` (2014/2024) e `abilityModifier`, com testes da tabela do SRD.
- Tema base "Fantasia arcana" (claro e escuro), foco visível e respeito a "reduzir movimento".
- Documentação: README, ROADMAP, BACKLOG, guia de compilação, ADR-001 e ADR-002.
