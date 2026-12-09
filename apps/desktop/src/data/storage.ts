/**
 * Contrato da camada de dados (arquitetura §8). Duas implementações:
 * - `TauriStorage`: chama os comandos Rust (SQLite) — usada no app;
 * - `MemoryStorage`: mesmas regras, em memória — usada nos testes e na pré-visualização no navegador.
 * Os testes de contrato (`storage.contract.test.ts`) garantem o mesmo comportamento.
 */

export interface Profile {
  id: string;
  name: string;
  avatar: string | null;
  createdAt: number;
  updatedAt: number;
  archivedAt: number | null;
}

export interface CharacterSummaryInfo {
  raceId: string;
  subraceId: string | null;
  classes: Array<{ classId: string; level: number; subclassId: string | null }>;
  level: number;
  /** Ausente em registros gravados antes do M6. */
  portrait?: string | null;
  /** Enquadramento do retrato (ausente em registros antigos: quadrado central). */
  portraitFrame?: { x0: number; y0: number; x1: number; y1: number } | null;
}

export interface CharacterSummary {
  id: string;
  name: string;
  edition: "2014" | "2024";
  summary: CharacterSummaryInfo;
  revision: number;
  createdAt: number;
  updatedAt: number;
  archivedAt: number | null;
}

export interface CharacterRecord extends CharacterSummary {
  schemaVersion: number;
  state: unknown;
}

export interface CharacterEvent {
  revision: number;
  type: string;
  payload: unknown;
  at: number;
}

export interface SaveCharacterInput {
  state: { id: string; name: string; edition: string; schemaVersion: number } & Record<string, unknown>;
  summary: CharacterSummaryInfo;
  eventType: string;
  eventPayload: unknown;
}

/** Rolagem gravada no histórico (prompt mestre §14). `data` é o resultado do motor (SheetRollResult). */
export interface RollEntry {
  id: number;
  characterId: string | null;
  /** Privada: só aparece no histórico do próprio personagem, nunca no compartilhado do perfil. */
  private: boolean;
  data: Record<string, unknown>;
  at: number;
}

export interface BackupReport {
  folder: string;
  characterCount: number;
  files: number;
  bytes: number;
}

export type StorageErrorCode =
  | "sqlite"
  | "io"
  | "json"
  | "not-found"
  | "already-exists"
  | "revision-conflict"
  | "newer-schema"
  | "integrity"
  | "invalid"
  | "locked"
  | "wrong-secret";

/** Erro vindo da camada de dados (mesmos códigos do Rust). */
export class StorageError extends Error {
  constructor(
    readonly code: StorageErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "StorageError";
  }
}

/** Livro em PDF da biblioteca do computador (M25). `edition: null` = ainda não confirmada. */
export interface Book {
  id: string;
  sha256: string;
  title: string;
  originalName: string;
  origin: string;
  edition: "2014" | "2024" | null;
  sizeBytes: number;
  importedAt: number;
  pageCount: number | null;
  pagesWithText: number | null;
  extractedAt: number | null;
}

/** Texto lido de uma página. `status`: extraído automaticamente → revisado → validado (§17). */
export interface BookPage {
  number: number;
  /** Número impresso no livro (pode diferir da posição no PDF). */
  label: string | null;
  chapter: string | null;
  text: string;
  status: "extracted" | "reviewed" | "validated";
  /** De onde veio o texto: do próprio PDF ou lido de imagem pelo Windows (M28). */
  source: "text" | "ocr";
}

/** Reconhecimento de texto do Windows (M28). */
export interface OcrStatus {
  available: boolean;
  language: string | null;
  portuguese: boolean;
  /** Maior lado da imagem aceito, em pixels. */
  maxDimension: number;
}
/** Palavra lida de imagem; caixa em pixels, origem no canto de cima à esquerda. */
export interface OcrWord {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface OcrPage {
  language: string;
  words: OcrWord[];
}

/** Tipo de conteúdo lido dos livros do jogador (M33). */
export type ContentKind = "spell" | "feat" | "background" | "species" | "subclass" | "options" | "beast";

/** Item de conteúdo de um livro do jogador (não está no SRD), já no formato do app. */
export interface BookContent {
  bookId: string;
  bookTitle: string;
  kind: ContentKind;
  entityId: string;
  page: number;
  label: string | null;
  data: unknown;
  status: "extracted" | "reviewed" | "validated";
}

export type LinkKind = "spell" | "feat" | "feature";
export type ReviewStatus = BookPage["status"];

/** Trecho do livro ligado a uma magia, talento ou característica (M26). */
export interface BookLink {
  bookId: string;
  bookTitle: string;
  edition: "2014" | "2024";
  kind: LinkKind;
  key: string;
  page: number;
  label: string | null;
  text: string;
  status: ReviewStatus;
}

export interface SearchHit {
  bookId: string;
  bookTitle: string;
  edition: Book["edition"];
  page: number;
  label: string | null;
  chapter: string | null;
  /** Trecho com os termos achados entre `[[` e `]]`. */
  snippet: string;
}

/** Backup automático do perfil (M27, prompt mestre §20). */
export interface AutoBackupSettings {
  enabled: boolean;
  intervalHours: number;
  keep: number;
  /** Pasta da cópia extra (pendrive, HD externo); `null` = sem cópia extra. */
  extraDir: string | null;
  lastRunAt: number | null;
  lastExtraAt: number | null;
  /** Último problema (ex.: pendrive fora); `null` = tudo certo. */
  lastError: string | null;
}
export type AutoBackupInput = Pick<AutoBackupSettings, "enabled" | "intervalHours" | "keep" | "extraDir">;

export interface AutoRunReport {
  status: "done" | "unchanged" | "notDue" | "disabled";
  local: BackupReport | null;
  extra: BackupReport | null;
  extraError: string | null;
  pruned: number;
}

/** Informações do app (M30). `previousVersion` = versão aberta antes desta, quando mudou. */
export interface AppInfo {
  name: string;
  version: string;
  storageOk: boolean;
  storageError: string | null;
  previousVersion: string | null;
  os: string;
  arch: string;
}

/** Conferência de um banco de dados (M30). */
export interface DbCheck {
  kind: "app" | "library" | "profile";
  profileId: string | null;
  sizeBytes: number;
  version: number | null;
  supportedVersion: number;
  /** "ok" ou a mensagem de erro. */
  integrity: string;
  foreignKeyProblems: number;
  records: number | null;
}

export interface Diagnostics {
  generatedAt: number;
  dataDir: string;
  databases: DbCheck[];
  folders: Array<{ name: "profiles" | "books" | "backups" | "trash"; bytes: number; files: number }>;
  debugLogging: boolean;
}

export type LogLevel = "error" | "warn" | "info" | "debug";

/** Instalador baixado à mão, conferido pelo app (M30). */
export interface InstallerCheck {
  fileName: string;
  sizeBytes: number;
  version: string | null;
  currentVersion: string;
  signature: "ok" | "missing" | "invalid";
  comparison: "newer" | "same" | "older" | "unknown";
}

export interface BackupEntry {
  folder: string;
  location: "local" | "extra";
  createdAt: number;
  characterCount: number;
  bytes: number;
  /** Feito pelo backup automático (só esses a limpeza apaga). */
  auto: boolean;
  appVersion: string;
}

/** Proteção do perfil (M32): senha ou PIN; o código de recuperação aparece só ao ligar. */
export type SecretKind = "password" | "pin";

export interface ProtectionStatus {
  protected: boolean;
  kind: SecretKind | null;
  locked: boolean;
  /** Tentativas erradas seguidas e até quando esperar (ms), se for o caso. */
  failures: number;
  waitUntil: number | null;
  /** A senha só abre nesta conta do Windows; o código de recuperação, em qualquer lugar. */
  tiedToWindows: boolean;
}

export interface Storage {
  listProfiles(includeArchived: boolean): Promise<Profile[]>;
  createProfile(name: string, avatar: string | null): Promise<Profile>;
  updateProfile(id: string, name: string, avatar: string | null): Promise<Profile>;
  setProfileArchived(id: string, archived: boolean): Promise<Profile>;
  deleteProfile(id: string): Promise<void>;

  listCharacters(profileId: string, includeArchived: boolean): Promise<CharacterSummary[]>;
  getCharacter(profileId: string, id: string): Promise<CharacterRecord>;
  /** `expectedRevision = null` cria; um número atualiza (falha com `revision-conflict` se estiver desatualizado). */
  saveCharacter(
    profileId: string,
    input: SaveCharacterInput,
    expectedRevision: number | null,
  ): Promise<CharacterRecord>;
  setCharacterArchived(profileId: string, id: string, archived: boolean): Promise<CharacterSummary>;
  deleteCharacter(profileId: string, id: string): Promise<void>;
  characterHistory(profileId: string, id: string): Promise<CharacterEvent[]>;

  /** Abre o seletor de imagem e copia a escolhida para o perfil. `null` se o usuário cancelar. */
  importPortrait(profileId: string): Promise<string | null>;
  /** Retrato como `data:` URL, pronto para `<img src>`. */
  readPortrait(profileId: string, name: string): Promise<string>;

  /** Salva um retrato recebido como `data:` URL (importação de ficha), com a mesma validação do seletor. */
  savePortraitData(profileId: string, dataUrl: string): Promise<string>;

  /** Pergunta onde salvar e grava o arquivo de exportação. Devolve o caminho, ou `null` se cancelado. */
  saveExport(suggestedName: string, contents: string): Promise<string | null>;
  /** Pergunta onde salvar e grava a ficha em PDF (M24). Devolve o caminho, ou `null` se cancelado. */
  savePdf(suggestedName: string, bytes: Uint8Array): Promise<string | null>;
  /** Grava uma cópia da ficha em PDF e abre no leitor de PDF do sistema, para imprimir. */
  printPdf(name: string, bytes: Uint8Array): Promise<void>;
  // Biblioteca de livros (M25): do computador, fora dos perfis.
  listBooks(): Promise<Book[]>;
  /** Pergunta qual PDF importar e copia para a biblioteca. `null` se cancelado. */
  importBook(): Promise<Book | null>;
  updateBook(id: string, data: { title: string; edition: Book["edition"]; origin: string }): Promise<Book>;
  removeBook(id: string): Promise<void>;
  /** Bytes da cópia do PDF (conferida pelo hash). */
  bookBytes(id: string): Promise<Uint8Array>;
  saveBookPages(
    id: string,
    pageCount: number,
    pages: Array<Omit<BookPage, "status" | "source"> & { source?: BookPage["source"] }>,
  ): Promise<Book>;
  /** Reconhecimento de texto do Windows (M28): disponível? Em que idioma? */
  ocrStatus(): Promise<OcrStatus>;
  /** Lê o texto de uma imagem PNG de página. */
  ocrPage(png: Uint8Array): Promise<OcrPage>;
  /** Grava o texto lido de imagem de uma página que estava sem texto. */
  saveOcrPage(id: string, number: number, text: string): Promise<Book>;
  bookPage(id: string, number: number): Promise<BookPage>;
  bookPages(id: string): Promise<BookPage[]>;
  /** Grava os trechos ligados; os revisados/validados pelo jogador são mantidos. */
  saveBookLinks(
    id: string,
    links: Array<{ kind: LinkKind; key: string; page: number; text: string }>,
  ): Promise<{ saved: number; kept: number }>;
  /** Trecho para a ficha, só de livros com a mesma edição confirmada. */
  findBookLink(edition: "2014" | "2024", kind: LinkKind, key: string): Promise<BookLink | null>;
  /** Conteúdo lido de um livro (M33); o que o jogador revisou ou validou não é trocado. */
  saveBookContent(
    id: string,
    items: Array<{ kind: ContentKind; entityId: string; page: number; data: unknown }>,
  ): Promise<{ saved: number; kept: number }>;
  /** Conteúdo dos livros de uma edição (só livros com a edição confirmada). */
  bookContent(edition: "2014" | "2024"): Promise<BookContent[]>;
  setBookContentStatus(id: string, kind: ContentKind, entityId: string, status: ReviewStatus): Promise<void>;
  updateBookLink(
    bookId: string,
    kind: LinkKind,
    key: string,
    text: string,
    status: ReviewStatus,
  ): Promise<void>;
  searchBooks(query: string, limit?: number): Promise<SearchHit[]>;
  /** Pergunta qual arquivo importar e devolve o conteúdo, ou `null` se cancelado. */
  openImport(): Promise<string | null>;

  /** Pergunta a pasta de destino e faz backup verificado do perfil. `null` se cancelado. */
  backupProfile(profileId: string): Promise<BackupReport | null>;
  /** Pergunta a pasta do backup, confere e restaura como perfil NOVO. `null` se cancelado. */
  restoreProfile(): Promise<Profile | null>;
  /** Restaura um backup do histórico como perfil NOVO (conferido antes). */
  restoreBackup(folder: string): Promise<Profile>;
  getAutoBackup(profileId: string): Promise<AutoBackupSettings>;
  setAutoBackup(profileId: string, data: AutoBackupInput): Promise<AutoBackupSettings>;
  /** Backup agora (local e cópia extra), mesmo sem mudança. */
  backupNow(profileId: string): Promise<AutoRunReport>;
  listBackups(profileId: string): Promise<BackupEntry[]>;
  /** Confere hashes e integridade; lança erro se o backup estiver estragado. */
  verifyBackup(folder: string): Promise<{ characterCount: number; createdAt: number }>;
  /** Pergunta uma pasta (cópia extra). `null` se cancelado. */
  pickFolder(title: string): Promise<string | null>;

  /** Grava uma rolagem (`characterId` nulo = rolagem livre do perfil). */
  addRoll(
    profileId: string,
    characterId: string | null,
    isPrivate: boolean,
    data: object,
  ): Promise<RollEntry>;
  /** Com `characterId`: histórico pessoal (com privadas). Sem: compartilhado do perfil (sem privadas). */
  listRolls(profileId: string, characterId: string | null, limit: number): Promise<RollEntry[]>;
  /** Apaga o histórico de um personagem ou do perfil inteiro. Devolve quantas rolagens apagou. */
  clearRolls(profileId: string, characterId: string | null): Promise<number>;

  // Proteção dos dados (M32). Perfil trancado: tudo o que lê os dados dele falha com "locked".
  protectionStatus(profileId: string): Promise<ProtectionStatus>;
  /** Liga a proteção e devolve o código de recuperação (mostrado UMA vez). */
  enableProtection(profileId: string, kind: SecretKind, secret: string): Promise<string>;
  unlockProfile(profileId: string, secret: string): Promise<ProtectionStatus>;
  /** Destranca com o código de recuperação e define uma senha/PIN nova. */
  recoverProfile(
    profileId: string,
    code: string,
    kind: SecretKind,
    newSecret: string,
  ): Promise<ProtectionStatus>;
  lockProfile(profileId: string): Promise<void>;
  changeSecret(profileId: string, current: string, kind: SecretKind, newSecret: string): Promise<void>;
  /** Novo código de recuperação (o anterior deixa de valer). */
  newRecoveryCode(profileId: string, current: string): Promise<string>;
  disableProtection(profileId: string, current: string): Promise<void>;

  getPreference(profileId: string, key: string): Promise<unknown>;
  setPreference(profileId: string, key: string, value: unknown): Promise<void>;

  // Diagnóstico (M30)
  appInfo(): Promise<AppInfo>;
  /** Confere todos os bancos (integridade, versão, chaves estrangeiras) e as pastas. */
  diagnose(): Promise<Diagnostics>;
  /** Depuração ampliada nos registros; vale na hora e nas próximas aberturas. */
  setDebugLogging(on: boolean): Promise<void>;
  /** Últimas linhas dos registros (logs). */
  logTail(lines: number): Promise<string[]>;
  /** Grava um registro vindo da interface (erros inesperados). Nunca falha. */
  log(level: LogLevel, message: string): Promise<void>;
  /** "Salvar como" de um arquivo de texto (relatório técnico). `null` se cancelado. */
  saveText(title: string, suggestedName: string, contents: string): Promise<string | null>;

  // Retratos sem uso (M31, B-09): sem ficha nenhuma apontando há mais de um dia.
  orphanPortraits(): Promise<Array<{ profileId: string; files: number; bytes: number }>>;
  /** Move os retratos sem uso para a lixeira do app. Devolve quantos foram movidos. */
  cleanOrphanPortraits(): Promise<number>;

  // Atualização manual conferida (M30)
  /** Pergunta o instalador baixado (.exe). `null` se cancelado. */
  pickInstaller(): Promise<string | null>;
  /** Confere assinatura e versão do instalador. */
  checkInstaller(path: string): Promise<InstallerCheck>;
  /** Backup de todos os perfis, abre o instalador e fecha o app. Devolve quantos perfis foram salvos. */
  installUpdate(path: string): Promise<number>;
}

/** Bytes → base64, em pedaços (um PDF com retrato passa de 100 KB). */
export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
