import { describe, expect, it } from "vitest";
import { buildReport, hidePersonalPath } from "./report";

describe("M30 — relatório técnico", () => {
  it("esconde a pasta do usuário e não leva nomes de perfis", () => {
    expect(hidePersonalPath("C:\\Users\\Rafael\\AppData\\Roaming\\dnd")).toBe(
      "%USERPROFILE%\\AppData\\Roaming\\dnd",
    );
    expect(hidePersonalPath("/home/rafa/.local/share/dnd")).toBe("~/.local/share/dnd");
    const text = buildReport({
      info: {
        name: "Grimório de Bolso",
        version: "0.5.0",
        storageOk: true,
        storageError: null,
        previousVersion: "0.4.0",
        os: "windows",
        arch: "x86_64",
      },
      diagnostics: {
        generatedAt: 1,
        dataDir: "C:\\Users\\Rafael\\AppData\\Roaming\\com.dndcompanion.app",
        debugLogging: false,
        databases: [
          {
            kind: "profile",
            profileId: "12345678-aaaa-4bbb-8ccc-1234567890ab",
            sizeBytes: 2048,
            version: 2,
            supportedVersion: 2,
            integrity: "ok",
            foreignKeyProblems: 0,
            records: 3,
          },
          {
            kind: "library",
            profileId: null,
            sizeBytes: 10,
            version: null,
            supportedVersion: 2,
            integrity: "file is not a database",
            foreignKeyProblems: 0,
            records: null,
          },
        ],
        folders: [{ name: "books", bytes: 3 * 1024 * 1024, files: 2 }],
      },
      modules: [{ id: "engine", ok: true, detail: "cenário 1 confere" }],
      logs: ["[1] INFO app: aberto em C:\\Users\\Rafael\\AppData"],
      generatedAt: new Date(0),
    });
    expect(text).toContain("Versão: 0.5.0 (antes: 0.4.0)");
    expect(text).toContain("OK perfil 12345678 | versão 2/2 | integridade: ok");
    expect(text).toContain("ERRO library | versão ?/2 | integridade: file is not a database");
    expect(text).toContain("books: 2 arquivos, 3,0 MB");
    expect(text).not.toContain("Rafael");
    expect(text).not.toContain("1234567890ab");
  });
});
