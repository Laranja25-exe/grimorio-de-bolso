export const booksText = {
  open: "Livros",
  title: "Biblioteca de livros",
  intro:
    "Os livros ficam só neste computador e servem para todos os perfis. O app guarda uma cópia do PDF; o arquivo original não é alterado. Os livros não entram nas fichas exportadas nem nos backups. Importe só PDFs que você pode usar: o SRD, que a Wizards distribui de graça, material de terceiros ou o seu homebrew.",
  back: "Voltar",
  import: "Importar PDF",
  importing: "Copiando o PDF para a biblioteca…",
  reading: (page: number, total: number) => `Lendo o texto: página ${page} de ${total}`,
  readDone: (title: string, pages: number, withText: number, confirmEdition: boolean) =>
    `${title}: texto lido em ${withText} de ${pages} páginas.${confirmEdition ? " Confirme a edição do livro." : ""}`,
  empty:
    "Nenhum livro ainda. Importe um PDF seu: o SRD 5.1 ou 5.2.1 (gratuitos, da Wizards), material de terceiros ou homebrew.",
  pages: (n: number, withText: number) => `${n} páginas, ${withText} com texto`,
  notRead: "Texto ainda não lido",
  size: (bytes: number) =>
    `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`,
  editionUnknown: "Edição não confirmada",
  edition: (e: string) => `D&D ${e}`,
  extractedNote: "Texto extraído automaticamente — ainda não revisado. Não vale como regra.",
  edit: (title: string) => `Editar ${title}`,
  editShort: "Editar",
  viewPages: (title: string) => `Ver páginas de ${title}`,
  viewPagesShort: "Ver páginas",
  reread: (title: string) => `Ler o texto de ${title} de novo`,
  rereadShort: "Ler de novo",
  remove: (title: string) => `Remover ${title}`,
  removeShort: "Remover",
  removeTitle: (title: string) => `Remover "${title}" da biblioteca?`,
  removeBody:
    "A cópia do PDF e o texto lido saem do app. O seu arquivo original não é apagado; dá para importar de novo depois.",
  removed: (title: string) => `${title}: removido da biblioteca.`,
  form: {
    title: "Título",
    edition: "Edição",
    editions: { "2014": "D&D 2014", "2024": "D&D 2024", none: "Ainda não sei" },
    suggestion: (e: string, reason: string) =>
      `Sugestão do app: D&D ${e} (${reason}). Confirme só se estiver certo.`,
    noSuggestion: (reason: string) => `O app não sugere edição: ${reason}.`,
    origin: "Origem (de onde veio o arquivo)",
    save: "Salvar",
    cancel: "Cancelar",
    saved: (title: string) => `${title}: dados salvos.`,
  },
  viewer: {
    title: (book: string) => `Páginas de ${book}`,
    page: "Página",
    printed: (label: string) => `Página impressa: ${label}`,
    previous: "Página anterior",
    next: "Próxima página",
    chapter: (c: string) => `Capítulo: ${c}`,
    noChapter: "Capítulo: o PDF não tem marcadores",
    noText: "Esta página não tem texto (pode ser só imagem). Use “Ler páginas sem texto” na lista de livros.",
    status: { extracted: "Extraído automaticamente", reviewed: "Revisado", validated: "Validado" },
    showImage: "Ver a página como imagem",
    hideImage: "Esconder a imagem da página",
    imageAlt: (n: number) => `Imagem da página ${n} do PDF`,
    tables: "Tabelas desta página",
    hideTables: "Esconder as tabelas",
    tablesNone: "Nenhuma tabela achada nesta página.",
    tablesNote:
      "Tabelas lidas automaticamente pelas posições do texto: colunas podem sair trocadas ou juntas. Confira com a imagem da página antes de usar.",
    tableCaption: (n: number, rows: number, cols: number) => `Tabela ${n} (${rows} linhas, ${cols} colunas)`,
    copyTable: (n: number) => `Copiar a tabela ${n}`,
    copyTableShort: "Copiar",
    copied: (n: number) => `Tabela ${n} copiada (cola direto numa planilha).`,
    tablesFromImage: "As tabelas só são achadas em páginas com texto do próprio PDF.",
    fromImage: "Lido de imagem — pode ter erros de leitura (ex.: “Id8” no lugar de “1d8”). Revise.",
    close: "Fechar páginas",
  },
  ocr: {
    missing: (n: number) =>
      n === 1
        ? "1 página sem texto (pode ser imagem escaneada)."
        : `${n} páginas sem texto (podem ser imagens escaneadas).`,
    run: (title: string) => `Ler as páginas sem texto de ${title} com o reconhecimento do Windows`,
    runShort: "Ler páginas sem texto",
    stop: "Parar",
    unavailable:
      "Para ler páginas escaneadas, o app usa o reconhecimento de texto do Windows, que só existe no app instalado no Windows.",
    notPortuguese: (lang: string) =>
      `O Windows não tem o reconhecimento em português instalado; será usado ${lang}, que erra mais os acentos. Para instalar: Configurações → Hora e idioma → Idioma e região → Adicionar idioma → Português (Brasil).`,
    progress: (page: number, total: number) => `Lendo imagens: página ${page} de ${total}`,
    done: (read: number, total: number) =>
      `Reconhecimento terminado: texto em ${read} de ${total} páginas que estavam sem texto. O texto lido de imagem pode ter erros — revise antes de confiar.`,
    stopped: (read: number) => `Leitura interrompida. ${read} páginas foram lidas e já estão salvas.`,
  },
  failed: (detail: string) => `Não foi possível: ${detail}`,
  linked: (l: {
    spells: number;
    feats: number;
    features: number;
    kept: number;
    newSpells: number;
    newFeats?: number;
    newBackgrounds?: number;
    newSpecies?: number;
    newSubclasses?: number;
    newOptionLists?: number;
    newBeasts?: number;
  }) => {
    const extra = [
      l.newSpells ? `${l.newSpells} magias` : "",
      l.newFeats ? `${l.newFeats} talentos` : "",
      l.newBackgrounds ? `${l.newBackgrounds} antecedentes` : "",
      l.newSpecies ? `${l.newSpecies} espécies ou sub-raças` : "",
      l.newSubclasses ? `${l.newSubclasses} subclasses` : "",
      l.newOptionLists ? `${l.newOptionLists} listas de opções (invocações, metamagia, manobras…)` : "",
      l.newBeasts ? `${l.newBeasts} feras para a Forma Selvagem` : "",
    ].filter(Boolean);
    const list = extra.length > 1 ? `${extra.slice(0, -1).join(", ")} e ${extra.at(-1)!}` : (extra[0] ?? "");
    return `Texto ligado ao app: ${l.spells} magias, ${l.feats} talentos e ${l.features} características${
      l.kept ? ` (${l.kept} trechos que você revisou ficaram como estavam)` : ""
    }.${
      list
        ? ` Do seu livro, fora do conteúdo aberto: ${list}, já disponíveis nas fichas desta edição (marcados “do seu livro — não revisado”).`
        : ""
    }`;
  },
  identified: {
    label: (title: string) => `Livro reconhecido: ${title}`,
    text: (what: string) => `Parece ser o ${what}.`,
    confirm: (edition: string) => `Sim, é da edição ${edition}`,
    done: (title: string) => `"${title}" confirmado.`,
  },
  linkNeedsEdition: "Confirme a edição para o texto aparecer nas fichas dessa edição.",
  search: {
    label: "Buscar nos livros",
    placeholder: "ex.: bola de fogo, vantagem, descanso longo",
    submit: "Buscar",
    results: "Resultados da busca",
    count: (n: number) =>
      n === 0 ? "Nada encontrado." : n === 1 ? "1 página encontrada." : `${n} páginas encontradas.`,
    where: (book: string, chapter: string | null, page: string) =>
      `${book}${chapter ? ` · ${chapter}` : ""} · p. ${page}`,
  },
};

/** "Texto do livro" dentro da ficha (M26). */
export const bookTextStrings = {
  show: (name: string) => `Texto do livro: ${name}`,
  readAll: "Ler tudo, página e revisão",
  hide: (name: string) => `Esconder o texto do livro: ${name}`,
  textOf: (name: string) => `Texto do livro de ${name}`,
  loading: "Procurando nos seus livros…",
  none: (edition: string) =>
    `Sem texto de livro para isto. Se você tiver um PDF com esta regra (D&D ${edition}), importe em "Livros" e confirme a edição para ver o texto aqui.`,
  where: (book: string, page: string) => `${book} · p. ${page}`,
  status: { extracted: "Extraído automaticamente", reviewed: "Revisado", validated: "Validado" },
  unreviewed:
    "Lido automaticamente do PDF: confira com o livro. As regras da ficha não mudam por causa deste texto.",
  divergent: "O livro e o app não batem aqui. O app continua usando o valor dele; confira qual está certo:",
  divergence: (fact: string, book: string, app: string) => `${fact}: livro diz ${book}, app usa ${app}`,
  edit: "Corrigir o texto",
  editLabel: "Texto do trecho (ao salvar, fica como revisado)",
  markReviewed: "Marcar como revisado",
  validate: "Validar",
  cancel: "Cancelar",
  saveEdit: "Salvar correção",
  failed: (detail: string) => `Não foi possível: ${detail}`,
};
