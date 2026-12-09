/** Escolha de magias na criação e ao subir de nível (M33). */
export const pickerText = {
  none: "Neste nível, o personagem ainda não conjura magias.",
  intro:
    "Marque as magias do personagem. O app já fez a conta de quantas cabem em cada classe, pelas regras da edição; o que passar do limite não entra.",
  heading: (cls: string, level: number) => `${cls} ${level}`,
  cantrips: (n: number, max: number) =>
    n >= max ? `Truques: ${n} de ${max} (completo)` : `Truques: ${n} de ${max} — faltam ${max - n}`,
  known: (n: number, max: number) =>
    n >= max
      ? `Magias conhecidas: ${n} de ${max} (completo)`
      : `Magias conhecidas: ${n} de ${max} — faltam ${max - n}`,
  prepared: (n: number, max: number) =>
    n >= max
      ? `Magias preparadas: ${n} de ${max} (completo)`
      : `Magias preparadas: ${n} de ${max} — faltam ${max - n}`,
  spellbook: (n: number, levels: number) =>
    n >= levels
      ? `Grimório: ${n} magias (os níveis dão ${levels})`
      : `Grimório: ${n} de ${levels} que os níveis dão — faltam ${levels - n}`,
  spellbookHint:
    "Mago: seis magias de 1º círculo no nível 1 e mais duas a cada nível de Mago. Magias copiadas de pergaminhos e de outros grimórios entram além dessas. Marque também quais ficam preparadas hoje.",
  gained: (n: number) => `+${n} neste nível`,
  newCircle: (n: number) => `Novo: magias de ${n}º círculo`,
  search: (cls: string) => `Procurar magia de ${cls}`,
  prepare: "Preparada",
  schools: (names: string[], used: number, max: number) =>
    `Só ${names.join(" e ")}, menos ${max} de qualquer escola (usadas: ${used})`,
  grant: (name: string, used: number, max: number) =>
    used >= max
      ? `${name}: ${used} de ${max} (completo)`
      : `${name}: ${used} de ${max} — faltam ${max - used}`,
  grantHint: (any: boolean, counts: boolean) =>
    `${any ? "Magias de qualquer classe" : "Magias das listas de Clérigo, Druida ou Mago"}, até o círculo que você conjura (ou truques). ${
      counts ? "Contam nas suas magias conhecidas." : "Não contam no seu limite e ficam sempre prontas."
    }`,
  grantSearch: (name: string) => `Procurar magia para ${name} (digite 2 letras ou mais)`,
  arcanum: (n: number) => `Arcana Mística: uma magia de ${n}º círculo`,
  arcanumHint:
    "Conjurada sem gastar espaço de magia, uma vez até o próximo descanso longo. Não conta nas magias conhecidas.",
};

export const spellsText = {
  fromBook: {
    badge: "Do seu livro",
    title: "Magia lida do seu livro (fora do conteúdo aberto do app)",
    where: (book: string, page: string) => `${book}, p. ${page}`,
    unreviewed: (where: string) =>
      `Do seu livro (${where}) — não revisada. Os dados foram lidos automaticamente; confira com o livro (texto abaixo) antes de confiar.`,
    reviewed: (where: string) => `Do seu livro (${where}) — conferida por você.`,
    mark: "Marcar como conferida",
    markLabel: (name: string) => `Marcar ${name} como conferida`,
    unmark: "Voltar para não revisada",
  },
  title: "Magias",
  notCaster: "Este personagem ainda não conjura magias.",
  dc: "CD de magia",
  attack: "Ataque de magia",
  rollAttack: (cls: string) => `ataque de magia (${cls})`,
  prepared: (n: number, max: number) => `Preparadas: ${n} de ${max}`,
  known: (n: number, max: number) => `Conhecidas: ${n} de ${max}`,
  cantrips: (n: number, max: number) => `Truques: ${n} de ${max}`,
  arcanumNote: "Arcana Mística: sem espaço de magia; volta no descanso longo.",
  /** Talentos de magias (B-21, Iniciado em Magia). */
  featSetup: {
    list: "Lista de magias",
    ability: "Atributo de conjuração",
    abilityByList: (ability: string) => `Atributo de conjuração: ${ability} (o da lista).`,
    choose: "Escolha…",
    rule2024:
      "Dois truques e uma magia de 1º círculo da lista. A magia fica sempre preparada, sai uma vez sem espaço por descanso longo e também com os seus espaços.",
    rule2014:
      "Dois truques e uma magia de 1º nível da lista. A magia sai uma vez sem espaço, no nível mais baixo, por descanso longo.",
    pending: "Escolha para usar as magias do talento.",
    listChanged: (name: string, list: string) => `${name}: lista de ${list}.`,
    abilityChanged: (name: string, ability: string) => `${name}: atributo ${ability}.`,
  },
  castHow: "Como conjurar",
  castFree: "Sem espaço (1 por descanso longo)",
  castFreeUsed: "Sem espaço — já usada; volta no descanso longo",
  castSlot: "Com espaço",
  howFree: " sem espaço (talento)",
  /** Mago: Maestria de Magias e Assinatura Mágica. */
  marks: {
    title: "Magias de domínio",
    help: {
      "spell-mastery": (always: boolean, actionOnly: boolean) =>
        `Saem sem espaço, no círculo delas, quantas vezes quiser${
          always ? "; ficam sempre preparadas" : ", se estiverem preparadas"
        }${actionOnly ? ". Só magias de uma ação" : ""}. Para subir o círculo, gaste um espaço.`,
      "signature-spells": () =>
        "Sempre preparadas e fora da conta. Cada uma sai uma vez no 3º círculo sem espaço; volta no descanso curto ou longo.",
    } as Record<"spell-mastery" | "signature-spells", (always: boolean, actionOnly: boolean) => string>,
    slot: (circle: string) => `Magia de ${circle}`,
    none: "— nenhuma —",
    emptyBook: (circle: string) => `Nenhuma magia de ${circle} no grimório.`,
    used: "já usada — volta no descanso",
    ready: "disponível",
    done: (feature: string, name: string) => `${feature}: ${name}.`,
    cleared: (feature: string, circle: string) => `${feature}: vaga de ${circle} livre.`,
    badge: (feature: string) => feature,
    castFree: (feature: string) => `Sem espaço (${feature})`,
    castFreeUsed: (feature: string) => `Sem espaço (${feature}) — já usada; volta no descanso`,
    how: (feature: string) => ` sem espaço (${feature})`,
  },
  overchannel: {
    label: "Sobrecarga: dano máximo",
    free: "O primeiro uso até o descanso longo não custa nada.",
    cost: (expr: string) => `Vai custar ${expr} de dano Necrótico em você (ignora Resistência e Imunidade).`,
    onlySlot: (max: number) => `Só com espaço de magia do 1º ao ${max}º círculo.`,
    self: (expr: string) =>
      `Sobrecarga: você sofre ${expr} Necrótico (ignora Resistência e Imunidade). Aplique no painel de dano.`,
    rollSelf: (expr: string) => `Rolar ${expr} em você`,
    selfLabel: "Sobrecarga (dano em você)",
  },
  maxCircle: (n: number) => (n ? `Conjura até o ${n}º círculo` : "Só truques por enquanto"),
  blocked: (armor: string) =>
    `${armor} sem treinamento: não é possível conjurar magias enquanto estiver vestida.`,

  slots: "Espaços de magia",
  castingTitle: "Conjuração",
  learnShort: "Aprender",
  bookShort: "Ao grimório",
  inListShort: "Na lista",
  removeShort: "Esquecer",
  slotsFrom: (from: string) => `Pela tabela de ${from}`,
  circle: (n: number) => `${n}º círculo`,
  pact: (n: number) => `Pacto (${n}º círculo)`,
  pactNote: "Voltam no descanso curto ou longo.",
  slotCount: (available: number, max: number) => `${available} de ${max}`,
  spendSlot: (label: string) => `Gastar um espaço de ${label}`,
  restoreSlot: (label: string) => `Devolver um espaço de ${label}`,
  slotSpent: (label: string) => `Espaço de ${label} gasto.`,
  slotRestored: (label: string) => `Espaço de ${label} devolvido.`,
  noSlots: "Sem espaços de magia.",

  concentration: "Concentração",
  concentratingOn: (name: string, circle: string) => `Concentrado em ${name} (${circle}).`,
  endConcentration: "Encerrar Concentração",
  concentrationEnded: (name: string) => `Concentração em ${name} encerrada.`,
  willEnd: (name: string) => `Atenção: ao conjurar, a Concentração em ${name} termina (só uma por vez).`,

  arcaneRecovery: "Recuperação Arcana",
  arcaneHelp: (budget: number) =>
    `Ao terminar um descanso curto, uma vez por descanso longo: recupere espaços com soma de círculos até ${budget} (nenhum de 6º ou mais).`,
  arcaneUsed: "Já usada; volta no descanso longo.",
  arcaneCount: (circle: string) => `Espaços de ${circle} a recuperar`,
  arcaneDo: "Recuperar espaços",
  arcaneDone: (name: string, n: number) => `${name}: ${n} espaço(s) de volta.`,

  mine: "Minhas magias",
  mineEmpty: "Nenhuma magia ainda. Adicione do catálogo abaixo.",
  level: (n: number) => (n === 0 ? "Truques" : `${n}º círculo`),
  badges: { concentration: "Concentração", ritual: "Ritual", favorite: "Favorita", prepared: "Preparada" },
  alwaysReady: "sempre pronta",
  inBook: "no grimório, não preparada",
  notPrepared: "não preparada",
  cast: (name: string) => `Conjurar ${name}`,
  castShort: "Conjurar",
  castWith: "Espaço",
  castAsRitual: "Como Ritual (+10 minutos, sem espaço)",
  confirmCast: "Conjurar",
  cancel: "Cancelar",
  cast_done: (name: string, how: string) => `${name} conjurada${how}.`,
  howSlot: (circle: string) => ` com espaço de ${circle}`,
  howRitual: " como Ritual",
  howPact: (circle: string) => ` com espaço de pacto (${circle})`,
  endedBy: (name: string) => ` A Concentração em ${name} terminou.`,
  prepare: (name: string) => `Preparar ${name}`,
  unprepare: (name: string) => `Despreparar ${name}`,
  prepareShort: "Preparar",
  unprepareShort: "Despreparar",
  preparedDone: (name: string) => `${name}: preparada.`,
  unpreparedDone: (name: string) => `${name}: não preparada.`,
  favorite: (name: string) => `Favoritar ${name}`,
  unfavorite: (name: string) => `Tirar ${name} das favoritas`,
  favoriteDone: (name: string, on: boolean) => (on ? `${name}: favorita.` : `${name}: saiu das favoritas.`),
  remove: (name: string) => `Remover ${name}`,
  removed: (name: string) => `${name}: removida da lista.`,
  details: (name: string) => `Detalhes de ${name}`,

  result: "Resultado",
  resultSave: (dc: number, ability: string) => `Os alvos fazem resistência de ${ability} contra CD ${dc}.`,
  rollSpellAttack: "Rolar ataque de magia",
  rollDamage: (expr: string, type: string) => `Rolar dano ${expr} ${type}`,
  rollHeal: (expr: string) => `Rolar cura ${expr}`,
  damageLabel: (name: string, type: string) => `Dano: ${name} — ${type}`,
  healLabel: (name: string) => `Cura: ${name}`,

  facts: {
    level: "Círculo",
    school: "Escola",
    time: "Tempo de conjuração",
    range: "Alcance",
    components: "Componentes",
    duration: "Duração",
    classes: "Listas",
    save: "Resistência",
    attack: "Ataque",
    damage: "Dano",
    heal: "Cura",
  },
  attackKinds: { melee: "corpo a corpo", ranged: "à distância" },
  cantripLevel: "Truque",
  showSrd: "Mostrar texto do SRD (inglês)",
  hideSrd: "Esconder texto do SRD",
  higherLevels: "Em níveis superiores",
  srdNote:
    "Texto do SRD em inglês (CC-BY-4.0). O nome e os dados acima seguem o Livro do Jogador em português.",
  note: "Minha anotação",
  saveNote: "Salvar anotação",
  noteSaved: (name: string) => `Anotação de ${name} salva.`,

  catalog: "Catálogo de magias",
  search: "Buscar magia (português ou inglês)",
  filterLevel: "Círculo",
  filterSchool: "Escola",
  filterAll: "Todos",
  filterAllSchools: "Todas",
  onlyClass: (cls: string) => `Só da lista de ${cls}`,
  onlyConcentration: "Só Concentração",
  onlyRitual: "Só Ritual",
  results: (shown: number, total: number) =>
    shown < total ? `Mostrando ${shown} de ${total}. Refine a busca para ver o resto.` : `${total} magia(s).`,
  add: (name: string) => `Adicionar ${name}`,
  addToBook: (name: string) => `Copiar ${name} para o grimório`,
  added: (name: string) => `${name}: adicionada.`,
  addedToBook: (name: string) => `${name}: no grimório (prepare para conjurar).`,
  inList: "Na lista",
  alwaysPrepared: (subclass: string) => `sempre preparada — ${subclass}`,
  selfHeal: (feature: string, amount: number) =>
    `${feature}: se curou outra criatura, você também recupera ${amount} PV (use "Curar" na aba Principal).`,
  expanded: "lista expandida",
  terrain: "Terreno do círculo",
  terrainNone: "— escolha —",
  terrainHint2024: "Pode trocar ao terminar um Descanso Longo.",
  terrainHint2014: "No LdJ 2014 o terreno é escolhido uma vez; troque só para corrigir a ficha.",
  terrainDone: (name: string) => `Terreno do círculo: ${name}.`,
  addFor: "Adicionar para",

  favorites: "Magias favoritas",
  favoritesEmpty: "Marque magias com ★ na aba Magias para tê-las aqui.",
};

export const SCHOOL_NAMES: Record<"2014" | "2024", Record<string, string>> = {
  "2014": {
    abjuration: "Abjuração",
    conjuration: "Conjuração",
    divination: "Adivinhação",
    enchantment: "Encantamento",
    evocation: "Evocação",
    illusion: "Ilusão",
    necromancy: "Necromancia",
    transmutation: "Transmutação",
  },
  "2024": {
    abjuration: "Abjuração",
    conjuration: "Invocação",
    divination: "Adivinhação",
    enchantment: "Encantamento",
    evocation: "Evocação",
    illusion: "Ilusão",
    necromancy: "Necromancia",
    transmutation: "Transmutação",
  },
};
