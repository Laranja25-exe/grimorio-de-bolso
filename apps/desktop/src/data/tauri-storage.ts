import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  StorageError,
  toBase64,
  type AutoBackupInput,
  type AutoBackupSettings,
  type AutoRunReport,
  type BackupEntry,
  type BackupReport,
  type Book,
  type BookLink,
  type BookPage,
  type LinkKind,
  type ReviewStatus,
  type SearchHit,
  type CharacterEvent,
  type RollEntry,
  type CharacterRecord,
  type CharacterSummary,
  type Profile,
  type SaveCharacterInput,
  type Storage,
  type StorageErrorCode,
  type AppInfo,
  type Diagnostics,
  type LogLevel,
  type InstallerCheck,
  type OcrPage,
  type BookContent,
  type ContentKind,
  type OcrStatus,
  type ProtectionStatus,
  type SecretKind,
} from "./storage";

/** Converte o erro serializado do Rust (`{ code, message }`) em `StorageError`. */
async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && "message" in e) {
      throw new StorageError(e.code as StorageErrorCode, String(e.message));
    }
    throw new StorageError("io", String(e));
  }
}

/** Implementação real: comandos Tauri → Rust → SQLite. */
export class TauriStorage implements Storage {
  protectionStatus = (profileId: string) => call<ProtectionStatus>("protection_status", { profileId });
  enableProtection = async (profileId: string, kind: SecretKind, secret: string) =>
    (await call<{ code: string }>("protection_enable", { profileId, kind, secret })).code;
  unlockProfile = (profileId: string, secret: string) =>
    call<ProtectionStatus>("protection_unlock", { profileId, secret });
  recoverProfile = (profileId: string, code: string, kind: SecretKind, newSecret: string) =>
    call<ProtectionStatus>("protection_recover", { profileId, code, kind, newSecret });
  lockProfile = (profileId: string) => call<void>("protection_lock", { profileId });
  changeSecret = (profileId: string, current: string, kind: SecretKind, newSecret: string) =>
    call<void>("protection_change", { profileId, current, kind, newSecret });
  newRecoveryCode = async (profileId: string, current: string) =>
    (await call<{ code: string }>("protection_new_recovery", { profileId, current })).code;
  disableProtection = (profileId: string, current: string) =>
    call<void>("protection_disable", { profileId, current });

  listProfiles = (includeArchived: boolean) => call<Profile[]>("profiles_list", { includeArchived });
  createProfile = (name: string, avatar: string | null) => call<Profile>("profile_create", { name, avatar });
  updateProfile = (id: string, name: string, avatar: string | null) =>
    call<Profile>("profile_update", { id, name, avatar });
  setProfileArchived = (id: string, archived: boolean) =>
    call<Profile>("profile_set_archived", { id, archived });
  deleteProfile = (id: string) => call<void>("profile_delete", { id });

  listCharacters = (profileId: string, includeArchived: boolean) =>
    call<CharacterSummary[]>("characters_list", { profileId, includeArchived });
  getCharacter = (profileId: string, id: string) => call<CharacterRecord>("character_get", { profileId, id });
  saveCharacter = (profileId: string, input: SaveCharacterInput, expectedRevision: number | null) =>
    call<CharacterRecord>("character_save", { profileId, input, expectedRevision });
  setCharacterArchived = (profileId: string, id: string, archived: boolean) =>
    call<CharacterSummary>("character_set_archived", { profileId, id, archived });
  deleteCharacter = (profileId: string, id: string) => call<void>("character_delete", { profileId, id });
  characterHistory = (profileId: string, id: string) =>
    call<CharacterEvent[]>("character_history", { profileId, id });

  importPortrait = async (profileId: string) => {
    const sourcePath = await open({
      multiple: false,
      directory: false,
      title: "Escolher retrato",
      filters: [{ name: "Imagens", extensions: ["png", "jpg", "jpeg", "webp"] }],
    });
    if (!sourcePath) return null;
    return call<string>("portrait_import", { profileId, sourcePath });
  };
  readPortrait = (profileId: string, name: string) => call<string>("portrait_read", { profileId, name });

  savePortraitData = (profileId: string, dataUrl: string) =>
    call<string>("portrait_save_data", { profileId, dataUrl });

  saveExport = async (suggestedName: string, contents: string) => {
    const path = await save({
      title: "Exportar ficha",
      defaultPath: suggestedName,
      filters: [{ name: "Ficha do Grimório de Bolso", extensions: ["json"] }],
    });
    if (!path) return null;
    const finalPath = path.toLowerCase().endsWith(".json") ? path : `${path}.json`;
    await call<void>("export_write", { path: finalPath, contents });
    return finalPath;
  };
  savePdf = async (suggestedName: string, bytes: Uint8Array) => {
    const path = await save({
      title: "Salvar ficha em PDF",
      defaultPath: suggestedName,
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (!path) return null;
    const finalPath = path.toLowerCase().endsWith(".pdf") ? path : `${path}.pdf`;
    await call<void>("pdf_write", { path: finalPath, data: toBase64(bytes) });
    return finalPath;
  };
  printPdf = async (name: string, bytes: Uint8Array) => {
    await call<void>("pdf_print", { name, data: toBase64(bytes) });
  };
  listBooks = () => call<Book[]>("library_list");
  importBook = async () => {
    const path = await open({
      title: "Importar livro em PDF",
      multiple: false,
      directory: false,
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (!path || Array.isArray(path)) return null;
    return call<Book>("library_import", { path });
  };
  updateBook = (id: string, data: { title: string; edition: Book["edition"]; origin: string }) =>
    call<Book>("library_update", { id, ...data });
  removeBook = (id: string) => call<void>("library_remove", { id });
  bookBytes = async (id: string) => new Uint8Array(await call<ArrayBuffer>("library_bytes", { id }));
  ocrStatus = () => call<OcrStatus>("ocr_status");
  ocrPage = (png: Uint8Array) => call<OcrPage>("ocr_page", { pngBase64: toBase64(png) });
  saveOcrPage = (id: string, number: number, text: string) =>
    call<Book>("library_save_ocr_page", { id, number, text });
  saveBookPages = (
    id: string,
    pageCount: number,
    pages: Array<Omit<BookPage, "status" | "source"> & { source?: BookPage["source"] }>,
  ) => call<Book>("library_save_pages", { id, pageCount, pages });
  bookPage = (id: string, number: number) => call<BookPage>("library_page", { id, number });
  bookPages = (id: string) => call<BookPage[]>("library_pages", { id });
  saveBookLinks = (id: string, links: Array<{ kind: LinkKind; key: string; page: number; text: string }>) =>
    call<{ saved: number; kept: number }>("library_save_links", { id, links });
  saveBookContent = (
    id: string,
    items: Array<{ kind: ContentKind; entityId: string; page: number; data: unknown }>,
  ) => call<{ saved: number; kept: number }>("library_save_content", { id, items });
  bookContent = (edition: "2014" | "2024") => call<BookContent[]>("library_content", { edition });
  setBookContentStatus = (id: string, kind: ContentKind, entityId: string, status: ReviewStatus) =>
    call<void>("library_set_content_status", { id, kind, entityId, status });
  findBookLink = (edition: "2014" | "2024", kind: LinkKind, key: string) =>
    call<BookLink | null>("library_find_link", { edition, kind, key });
  updateBookLink = (bookId: string, kind: LinkKind, key: string, text: string, status: ReviewStatus) =>
    call<void>("library_update_link", { bookId, kind, key, text, status });
  searchBooks = (query: string, limit = 50) => call<SearchHit[]>("library_search", { query, limit });
  openImport = async () => {
    const path = await open({
      multiple: false,
      directory: false,
      title: "Importar ficha",
      filters: [{ name: "Ficha do Grimório de Bolso", extensions: ["json"] }],
    });
    if (!path) return null;
    return call<string>("import_read", { path });
  };

  backupProfile = async (profileId: string) => {
    const destDir = await open({ directory: true, multiple: false, title: "Escolha onde salvar o backup" });
    if (!destDir) return null;
    return call<BackupReport>("profile_backup", { profileId, destDir });
  };
  restoreProfile = async () => {
    const backupDir = await open({ directory: true, multiple: false, title: "Escolha a pasta do backup" });
    if (!backupDir) return null;
    return call<Profile>("profile_restore", { backupDir });
  };

  restoreBackup = (backupDir: string) => call<Profile>("profile_restore", { backupDir });
  getAutoBackup = (profileId: string) => call<AutoBackupSettings>("auto_backup_get", { profileId });
  setAutoBackup = (profileId: string, data: AutoBackupInput) =>
    call<AutoBackupSettings>("auto_backup_set", { profileId, ...data });
  backupNow = async (profileId: string) => {
    const r = await call<Omit<AutoRunReport, "status"> & { status: string }>("backup_now", { profileId });
    return { ...r, status: r.status as AutoRunReport["status"] };
  };
  listBackups = (profileId: string) => call<BackupEntry[]>("backups_list", { profileId });
  verifyBackup = (folder: string) =>
    call<{ characterCount: number; createdAt: number }>("backup_verify", { folder });
  pickFolder = async (title: string) => {
    const dir = await open({ directory: true, multiple: false, title });
    return typeof dir === "string" ? dir : null;
  };

  addRoll = (profileId: string, characterId: string | null, isPrivate: boolean, data: object) =>
    call<RollEntry>("roll_add", { profileId, characterId, private: isPrivate, data });
  listRolls = (profileId: string, characterId: string | null, limit: number) =>
    call<RollEntry[]>("rolls_list", { profileId, characterId, limit });
  clearRolls = (profileId: string, characterId: string | null) =>
    call<number>("rolls_clear", { profileId, characterId });

  appInfo = () => call<AppInfo>("app_info");
  diagnose = () => call<Diagnostics>("diagnostics_run");
  setDebugLogging = (on: boolean) => call<void>("diagnostics_set_debug", { on });
  logTail = (lines: number) => call<string[]>("logs_tail", { lines });
  log = (level: LogLevel, message: string) =>
    call<void>("log_write", { level, message }).catch(() => undefined);
  saveText = async (title: string, suggestedName: string, contents: string) => {
    const path = await save({
      title,
      defaultPath: suggestedName,
      filters: [{ name: "Texto", extensions: ["txt"] }],
    });
    if (!path) return null;
    const finalPath = path.toLowerCase().endsWith(".txt") ? path : `${path}.txt`;
    await call<void>("export_write", { path: finalPath, contents });
    return finalPath;
  };

  orphanPortraits = () =>
    call<Array<{ profileId: string; files: number; bytes: number }>>("portraits_orphans");
  cleanOrphanPortraits = () => call<number>("portraits_clean");
  pickInstaller = async () => {
    const path = await open({
      multiple: false,
      directory: false,
      title: "Escolher o instalador baixado",
      filters: [{ name: "Instalador do Grimório de Bolso", extensions: ["exe"] }],
    });
    return typeof path === "string" ? path : null;
  };
  checkInstaller = (path: string) => call<InstallerCheck>("update_check", { path });
  installUpdate = (path: string) => call<number>("update_install", { path });

  getPreference = (profileId: string, key: string) => call<unknown>("preference_get", { profileId, key });
  setPreference = (profileId: string, key: string, value: unknown) =>
    call<void>("preference_set", { profileId, key, value });
}
