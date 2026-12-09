import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/src-tauri/target/**", "**/src-tauri/gen/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // Prefixo "_" marca valores descartados de propósito (ex.: desestruturação para remover campos).
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["apps/desktop/src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // Ferramentas de verificação e o teste ponta a ponta leem JSON externo sem tipos; `any` só aqui.
    files: ["tools/**/*.ts", "tests/e2e/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    // O motor de regras deve ser puro: sem acesso a interface, Tauri ou I/O.
    files: ["packages/rules-engine/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-*", "@tauri-apps/*"],
              message: "O motor de regras não pode depender da interface nem do Tauri (ADR-002).",
            },
            { group: ["node:*", "fs", "path"], message: "O motor de regras não faz I/O." },
          ],
        },
      ],
    },
  },
);
