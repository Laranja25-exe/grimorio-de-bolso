# Auditoria geral — 23/11/2026 (versão 0.5.5)

Pedido do usuário: "da uma passada geral em tudo e ve oq falta". Comparação do app com o prompt mestre (§1–§34), o `ROADMAP.md` e o `BACKLOG.md`.

## Situação

- Todos os marcos até a v1.0 estão concluídos (M0–M33 e a personalização visual).
- O app tem 654 testes automáticos e o instalador é gerado a cada push.
- A v1.0 **ainda não foi publicada como versão**: a última marca no GitHub é a v0.3.0. Faltam as chaves de assinatura no GitHub, que o usuário adiciona.

## O que falta, por tamanho do impacto

### 1. Habilidades sem efeito aplicado (§8, §9) — o maior buraco

- Cerca de **136 características por edição** aparecem na ficha como "Ainda sem efeito aplicado". Exemplos: Estilo de Luta (Combate com Armas Grandes), Ataque Extra, Sobrevivente, as do Mente Tática, muitas do Monge, Patrulheiro, Ladino e Paladino.
- As subclasses lidas do livro (M33) entram "só com a mecânica simples": as manobras do Mestre de Batalha e os dados de superioridade, por exemplo, não têm ação na ficha.
- **A lista mistura coisas:** Retomar o Fôlego aparece como pendente, mas a cura dele já funciona pelo botão do recurso (B-15). A lista precisa ser revisada junto.
- Proposta: classe por classe, começando pelo Guerreiro. Primeiro o que muda número sozinho, depois as ações com recurso, e o que depende da mesa vira texto marcado "decisão da mesa".

### 2. Combate (§9) — três itens pedidos e ausentes

- **Resistência, vulnerabilidade e imunidade a tipos de dano:** o dano entra como número puro. Fúria, Resistência de raça e itens não reduzem o dano sozinhos. O tipo de dano já existe nos ataques e nas magias.
- **Cobertura** (meia: +2; três quartos: +5 na CA e nas resistências de Destreza): não existe.
- **Ataque de oportunidade:** existe a reação do turno, mas não um botão "atacar usando a reação".

### 3. Conteúdo

- **Equipamento inicial** dos antecedentes lidos do livro: não tem; a tela avisa. As 12 classes e os antecedentes do SRD têm (0.5.5).
- **Nomes originais em inglês** (§24): só existe na busca e no texto do SRD das magias. Não há uma opção "mostrar nomes em inglês" geral.

### 4. Backups (§20)

- Os backups levam o banco do perfil e os retratos, mas **não os livros em PDF** nem o que foi lido deles (biblioteca). O prompt pede "backup dos PDFs e conteúdos locais conforme configuração". Falta uma opção "incluir os livros" (são arquivos grandes, por isso opcional).

### 5. Itens pequenos ou parciais

- **Histórico de rolagens compartilhado (§14):** existe por personagem e por perfil, com limpar. "Compartilhado" entre jogadores depende de sincronização, que fica para depois da v1.0.
- **Espaços de itens (§12):** é a regra opcional de espaços no lugar do peso. Não existe; o app usa peso e capacidade de carga.
- **Nível 8 do Guerreiro com os incrementos sobrepostos:** não reproduzido na 0.5.0; aguardando print do usuário.

### 6. Fora do app (dependem do usuário ou de terceiros)

- **B-05:** certificado de assinatura do Windows, para tirar o aviso do SmartScreen. É pago e opcional.
- **B-07:** teste ponta a ponta no Windows (o WebView2 não abre a porta para o driver). No Linux ele roda.
- **Chaves de assinatura no GitHub,** para publicar a v1.0 com o atualizador conferindo a assinatura.

### 7. Planejado para depois da v1.0 (não é falta)

- **Inteligência artificial (§18):** criação por ideia em texto, análise de ficha e retrato gerado por IA.
- **Celular** (Android primeiro) e **sincronização** (§21).

## Ordem sugerida

1. Guerreiro completo (estilos, Ataque Extra, Mestre de Armas Grandes, Mestre de Batalha com manobras), revisando a lista "sem efeito".
2. Resistências, vulnerabilidades e imunidades, cobertura e ataque de oportunidade.
3. As outras classes, uma por vez, na ordem que o usuário jogar mais.
4. Backup dos livros (opcional), nomes em inglês e equipamento dos antecedentes do livro.
5. Publicar a v1.0 (depois das chaves de assinatura).
