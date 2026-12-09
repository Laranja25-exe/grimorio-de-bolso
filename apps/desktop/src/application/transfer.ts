import { CharacterStateSchema, type CharacterState } from "@dnd/rules-engine";

/**
 * Formato de exportação de personagem (prompt mestre §22). JSON legível, versionado e com verificação
 * de integridade: o `checksum` (SHA-256) cobre o personagem e o retrato. Qualquer alteração no arquivo
 * — corrupção ou edição manual — é detectada na importação.
 */
export const EXPORT_FORMAT = "dnd-companion/character";
export const EXPORT_FORMAT_VERSION = 1;

export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  formatVersion: number;
  exportedAt: string;
  appVersion: string;
  edition: CharacterState["edition"];
  checksum: string;
  character: CharacterState;
  /** Retrato embutido como `data:` URL (PNG, JPEG ou WebP), ou `null`. */
  portrait: string | null;
}

/** Erro de importação com mensagem pronta para o usuário (pt-BR). Nada é gravado. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

/** JSON com chaves em ordem estável — a mesma entrada sempre gera o mesmo texto (e o mesmo hash). */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const checksumOf = async (character: CharacterState, portrait: string | null) =>
  `sha256:${await sha256(stableStringify({ character, portrait }))}`;

export async function buildExport(
  character: CharacterState,
  portrait: string | null,
  appVersion: string,
  now: Date = new Date(),
): Promise<string> {
  const file: ExportFile = {
    format: EXPORT_FORMAT,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    appVersion,
    edition: character.edition,
    checksum: await checksumOf(character, portrait),
    character,
    portrait,
  };
  return JSON.stringify(file, null, 2);
}

/** Nome de arquivo sugerido: "Aldric (D&D 2014).json", sem caracteres inválidos no Windows. */
export function exportFileName(state: CharacterState): string {
  const safe =
    state.name
      // Remove caracteres proibidos em nomes de arquivo no Windows, inclusive os de controle (intencional).
      // eslint-disable-next-line no-control-regex
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .trim()
      .slice(0, 80) || "personagem";
  return `${safe} (D&D ${state.edition}).json`;
}

/**
 * Lê e confere um arquivo exportado. Valida formato, versão, integridade e o schema do estado.
 * As REGRAS do jogo são conferidas depois, pelo motor, no `CharacterService` (modo estrito).
 */
export async function parseExport(
  text: string,
): Promise<{ character: CharacterState; portrait: string | null }> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError("O arquivo não é um JSON válido.");
  }
  const file = raw as Partial<ExportFile> | null;
  if (!file || typeof file !== "object" || file.format !== EXPORT_FORMAT) {
    throw new ImportError("Este arquivo não é uma ficha exportada pelo Grimório de Bolso.");
  }
  if (typeof file.formatVersion !== "number" || file.formatVersion > EXPORT_FORMAT_VERSION) {
    throw new ImportError(
      "Esta ficha foi exportada por uma versão mais nova do app. Atualize o app para importá-la.",
    );
  }
  const portrait = file.portrait ?? null;
  if (
    portrait !== null &&
    (typeof portrait !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(portrait))
  ) {
    throw new ImportError("O retrato embutido no arquivo é inválido.");
  }
  if (
    typeof file.checksum !== "string" ||
    file.checksum !== (await checksumOf(file.character as CharacterState, portrait))
  ) {
    throw new ImportError("O arquivo foi alterado ou está corrompido (a verificação de integridade falhou).");
  }
  const parsed = CharacterStateSchema.safeParse(file.character);
  if (!parsed.success) {
    throw new ImportError("A ficha dentro do arquivo está incompleta ou em um formato desconhecido.");
  }
  return { character: parsed.data, portrait };
}
