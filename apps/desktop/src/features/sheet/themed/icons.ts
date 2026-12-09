import type { ConditionId } from "@dnd/rules-engine";

/**
 * Ícones de traço (viewBox -10..10) das condições e das escolas de magia na ficha temática.
 * Desenho nosso (protótipos do canvas). `dots` é a parte preenchida.
 */
export const CONDITION_ICONS: Record<
  ConditionId | "exhaustion",
  { color: string; d: string; dots?: string }
> = {
  poisoned: {
    color: "#7fd69a",
    d: "M0 -8 C4 -3 6 0 6 3 C6 7 3 9 0 9 C-3 9 -6 7 -6 3 C-6 0 -4 -3 0 -8 Z M-2.5 4 H2.5",
  },
  frightened: {
    color: "#c9a0ff",
    d: "M-6 9 V-1 A6 7 0 0 1 6 -1 V9 L3 7 L0 9 L-3 7 Z M-2 4 C-1 3 1 3 2 4",
    dots: "M-3.6 -1.5 a1.6 2 0 1 0 3.2 0 a1.6 2 0 1 0 -3.2 0 Z M0.4 -1.5 a1.6 2 0 1 0 3.2 0 a1.6 2 0 1 0 -3.2 0 Z",
  },
  prone: {
    color: "#d8b56a",
    d: "M-9 6 H9 M-4 3 C-1 1 3 1 7 3 M-1 2 L-3 -2",
    dots: "M-9 0.5 a2.3 2.3 0 1 0 4.6 0 a2.3 2.3 0 1 0 -4.6 0 Z",
  },
  grappled: {
    color: "#e0a070",
    d: "M-8 -2 a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0 M1 2 a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0",
  },
  stunned: {
    color: "#ffd86b",
    d: "M4 -6 L5 -3.5 L7.5 -3 L5 -2.5 L4 0 L3 -2.5 L0.5 -3 L3 -3.5 Z M-4 -7 L-3.2 -5.2 L-1.4 -4.5 L-3.2 -3.8 L-4 -2 L-4.8 -3.8 L-6.6 -4.5 L-4.8 -5.2 Z M-7 6 C-3 2 3 9 7 4",
  },
  invisible: {
    color: "#9ad0ff",
    d: "M-8 0 C-4 -5 4 -5 8 0 C4 5 -4 5 -8 0 Z",
    dots: "M-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 Z",
  },
  blinded: { color: "#b9c4a8", d: "M-8 0 C-4 -5 4 -5 8 0 C4 5 -4 5 -8 0 Z M-7 7 L7 -7" },
  restrained: { color: "#d0a070", d: "M-7 -3 H7 M-7 3 H7 M-5 -6 V6 M5 -6 V6" },
  charmed: {
    color: "#ff9ad5",
    d: "M0 8 C-7 3 -9 -2 -6 -5 C-4 -7 -1 -6 0 -4 C1 -6 4 -7 6 -5 C9 -2 7 3 0 8 Z",
  },
  deafened: {
    color: "#b9c4a8",
    d: "M-3 -7 C3 -9 7 -4 5 1 C4 4 1 4 1 7 C1 9 -2 9 -3 7 M-1 -3 C1 -4 3 -2 2 0 M-8 8 L8 -8",
  },
  incapacitated: { color: "#ffb08a", d: "M-7 0 A7 7 0 1 1 7 0 A7 7 0 1 1 -7 0 Z M-4 -4 L4 4 M4 -4 L-4 4" },
  paralyzed: { color: "#ffd86b", d: "M2 -9 L-5 1 H0 L-2 9 L5 -1 H0 Z" },
  petrified: { color: "#a8a498", d: "M-8 4 L-5 -5 L3 -7 L8 -1 L6 6 L-3 8 Z M-3 -2 L1 1 L4 -1" },
  unconscious: { color: "#9ad0ff", d: "M-7 -6 H-2 L-7 -1 H-2 M0 -2 H5 L0 3 H5 M-6 5 H-3 L-6 8 H-3" },
  exhaustion: { color: "#ff9a8a", d: "M-6 -7 H6 L0 0 L6 7 H-6 L0 0 Z" },
};

/** Escola de magia → cor e ícone (o mesmo jeito nos dois livros). */
export const SCHOOL_ICONS: Record<string, { color: string; d: string }> = {
  abjuration: {
    color: "#9ad0ff",
    d: "M0 -9 L8 -5 V1 C8 6 4 8.5 0 10 C-4 8.5 -8 6 -8 1 V-5 Z M0 -4 V5 M-3.5 0 H3.5",
  },
  divination: { color: "#f0d27a", d: "M-9 0 C-4 -6 4 -6 9 0 C4 6 -4 6 -9 0 Z M0 -3 A3 3 0 1 1 -0.01 -3 Z" },
  conjuration: {
    color: "#c9a0ff",
    d: "M0 -8 A8 8 0 1 1 -8 0 A6 6 0 0 1 0 -6 A4 4 0 1 1 -4 0 A2 2 0 0 1 0 -2",
  },
  enchantment: {
    color: "#ff9ad5",
    d: "M0 8 C-7 3 -9 -2 -6 -5 C-4 -7 -1 -6 0 -4 C1 -6 4 -7 6 -5 C9 -2 7 3 0 8 Z",
  },
  evocation: {
    color: "#ff9a4a",
    d: "M0 -9 L2 -3 L8 -4 L3 0 L8 4 L2 3 L0 9 L-2 3 L-8 4 L-3 0 L-8 -4 L-2 -3 Z",
  },
  illusion: {
    color: "#a0a8ff",
    d: "M-8 -5 C-3 -7 3 -7 8 -5 C8 3 4 8 0 8 C-4 8 -8 3 -8 -5 Z M-5 -1 H-2 M2 -1 H5",
  },
  necromancy: {
    color: "#7fe0a0",
    d: "M0 -8 C5 -8 8 -5 8 -1 C8 2 6 3 5 4 V7 H-5 V4 C-6 3 -8 2 -8 -1 C-8 -5 -5 -8 0 -8 Z M-3 -1 H-2.5 M2.5 -1 H3",
  },
  transmutation: { color: "#8fbf6a", d: "M0 -9 L8 6 H-8 Z M-4 1 H4 M0 6 V9" },
};

/** Ícone redondo de escola (ou de condição) em moldura de madeira. */
export const iconRing = { bg: "#2a1d12", inner: "#5a4029" };

/** Desenho do espaço de magia por classe (viewBox 0 0 26 30): contorno e detalhe. */
export const SLOT_PATHS: Record<string, { d: string; detail: string }> = {
  leaf: { d: "M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z", detail: "M13 6 V26 M13 13 L18 9 M13 19 L8 15" },
  crystal: { d: "M13 1 L22.5 11 L13 29 L3.5 11 Z", detail: "M3.5 11 H22.5 M13 1 L9 11 L13 29 M13 1 L17 11" },
  note: {
    d: "M10 27 C5 27 3.5 22 7.5 20 C9.5 19 11.5 19.2 12.8 19.8 V2 H15.4 C15.6 6.5 22.5 8 21.5 15 C20 11 17.5 10 15.4 10 V22 C15.4 25 13 27 10 27 Z",
    detail: "M8.5 22.5 C9.5 21.6 11 21.6 12 22.2",
  },
  sun: {
    d: "M13 1 L15.3 8.6 L22.5 5.5 L18.6 12.4 L25 15 L18.6 17.6 L22.5 24.5 L15.3 21.4 L13 29 L10.7 21.4 L3.5 24.5 L7.4 17.6 L1 15 L7.4 12.4 L3.5 5.5 L10.7 8.6 Z",
    detail: "M13 10 A5 5 0 1 0 13.01 10 Z",
  },
  flame: {
    d: "M13 1 C16 7 22.5 10 21.5 18.5 C20.6 25 16.5 28.5 13 28.5 C8.8 28.5 4.5 25 4.5 19 C4.5 14 8.5 12 9.8 6.5 C11.8 9.5 12 12 12.6 14 C15 11 15.2 6 13 1 Z",
    detail: "M13 17 C15 20 15.5 22 14.8 24 C14 25.6 12 25.6 11.2 24 C10.5 22.4 11.4 20 13 17 Z",
  },
  shield: {
    d: "M13 2 L23.5 6 C23.5 17 19.5 24 13 28.5 C6.5 24 2.5 17 2.5 6 Z",
    detail: "M13 8 V23 M8 12.5 H18",
  },
  arrow: { d: "M13 1 L22 15 L16 13.6 L16 28.5 L10 28.5 L10 13.6 L4 15 Z", detail: "M10 21 H16 M10 24.8 H16" },
  eye: {
    d: "M1 15 C6 5.5 20 5.5 25 15 C20 24.5 6 24.5 1 15 Z",
    detail: "M13 9 C15.2 12 15.2 18 13 21 C10.8 18 10.8 12 13 9 Z",
  },
  seed: {
    d: "M13 2 C19 8 21 15 20 21 C19 26 16 28.5 13 28.5 C10 28.5 7 26 6 21 C5 15 7 8 13 2 Z",
    detail: "M13 8 V24",
  },
};
