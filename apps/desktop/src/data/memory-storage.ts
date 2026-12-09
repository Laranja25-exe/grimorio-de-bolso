import {
  StorageError,
  type BackupReport,
  type RollEntry,
  type CharacterEvent,
  type CharacterRecord,
  type CharacterSummary,
  type AutoBackupInput,
  type AutoBackupSettings,
  type AutoRunReport,
  type BackupEntry,
  type Book,
  type BookLink,
  type BookPage,
  type LinkKind,
  type ReviewStatus,
  type SearchHit,
  type Profile,
  type SaveCharacterInput,
  type Storage,
  type AppInfo,
  type DbCheck,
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const byName = <T extends { name: string }>(a: T, b: T) =>
  a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });

/**
 * Implementação em memória com as MESMAS regras do Rust (`src-tauri/src/storage`).
 * Não persiste nada — serve para testes e para rodar a interface no navegador durante o desenvolvimento.
 */
export class MemoryStorage implements Storage {
  private profiles = new Map<string, Profile>();
  private characters = new Map<string, Map<string, CharacterRecord>>();
  private events = new Map<string, CharacterEvent[]>();
  private clock = 0;
  private prefs = new Map<string, unknown>();
  /** Proteção (M32), sem criptografia de verdade: só as mesmas regras e mensagens do Rust. */
  private protection = new Map<string, MemoryProtection>();
  private unlocked = new Set<string>();

  private portraits = new Map<string, string>();
  /** "Sistema de arquivos" em memória: caminho → conteúdo (exportações e importações). */
  readonly files = new Map<string, string>();
  /** PDFs gravados (caminho → bytes) e enviados para imprimir, para os testes conferirem. */
  readonly pdfs = new Map<string, Uint8Array>();
  readonly printed: Array<{ name: string; bytes: Uint8Array }> = [];
  /** PDFs "no disco" que o diálogo de importar livro pode escolher (caminho → bytes). */
  readonly pdfFiles = new Map<string, Uint8Array>();
  private books = new Map<
    string,
    {
      book: Book;
      bytes: Uint8Array;
      pages: Map<number, BookPage>;
      links: Map<string, { kind: LinkKind; key: string; page: number; text: string; status: ReviewStatus }>;
      content?: Map<
        string,
        { kind: ContentKind; entityId: string; page: number; data: unknown; status: ReviewStatus }
      >;
    }
  >();
  private backups = new Map<string, MemoryBackup>();
  private autoBackups = new Map<string, AutoBackupSettings>();
  /** Pastas "fora do computador" (pendrive tirado) e backups estragados, para os testes. */
  readonly missingFolders = new Set<string>();
  readonly corruptBackups = new Set<string>();
  private rolls = new Map<string, RollEntry[]>();
  private rollSeq = 0;
  private readonly now: () => number;
  private readonly dialogs: Required<MemoryDialogs>;

  constructor(options: { now?: () => number; dialogs?: MemoryDialogs } = {}) {
    this.now = options.now ?? (() => Date.now() + this.clock++);
    this.dialogs = {
      pickImage: async () => null,
      savePath: async (suggested) => `/memoria/${suggested}`,
      openFile: async () => null,
      pickFolder: async () => null,
      openPdf: async () => null,
      ...options.dialogs,
    };
  }

  private uuid(id: string): string {
    if (!UUID.test(id)) throw new StorageError("invalid", `ID inválido: ${JSON.stringify(id)}`);
    return id.toLowerCase();
  }
  private profile(id: string): Profile {
    const p = this.profiles.get(this.uuid(id));
    if (!p) throw new StorageError("not-found", `perfil ${id}`);
    return p;
  }
  /** Perfil cujos DADOS vão ser lidos ou gravados: protegido e trancado → erro "locked" (como o Rust). */
  private open(id: string): Profile {
    const p = this.profile(id);
    if (this.protection.has(p.id) && !this.unlocked.has(p.id)) {
      throw new StorageError("locked", "o perfil está trancado; destranque com a senha ou o PIN");
    }
    return p;
  }
  private chars(profileId: string) {
    return this.characters.get(this.open(profileId).id)!;
  }
  private profileName(name: string) {
    const trimmed = name.trim();
    if (!trimmed || [...trimmed].length > 80) {
      throw new StorageError("invalid", "o nome do perfil deve ter entre 1 e 80 caracteres");
    }
    return trimmed;
  }

  async listProfiles(includeArchived: boolean) {
    return clone(
      [...this.profiles.values()].filter((p) => includeArchived || p.archivedAt === null).sort(byName),
    );
  }
  async createProfile(name: string, avatar: string | null) {
    const now = this.now();
    const p: Profile = {
      id: crypto.randomUUID(),
      name: this.profileName(name),
      avatar,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    };
    this.profiles.set(p.id, p);
    this.characters.set(p.id, new Map());
    return clone(p);
  }
  async updateProfile(id: string, name: string, avatar: string | null) {
    const p = this.profile(id);
    Object.assign(p, { name: this.profileName(name), avatar, updatedAt: this.now() });
    return clone(p);
  }
  async setProfileArchived(id: string, archived: boolean) {
    const p = this.profile(id);
    const now = this.now();
    Object.assign(p, { archivedAt: archived ? now : null, updatedAt: now });
    return clone(p);
  }
  async deleteProfile(id: string) {
    const p = this.profile(id);
    if (p.archivedAt === null) throw new StorageError("invalid", "arquive o perfil antes de excluí-lo");
    this.profiles.delete(p.id);
    this.characters.delete(p.id);
  }

  async listCharacters(profileId: string, includeArchived: boolean) {
    return clone(
      [...this.chars(profileId).values()]
        .filter((c) => includeArchived || c.archivedAt === null)
        .sort(byName)
        .map(({ schemaVersion: _s, state: _st, ...summary }) => summary as CharacterSummary),
    );
  }
  async getCharacter(profileId: string, id: string) {
    const c = this.chars(profileId).get(this.uuid(id));
    if (!c) throw new StorageError("not-found", `personagem ${id}`);
    return clone(c);
  }
  async saveCharacter(profileId: string, input: SaveCharacterInput, expectedRevision: number | null) {
    const chars = this.chars(profileId);
    const { state } = input;
    const id = this.uuid(String(state.id ?? ""));
    const name = String(state.name ?? "").trim();
    if (!name || [...name].length > 120) throw new StorageError("invalid", "nome do personagem inválido");
    if (state.edition !== "2014" && state.edition !== "2024") {
      throw new StorageError("invalid", `edição inválida: ${JSON.stringify(state.edition)}`);
    }
    if (!Number.isInteger(state.schemaVersion) || state.schemaVersion < 1) {
      throw new StorageError("invalid", "schemaVersion inválido");
    }
    if (!/^[a-z-]{1,40}$/.test(input.eventType)) {
      throw new StorageError("invalid", `tipo de evento inválido: ${JSON.stringify(input.eventType)}`);
    }

    const existing = chars.get(id);
    const now = this.now();
    let record: CharacterRecord;
    if (expectedRevision === null) {
      if (existing) throw new StorageError("already-exists", `personagem ${id}`);
      record = {
        id,
        name,
        edition: state.edition,
        summary: clone(input.summary),
        revision: 1,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
        schemaVersion: state.schemaVersion,
        state: clone(state),
      };
    } else {
      if (!existing) throw new StorageError("not-found", `personagem ${id}`);
      if (existing.revision !== expectedRevision) {
        throw new StorageError(
          "revision-conflict",
          `conflito de revisão: esperada ${expectedRevision}, atual ${existing.revision}`,
        );
      }
      if (existing.edition !== state.edition) {
        throw new StorageError("invalid", "a edição de um personagem não pode ser trocada");
      }
      record = {
        ...existing,
        name,
        summary: clone(input.summary),
        revision: existing.revision + 1,
        updatedAt: now,
        schemaVersion: state.schemaVersion,
        state: clone(state),
      };
    }
    chars.set(id, record);
    const key = `${this.open(profileId).id}/${id}`;
    this.events.set(key, [
      ...(this.events.get(key) ?? []),
      { revision: record.revision, type: input.eventType, payload: clone(input.eventPayload), at: now },
    ]);
    return clone(record);
  }
  async setCharacterArchived(profileId: string, id: string, archived: boolean) {
    const c = this.chars(profileId).get(this.uuid(id));
    if (!c) throw new StorageError("not-found", `personagem ${id}`);
    const now = this.now();
    Object.assign(c, { archivedAt: archived ? now : null, updatedAt: now });
    const { schemaVersion: _s, state: _st, ...summary } = c;
    return clone(summary as CharacterSummary);
  }
  async deleteCharacter(profileId: string, id: string) {
    const chars = this.chars(profileId);
    const c = chars.get(this.uuid(id));
    if (!c) throw new StorageError("not-found", `personagem ${id}`);
    if (c.archivedAt === null) throw new StorageError("invalid", "arquive o personagem antes de excluí-lo");
    chars.delete(c.id);
    this.events.delete(`${this.open(profileId).id}/${c.id}`);
    // Rolagens do personagem somem com ele (ON DELETE CASCADE no SQLite).
    this.rolls.set(
      profileId,
      (this.rolls.get(profileId) ?? []).filter((r) => r.characterId !== c.id),
    );
  }
  async characterHistory(profileId: string, id: string) {
    return clone(this.events.get(`${this.open(profileId).id}/${this.uuid(id)}`) ?? []);
  }

  /** Troca diálogos depois de criado (a demonstração do navegador usa o seletor de arquivos). */
  overrideDialogs(dialogs: MemoryDialogs) {
    Object.assign(this.dialogs, dialogs);
  }

  async importPortrait(profileId: string) {
    const profile = this.open(profileId).id;
    const data = await this.dialogs.pickImage();
    if (!data) return null;
    const match = /^data:image\/(png|jpeg|webp);base64,/.exec(data);
    if (!match) throw new StorageError("invalid", "o arquivo não é uma imagem PNG, JPEG ou WebP");
    const name = `${crypto.randomUUID()}.${match[1] === "jpeg" ? "jpg" : match[1]}`;
    this.portraits.set(`${profile}/${name}`, data);
    this.portraitTimes.set(`${profile}/${name}`, this.now());
    return name;
  }
  async readPortrait(profileId: string, name: string) {
    if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(name)) {
      throw new StorageError("invalid", `nome de retrato inválido: ${JSON.stringify(name)}`);
    }
    const data = this.portraits.get(`${this.open(profileId).id}/${name}`);
    if (!data) throw new StorageError("not-found", `retrato ${name}`);
    return data;
  }

  async savePortraitData(profileId: string, dataUrl: string) {
    const original = this.dialogs.pickImage;
    this.dialogs.pickImage = async () => dataUrl;
    try {
      return (await this.importPortrait(profileId))!;
    } finally {
      this.dialogs.pickImage = original;
    }
  }

  async saveExport(suggestedName: string, contents: string) {
    const path = await this.dialogs.savePath(suggestedName);
    if (!path) return null;
    if (!path.toLowerCase().endsWith(".json")) {
      throw new StorageError("invalid", "o arquivo de exportação deve terminar em .json");
    }
    this.files.set(path, contents);
    return path;
  }
  async savePdf(suggestedName: string, bytes: Uint8Array) {
    const path = await this.dialogs.savePath(suggestedName);
    if (!path) return null;
    if (!path.toLowerCase().endsWith(".pdf")) {
      throw new StorageError("invalid", "o arquivo deve terminar em .pdf");
    }
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
      throw new StorageError("invalid", "o conteúdo não é um PDF");
    }
    this.pdfs.set(path, bytes);
    return path;
  }
  async printPdf(name: string, bytes: Uint8Array) {
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
      throw new StorageError("invalid", "o conteúdo não é um PDF");
    }
    this.printed.push({ name, bytes });
  }
  // ───────── Biblioteca de livros (M25): mesmas regras do Rust ─────────
  private bookEntry(id: string) {
    const e = this.books.get(id);
    if (!e) throw new StorageError("not-found", `livro ${id}`);
    return e;
  }
  async listBooks() {
    return [...this.books.values()]
      .map((e) => ({ ...e.book }))
      .sort((a, b) => a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" }));
  }
  async importBook() {
    const path = await this.dialogs.openPdf();
    if (!path) return null;
    const bytes = this.pdfFiles.get(path);
    if (!bytes) throw new StorageError("io", `arquivo não encontrado: ${path}`);
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
      throw new StorageError("invalid", "o arquivo não é um PDF");
    }
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.slice()));
    const sha256 = [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
    const dup = [...this.books.values()].find((e) => e.book.sha256 === sha256);
    if (dup)
      throw new StorageError("already-exists", `este PDF já está na biblioteca como "${dup.book.title}"`);
    const originalName = path.split(/[\\/]/).pop() ?? path;
    const stem = originalName
      .replace(/\.pdf$/i, "")
      .replace(/[_-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const book: Book = {
      id: crypto.randomUUID(),
      sha256,
      title: stem || "Livro sem título",
      originalName,
      origin: path,
      edition: null,
      sizeBytes: bytes.length,
      importedAt: this.now(),
      pageCount: null,
      pagesWithText: null,
      extractedAt: null,
    };
    this.books.set(book.id, { book, bytes: bytes.slice(), pages: new Map(), links: new Map() });
    return { ...book };
  }
  async updateBook(id: string, data: { title: string; edition: Book["edition"]; origin: string }) {
    const e = this.bookEntry(id);
    const title = data.title.trim();
    if (!title || title.length > 200)
      throw new StorageError("invalid", "o título deve ter entre 1 e 200 caracteres");
    if (data.edition !== null && data.edition !== "2014" && data.edition !== "2024") {
      throw new StorageError("invalid", "edição desconhecida");
    }
    e.book = { ...e.book, title, edition: data.edition, origin: data.origin.trim() };
    return { ...e.book };
  }
  async removeBook(id: string) {
    this.bookEntry(id);
    this.books.delete(id);
  }
  async bookBytes(id: string) {
    return this.bookEntry(id).bytes.slice();
  }
  /** Reconhecimento de texto simulado (M28): indisponível por padrão, como fora do Windows. */
  ocr: { status: OcrStatus; recognize: (png: Uint8Array) => OcrPage } = {
    status: { available: false, language: null, portuguese: false, maxDimension: 0 },
    recognize: () => {
      throw new StorageError("invalid", "reconhecimento de texto indisponível");
    },
  };
  async ocrStatus() {
    return { ...this.ocr.status };
  }
  async ocrPage(png: Uint8Array) {
    if (!this.ocr.status.available) throw new StorageError("invalid", "reconhecimento de texto indisponível");
    return this.ocr.recognize(png);
  }
  async saveOcrPage(id: string, number: number, text: string) {
    const e = this.bookEntry(id);
    const p = e.pages.get(number);
    if (!p || p.status !== "extracted" || (p.source !== "ocr" && p.text.trim()))
      throw new StorageError(
        "invalid",
        `a página ${number} já tem texto do PDF ou foi revisada; não foi trocada`,
      );
    e.pages.set(number, { ...p, text, source: "ocr" });
    e.book = { ...e.book, pagesWithText: [...e.pages.values()].filter((x) => x.text.trim()).length };
    return { ...e.book };
  }

  async saveBookPages(
    id: string,
    pageCount: number,
    pages: Array<Omit<BookPage, "status" | "source"> & { source?: BookPage["source"] }>,
  ) {
    const e = this.bookEntry(id);
    for (const p of pages) {
      if (p.number < 1 || p.number > pageCount)
        throw new StorageError("invalid", `página ${p.number} inválida`);
    }
    e.pages = new Map(
      pages.map((p) => [
        p.number,
        { ...p, label: p.label ?? null, status: "extracted" as const, source: p.source ?? ("text" as const) },
      ]),
    );
    e.book = {
      ...e.book,
      pageCount,
      pagesWithText: pages.filter((p) => p.text.trim()).length,
      extractedAt: this.now(),
    };
    return { ...e.book };
  }
  async bookPages(id: string) {
    return [...this.bookEntry(id).pages.values()].sort((a, b) => a.number - b.number).map((p) => ({ ...p }));
  }
  async saveBookLinks(id: string, links: Array<{ kind: LinkKind; key: string; page: number; text: string }>) {
    const e = this.bookEntry(id);
    for (const [k, l] of e.links) if (l.status === "extracted") e.links.delete(k);
    let saved = 0;
    let kept = 0;
    for (const l of links) {
      const k = `${l.kind}:${l.key}`;
      if (e.links.has(k)) kept++;
      else {
        e.links.set(k, { ...l, status: "extracted" });
        saved++;
      }
    }
    return { saved, kept };
  }
  async saveBookContent(
    id: string,
    items: Array<{ kind: ContentKind; entityId: string; page: number; data: unknown }>,
  ) {
    const e = this.bookEntry(id);
    const content = (e.content ??= new Map());
    for (const [k, c] of content) if (c.status === "extracted") content.delete(k);
    let saved = 0;
    let kept = 0;
    for (const it of items) {
      const k = `${it.kind}:${it.entityId}`;
      if (content.has(k)) kept++;
      else {
        content.set(k, { ...it, data: clone(it.data), status: "extracted" });
        saved++;
      }
    }
    return { saved, kept };
  }
  async bookContent(edition: "2014" | "2024"): Promise<BookContent[]> {
    return [...this.books.values()]
      .filter((e) => e.book.edition === edition)
      .sort((a, b) => a.book.importedAt - b.book.importedAt)
      .flatMap((e) =>
        [...(e.content?.values() ?? [])].map((c) => ({
          bookId: e.book.id,
          bookTitle: e.book.title,
          kind: c.kind,
          entityId: c.entityId,
          page: c.page,
          label: e.pages.get(c.page)?.label ?? null,
          data: clone(c.data),
          status: c.status,
        })),
      );
  }
  async setBookContentStatus(id: string, kind: ContentKind, entityId: string, status: ReviewStatus) {
    const c = this.bookEntry(id).content?.get(`${kind}:${entityId}`);
    if (!c) throw new StorageError("not-found", `${kind} ${entityId}`);
    c.status = status;
  }

  async findBookLink(edition: "2014" | "2024", kind: LinkKind, key: string): Promise<BookLink | null> {
    const rank = { validated: 0, reviewed: 1, extracted: 2 } as const;
    const found = [...this.books.values()]
      .filter((e) => e.book.edition === edition)
      .flatMap((e) => {
        const l = e.links.get(`${kind}:${key}`);
        return l ? [{ e, l }] : [];
      })
      .sort((a, b) => rank[a.l.status] - rank[b.l.status] || b.e.book.importedAt - a.e.book.importedAt)[0];
    if (!found) return null;
    return {
      bookId: found.e.book.id,
      bookTitle: found.e.book.title,
      edition,
      kind,
      key,
      page: found.l.page,
      label: found.e.pages.get(found.l.page)?.label ?? null,
      text: found.l.text,
      status: found.l.status,
    };
  }
  async updateBookLink(bookId: string, kind: LinkKind, key: string, text: string, status: ReviewStatus) {
    const l = this.bookEntry(bookId).links.get(`${kind}:${key}`);
    if (!l) throw new StorageError("not-found", `trecho ${kind} ${key}`);
    if (!text.trim()) throw new StorageError("invalid", "o texto do trecho não pode ficar vazio");
    l.text = text;
    l.status = status;
  }
  async searchBooks(query: string, limit = 50): Promise<SearchHit[]> {
    const fold = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const words = fold(query)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
    if (!words.length) return [];
    const hits: SearchHit[] = [];
    for (const e of this.books.values()) {
      for (const p of [...e.pages.values()].sort((a, b) => a.number - b.number)) {
        const folded = fold(p.text);
        if (!words.every((w) => folded.includes(w))) continue;
        const at = folded.indexOf(words[0]!);
        const end = at + words[0]!.length;
        const snippet = `…${p.text.slice(Math.max(0, at - 40), at)}[[${p.text.slice(at, end)}]]${p.text.slice(end, end + 60)}…`;
        hits.push({
          bookId: e.book.id,
          bookTitle: e.book.title,
          edition: e.book.edition,
          page: p.number,
          label: p.label,
          chapter: p.chapter,
          snippet,
        });
      }
    }
    return hits.slice(0, limit);
  }
  async bookPage(id: string, number: number) {
    const e = this.bookEntry(id);
    const p = e.pages.get(number);
    if (!p) throw new StorageError("not-found", `página ${number} de "${e.book.title}"`);
    return { ...p };
  }

  async pickFolder(_title: string) {
    return this.dialogs.pickFolder();
  }

  async openImport() {
    const path = await this.dialogs.openFile();
    if (!path) return null;
    const contents = this.files.get(path);
    if (contents === undefined) throw new StorageError("io", `arquivo não encontrado: ${path}`);
    return contents;
  }

  private snapshot(profileId: string): MemoryBackup {
    const profile = this.open(profileId);
    const prefix = `${profile.id}/`;
    return clone({
      profileId: profile.id,
      profileName: profile.name,
      createdAt: this.now(),
      auto: false,
      characters: [...this.chars(profile.id).values()],
      events: [...this.events.entries()]
        .filter(([k]) => k.startsWith(prefix))
        .map(([k, v]) => [k.slice(prefix.length), v]),
      prefs: [...this.prefs.entries()]
        .filter(([k]) => k.startsWith(prefix))
        .map(([k, v]) => [k.slice(prefix.length), v]),
      portraits: [...this.portraits.entries()]
        .filter(([k]) => k.startsWith(prefix))
        .map(([k, v]) => [k.slice(prefix.length), v]),
      protection: this.protection.get(profile.id),
    });
  }

  private writeBackup(profileId: string, dir: string, auto: boolean): BackupReport {
    const snapshot = { ...this.snapshot(profileId), auto };
    const base = `${dir}/DnDCompanion-${snapshot.profileName}`;
    let folder = `${base}${auto ? "-auto" : ""}`;
    for (let n = 2; this.backups.has(folder); n++) folder = `${base}-${n}${auto ? "-auto" : ""}`;
    this.backups.set(folder, snapshot);
    return {
      folder,
      characterCount: snapshot.characters.length,
      files: 1 + snapshot.portraits.length,
      bytes: 0,
    };
  }

  async backupProfile(profileId: string): Promise<BackupReport | null> {
    this.open(profileId);
    const dir = await this.dialogs.pickFolder();
    if (!dir) return null;
    return this.writeBackup(profileId, dir, false);
  }

  private restoreFrom(folder: string) {
    const snapshot = this.backups.get(folder);
    if (!snapshot)
      throw new StorageError("invalid", "a pasta escolhida não contém um backup do Grimório de Bolso");
    if (this.corruptBackups.has(folder))
      throw new StorageError("integrity", "arquivo alterado ou corrompido: profile.db");
    return snapshot;
  }

  async restoreProfile() {
    const folder = await this.dialogs.pickFolder();
    if (!folder) return null;
    return this.restoreBackup(folder);
  }

  async restoreBackup(folder: string) {
    const snapshot = this.restoreFrom(folder);
    const profile = await this.createProfile(`${snapshot.profileName} (restaurado)`.slice(0, 80), null);
    const chars = this.characters.get(profile.id)!;
    for (const c of clone(snapshot.characters)) chars.set(c.id, c);
    for (const [k, v] of clone(snapshot.events)) this.events.set(`${profile.id}/${k}`, v);
    for (const [k, v] of clone(snapshot.prefs)) this.prefs.set(`${profile.id}/${k}`, v);
    for (const [k, v] of snapshot.portraits) this.portraits.set(`${profile.id}/${k}`, v);
    // Backup de perfil protegido: o perfil restaurado chega trancado.
    if (snapshot.protection)
      this.protection.set(profile.id, { ...snapshot.protection, failures: 0, waitUntil: null });
    return profile;
  }

  // ───────── Backup automático (M27): mesmas regras do Rust, sem relógio de fundo ─────────
  async getAutoBackup(profileId: string): Promise<AutoBackupSettings> {
    this.profile(profileId);
    return { ...(this.autoBackups.get(profileId) ?? DEFAULT_AUTO_BACKUP) };
  }
  async setAutoBackup(profileId: string, data: AutoBackupInput) {
    this.profile(profileId);
    if (data.intervalHours < 1 || data.intervalHours > 720 || data.keep < 1 || data.keep > 100) {
      throw new StorageError("invalid", "intervalo ou quantidade de backups fora do permitido");
    }
    if (data.extraDir && this.missingFolders.has(data.extraDir)) {
      throw new StorageError("invalid", `a pasta da cópia extra não existe: ${data.extraDir}`);
    }
    const prev = this.autoBackups.get(profileId) ?? DEFAULT_AUTO_BACKUP;
    const next = { ...prev, ...data, extraDir: data.extraDir || null };
    this.autoBackups.set(profileId, next);
    return { ...next };
  }
  async backupNow(profileId: string): Promise<AutoRunReport> {
    const settings = await this.getAutoBackup(profileId);
    const local = this.writeBackup(profileId, `/memoria/auto/${profileId}`, true);
    let pruned = this.pruneAuto(profileId, `/memoria/auto/${profileId}`, settings.keep);
    let extra: BackupReport | null = null;
    let extraError: string | null = null;
    if (settings.extraDir) {
      if (this.missingFolders.has(settings.extraDir)) {
        extraError = `a pasta da cópia extra não está disponível (pendrive ou HD fora?): ${settings.extraDir}`;
      } else {
        extra = this.writeBackup(profileId, settings.extraDir, true);
        pruned += this.pruneAuto(profileId, settings.extraDir, settings.keep);
      }
    }
    this.autoBackups.set(profileId, {
      ...settings,
      lastRunAt: this.now(),
      lastExtraAt: extra ? this.now() : settings.lastExtraAt,
      lastError: extraError,
    });
    return { status: "done", local, extra, extraError, pruned };
  }
  private pruneAuto(profileId: string, dir: string, keep: number) {
    const autos = [...this.backups.entries()]
      .filter(([f, b]) => f.startsWith(`${dir}/`) && b.auto && b.profileId === profileId)
      .sort((a, b) => b[1].createdAt - a[1].createdAt);
    for (const [f] of autos.slice(keep)) this.backups.delete(f);
    return Math.max(0, autos.length - keep);
  }
  async listBackups(profileId: string): Promise<BackupEntry[]> {
    const settings = await this.getAutoBackup(profileId);
    const local = `/memoria/auto/${profileId}/`;
    return [...this.backups.entries()]
      .filter(
        ([f, b]) =>
          b.profileId === profileId &&
          (f.startsWith(local) || (settings.extraDir && f.startsWith(`${settings.extraDir}/`))),
      )
      .map(([folder, b]) => ({
        folder,
        location: folder.startsWith(local) ? ("local" as const) : ("extra" as const),
        createdAt: b.createdAt,
        characterCount: b.characters.length,
        bytes: 0,
        auto: b.auto,
        appVersion: "teste",
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  async verifyBackup(folder: string) {
    const b = this.restoreFrom(folder);
    return { characterCount: b.characters.length, createdAt: b.createdAt };
  }

  async addRoll(profileId: string, characterId: string | null, isPrivate: boolean, data: object) {
    this.open(profileId);
    if (characterId !== null) this.uuid(characterId); // mesmo erro do Rust para ID malformado
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new StorageError("invalid", "rolagem em formato inválido");
    }
    const entry: RollEntry = {
      id: ++this.rollSeq,
      characterId,
      private: isPrivate,
      data: clone(data) as Record<string, unknown>,
      at: this.now(),
    };
    const list = [entry, ...(this.rolls.get(profileId) ?? [])].slice(0, 1000);
    this.rolls.set(profileId, list);
    return clone(entry);
  }
  async listRolls(profileId: string, characterId: string | null, limit: number) {
    this.open(profileId);
    const all = this.rolls.get(profileId) ?? [];
    const filtered =
      characterId === null ? all.filter((r) => !r.private) : all.filter((r) => r.characterId === characterId);
    return clone(filtered.slice(0, Math.max(1, Math.min(limit, 1000))));
  }
  async clearRolls(profileId: string, characterId: string | null) {
    this.open(profileId);
    const all = this.rolls.get(profileId) ?? [];
    const keep = characterId === null ? [] : all.filter((r) => r.characterId !== characterId);
    this.rolls.set(profileId, keep);
    return all.length - keep.length;
  }

  private prefKey(profileId: string, key: string) {
    if (!/^[a-z.-]{1,64}$/.test(key))
      throw new StorageError("invalid", `chave de preferência inválida: ${JSON.stringify(key)}`);
    return `${this.open(profileId).id}/${key}`;
  }
  // ───────── Diagnóstico (M30) ─────────
  /** Registros gravados (para os testes) e bancos "estragados" simulados (id do perfil). */
  readonly logs: string[] = [];
  readonly brokenProfiles = new Set<string>();
  private debugLogging = false;

  async appInfo(): Promise<AppInfo> {
    return {
      name: "Grimório de Bolso",
      version: "0.0.0-dev",
      storageOk: true,
      storageError: null,
      previousVersion: null,
      os: "navegador",
      arch: "-",
    };
  }
  async diagnose(): Promise<Diagnostics> {
    const ok = (kind: DbCheck["kind"], records: number, profileId: string | null = null): DbCheck => ({
      kind,
      profileId,
      sizeBytes: 4096,
      version: kind === "profile" ? 2 : 2,
      supportedVersion: 2,
      integrity: "ok",
      foreignKeyProblems: 0,
      records,
    });
    const profiles = [...this.profiles.values()];
    return {
      generatedAt: this.now(),
      dataDir: "/memoria",
      databases: [
        ok("app", profiles.length),
        ok("library", this.books.size),
        ...profiles.map((p) =>
          this.brokenProfiles.has(p.id)
            ? { ...ok("profile", 0, p.id), version: null, records: null, integrity: "file is not a database" }
            : ok("profile", this.characters.get(p.id)?.size ?? 0, p.id),
        ),
      ],
      folders: [
        { name: "profiles", bytes: 8192 * profiles.length, files: 2 * profiles.length },
        {
          name: "books",
          bytes: [...this.books.values()].reduce((n, b) => n + b.bytes.length, 0),
          files: this.books.size,
        },
        { name: "backups", bytes: 0, files: 0 },
        { name: "trash", bytes: 0, files: 0 },
      ],
      debugLogging: this.debugLogging,
    };
  }
  async setDebugLogging(on: boolean) {
    this.debugLogging = on;
    this.logs.push(`INFO depuração ampliada ${on ? "ligada" : "desligada"}`);
  }
  async logTail(lines: number) {
    return this.logs.slice(-lines);
  }
  async log(level: LogLevel, message: string) {
    this.logs.push(`${level.toUpperCase()} interface: ${message.slice(0, 2000)}`);
  }
  async saveText(_title: string, suggestedName: string, contents: string) {
    const path = await this.dialogs.savePath(suggestedName);
    if (!path) return null;
    this.files.set(path, contents);
    return path;
  }

  /** Quando cada retrato foi importado (o Rust usa a data do arquivo) e os movidos para a lixeira. */
  private portraitTimes = new Map<string, number>();
  readonly trashedPortraits: string[] = [];
  private orphanKeys(): Map<string, string[]> {
    const day = 24 * 60 * 60 * 1000;
    const out = new Map<string, string[]>();
    for (const key of this.portraits.keys()) {
      const [profileId, name] = key.split("/") as [string, string];
      const used = [...(this.characters.get(profileId)?.values() ?? [])].some(
        (c) => (c.state as { portrait?: string | null }).portrait === name,
      );
      if (used || this.now() - (this.portraitTimes.get(key) ?? 0) < day) continue;
      out.set(profileId, [...(out.get(profileId) ?? []), key]);
    }
    return out;
  }
  async orphanPortraits() {
    return [...this.orphanKeys()].map(([profileId, keys]) => ({
      profileId,
      files: keys.length,
      bytes: keys.reduce((n, k) => n + this.portraits.get(k)!.length, 0),
    }));
  }
  async cleanOrphanPortraits() {
    let n = 0;
    for (const keys of this.orphanKeys().values()) {
      for (const k of keys) {
        this.portraits.delete(k);
        this.trashedPortraits.push(k);
        n++;
      }
    }
    return n;
  }

  /** Instaladores "baixados" (caminho → resultado da conferência) e os que foram instalados. */
  readonly installers = new Map<string, Omit<InstallerCheck, "currentVersion">>();
  readonly installed: string[] = [];
  async pickInstaller() {
    return this.dialogs.openFile();
  }
  async checkInstaller(path: string): Promise<InstallerCheck> {
    const c = this.installers.get(path);
    if (!c) throw new StorageError("io", `arquivo não encontrado: ${path}`);
    return { ...c, currentVersion: "0.0.0-dev" };
  }
  async installUpdate(path: string) {
    const c = await this.checkInstaller(path);
    if (c.signature !== "ok" || !["newer", "same"].includes(c.comparison)) {
      throw new StorageError(
        "invalid",
        `instalador não pode ser usado (assinatura ${c.signature}, versão ${c.comparison})`,
      );
    }
    const profiles = [...this.profiles.values()];
    for (const p of profiles) await this.backupNow(p.id);
    this.installed.push(path);
    return profiles.length;
  }

  // ───────── Proteção (M32) ─────────
  private guard(profileId: string) {
    const p = this.profile(profileId);
    const prot = this.protection.get(p.id);
    if (!prot) throw new StorageError("invalid", "entrada inválida: o perfil não é protegido");
    if (prot.waitUntil !== null && prot.waitUntil > this.now()) {
      const s = Math.ceil((prot.waitUntil - this.now()) / 1000);
      throw new StorageError(
        "invalid",
        `entrada inválida: muitas tentativas erradas; tente de novo em ${s} s`,
      );
    }
    return { id: p.id, prot };
  }
  private fail(prot: MemoryProtection, message: string): never {
    prot.failures += 1;
    if (prot.failures >= 5) {
      const secs = Math.min(30 * 2 ** Math.min(prot.failures - 5, 5), 15 * 60);
      prot.waitUntil = this.now() + secs * 1000;
    }
    throw new StorageError("wrong-secret", message);
  }
  private newCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    return [...bytes].map((b, i) => (i > 0 && i % 4 === 0 ? "-" : "") + CROCKFORD[b % 32]).join("");
  }
  async protectionStatus(profileId: string): Promise<ProtectionStatus> {
    const p = this.profile(profileId);
    const prot = this.protection.get(p.id);
    return {
      protected: !!prot,
      kind: prot?.kind ?? null,
      locked: !!prot && !this.unlocked.has(p.id),
      failures: prot?.failures ?? 0,
      waitUntil: prot?.waitUntil && prot.waitUntil > this.now() ? prot.waitUntil : null,
      tiedToWindows: false,
    };
  }
  async enableProtection(profileId: string, kind: SecretKind, secret: string) {
    validateSecret(kind, secret);
    const p = this.open(profileId);
    if (this.protection.has(p.id))
      throw new StorageError("already-exists", "já existe: o perfil já está protegido");
    const code = this.newCode();
    this.protection.set(p.id, { kind, secret, code: normalizeCode(code), failures: 0, waitUntil: null });
    this.unlocked.add(p.id);
    return code;
  }
  async unlockProfile(profileId: string, secret: string) {
    const { id, prot } = this.guard(profileId);
    if (secret !== prot.secret) this.fail(prot, "senha ou PIN incorreto");
    Object.assign(prot, { failures: 0, waitUntil: null });
    this.unlocked.add(id);
    return this.protectionStatus(id);
  }
  async recoverProfile(profileId: string, code: string, kind: SecretKind, newSecret: string) {
    validateSecret(kind, newSecret);
    const { id, prot } = this.guard(profileId);
    if (normalizeCode(code) !== prot.code) this.fail(prot, "código de recuperação incorreto");
    Object.assign(prot, { kind, secret: newSecret, failures: 0, waitUntil: null });
    this.unlocked.add(id);
    return this.protectionStatus(id);
  }
  async lockProfile(profileId: string) {
    this.unlocked.delete(this.profile(profileId).id);
  }
  async changeSecret(profileId: string, current: string, kind: SecretKind, newSecret: string) {
    validateSecret(kind, newSecret);
    const { prot } = this.guard(profileId);
    if (current !== prot.secret) this.fail(prot, "senha ou PIN atual incorreto");
    Object.assign(prot, { kind, secret: newSecret });
  }
  async newRecoveryCode(profileId: string, current: string) {
    const { prot } = this.guard(profileId);
    if (current !== prot.secret) this.fail(prot, "senha ou PIN incorreto");
    const code = this.newCode();
    prot.code = normalizeCode(code);
    return code;
  }
  async disableProtection(profileId: string, current: string) {
    const { id, prot } = this.guard(profileId);
    if (current !== prot.secret) this.fail(prot, "senha ou PIN incorreto");
    this.protection.delete(id);
    this.unlocked.delete(id);
  }

  async getPreference(profileId: string, key: string) {
    const k = this.prefKey(profileId, key);
    return this.prefs.has(k) ? clone(this.prefs.get(k)) : null;
  }
  async setPreference(profileId: string, key: string, value: unknown) {
    this.prefs.set(this.prefKey(profileId, key), clone(value));
  }
}

/** Simulação dos diálogos do sistema (testes e pré-visualização no navegador). */
export interface MemoryDialogs {
  /** Seletor de imagem: devolve um `data:` URL ou `null`. */
  pickImage?: () => Promise<string | null>;
  /** "Salvar como": devolve o caminho escolhido ou `null`. */
  savePath?: (suggested: string) => Promise<string | null>;
  /** "Importar livro": devolve um caminho de `pdfFiles` ou `null`. */
  openPdf?: () => Promise<string | null>;
  /** "Abrir arquivo": devolve um caminho de `files` ou `null`. */
  openFile?: () => Promise<string | null>;
  /** "Escolher pasta": devolve o caminho ou `null`. */
  pickFolder?: () => Promise<string | null>;
}

const DEFAULT_AUTO_BACKUP: AutoBackupSettings = {
  enabled: true,
  intervalHours: 24,
  keep: 10,
  extraDir: null,
  lastRunAt: null,
  lastExtraAt: null,
  lastError: null,
};

interface MemoryBackup {
  profileId: string;
  profileName: string;
  createdAt: number;
  auto: boolean;
  characters: CharacterRecord[];
  events: Array<[string, CharacterEvent[]]>;
  prefs: Array<[string, unknown]>;
  portraits: Array<[string, string]>;
  protection?: MemoryProtection | undefined;
}

interface MemoryProtection {
  kind: SecretKind;
  secret: string;
  code: string;
  failures: number;
  waitUntil: number | null;
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const normalizeCode = (c: string) =>
  c
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
function validateSecret(kind: SecretKind, secret: string) {
  if (kind === "pin" && !/^\d{6,12}$/.test(secret))
    throw new StorageError("invalid", "entrada inválida: o PIN deve ter de 6 a 12 números");
  if (kind === "password" && [...secret].length < 8)
    throw new StorageError("invalid", "entrada inválida: a senha deve ter pelo menos 8 caracteres");
}
