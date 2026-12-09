import { defineConfig } from "vitest/config";

export default defineConfig({
  // Mesma constante que o Vite injeta no app (apps/desktop/vite.config.ts).
  define: { __APP_VERSION__: JSON.stringify("0.0.0-test"), __APP_BUILD__: JSON.stringify("teste") },
  test: {
    include: ["packages/*/tests/**/*.test.ts", "apps/*/src/**/*.test.{ts,tsx}", "tests/**/*.test.ts"],
    // Os cenários pela interface clicam em muitas telas; na máquina do CI passam de 5 s.
    testTimeout: 30_000,
  },
});
