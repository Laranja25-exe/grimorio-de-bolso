export const healthText = {
  formDamaged: (before: number, after: number) => `PV da Forma Selvagem: ${before} → ${after}.`,
  formReverted: (formHp: number, excess: number) =>
    `A forma caiu (${formHp} PV) e você voltou ao normal; ${excess} de dano passou para você.`,
  formEnded: "A Forma Selvagem terminou.",
  title: "Dano e cura",
  amount: "Quantidade",
  critical: "Foi crítico (2 falhas)",
  criticalHint: "A 0 PV, um acerto crítico conta como 2 falhas nos testes contra a morte.",
  damage: "Sofrer dano",
  heal: "Curar",
  temp: "Ganhar PV temporários",
  damageShort: "Dano",
  tempShort: "PV temp.",
  invalid: "Digite um número inteiro maior que zero.",
  damaged: (amount: number, temp: number, hp: number) =>
    temp > 0
      ? `Sofreu ${amount} de dano: ${temp} dos PV temporários e ${hp} dos PV.`
      : `Sofreu ${amount} de dano.`,
  droppedToZero: "Caiu a 0 PV: Inconsciente e fazendo testes contra a morte.",
  failuresAdded: (n: number) =>
    `Dano com 0 PV: ${n === 2 ? "2 falhas (crítico)" : "1 falha"} no teste contra a morte.`,
  instantDeath: "Morte instantânea: o dano que sobrou é igual ou maior que os PV máximos.",
  diedFailures: "Morreu: três falhas em testes contra a morte.",
  healed: (before: number, after: number, max: number) => `Curado: ${before} → ${after}/${max} PV.`,
  woke: " Acordou (continua Caído).",
  tempGained: (kept: number, offered: number) =>
    kept === offered
      ? `PV temporários: ${kept}.`
      : `PV temporários não acumulam: ficou com ${kept}, o maior.`,
  deathSaves: "Testes contra a morte",
  dying: "Com 0 PV e Inconsciente. Role um teste contra a morte no início de cada turno.",
  stable: "Estável: com 0 PV e Inconsciente, sem rolar testes. Qualquer cura o acorda.",
  successes: "Sucessos",
  failures: "Falhas",
  ofThree: (n: number) => `${n} de 3`,
  roll: "Rolar teste contra a morte",
  manual: "Valor tirado no d20 (dado físico)",
  useManual: "Usar valor",
  manualInvalid: "O d20 vai de 1 a 20.",
  stabilize: "Estabilizar",
  stabilizeHint: "Use quando alguém passar no teste de Medicina CD 10 ou usar uma magia que estabilize.",
  stabilized: "Estabilizado.",
  outcome: {
    success: "Teste contra a morte: sucesso.",
    failure: "Teste contra a morte: falha.",
    "double-failure": "1 natural: duas falhas.",
    revived: "20 natural: recuperou 1 PV e acordou (continua Caído).",
    stable: "Terceiro sucesso: estável.",
    dead: "Terceira falha: morreu.",
  },
  dead: (why: string) => `Morto (${why}).`,
  undo: "Desfazer morte",
  undoTitle: "Desfazer a morte?",
  undoBody:
    "Use para corrigir um engano ou depois de uma ressurreição combinada com o mestre. O personagem volta com 0 PV, morrendo.",
  undone: "Morte desfeita: 0 PV, morrendo.",
  concentrationTitle: "Teste de Concentração",
  concentrationCheck: (dc: number) => `Concentração: resistência de Constituição CD ${dc}.`,
  concentrationPrompt: (spell: string, dc: number) =>
    `Você sofreu dano concentrado em ${spell}: faça uma resistência de Constituição CD ${dc}.`,
  rollConcentration: (dc: number) => `Rolar Constituição (CD ${dc})`,
  concentrationPassed: "Passei no teste",
  concentrationFailed: "Falhei no teste",
  concentrationKept: (spell: string) => `Concentração em ${spell} mantida.`,
  concentrationLost: (spell: string) => `Concentração em ${spell} perdida.`,
} as const;
