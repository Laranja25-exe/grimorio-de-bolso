export const resourcesText = {
  title: "Recursos e descansos",
  hitDice: "Dados de vida",
  hitDiceValue: (available: number, count: number, die: number) => `${available}/${count} (d${die})`,
  none: "Nenhum recurso de classe com usos limitados neste nível.",
  unlimited: "ilimitado",
  of: (available: number, max: number) => `${available} de ${max}`,
  pointsLabel: (name: string) => `Pontos de ${name} a gastar ou recuperar`,
  spend: "Usar",
  spendNamed: (name: string) => `Usar ${name}`,
  restore: "Recuperar",
  restoreNamed: (name: string) => `Recuperar ${name}`,
  spendPoints: (name: string) => `Gastar pontos de ${name}`,
  restorePoints: (name: string) => `Recuperar pontos de ${name}`,
  recovery: (short: "none" | "one" | "all") =>
    short === "all"
      ? "Recupera tudo no descanso curto ou longo"
      : short === "one"
        ? "Recupera 1 no descanso curto e tudo no longo"
        : "Recupera tudo no descanso longo",
  spent: (name: string) => `${name}: uso registrado.`,
  restored: (name: string) => `${name}: recuperado.`,
  shortRest: "Descanso curto",
  longRest: "Descanso longo",
  hitDiceShort: (dice: string) => `Dados de Vida ${dice}`,
  longSub: "tudo volta ao máximo",
  shortTitle: "Descanso curto",
  longTitle: "Descanso longo",
  shortIntro:
    "Gaste dados de vida um de cada vez: para cada um, o dado mais o modificador de Constituição viram PV. Você decide depois de cada rolagem se gasta outro.",
  shortMin: (edition: "2014" | "2024") =>
    edition === "2014" ? "Em 2014, cada dado cura no mínimo 0." : "Em 2024, cada dado cura no mínimo 1.",
  longIntro: (edition: "2014" | "2024") =>
    edition === "2014"
      ? "Recupera todos os PV e até metade do total de dados de vida (mínimo 1). Os PV temporários acabam e todos os recursos voltam. A Exaustão diminui 1 nível, se o personagem tiver comido e bebido."
      : "Recupera todos os PV e todos os dados de vida. Os PV temporários acabam, todos os recursos voltam e a Exaustão diminui 1 nível.",
  rollDie: (die: number) => `Rolar 1d${die}`,
  manualLabel: (die: number) => `Valor tirado no d${die} (dado físico)`,
  useManual: "Usar valor",
  undoLast: "Desfazer último dado",
  songIntro: (name: string, die: number) =>
    `${name}: quem gastou Dados de Vida neste descanso (você e os aliados que ouviram) recupera mais 1d${die}. Role o seu:`,
  songRolled: (name: string, roll: number) => `${name}: +${roll} PV.`,
  noDiceLeft: "Sem dados de vida disponíveis.",
  spendLine: (die: number, roll: number, con: string, healed: number) =>
    `1d${die}: ${roll} ${con} → ${healed} PV`,
  preview: "Prévia",
  colWhat: "O quê",
  colBefore: "Antes",
  colAfter: "Depois",
  rowHp: "Pontos de vida",
  rowTemp: "PV temporários",
  rowExhaustion: "Exaustão",
  rowDice: (die: number) => `Dados de vida (d${die})`,
  nothingChanges: "Nada muda.",
  confirmShort: "Concluir descanso curto",
  confirmLong: "Concluir descanso longo",
  cancel: "Cancelar",
  doneShort: "Descanso curto concluído.",
  doneLong: "Descanso longo concluído.",
  refused: (why: string) => `Descanso recusado: ${why}`,
  manualInvalid: (die: number) => `Digite um número inteiro de 1 a ${die}.`,
  healUse: (name: string, heal: string) => `Usar ${name} e curar ${heal}`,
  healed: (name: string, n: number, after: number, max: number) =>
    `${name}: recuperou ${n} PV (${after}/${max}).`,
} as const;
