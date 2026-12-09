export const classActionsText = {
  title: "Ações de classe",
  uses: (available: number, max: number | null) => (max === null ? "ilimitado" : `${available}/${max}`),
  die: (die: number) => `d${die}`,
  slot: { action: "Ação", bonus: "Ação bônus", reaction: "Reação", none: "Sem ação" },
  use: (name: string) => `Usar ${name}`,
  useShort: "Usar",
  used: (name: string) => `${name}: usado.`,
  usedRoll: (name: string, die: number, roll: number) => `${name}: d${die} = ${roll}.`,
  usedExpr: (name: string, expr: string, roll: number) =>
    `${name}: ${expr.startsWith("1d") && !expr.includes("+") && !expr.includes("-") ? expr.slice(1) : expr} = ${roll}.`,
  success: " A divindade intervém.",
  failure: (max: number) => ` Precisava de ${max} ou menos: não foi desta vez.`,
  dc: (dc: number) => `CD ${dc}`,
  pool: (n: number, kind: "split" | "temp-hp" | "self-temp-hp" | "each" | "reduce" | "self-heal") =>
    kind === "reduce"
      ? `reduz ${n} de dano`
      : kind === "self-heal"
        ? `você recupera ${n} PV`
        : kind === "temp-hp"
          ? `${n} PV temporários para cada um`
          : kind === "self-temp-hp"
            ? `você ganha ${n} PV temporários`
            : kind === "each"
              ? `cada um recupera ${n} PV`
              : `${n} PV para dividir`,
  dice: "Dados",
  diceHint: (max: number, sides: number) => `até ${max}d${sides} de uma vez`,
  usedVariable: (name: string, expr: string, roll: number, temp: number | null) =>
    `${name}: ${expr} = ${roll} PV${temp ? ` e ${temp} PV temporário${temp === 1 ? "" : "s"}` : ""}.`,
  selfTemp: (n: number) => ` Você ganhou ${n} PV temporários.`,
  selfHealed: (n: number) => ` Você recuperou ${n} PV.`,
  restored: (name: string) => ` ${name}: tudo de volta.`,
  cost: (n: number) => `custa ${n}`,
  noSlot: "Sem espaço de magia livre.",
  smiteOption: (level: number, expr: string) => `${level}º círculo (${expr})`,
  smite: (name: string, level: number, expr: string, roll: number) =>
    `${name} com espaço de ${level}º círculo: ${expr} = ${roll} de dano radiante.`,
  pointsLabel: "Pontos",
  spent: (name: string, n: number) => `${name}: ${n} ponto${n === 1 ? "" : "s"} gasto${n === 1 ? "" : "s"}.`,
  font: {
    title: "Fonte de Magia",
    points: (available: number, max: number) => `${available}/${max} Pontos de Feitiçaria`,
    toPoints: "Espaço → pontos",
    slotGives: (level: number) => `${level}º círculo (+${level})`,
    convert: "Converter",
    toSlot: "Pontos → espaço",
    slotCosts: (level: number, cost: number) => `${level}º círculo (${cost} pontos)`,
    create: "Criar espaço",
    converted: (level: number, gained: number) =>
      `Espaço de ${level}º círculo virou ${gained} Ponto${gained === 1 ? "" : "s"} de Feitiçaria.`,
    created: (level: number, cost: number) =>
      `${cost} Pontos de Feitiçaria viraram um espaço de ${level}º círculo.`,
  },
  slotOnly: (level: number) => `${level}º círculo`,
  usedSlot: (name: string, level: number) => `${name}: espaço de ${level}º círculo gasto.`,
  onSelf: "Em você",
  points: (name: string, n: number, self: boolean) =>
    `${name}: ${n} ponto${n === 1 ? "" : "s"} gasto${n === 1 ? "" : "s"}${self ? `; você recuperou ${n} PV.` : ` (${n} PV para quem você tocou).`}`,
  rollLabel: (name: string) => `${name}`,
  onSuccessAsk: (name: string, roll: number) => `${name}: tirou ${roll}. Deu certo?`,
  onSuccessYes: "Deu certo (gasta um uso)",
  onSuccessNo: "Ainda falhou (não gasta)",
  notSpent: (name: string) => `${name}: ainda falhou; o uso não foi gasto.`,
  slotRecovery: (resource: string) => `Gastar um espaço de magia para recuperar 1 ${resource}`,
  slotLevel: "Círculo",
  slotRecovered: (resource: string, level: number) => `Espaço de ${level}º círculo gasto: +1 ${resource}.`,
} as const;
