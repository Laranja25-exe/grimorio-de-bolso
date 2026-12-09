import type { AppInfo, Diagnostics } from "../../data/storage";
import type { ModuleCheck } from "./selfTest";

/**
 * Relatório técnico exportável (M30, prompt mestre §26). Sem dados pessoais: nada de nomes de
 * perfis ou personagens, só os 8 primeiros caracteres dos IDs; a pasta do usuário do Windows
 * vira %USERPROFILE%. Os registros já saem censurados pelo app (senhas, chaves, tokens).
 */
export function hidePersonalPath(path: string): string {
  return path
    .replace(/[A-Za-z]:[\\/]Users[\\/][^\\/\s]+/gi, "%USERPROFILE%")
    .replace(/(^|[\s"'(])\/(home|Users)\/[^/\s]+/g, "$1~");
}

export const shortId = (id: string | null) => (id ? id.slice(0, 8) : "-");

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export function buildReport(input: {
  info: AppInfo;
  diagnostics: Diagnostics;
  modules: ModuleCheck[];
  logs: string[];
  generatedAt: Date;
}): string {
  const { info, diagnostics: d, modules, logs } = input;
  const lines: string[] = [];
  lines.push("Grimório de Bolso — relatório técnico");
  lines.push(`Gerado em: ${input.generatedAt.toISOString()}`);
  lines.push(`Versão: ${info.version}${info.previousVersion ? ` (antes: ${info.previousVersion})` : ""}`);
  lines.push(`Sistema: ${info.os} ${info.arch}`);
  lines.push(`Pasta de dados: ${hidePersonalPath(d.dataDir)}`);
  lines.push(`Depuração ampliada: ${d.debugLogging ? "ligada" : "desligada"}`);
  lines.push("");
  lines.push("== Módulos ==");
  for (const m of modules) lines.push(`${m.ok ? "OK" : "ERRO"} ${m.id}: ${m.detail}`);
  lines.push("");
  lines.push("== Bancos de dados ==");
  for (const db of d.databases) {
    const ok = db.integrity === "ok" && db.foreignKeyProblems === 0 && db.version === db.supportedVersion;
    lines.push(
      `${ok ? "OK" : "ERRO"} ` +
        [
          db.kind === "profile" ? `perfil ${shortId(db.profileId)}` : db.kind,
          `versão ${db.version ?? "?"}/${db.supportedVersion}`,
          `integridade: ${db.integrity}`,
          `chaves estrangeiras: ${db.foreignKeyProblems}`,
          `registros: ${db.records ?? "?"}`,
          formatBytes(db.sizeBytes),
        ].join(" | "),
    );
  }
  lines.push("");
  lines.push("== Pastas ==");
  for (const f of d.folders) lines.push(`${f.name}: ${f.files} arquivos, ${formatBytes(f.bytes)}`);
  lines.push("");
  lines.push(`== Últimos registros (${logs.length}) ==`);
  lines.push(...logs.map(hidePersonalPath));
  return lines.join("\n") + "\n";
}
