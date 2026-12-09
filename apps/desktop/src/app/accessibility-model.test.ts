import { describe, expect, it } from "vitest";
import { contrast, DEFAULT_APPEARANCE, HIGH_CONTRAST, resolvePalette, THEME_ORDER } from "../themes/themes";
import {
  applyAccessibility,
  assignShortcut,
  comboFromEvent,
  DEFAULT_ACCESSIBILITY,
  DEFAULT_SHORTCUTS,
  parseAccessibility,
  RESERVED,
  shortcutConflicts,
} from "./accessibility-model";

const key = (
  code: string,
  mods: Partial<Record<"ctrlKey" | "altKey" | "shiftKey" | "metaKey", boolean>> = {},
) => ({
  code,
  key: code,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  ...mods,
});

describe("M29 — acessibilidade", () => {
  it("alto contraste: todos os pares de texto chegam a 7:1 (WCAG AAA) nos dois modos", () => {
    for (const mode of ["light", "dark"] as const) {
      const p = HIGH_CONTRAST[mode];
      const pairs: Array<[string, string]> = [
        [p.ink, p.vellum],
        [p.ink, p.stone],
        [p.inkSoft, p.vellum],
        [p.lapis, p.vellum],
        [p.lapisInk, p.lapis],
        [p.gold, p.vellum],
        [p.blood, p.vellum],
        [p.focus, p.vellum],
      ];
      for (const [a, b] of pairs) expect(contrast(a, b), `${mode} ${a}/${b}`).toBeGreaterThanOrEqual(7);
    }
  });

  it("alto contraste vale por cima de qualquer tema e cor personalizada", () => {
    for (const style of THEME_ORDER) {
      const p = resolvePalette(
        {
          ...DEFAULT_APPEARANCE,
          style,
          accent: "crimson",
          custom: {
            light: { stone: "#ffee00", vellum: "#ffee00", ink: "#333333", lapis: "#00ff00" },
            dark: null,
          },
        },
        "light",
        true,
      );
      expect(p).toEqual(HIGH_CONTRAST.light);
    }
  });

  it("combinações: exige Ctrl ou Alt (ou tecla F), usa a tecla física e ignora modificadores sozinhos", () => {
    expect(comboFromEvent(key("Digit2", { altKey: true }))).toBe("Alt+2");
    expect(comboFromEvent(key("KeyL", { ctrlKey: true, shiftKey: true }))).toBe("Ctrl+Shift+L");
    expect(comboFromEvent(key("F5"))).toBe("F5");
    expect(comboFromEvent(key("KeyA"))).toBeNull(); // digitação comum
    expect(comboFromEvent(key("KeyA", { shiftKey: true }))).toBeNull();
    expect(comboFromEvent(key("AltLeft", { altKey: true }))).toBeNull();
    expect(comboFromEvent(key("KeyA", { metaKey: true }))).toBeNull(); // tecla Windows
    // Sem código físico (teclado virtual): vale a tecla.
    expect(comboFromEvent({ ...key("", { altKey: true }), key: "k" })).toBe("Alt+K");
    expect(comboFromEvent({ ...key("", { altKey: true }), key: "ç" })).toBeNull();
  });

  it("os atalhos padrão não se repetem nem usam combinações reservadas", () => {
    expect(shortcutConflicts(DEFAULT_SHORTCUTS)).toEqual([]);
    for (const c of Object.values(DEFAULT_SHORTCUTS)) expect(RESERVED.has(c!)).toBe(false);
  });

  it("trocar atalho recusa combinação reservada ou já usada, e aceita remover", () => {
    expect(assignShortcut(DEFAULT_SHORTCUTS, "tab.main", "Ctrl+C")).toEqual({
      ok: false,
      reason: "reserved",
    });
    expect(assignShortcut(DEFAULT_SHORTCUTS, "tab.main", "Alt+2")).toEqual({
      ok: false,
      reason: "taken",
      by: "tab.combat",
    });
    const ok = assignShortcut(DEFAULT_SHORTCUTS, "tab.main", "Ctrl+Alt+1");
    expect(ok.ok && ok.shortcuts["tab.main"]).toBe("Ctrl+Alt+1");
    const none = assignShortcut(DEFAULT_SHORTCUTS, "tab.main", null);
    expect(none.ok && none.shortcuts["tab.main"]).toBeNull();
    // Reatribuir a mesma combinação à própria ação não é conflito.
    expect(assignShortcut(DEFAULT_SHORTCUTS, "tab.main", "Alt+1").ok).toBe(true);
  });

  it("preferência gravada: valores inválidos voltam ao padrão; atalhos repetidos restauram os padrões", () => {
    expect(parseAccessibility(null)).toEqual(DEFAULT_ACCESSIBILITY);
    expect(parseAccessibility({ textSize: 400, motion: "x", highContrast: "sim" })).toEqual(
      DEFAULT_ACCESSIBILITY,
    );
    const p = parseAccessibility({
      textSize: 130,
      highContrast: true,
      motion: "reduce",
      shortcuts: { "tab.main": null, "open.books": "Ctrl+Shift+L", "tab.story": "Ctrl+V", "x.y": "Alt+9" },
    });
    expect(p).toMatchObject({ textSize: 130, highContrast: true, motion: "reduce" });
    expect(p.shortcuts["tab.main"]).toBeNull();
    expect(p.shortcuts["open.books"]).toBe("Ctrl+Shift+L");
    expect(p.shortcuts["tab.story"]).toBe("Alt+6"); // Ctrl+V é reservado
    expect(parseAccessibility({ shortcuts: { "tab.main": "Alt+2" } }).shortcuts).toEqual(DEFAULT_SHORTCUTS);
  });

  it("aplica tamanho do texto, animações e contraste no documento", () => {
    const root = { style: { fontSize: "" }, dataset: {} as Record<string, string> } as unknown as HTMLElement;
    applyAccessibility(
      { ...DEFAULT_ACCESSIBILITY, textSize: 130, motion: "reduce", highContrast: true },
      root,
    );
    expect(root.style.fontSize).toBe("130%");
    expect(root.dataset).toEqual({ motion: "reduce", contrast: "high" });
    applyAccessibility(DEFAULT_ACCESSIBILITY, root);
    expect(root.style.fontSize).toBe("");
  });
});
