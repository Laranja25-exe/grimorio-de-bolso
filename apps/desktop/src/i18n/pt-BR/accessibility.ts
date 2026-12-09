import type { MotionPref, ShortcutAction, TextSize } from "../../app/accessibility-model";

export const accessibilityText = {
  open: "Acessibilidade",
  title: "Acessibilidade",
  intro:
    "Estes ajustes valem para este perfil. Eles mudam só como o app aparece e se navega — nunca as regras ou os cálculos.",
  back: "Voltar",
  saved: "Ajuste salvo.",
  skip: "Pular para o conteúdo",

  textSize: "Tamanho do texto",
  textSizes: {
    90: "Menor (90%)",
    100: "Padrão (100%)",
    115: "Maior (115%)",
    130: "Grande (130%)",
    150: "Muito grande (150%)",
  } satisfies Record<TextSize, string>,
  sample: "Exemplo: Guerreiro, CA 17, 44 PV.",

  contrast: "Contraste",
  highContrast: "Alto contraste",
  highContrastHint:
    "Preto e branco puros, bordas mais grossas e links sublinhados. Fica por cima do tema e das cores escolhidas em Aparência.",
  contrastOnInAppearance:
    "O alto contraste está ligado (em Acessibilidade): as cores do tema ficam guardadas, mas não aparecem.",

  motion: "Animações",
  motions: {
    auto: "Automático (segue o Windows)",
    reduce: "Reduzir (sem animações)",
    show: "Mostrar",
  } satisfies Record<MotionPref, string>,

  shortcuts: "Atalhos de teclado",
  shortcutsHint:
    "Os atalhos usam Ctrl ou Alt para não atrapalhar a digitação. Teclas F1 a F12 também podem ser usadas sozinhas.",
  actions: {
    "tab.main": "Aba Principal",
    "tab.combat": "Aba Combate",
    "tab.spells": "Aba Magias",
    "tab.inventory": "Aba Inventário",
    "tab.features": "Aba Características",
    "tab.story": "Aba Personalidade e História",
    "sheet.gameMode": "Atalho extra para a aba Combate (era o modo de jogo)",
    "open.books": "Abrir Livros",
    "open.backups": "Abrir Backups",
    "open.appearance": "Abrir Aparência",
    "open.accessibility": "Abrir Acessibilidade",
    "open.system": "Abrir Sistema (versão, atualização e diagnóstico)",
  } satisfies Record<ShortcutAction, string>,
  action: "Ação",
  combo: "Atalho",
  none: "Sem atalho",
  change: (action: string) => `Alterar atalho: ${action}`,
  changeShort: "Alterar",
  remove: (action: string) => `Remover atalho: ${action}`,
  removeShort: "Remover",
  capture: "Pressione a nova combinação (Esc cancela)…",
  captureLabel: (action: string) => `Nova combinação para ${action}`,
  reserved: (combo: string) => `${combo} é do Windows ou da edição de texto e não pode virar atalho.`,
  taken: (combo: string, action: string) => `${combo} já é o atalho de “${action}”. Remova-o lá primeiro.`,
  needsModifier: "Use Ctrl ou Alt junto com uma letra ou número (ou uma tecla F1 a F12).",
  restore: "Restaurar atalhos padrão",
  restored: "Atalhos padrão restaurados.",
};
