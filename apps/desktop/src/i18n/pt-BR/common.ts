/**
 * Textos da interface em pt-BR (RNF-10). Nenhum texto visível fica escrito direto nos componentes.
 */
export const common = {
  appName: "Grimório de Bolso",
  cancel: "Cancelar",
  save: "Salvar",
  close: "Fechar",
  actions: "Ações",
  edition: (e: string) => `D&D ${e}`,
  storageError: "Não foi possível abrir os seus dados",
  storageErrorHelp:
    "Nada foi alterado. Se o problema continuar, envie o arquivo de log (pasta de dados do app, subpasta logs) para análise.",
  browserPreview: "Pré-visualização no navegador: nada é salvo.",
  unexpectedError: (msg: string) => `Algo deu errado: ${msg}`,
} as const;

export const profilesText = {
  title: "Quem vai jogar?",
  create: "Criar perfil",
  createTitle: "Novo perfil",
  rename: "Renomear",
  renameTitle: "Renomear perfil",
  nameLabel: "Nome do perfil",
  nameHelp: "Cada perfil tem os próprios personagens, preferências e backups.",
  archive: "Arquivar",
  unarchive: "Restaurar",
  delete: "Excluir definitivamente",
  showArchived: "Mostrar perfis arquivados",
  archived: "arquivado",
  open: (name: string) => `Abrir o perfil ${name}`,
  openPrefix: "Abrir o perfil",
  menu: (name: string) => `Ações do perfil ${name}`,
  emptyTitle: "Crie o seu primeiro perfil",
  emptyText:
    "Um perfil guarda os seus personagens. Se outras pessoas usam este computador, cada uma pode ter o seu.",
  deleteTitle: (name: string) => `Excluir o perfil ${name}?`,
  deleteText:
    "O perfil e todos os personagens dele saem do aplicativo. Os arquivos ficam na lixeira interna do app e só podem ser recuperados manualmente.",
  switchProfile: "Trocar perfil",
  backup: "Fazer backup",
  backupDone: (name: string, folder: string, count: number) =>
    `Backup de ${name} concluído e verificado (${count} ${count === 1 ? "personagem" : "personagens"}): ${folder}`,
  restore: "Restaurar backup",
  restoreDone: (name: string) => `Backup restaurado como o perfil "${name}".`,
  restoreHelp: "O backup é conferido antes e volta como um perfil novo; nenhum perfil existente é alterado.",
} as const;

export const libraryText = {
  title: "Personagens",
  newCharacter: "Novo personagem",
  search: "Buscar",
  searchPlaceholder: "Nome, raça ou classe",
  edition: "Edição",
  allEditions: "Todas",
  cls: "Classe",
  allClasses: "Todas",
  sort: "Ordenar por",
  sortName: "Nome",
  sortRecent: "Alterados recentemente",
  showArchived: "Mostrar arquivados",
  view: "Visualização",
  viewCards: "Cards",
  viewList: "Lista",
  viewGrid: "Grade",
  count: (shown: number, total: number) =>
    shown === total
      ? `${total} ${total === 1 ? "personagem" : "personagens"}`
      : `${shown} de ${total} personagens`,
  emptyTitle: "Nenhum personagem ainda",
  emptyText:
    "Crie o primeiro personagem deste perfil. O assistente guia cada passo e confere as regras da edição escolhida.",
  noMatchTitle: "Nenhum personagem encontrado",
  noMatchText: "Tente outro termo de busca ou limpe os filtros.",
  clearFilters: "Limpar filtros",
  level: (n: number) => `nível ${n}`,
  colName: "Nome",
  colRaceClass: "Raça e classe",
  colLevel: "Nível",
  colEdition: "Edição",
  colUpdated: "Alterado em",
  archived: "arquivado",
  menu: (name: string) => `Ações de ${name}`,
  open: "Abrir ficha",
  duplicate: "Duplicar",
  exportJson: "Exportar ficha (JSON)",
  exported: (path: string) => `Ficha exportada: ${path}`,
  importJson: "Importar personagem",
  imported: (name: string) => `${name} foi importado.`,
  importedSuffix: "(importado)",
  copySuffix: "(cópia)",
  archive: "Arquivar",
  unarchive: "Restaurar",
  delete: "Excluir definitivamente",
  deleteTitle: (name: string) => `Excluir ${name} definitivamente?`,
  deleteText: "O personagem e todo o histórico dele serão apagados. Esta ação não pode ser desfeita.",
  duplicated: (name: string) => `Cópia criada: ${name}`,
  archivedMsg: (name: string) => `${name} foi arquivado.`,
  restoredMsg: (name: string) => `${name} foi restaurado.`,
  deletedMsg: (name: string) => `${name} foi excluído.`,
} as const;

/** Formata um bônus com sinal: +2, −1, +0. */
export const signed = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);
/** Metros no padrão pt-BR: 10,5 m. */
export const meters = (m: number) => `${m.toLocaleString("pt-BR")} m`;

export const portraitText = {
  choose: "Escolher retrato",
  change: "Trocar retrato",
  remove: "Remover retrato",
  error: (msg: string) => `Não foi possível usar a imagem: ${msg}`,
} as const;

export const livingText = {
  open: "Retrato vivo…",
  title: "Retrato vivo",
  help: "Escolha uma marca e toque na imagem: o olho da esquerda, o olho da direita e o pescoço, logo abaixo do queixo. Com o teclado, as setas movem a marca escolhida (Shift move mais rápido).",
  marks: "Marca",
  eyeLeft: "Olho da esquerda",
  eyeRight: "Olho da direita",
  neck: "Pescoço",
  markAt: (name: string, x: number, y: number) =>
    `${name}: ${Math.round(x * 100)}% da esquerda, ${Math.round(y * 100)}% do topo`,
  image: "Imagem para marcar",
  preview: "Prévia",
  previewState: "Mostrar como",
  vital: { ok: "Normal", low: "PV baixo", down: "Caído", dead: "Morto" },
  breath: "Respiração",
  sway: "Balanço da cabeça",
  blink: "Piscar",
  blinkOptions: { off: "Desligado", rare: "Raro", normal: "Normal", often: "Frequente" },
  skin: "Cor da pálpebra",
  pickSkin: "Pegar da imagem",
  pickingSkin: "Cancelar conta-gotas",
  pickHint: "Toque num pedaço de pele na imagem: a cor dali vira a da pálpebra.",
  autoSkin: "Automático",
  off: "Desligar retrato vivo",
  save: "Salvar",
  saved: "Retrato vivo salvo.",
  removed: "Retrato vivo desligado.",
  reduceNote:
    'Com "reduzir animações" ligado, o retrato fica parado (olhos fechados e cinza continuam quando caído ou morto).',
  loading: "Carregando a imagem…",
  smallFace: "O rosto está pequeno no retrato: a piscada e o balanço quase não vão aparecer.",
  frameFirst: "Aproximar o rosto…",
} as const;

/** Enquadrar o retrato: escolher a parte da imagem que aparece no círculo. */
export const frameText = {
  open: "Enquadrar…",
  title: "Enquadrar retrato",
  help: "Arraste o quadrado para escolher o que aparece no círculo e use Aproximar para chegar perto do rosto. Com o teclado, as setas movem o quadrado (Shift move mais rápido).",
  image: "Imagem inteira, com o quadrado do retrato",
  square: (x: number, y: number) =>
    `Quadrado do retrato: centro a ${Math.round(x * 100)}% da esquerda e ${Math.round(y * 100)}% do topo`,
  zoom: "Aproximar",
  preview: "Como fica",
  reset: "Centralizar",
  save: "Salvar",
  saved: "Enquadramento salvo.",
  rigMoved: "As marcas do retrato vivo acompanharam o enquadramento; confira em Retrato vivo.",
  loading: "Carregando a imagem…",
} as const;
