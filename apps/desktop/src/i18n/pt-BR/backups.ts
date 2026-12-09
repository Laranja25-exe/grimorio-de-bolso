export const backupsText = {
  open: "Backups",
  title: "Backups",
  intro: (profile: string) =>
    `Cópias dos personagens e das preferências do perfil ${profile}. Os livros da biblioteca não entram (são grandes e ficam no computador).`,
  back: "Voltar",
  auto: "Backup automático",
  enabled: "Fazer backup automático",
  every: "Frequência",
  intervals: { 6: "A cada 6 horas", 24: "Todo dia", 72: "A cada 3 dias", 168: "Toda semana" } as Record<
    number,
    string
  >,
  keep: "Guardar os últimos",
  keepOption: (n: number) => `${n} backups`,
  howItWorks:
    "O app confere a cada 15 minutos enquanto está aberto e só faz um backup novo se algo mudou. Cada backup é conferido depois de gravado.",
  extra: "Cópia extra (pendrive ou HD externo)",
  extraNone: "Sem cópia extra. Os backups ficam só neste computador.",
  extraChoose: "Escolher pasta",
  extraRemove: "Tirar a cópia extra",
  extraHint:
    "Se o pendrive estiver fora na hora do backup, a cópia fica pendente e é feita quando ele voltar.",
  save: "Salvar",
  saved: "Configuração salva.",
  now: "Fazer backup agora",
  working: "Fazendo backup…",
  done: (n: number, extra: boolean) =>
    `Backup feito e conferido (${n} ${n === 1 ? "personagem" : "personagens"})${extra ? ", com a cópia extra" : ""}.`,
  lastRun: (when: string) => `Último backup automático: ${when}.`,
  never: "Ainda não foi feito nenhum backup automático.",
  lastExtra: (when: string) => `Última cópia extra: ${when}.`,
  problem: (msg: string) => `Atenção: ${msg}`,
  history: "Histórico",
  historyEmpty: "Nenhum backup ainda.",
  where: { local: "Neste computador", extra: "Cópia extra" },
  kind: (auto: boolean) => (auto ? "automático" : "manual"),
  characters: (n: number) => `${n} ${n === 1 ? "personagem" : "personagens"}`,
  verify: "Conferir",
  verifyLabel: (when: string) => `Conferir o backup de ${when}`,
  verified: (when: string) => `O backup de ${when} está íntegro.`,
  restore: "Restaurar",
  restoreLabel: (when: string) => `Restaurar o backup de ${when}`,
  restoreTitle: (when: string) => `Restaurar o backup de ${when}?`,
  restoreBody:
    'O backup volta como um perfil NOVO, com "(restaurado)" no nome. O perfil atual não é alterado. Antes, o app confere o backup inteiro.',
  restored: (name: string) => `Restaurado como o perfil "${name}". Troque de perfil para abri-lo.`,
  failed: (detail: string) => `Não foi possível: ${detail}`,
  date: (ms: number) =>
    new Date(ms).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
};
