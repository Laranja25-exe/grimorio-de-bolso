import type { Accent, ThemeMode, ThemeStyle } from "../../themes/themes";

export const appearanceText = {
  open: "Aparência",
  title: "Aparência",
  intro:
    "O visual vale para este perfil. Ele muda só cores, fontes e cantos — nunca as regras ou os cálculos.",
  back: "Voltar",
  style: "Estilo",
  styles: {
    arcana: { name: "Fantasia arcana", hint: "Pedra lunar, lápis-lazúli e ouro velho" },
    medieval: { name: "Fantasia medieval", hint: "Pergaminho, couro e verde de brasão" },
    modern: { name: "Fantasia moderna", hint: "Limpo, com a fonte do Windows" },
    "dark-fantasy": { name: "Dark Fantasy", hint: "Ferro, carmesim e brasa" },
    bosque: { name: "Bosque Ancestral", hint: "Casca, folha e ouro de seiva, com galhos e tábuas" },
    arcano: {
      name: "Arcano Estelar",
      hint: "Céu noturno, prata e ouro, com selos rúnicos e dado de cristal",
    },
    forja: { name: "Forja Anã", hint: "Ferro, latão e brasa, com cantoneiras rebitadas e dado de aço" },
    cripta: { name: "Cripta", hint: "Pedra fria, ossos e luz verde de alma, com dado de osso" },
  } satisfies Record<ThemeStyle, { name: string; hint: string }>,
  mode: "Claro ou escuro",
  modes: {
    auto: "Automático (segue o Windows)",
    light: "Claro",
    dark: "Escuro",
  } satisfies Record<ThemeMode, string>,
  nowShowing: (dark: boolean) => `Agora: ${dark ? "escuro" : "claro"}.`,
  accent: "Cor de destaque",
  accentHint: "Botões principais, abas e o anel de foco.",
  accents: {
    theme: "A do estilo",
    lapis: "Lápis-lazúli",
    emerald: "Esmeralda",
    crimson: "Carmesim",
    amethyst: "Ametista",
    amber: "Âmbar",
    teal: "Verde-azulado",
  } satisfies Record<Accent, string>,
  accentOverridden: "As cores personalizadas abaixo estão no lugar do destaque neste modo.",
  custom: "Cores personalizadas",
  customHint: (dark: boolean) =>
    `Troque as cores principais do modo ${dark ? "escuro" : "claro"}. As do outro modo ficam como estão.`,
  customOn: "Usar cores personalizadas",
  colors: { stone: "Fundo", vellum: "Superfície", ink: "Texto", lapis: "Destaque" },
  customReset: "Voltar às cores do estilo",
  contrastOk: "Contraste bom em todos os textos.",
  contrastBad: "Pouco contraste — alguns textos podem ficar difíceis de ler:",
  contrastPair: (pair: string, ratio: number) =>
    `${pair}: ${ratio.toLocaleString("pt-BR")}:1 (o mínimo recomendado é 4,5:1)`,
  preview: "Prévia",
  sampleTitle: "Lia, Druida 5",
  sampleText: "Texto da ficha, com um valor explicado e um botão.",
  sampleSoft: "Texto secundário",
  sampleButton: "Conjurar",
  sampleAlert: "Concentração em Raio Lunar",
  saved: "Aparência salva.",
};

/** Organização da ficha (B-23): abas e seções por perfil. */
export const sheetLayoutText = {
  title: "Ficha: abas e seções",
  intro:
    "Escolha a ordem das abas e o que aparece. Vale para todas as fichas deste perfil e não muda nenhum valor.",
  tabs: "Abas",
  show: (tab: string) => `Mostrar a aba ${tab}`,
  showShort: "Mostrar",
  mainAlways: "sempre à mostra",
  up: (tab: string) => `Mover ${tab} para cima`,
  down: (tab: string) => `Mover ${tab} para baixo`,
  sections: "Seções",
  sectionNames: {
    roll: "Painel de rolagem (visuais com pacote)",
    abilities: "Habilidades no painel de magia (visuais com pacote)",
    passives: "Valores passivos, proficiências e idiomas",
    pending: "Ainda sem efeito aplicado",
  },
  reset: "Voltar ao padrão",
  saved: "Organização da ficha salva.",
} as const;
