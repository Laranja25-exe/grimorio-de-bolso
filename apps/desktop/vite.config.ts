import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import pkg from "./package.json" with { type: "json" };

/** Qual build é esta (aparece em Sistema): código curto do commit e data, ou "local" fora do git. */
function buildId(): string {
  let sha = process.env.GITHUB_SHA?.slice(0, 7);
  try {
    sha ??= execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    sha = undefined;
  }
  const date = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return sha ? `${sha} de ${date}` : `local de ${date}`;
}

// Configuração recomendada pelo Tauri 2: porta fixa e sem limpar a tela do terminal.
export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __APP_BUILD__: JSON.stringify(buildId()) },
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ["VITE_", "TAURI_ENV_"],
  build: {
    target: "es2022",
    sourcemap: true,
  },
});
