/**
 * Acessibilidade (M29, prompt mestre §24): tamanho do texto, alto contraste, animações e
 * atalhos de teclado configuráveis. Tudo por perfil, numa preferência só ("accessibility").
 * Nada aqui muda cálculos: é só apresentação e navegação.
 */

export const TEXT_SIZES = [90, 100, 115, 130, 150] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export type MotionPref = "auto" | "reduce" | "show";

/** Ações que podem ter atalho. A ordem é a da tela de configuração. */
export const SHORTCUT_ACTIONS = [
  "tab.main",
  "tab.combat",
  "tab.spells",
  "tab.inventory",
  "tab.features",
  "tab.story",
  "sheet.gameMode",
  "open.books",
  "open.backups",
  "open.appearance",
  "open.accessibility",
  "open.system",
] as const;
export type ShortcutAction = (typeof SHORTCUT_ACTIONS)[number];

/** Combinação no formato "Ctrl+Alt+Shift+Tecla"; null = sem atalho. */
export type Shortcuts = Record<ShortcutAction, string | null>;

export const DEFAULT_SHORTCUTS: Shortcuts = {
  "tab.main": "Alt+1",
  "tab.combat": "Alt+2",
  "tab.spells": "Alt+3",
  "tab.inventory": "Alt+4",
  "tab.features": "Alt+5",
  "tab.story": "Alt+6",
  "sheet.gameMode": "Alt+J",
  "open.books": "Alt+L",
  "open.backups": "Alt+B",
  "open.appearance": "Alt+P",
  "open.accessibility": "Alt+K",
  "open.system": "Alt+S",
};

export interface Accessibility {
  textSize: TextSize;
  highContrast: boolean;
  motion: MotionPref;
  shortcuts: Shortcuts;
}

export const DEFAULT_ACCESSIBILITY: Accessibility = {
  textSize: 100,
  highContrast: false,
  motion: "auto",
  shortcuts: DEFAULT_SHORTCUTS,
};

/**
 * Combinações do Windows e da edição de texto que nunca viram atalho do app
 * (fechar janela, copiar, colar, desfazer…).
 */
export const RESERVED = new Set([
  "Alt+F4",
  "Alt+Tab",
  "Alt+Space",
  "Ctrl+A",
  "Ctrl+C",
  "Ctrl+V",
  "Ctrl+X",
  "Ctrl+Z",
  "Ctrl+Y",
  "Ctrl+F",
  "Ctrl+P",
  "Ctrl+Tab",
  "Ctrl+Shift+Tab",
]);

const MODIFIERS = ["Ctrl", "Alt", "Shift"] as const;

/** Tecla principal a partir do código físico (Alt+número dá caracteres estranhos em alguns teclados). */
function keyName(code: string, key = ""): string | null {
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^F([1-9]|1[0-2])$/.test(code)) return code;
  // Sem código físico (teclados virtuais, automação): usa a tecla, se for letra, número ou F.
  if (!code || code === "Unidentified") {
    if (/^[a-z0-9]$/i.test(key)) return key.toUpperCase();
    if (/^F([1-9]|1[0-2])$/.test(key)) return key;
  }
  // Modificadores sozinhos, AltGr, teclas mortas e o resto do teclado não viram atalho.
  return null;
}

/**
 * Combinação de um evento de teclado, ou null quando não serve de atalho: sem Ctrl/Alt
 * (atrapalharia a digitação; teclas F sozinhas são permitidas), só modificadores, ou AltGr.
 */
export function comboFromEvent(e: {
  code: string;
  key?: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}): string | null {
  if (e.metaKey || e.key === "AltGraph") return null;
  const key = keyName(e.code, e.key);
  if (!key) return null;
  const isF = key.startsWith("F");
  if (!e.ctrlKey && !e.altKey && !isF) return null;
  const mods = MODIFIERS.filter((m) => (m === "Ctrl" ? e.ctrlKey : m === "Alt" ? e.altKey : e.shiftKey));
  return [...mods, key].join("+");
}

const COMBO = /^(Ctrl\+)?(Alt\+)?(Shift\+)?([0-9A-Z]|F([1-9]|1[0-2]))$/;
export const isCombo = (v: unknown): v is string =>
  typeof v === "string" && COMBO.test(v) && (/^(Ctrl|Alt)\+/.test(v) || /(^|\+)F\d+$/.test(v));

/** Ações que dividem a mesma combinação (devem ser zero; a tela recusa antes de gravar). */
export function shortcutConflicts(s: Shortcuts): Array<{ combo: string; actions: ShortcutAction[] }> {
  const byCombo = new Map<string, ShortcutAction[]>();
  for (const a of SHORTCUT_ACTIONS) {
    const c = s[a];
    if (c) byCombo.set(c, [...(byCombo.get(c) ?? []), a]);
  }
  return [...byCombo].filter(([, as]) => as.length > 1).map(([combo, actions]) => ({ combo, actions }));
}

export type AssignResult =
  | { ok: true; shortcuts: Shortcuts }
  | { ok: false; reason: "reserved" }
  | { ok: false; reason: "taken"; by: ShortcutAction };

/** Troca o atalho de uma ação, recusando combinações reservadas ou já usadas por outra ação. */
export function assignShortcut(s: Shortcuts, action: ShortcutAction, combo: string | null): AssignResult {
  if (combo !== null) {
    if (RESERVED.has(combo)) return { ok: false, reason: "reserved" };
    const by = SHORTCUT_ACTIONS.find((a) => a !== action && s[a] === combo);
    if (by) return { ok: false, reason: "taken", by };
  }
  return { ok: true, shortcuts: { ...s, [action]: combo } };
}

/** Lê a preferência gravada; valores desconhecidos, reservados ou repetidos voltam ao padrão. */
export function parseAccessibility(raw: unknown): Accessibility {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const sc = (r.shortcuts && typeof r.shortcuts === "object" ? r.shortcuts : {}) as Record<string, unknown>;
  let shortcuts: Shortcuts = { ...DEFAULT_SHORTCUTS };
  for (const a of SHORTCUT_ACTIONS) {
    if (!(a in sc)) continue;
    const v = sc[a];
    if (v === null) shortcuts[a] = null;
    else if (isCombo(v) && !RESERVED.has(v)) shortcuts[a] = v;
  }
  if (shortcutConflicts(shortcuts).length > 0) shortcuts = { ...DEFAULT_SHORTCUTS };
  return {
    textSize: TEXT_SIZES.includes(r.textSize as TextSize) ? (r.textSize as TextSize) : 100,
    highContrast: r.highContrast === true,
    motion: r.motion === "reduce" || r.motion === "show" ? r.motion : "auto",
    shortcuts,
  };
}

/** Texto do atalho para leitores de tela (atributo aria-keyshortcuts usa "Control"). */
export const ariaKeys = (combo: string | null) => combo?.replace(/^Ctrl\+/, "Control+") ?? undefined;

/** Aplica no documento: o tamanho base do texto (tudo usa rem) e os atributos lidos pelo CSS. */
export function applyAccessibility(a: Accessibility, root: HTMLElement = document.documentElement) {
  root.style.fontSize = a.textSize === 100 ? "" : `${a.textSize}%`;
  root.dataset.motion = a.motion;
  root.dataset.contrast = a.highContrast ? "high" : "normal";
}
