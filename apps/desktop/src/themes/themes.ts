/**
 * Temas (M23, prompt mestre §23). Cada tema é só um conjunto de variáveis CSS: muda cores,
 * fontes e cantos, nunca cálculos. Os valores do tema "arcana" repetem os de base.css, que
 * vale até o perfil carregar.
 *
 * Toda combinação de texto e fundo é conferida por teste (contraste WCAG AA ≥ 4,5:1).
 */

import type { SheetPack } from "../app/layout";

export type ThemeStyle =
  "arcana" | "medieval" | "modern" | "dark-fantasy" | "bosque" | "arcano" | "forja" | "cripta";
export type ThemeMode = "auto" | "light" | "dark";
export type Resolved = "light" | "dark";

/** Variáveis de cor. Os nomes históricos ficam (lapis = ação principal, gold = 2014, blood = destrutivo). */
export interface Palette {
  stone: string; // fundo
  vellum: string; // superfícies
  ink: string; // texto
  inkSoft: string; // texto secundário
  lapis: string; // ação principal e 2024
  lapisInk: string; // texto sobre a ação principal
  gold: string; // 2014
  blood: string; // ações destrutivas e alertas
  rule: string; // linhas e bordas
  focus: string; // anel de foco
}

export interface ThemeDef {
  id: ThemeStyle;
  /**
   * "themed": pacote temático com a ficha no formato dos protótipos (cabeçalho e três colunas,
   * formulários que abrem ao clicar). "classic": a ficha em blocos de sempre.
   */
  layout?: "classic" | "themed";
  /** Visual só de noite (o modo claro usa a mesma paleta escura). */
  nightOnly?: boolean;
  fontDisplay: string;
  fontBody: string;
  radius: [small: number, medium: number];
  light: Palette;
  dark: Palette;
}

const SANS = '"Alegreya Sans", "Segoe UI", system-ui, sans-serif';

export const THEMES: Record<ThemeStyle, ThemeDef> = {
  /** Grimório: pedra lunar, tinta índigo, lápis-lazúli e ouro velho (o visual original). */
  arcana: {
    id: "arcana",
    fontDisplay: '"Alegreya", Georgia, serif',
    fontBody: SANS,
    radius: [6, 10],
    light: {
      stone: "#e6e9ee",
      vellum: "#f7f8fa",
      ink: "#1b2233",
      inkSoft: "#4a5368",
      lapis: "#2f4fa8",
      lapisInk: "#ffffff",
      gold: "#8a6416",
      blood: "#a32638",
      rule: "#c9cfd9",
      focus: "#b8860b",
    },
    dark: {
      stone: "#121726",
      vellum: "#1b2236",
      ink: "#e6e9f2",
      inkSoft: "#a9b1c6",
      lapis: "#8fa8ff",
      lapisInk: "#121726",
      gold: "#d9b25c",
      blood: "#ff8a96",
      rule: "#323b55",
      focus: "#f0c75e",
    },
  },
  /** Pergaminho e couro: verde de brasão, ouro de iluminura, vermelho de lacre. */
  medieval: {
    id: "medieval",
    fontDisplay: '"IM Fell English", "Alegreya", Georgia, serif',
    fontBody: SANS,
    radius: [3, 6],
    light: {
      stone: "#e7dbc0",
      vellum: "#f7f0de",
      ink: "#2a1f14",
      inkSoft: "#5b4934",
      lapis: "#2c5a39",
      lapisInk: "#ffffff",
      gold: "#7a5710",
      blood: "#9a2a1c",
      rule: "#cbb893",
      focus: "#8a5a00",
    },
    dark: {
      stone: "#1c1611",
      vellum: "#29211a",
      ink: "#efe4cf",
      inkSoft: "#c4b59c",
      lapis: "#93c9a0",
      lapisInk: "#1c1611",
      gold: "#e2bb63",
      blood: "#ff9c88",
      rule: "#4a3d2e",
      focus: "#f0c75e",
    },
  },
  /** Fantasia moderna: superfícies limpas, fonte do sistema, verde-azulado. */
  modern: {
    id: "modern",
    fontDisplay: '"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif',
    fontBody: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
    radius: [8, 14],
    light: {
      stone: "#eceff2",
      vellum: "#ffffff",
      ink: "#15181d",
      inkSoft: "#4f5661",
      lapis: "#0e6767",
      lapisInk: "#ffffff",
      gold: "#875a00",
      blood: "#b42318",
      rule: "#d3d8de",
      focus: "#0e6767",
    },
    dark: {
      stone: "#0f1114",
      vellum: "#181b20",
      ink: "#e9ecef",
      inkSoft: "#a3abb5",
      lapis: "#5ec8c8",
      lapisInk: "#0f1114",
      gold: "#e3b341",
      blood: "#ff8b7d",
      rule: "#2c3139",
      focus: "#5ec8c8",
    },
  },
  /**
   * Bosque Ancestral (pacote temático, guia de design §2.1): casca, folha e ouro de seiva.
   * Além das variáveis, tem peças próprias em packs/bosque.css (molduras de casca, galhos nos
   * cantos, atributos em fatia de tronco, botões de tábua).
   */
  bosque: {
    id: "bosque",
    layout: "themed",
    fontDisplay: '"Uncial Antiqua", "IM Fell English", Georgia, serif',
    fontBody: '"Alegreya", Georgia, serif',
    radius: [4, 10],
    light: {
      stone: "#e2e6d2",
      vellum: "#f5f3e4",
      ink: "#1e2a16",
      inkSoft: "#4a5a3c",
      lapis: "#2f5226",
      lapisInk: "#ffffff",
      gold: "#7a5710",
      blood: "#9a2a1c",
      rule: "#a8b493",
      focus: "#7a5710",
    },
    dark: {
      stone: "#122016",
      vellum: "#1a2718",
      ink: "#eef0e2",
      inkSoft: "#b9c4a8",
      lapis: "#8fbf6a",
      lapisInk: "#122016",
      gold: "#f0d27a",
      blood: "#ff9a8a",
      rule: "#3d5434",
      focus: "#f0d27a",
    },
  },
  /**
   * Arcano Estelar (pacote temático): céu noturno, prata e ouro; cantos de arco com estrela,
   * atributos em selo rúnico, dado de cristal. É um visual de noite: claro e escuro iguais.
   */
  arcano: {
    id: "arcano",
    layout: "themed",
    nightOnly: true,
    fontDisplay: '"Cinzel Decorative", Cinzel, "Cormorant Garamond", Georgia, serif',
    fontBody: '"Alegreya Sans", "Segoe UI", system-ui, sans-serif',
    radius: [6, 12],
    light: {
      stone: "#0e1324",
      vellum: "#1a2138",
      ink: "#e6e9f2",
      inkSoft: "#a9b1c6",
      lapis: "#8fa8ff",
      lapisInk: "#0e1324",
      gold: "#f0d27a",
      blood: "#ff9aa6",
      rule: "#3a4468",
      focus: "#f0d27a",
    },
    dark: {
      stone: "#0e1324",
      vellum: "#1a2138",
      ink: "#e6e9f2",
      inkSoft: "#a9b1c6",
      lapis: "#8fa8ff",
      lapisInk: "#0e1324",
      gold: "#f0d27a",
      blood: "#ff9aa6",
      rule: "#3a4468",
      focus: "#f0d27a",
    },
  },
  /**
   * Forja Anã (pacote temático): ferro escovado, latão e brasa; cantoneiras rebitadas, atributos
   * em escudinhos de metal, dado de aço. Visual escuro: claro e escuro iguais.
   */
  forja: {
    id: "forja",
    layout: "themed",
    nightOnly: true,
    fontDisplay: '"Metamorphous", "IM Fell English", Georgia, serif',
    fontBody: '"Alegreya Sans", "Segoe UI", system-ui, sans-serif',
    radius: [4, 6],
    light: {
      stone: "#16120f",
      vellum: "#2a2420",
      ink: "#ece6e0",
      inkSoft: "#bbb7b4",
      lapis: "#ff9a4a",
      lapisInk: "#16120f",
      gold: "#e0b85a",
      blood: "#ff8a7a",
      rule: "#56504c",
      focus: "#ffd27a",
    },
    dark: {
      stone: "#16120f",
      vellum: "#2a2420",
      ink: "#ece6e0",
      inkSoft: "#bbb7b4",
      lapis: "#ff9a4a",
      lapisInk: "#16120f",
      gold: "#e0b85a",
      blood: "#ff8a7a",
      rule: "#56504c",
      focus: "#ffd27a",
    },
  },
  /**
   * Cripta (pacote temático): pedra fria, ossos e luz verde de alma; cantos de osso com caveira,
   * atributos em medalhões de pedra rachada, dado de osso. Visual escuro: claro e escuro iguais.
   */
  cripta: {
    id: "cripta",
    layout: "themed",
    nightOnly: true,
    fontDisplay: '"Pirata One", "IM Fell English", Georgia, serif',
    fontBody: '"Alegreya Sans", "Segoe UI", system-ui, sans-serif',
    radius: [3, 8],
    light: {
      stone: "#101211",
      vellum: "#232622",
      ink: "#e6e8e4",
      inkSoft: "#b6b9b8",
      lapis: "#7fe0a0",
      lapisInk: "#101211",
      gold: "#d8d2bc",
      blood: "#ff8a96",
      rule: "#4e5451",
      focus: "#c9f5d8",
    },
    dark: {
      stone: "#101211",
      vellum: "#232622",
      ink: "#e6e8e4",
      inkSoft: "#b6b9b8",
      lapis: "#7fe0a0",
      lapisInk: "#101211",
      gold: "#d8d2bc",
      blood: "#ff8a96",
      rule: "#4e5451",
      focus: "#c9f5d8",
    },
  },
  /** Dark Fantasy: cinza de ferro, carmesim e brasa. */
  "dark-fantasy": {
    id: "dark-fantasy",
    fontDisplay: '"Cormorant Garamond", "Alegreya", Georgia, serif',
    fontBody: SANS,
    radius: [2, 4],
    light: {
      stone: "#d8d2cc",
      vellum: "#ece7e2",
      ink: "#1a1414",
      inkSoft: "#4c4141",
      lapis: "#86192a",
      lapisInk: "#ffffff",
      gold: "#6b5012",
      blood: "#a33a12",
      rule: "#b9aea6",
      focus: "#86192a",
    },
    dark: {
      stone: "#0d0a0a",
      vellum: "#191313",
      ink: "#e9e1dd",
      inkSoft: "#b2a6a0",
      lapis: "#e0727e",
      lapisInk: "#0d0a0a",
      gold: "#cba44c",
      blood: "#ff9c6e",
      rule: "#3b2d2d",
      focus: "#e0727e",
    },
  },
};

export const THEME_ORDER: ThemeStyle[] = [
  "arcana",
  "medieval",
  "modern",
  "dark-fantasy",
  "bosque",
  "arcano",
  "forja",
  "cripta",
];

/** Cores de destaque prontas (troca a ação principal); cada uma tem a versão clara e a escura. */
export const ACCENTS = {
  theme: null,
  lapis: { light: "#2f4fa8", dark: "#8fa8ff" },
  emerald: { light: "#1f6b45", dark: "#7ed3a4" },
  crimson: { light: "#a1202f", dark: "#ff8f9b" },
  amethyst: { light: "#6a3fa0", dark: "#c8a8f5" },
  amber: { light: "#8a5300", dark: "#f2b45a" },
  teal: { light: "#0e6767", dark: "#5ec8c8" },
} as const;
export type Accent = keyof typeof ACCENTS;

/** Tema personalizado: as cores principais trocadas por cima de um estilo. */
export interface CustomColors {
  stone: string;
  vellum: string;
  ink: string;
  lapis: string;
}

export interface Appearance {
  style: ThemeStyle;
  mode: ThemeMode;
  accent: Accent;
  /** null = sem cores personalizadas. Uma cor para cada modo. */
  custom: { light: CustomColors | null; dark: CustomColors | null };
}

export const DEFAULT_APPEARANCE: Appearance = {
  style: "arcana",
  mode: "auto",
  accent: "theme",
  custom: { light: null, dark: null },
};

const HEX = /^#[0-9a-f]{6}$/i;
const isStyle = (v: unknown): v is ThemeStyle => typeof v === "string" && v in THEMES;
const isCustom = (v: unknown): v is CustomColors =>
  !!v &&
  typeof v === "object" &&
  (["stone", "vellum", "ink", "lapis"] as const).every((k) =>
    HEX.test(String((v as Record<string, unknown>)[k])),
  );

/** Lê a preferência gravada, aceitando só valores conhecidos (o resto volta ao padrão). */
export function parseAppearance(raw: unknown): Appearance {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const custom = (r.custom && typeof r.custom === "object" ? r.custom : {}) as Record<string, unknown>;
  return {
    style: isStyle(r.style) ? r.style : DEFAULT_APPEARANCE.style,
    mode: r.mode === "light" || r.mode === "dark" || r.mode === "auto" ? r.mode : "auto",
    accent: typeof r.accent === "string" && r.accent in ACCENTS ? (r.accent as Accent) : "theme",
    custom: {
      light: isCustom(custom.light) ? custom.light : null,
      dark: isCustom(custom.dark) ? custom.dark : null,
    },
  };
}

// ───────────────────────────── Contraste (WCAG 2.x) ─────────────────────────────

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}
/** Texto legível sobre uma cor (preto ou branco, o que tiver mais contraste). */
export const readableOn = (bg: string) =>
  contrast(bg, "#ffffff") >= contrast(bg, "#000000") ? "#ffffff" : "#000000";

/** Pares que precisam de 4,5:1 (texto normal) — usados no teste e no aviso do tema personalizado. */
export function contrastProblems(p: Palette): Array<{ pair: string; ratio: number }> {
  const pairs: Array<[string, string, string]> = [
    ["texto / superfície", p.ink, p.vellum],
    ["texto / fundo", p.ink, p.stone],
    ["texto secundário / superfície", p.inkSoft, p.vellum],
    ["destaque / superfície", p.lapis, p.vellum],
    ["texto do botão / destaque", p.lapisInk, p.lapis],
    ["2014 / superfície", p.gold, p.vellum],
    ["alerta / superfície", p.blood, p.vellum],
  ];
  return pairs
    .map(([pair, a, b]) => ({ pair, ratio: Math.round(contrast(a, b) * 100) / 100 }))
    .filter((x) => x.ratio < 4.5);
}

/** Mistura duas cores (para derivar texto secundário e bordas das cores personalizadas). */
function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
  return `#${c.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Alto contraste (M29): preto e branco puros e cores de ação escuras/claras o bastante para
 * 7:1 (WCAG AAA). Fica por cima de qualquer tema, destaque ou cor personalizada.
 */
export const HIGH_CONTRAST: Record<Resolved, Palette> = {
  light: {
    stone: "#ffffff",
    vellum: "#ffffff",
    ink: "#000000",
    inkSoft: "#1f1f1f",
    lapis: "#0b2a8c",
    lapisInk: "#ffffff",
    gold: "#523600",
    blood: "#7a0012",
    rule: "#000000",
    focus: "#8a3300",
  },
  dark: {
    stone: "#000000",
    vellum: "#000000",
    ink: "#ffffff",
    inkSoft: "#e8e8e8",
    lapis: "#a9c4ff",
    lapisInk: "#000000",
    gold: "#ffd66b",
    blood: "#ffa3ad",
    rule: "#ffffff",
    focus: "#ffd66b",
  },
};

/** Paleta final: estilo + modo + destaque + cores personalizadas (ou alto contraste). */
export function resolvePalette(a: Appearance, mode: Resolved, highContrast = false): Palette {
  if (highContrast) return { ...HIGH_CONTRAST[mode] };
  const base = THEMES[a.style][mode];
  let p: Palette = { ...base };
  const accent = ACCENTS[a.accent];
  // Visual só de noite: o "claro" também é escuro, então o destaque usa a versão para fundo escuro.
  const accentMode = THEMES[a.style].nightOnly ? "dark" : mode;
  if (accent) {
    const c = accent[accentMode];
    p = { ...p, lapis: c, lapisInk: readableOn(c), focus: c };
  }
  const c = a.custom[mode];
  if (c) {
    p = {
      ...p,
      stone: c.stone,
      vellum: c.vellum,
      ink: c.ink,
      inkSoft: mix(c.ink, c.vellum, 0.3),
      rule: mix(c.ink, c.vellum, 0.75),
      lapis: c.lapis,
      lapisInk: readableOn(c.lapis),
      focus: c.lapis,
    };
  }
  return p;
}

export function resolveMode(mode: ThemeMode, systemDark: boolean): Resolved {
  return mode === "auto" ? (systemDark ? "dark" : "light") : mode;
}

/** Variáveis CSS que o tema define (as mesmas de base.css). */
export function cssVariables(a: Appearance, mode: Resolved, highContrast = false): Record<string, string> {
  const t = THEMES[a.style];
  const p = resolvePalette(a, mode, highContrast);
  return {
    "--font-display": t.fontDisplay,
    "--font-body": t.fontBody,
    "--radius-s": `${t.radius[0]}px`,
    "--radius-m": `${t.radius[1]}px`,
    "--stone": p.stone,
    "--vellum": p.vellum,
    "--ink": p.ink,
    "--ink-soft": p.inkSoft,
    "--lapis": p.lapis,
    "--lapis-ink": p.lapisInk,
    "--gold": p.gold,
    "--blood": p.blood,
    "--rule": p.rule,
    "--focus": p.focus,
  };
}

/** Aplica no documento. `color-scheme` acompanha o modo para barras de rolagem e campos nativos. */
export function applyAppearance(
  a: Appearance,
  systemDark: boolean,
  root: HTMLElement = document.documentElement,
  highContrast = false,
) {
  const mode = resolveMode(a.mode, systemDark);
  for (const [k, v] of Object.entries(cssVariables(a, mode, highContrast))) root.style.setProperty(k, v);
  root.style.setProperty("color-scheme", mode);
  root.dataset.theme = a.style;
  root.dataset.mode = mode;
}

/** Formato da ficha do estilo (o alto contraste troca só as cores, não o formato). */
export const sheetLayoutOf = (style: ThemeStyle): "classic" | "themed" => THEMES[style].layout ?? "classic";
/** Pacote de peças da ficha temática (só faz diferença quando o formato é "themed"). */
export const sheetPackOf = (style: ThemeStyle): SheetPack =>
  style === "arcano" || style === "forja" || style === "cripta" ? style : "bosque";
