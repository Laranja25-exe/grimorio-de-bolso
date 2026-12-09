import { describe, expect, it } from "vitest";
import {
  ACCENTS,
  THEMES,
  THEME_ORDER,
  contrast,
  contrastProblems,
  cssVariables,
  DEFAULT_APPEARANCE,
  parseAppearance,
  resolvePalette,
  type Accent,
} from "./themes";

describe("M23 — temas", () => {
  it("todos os estilos, nos dois modos, têm contraste AA (4,5:1) em todos os pares de texto", () => {
    for (const style of THEME_ORDER) {
      for (const mode of ["light", "dark"] as const) {
        expect(contrastProblems(THEMES[style][mode]), `${style} ${mode}`).toEqual([]);
      }
    }
  });

  it("toda cor de destaque funciona em todo estilo e modo", () => {
    for (const style of THEME_ORDER) {
      for (const accent of Object.keys(ACCENTS) as Accent[]) {
        for (const mode of ["light", "dark"] as const) {
          const p = resolvePalette({ ...DEFAULT_APPEARANCE, style, accent }, mode);
          expect(contrastProblems(p), `${style} ${accent} ${mode}`).toEqual([]);
        }
      }
    }
  });

  it("o tema arcana repete os valores de base.css (primeira pintura igual)", () => {
    expect(cssVariables(DEFAULT_APPEARANCE, "light")["--lapis"]).toBe("#2f4fa8");
    expect(cssVariables(DEFAULT_APPEARANCE, "dark")["--stone"]).toBe("#121726");
  });

  it("cores personalizadas: aviso quando o contraste não basta", () => {
    const bad = resolvePalette(
      {
        ...DEFAULT_APPEARANCE,
        custom: {
          light: { stone: "#ffffff", vellum: "#ffffff", ink: "#bbbbbb", lapis: "#ffff00" },
          dark: null,
        },
      },
      "light",
    );
    expect(contrastProblems(bad).map((p) => p.pair)).toContain("texto / superfície");
    expect(contrast("#000000", "#ffffff")).toBe(21);
  });

  it("preferência gravada com valores desconhecidos volta ao padrão", () => {
    expect(parseAppearance({ style: "neon", mode: "x", accent: "rosa" })).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance({ style: "medieval", mode: "dark", accent: "emerald" })).toMatchObject({
      style: "medieval",
      mode: "dark",
      accent: "emerald",
    });
  });
});

describe("lista de estilos da Aparência", () => {
  it("mostra todos os estilos que existem (os pacotes novos também)", () => {
    // Erro relatado em 23/11/2026: Arcano, Forja e Cripta existiam mas não apareciam para escolher.
    expect([...THEME_ORDER].sort()).toEqual(Object.keys(THEMES).sort());
  });
});
