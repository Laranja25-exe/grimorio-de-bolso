//! Biblioteca de livros em PDF (M25, prompt mestre §17). Uma para o computador, separada dos
//! perfis: `library/library.db` + `library/books/<sha256>.pdf`.
//!
//! O Rust copia o PDF (o original nunca é tocado), calcula o SHA-256 para achar duplicatas e
//! guarda o texto que a interface leu de cada página. Quem lê o PDF é a interface (pdf.js).

use std::io::{Read, Write};
use std::path::{Path, PathBuf};

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::{db, now_ms, parse_uuid, Result, Storage, StorageError};

/// Um livro de RPG em PDF passa fácil de 100 MB; acima disso é quase certo não ser um livro.
const MAX_BOOK: u64 = 600 * 1024 * 1024;
const MAX_PAGES: usize = 5_000;
const MAX_PAGE_TEXT: usize = 200_000;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Book {
    pub id: String,
    pub sha256: String,
    pub title: String,
    pub original_name: String,
    pub origin: String,
    pub edition: Option<String>,
    pub size_bytes: i64,
    pub imported_at: i64,
    pub page_count: Option<i64>,
    pub pages_with_text: Option<i64>,
    pub extracted_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BookPage {
    pub number: i64,
    #[serde(default)]
    pub label: Option<String>,
    pub chapter: Option<String>,
    pub text: String,
    #[serde(default = "extracted")]
    pub status: String,
    /// "text" (do PDF) ou "ocr" (lido de imagem, M28).
    #[serde(default = "from_text")]
    pub source: String,
}
fn extracted() -> String {
    "extracted".into()
}
fn from_text() -> String {
    "text".into()
}

fn row_to_page(r: &rusqlite::Row<'_>) -> rusqlite::Result<BookPage> {
    Ok(BookPage {
        number: r.get(0)?,
        label: r.get(1)?,
        chapter: r.get(2)?,
        text: r.get(3)?,
        status: r.get(4)?,
        source: r.get(5)?,
    })
}

fn row_to_book(r: &rusqlite::Row<'_>) -> rusqlite::Result<Book> {
    Ok(Book {
        id: r.get("id")?,
        sha256: r.get("sha256")?,
        title: r.get("title")?,
        original_name: r.get("original_name")?,
        origin: r.get("origin")?,
        edition: r.get("edition")?,
        size_bytes: r.get("size_bytes")?,
        imported_at: r.get("imported_at")?,
        page_count: r.get("page_count")?,
        pages_with_text: r.get("pages_with_text")?,
        extracted_at: r.get("extracted_at")?,
    })
}

fn get(conn: &Connection, id: &str) -> Result<Book> {
    let id = parse_uuid(id)?;
    conn.query_row("SELECT * FROM books WHERE id = ?1", [&id], row_to_book)
        .optional()?
        .ok_or(StorageError::NotFound(format!("livro {id}")))
}

fn validate_edition(edition: Option<&str>) -> Result<Option<String>> {
    match edition {
        None => Ok(None),
        Some(e @ ("2014" | "2024")) => Ok(Some(e.to_string())),
        Some(other) => Err(StorageError::Invalid(format!("edição desconhecida: {other:?}"))),
    }
}

fn validate_title(title: &str) -> Result<String> {
    let t = title.trim();
    if t.is_empty() || t.chars().count() > 200 {
        return Err(StorageError::Invalid("o título deve ter entre 1 e 200 caracteres".into()));
    }
    Ok(t.to_string())
}

/// Título inicial a partir do nome do arquivo ("LdJ_2024.pdf" → "LdJ 2024").
fn title_from_file(name: &str) -> String {
    let stem = name.strip_suffix(".pdf").or_else(|| name.strip_suffix(".PDF")).unwrap_or(name);
    let t: String = stem.chars().map(|c| if c == '_' || c == '-' { ' ' } else { c }).collect();
    let t = t.split_whitespace().collect::<Vec<_>>().join(" ");
    if t.is_empty() { "Livro sem título".into() } else { t.chars().take(200).collect() }
}

/// Copia para um arquivo temporário calculando o SHA-256 no caminho (sem ler tudo na memória).
fn copy_hashing(src: &Path, tmp: &Path) -> Result<(String, u64)> {
    let mut input = std::fs::File::open(src)?;
    let mut head = [0u8; 5];
    input.read_exact(&mut head).map_err(|_| StorageError::Invalid("o arquivo não é um PDF".into()))?;
    if &head != b"%PDF-" {
        return Err(StorageError::Invalid("o arquivo não é um PDF".into()));
    }
    let mut out = std::fs::File::create(tmp)?;
    let mut hasher = Sha256::new();
    hasher.update(head);
    out.write_all(&head)?;
    let mut total = head.len() as u64;
    let mut buf = vec![0u8; 1 << 20];
    loop {
        let n = input.read(&mut buf)?;
        if n == 0 {
            break;
        }
        total += n as u64;
        if total > MAX_BOOK {
            return Err(StorageError::Invalid("arquivo grande demais (mais de 600 MB)".into()));
        }
        hasher.update(&buf[..n]);
        out.write_all(&buf[..n])?;
    }
    out.sync_all()?;
    Ok((format!("{:x}", hasher.finalize()), total))
}

impl Storage {
    fn library_dir(&self) -> PathBuf {
        self.root().join("library")
    }

    fn book_path(&self, sha256: &str) -> PathBuf {
        self.library_dir().join("books").join(format!("{sha256}.pdf"))
    }

    pub fn library_conn(&self) -> Result<Connection> {
        let dir = self.library_dir();
        let mut conn = db::open(&dir.join("library.db"))?;
        db::migrate(&mut conn, db::LIBRARY_MIGRATIONS, &dir.join("backups"))?;
        Ok(conn)
    }

    pub fn list_books(&self) -> Result<Vec<Book>> {
        let conn = self.library_conn()?;
        let mut stmt = conn.prepare("SELECT * FROM books ORDER BY title COLLATE NOCASE")?;
        let rows = stmt.query_map([], row_to_book)?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Copia o PDF para a biblioteca. O mesmo arquivo (mesmo SHA-256) não entra duas vezes:
    /// o erro `already-exists` traz o título do livro que já está lá.
    pub fn import_book(&self, src: &Path) -> Result<Book> {
        let books = self.library_dir().join("books");
        std::fs::create_dir_all(&books)?;
        let tmp = books.join(format!(".import-{}", uuid::Uuid::new_v4()));
        let copied = copy_hashing(src, &tmp);
        let (sha, size) = match copied {
            Ok(v) => v,
            Err(e) => {
                let _ = std::fs::remove_file(&tmp);
                return Err(e);
            }
        };
        let conn = self.library_conn()?;
        let existing: Option<String> =
            conn.query_row("SELECT title FROM books WHERE sha256 = ?1", [&sha], |r| r.get(0)).optional()?;
        if let Some(title) = existing {
            let _ = std::fs::remove_file(&tmp);
            return Err(StorageError::AlreadyExists(format!("este PDF já está na biblioteca como \"{title}\"")));
        }
        std::fs::rename(&tmp, self.book_path(&sha))?;
        let name = src.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        let id = uuid::Uuid::new_v4().hyphenated().to_string();
        conn.execute(
            "INSERT INTO books (id, sha256, title, original_name, origin, size_bytes, imported_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![id, sha, title_from_file(&name), name, src.to_string_lossy(), size as i64, now_ms()],
        )?;
        get(&conn, &id)
    }

    /// Título, edição (NULL = não confirmada) e origem são do jogador.
    pub fn update_book(&self, id: &str, title: &str, edition: Option<&str>, origin: &str) -> Result<Book> {
        let conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let origin = origin.trim();
        if origin.chars().count() > 500 {
            return Err(StorageError::Invalid("origem longa demais".into()));
        }
        conn.execute(
            "UPDATE books SET title = ?2, edition = ?3, origin = ?4 WHERE id = ?1",
            params![book.id, validate_title(title)?, validate_edition(edition)?, origin],
        )?;
        get(&conn, &book.id)
    }

    /// Remove o livro, o texto lido e a cópia do PDF (o arquivo original não é tocado).
    pub fn remove_book(&self, id: &str) -> Result<()> {
        let conn = self.library_conn()?;
        let book = get(&conn, id)?;
        conn.execute("DELETE FROM books WHERE id = ?1", [&book.id])?;
        let path = self.book_path(&book.sha256);
        if path.exists() {
            std::fs::remove_file(path)?;
        }
        Ok(())
    }

    /// Bytes do PDF copiado, para a interface ler o texto. Confere o hash: se o arquivo da
    /// biblioteca mudou ou corrompeu, avisa em vez de ler outra coisa.
    pub fn book_bytes(&self, id: &str) -> Result<Vec<u8>> {
        let book = get(&self.library_conn()?, id)?;
        let bytes = std::fs::read(self.book_path(&book.sha256))
            .map_err(|_| StorageError::NotFound(format!("arquivo do livro \"{}\"", book.title)))?;
        if format!("{:x}", Sha256::digest(&bytes)) != book.sha256 {
            return Err(StorageError::Integrity(format!(
                "a cópia de \"{}\" na biblioteca foi alterada ou corrompida; importe o PDF de novo",
                book.title
            )));
        }
        Ok(bytes)
    }

    /// Grava o texto lido de todas as páginas (substitui uma leitura anterior, numa transação).
    pub fn save_book_pages(&self, id: &str, page_count: i64, pages: &[BookPage]) -> Result<Book> {
        if pages.len() > MAX_PAGES || page_count < 0 || page_count as usize > MAX_PAGES {
            return Err(StorageError::Invalid("páginas demais".into()));
        }
        let mut conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let tx = conn.transaction()?;
        tx.execute("DELETE FROM pages WHERE book_id = ?1", [&book.id])?;
        let mut with_text = 0i64;
        {
            let mut stmt = tx.prepare(
                "INSERT INTO pages (book_id, number, label, chapter, text, status, source)
                 VALUES (?1, ?2, ?3, ?4, ?5, 'extracted', ?6)",
            )?;
            for p in pages {
                if p.number < 1 || p.number > page_count || p.text.len() > MAX_PAGE_TEXT {
                    return Err(StorageError::Invalid(format!("página {} inválida", p.number)));
                }
                if !p.text.trim().is_empty() {
                    with_text += 1;
                }
                let chapter = p.chapter.as_deref().map(|c| c.chars().take(300).collect::<String>());
                let label = p.label.as_deref().map(|l| l.chars().take(20).collect::<String>());
                let source = if p.source == "ocr" { "ocr" } else { "text" };
                stmt.execute(params![book.id, p.number, label, chapter, p.text, source])?;
            }
        }
        tx.execute(
            "UPDATE books SET page_count = ?2, pages_with_text = ?3, extracted_at = ?4 WHERE id = ?1",
            params![book.id, page_count, with_text, now_ms()],
        )?;
        tx.commit()?;
        get(&conn, &book.id)
    }

    /// Grava o texto lido de imagem de UMA página que estava sem texto (M28). Página por página, para
    /// uma leitura longa não se perder se o app fechar no meio. Não troca páginas que já têm texto
    /// do PDF nem as que o jogador revisou.
    pub fn save_ocr_page(&self, id: &str, number: i64, text: &str) -> Result<Book> {
        if text.len() > MAX_PAGE_TEXT {
            return Err(StorageError::Invalid(format!("página {number} inválida")));
        }
        let mut conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let tx = conn.transaction()?;
        let changed = tx.execute(
            "UPDATE pages SET text = ?3, source = 'ocr', status = 'extracted'
             WHERE book_id = ?1 AND number = ?2 AND status = 'extracted'
               AND (source = 'ocr' OR trim(text) = '')",
            params![book.id, number, text],
        )?;
        if changed == 0 {
            return Err(StorageError::Invalid(format!(
                "a página {number} já tem texto do PDF ou foi revisada; não foi trocada"
            )));
        }
        tx.execute(
            "UPDATE books SET pages_with_text = (SELECT count(*) FROM pages WHERE book_id = ?1 AND trim(text) <> '')
             WHERE id = ?1",
            [&book.id],
        )?;
        tx.commit()?;
        get(&conn, &book.id)
    }

    pub fn book_page(&self, id: &str, number: i64) -> Result<BookPage> {
        let conn = self.library_conn()?;
        let book = get(&conn, id)?;
        conn.query_row(
            "SELECT number, label, chapter, text, status, source FROM pages WHERE book_id = ?1 AND number = ?2",
            params![book.id, number],
            row_to_page,
        )
        .optional()?
        .ok_or(StorageError::NotFound(format!("página {number} de \"{}\"", book.title)))
    }
}

fn validate_content_kind(kind: &str) -> Result<()> {
    if matches!(kind, "spell" | "feat" | "background" | "species" | "subclass" | "options" | "beast") {
        Ok(())
    } else {
        Err(StorageError::Invalid(format!("tipo de conteúdo inválido: {kind}")))
    }
}

/// Item de conteúdo lido do livro, para gravar (M33).
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContentIn {
    pub kind: String,
    pub entity_id: String,
    pub page: i64,
    pub data: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BookContent {
    pub book_id: String,
    pub book_title: String,
    pub kind: String,
    pub entity_id: String,
    pub page: i64,
    pub label: Option<String>,
    pub data: serde_json::Value,
    pub status: String,
}

/// Trecho do livro para gravar (vem da ligação feita pela interface).
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkIn {
    pub kind: String,
    pub key: String,
    pub page: i64,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct LinkSaveReport {
    /** Trechos novos ou trocados (eram "extraído automaticamente"). */
    pub saved: i64,
    /** Trechos revisados ou validados pelo jogador, mantidos como estavam. */
    pub kept: i64,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BookLink {
    pub book_id: String,
    pub book_title: String,
    pub edition: String,
    pub kind: String,
    pub key: String,
    pub page: i64,
    pub label: Option<String>,
    pub text: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub book_id: String,
    pub book_title: String,
    pub edition: Option<String>,
    pub page: i64,
    pub label: Option<String>,
    pub chapter: Option<String>,
    /** Trecho com os termos achados entre `[[` e `]]`. */
    pub snippet: String,
}

fn validate_kind(kind: &str) -> Result<()> {
    match kind {
        "spell" | "feat" | "feature" => Ok(()),
        other => Err(StorageError::Invalid(format!("tipo de trecho desconhecido: {other:?}"))),
    }
}

fn validate_status(status: &str) -> Result<()> {
    match status {
        "extracted" | "reviewed" | "validated" => Ok(()),
        other => Err(StorageError::Invalid(format!("estado desconhecido: {other:?}"))),
    }
}

/// Texto digitado → consulta FTS5 segura: cada palavra entre aspas, a última como prefixo.
pub fn fts_query(input: &str) -> Option<String> {
    let words: Vec<String> = input
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .take(8)
        .map(|w| w.to_string())
        .collect();
    let last = words.len().checked_sub(1)?;
    Some(
        words
            .iter()
            .enumerate()
            .map(|(i, w)| if i == last { format!("\"{w}\"*") } else { format!("\"{w}\"") })
            .collect::<Vec<_>>()
            .join(" "),
    )
}

impl Storage {
    /// Todas as páginas lidas (para a ligação com o conteúdo do app).
    pub fn book_pages(&self, id: &str) -> Result<Vec<BookPage>> {
        let conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let mut stmt = conn.prepare(
            "SELECT number, label, chapter, text, status, source FROM pages WHERE book_id = ?1 ORDER BY number",
        )?;
        let rows = stmt.query_map([&book.id], row_to_page)?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Grava os trechos ligados. Os revisados/validados pelo jogador ficam como estão; os
    /// "extraído automaticamente" que não vieram de novo saem (a nova leitura não os achou).
    pub fn save_book_links(&self, id: &str, links: &[LinkIn]) -> Result<LinkSaveReport> {
        if links.len() > 20_000 {
            return Err(StorageError::Invalid("trechos demais".into()));
        }
        let mut conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let tx = conn.transaction()?;
        tx.execute("DELETE FROM links WHERE book_id = ?1 AND status = 'extracted'", [&book.id])?;
        let mut saved = 0;
        let mut kept = 0;
        {
            let mut stmt = tx.prepare(
                "INSERT INTO links (book_id, kind, entity_key, page, text, status, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, 'extracted', ?6)
                 ON CONFLICT (book_id, kind, entity_key) DO NOTHING",
            )?;
            for l in links {
                validate_kind(&l.kind)?;
                if l.key.is_empty() || l.key.len() > 200 || l.text.len() > 50_000 || l.page < 1 {
                    return Err(StorageError::Invalid(format!("trecho inválido: {}", l.key)));
                }
                if stmt.execute(params![book.id, l.kind, l.key, l.page, l.text, now_ms()])? == 1 {
                    saved += 1;
                } else {
                    kept += 1;
                }
            }
        }
        tx.commit()?;
        Ok(LinkSaveReport { saved, kept })
    }

    /// Grava o conteúdo lido do livro (M33). Como os trechos: o que o jogador revisou ou validou fica.
    pub fn save_book_content(&self, id: &str, items: &[ContentIn]) -> Result<LinkSaveReport> {
        if items.len() > 20_000 {
            return Err(StorageError::Invalid("itens demais".into()));
        }
        let mut conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let tx = conn.transaction()?;
        tx.execute("DELETE FROM content WHERE book_id = ?1 AND status = 'extracted'", [&book.id])?;
        let (mut saved, mut kept) = (0, 0);
        {
            let mut stmt = tx.prepare(
                "INSERT INTO content (book_id, kind, entity_id, page, data_json, status, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, 'extracted', ?6)
                 ON CONFLICT (book_id, kind, entity_id) DO NOTHING",
            )?;
            for c in items {
                validate_content_kind(&c.kind)?;
                let json = serde_json::to_string(&c.data)?;
                if c.entity_id.is_empty() || c.entity_id.len() > 200 || json.len() > 100_000 || c.page < 1 {
                    return Err(StorageError::Invalid(format!("item inválido: {}", c.entity_id)));
                }
                if stmt.execute(params![book.id, c.kind, c.entity_id, c.page, json, now_ms()])? == 1 {
                    saved += 1;
                } else {
                    kept += 1;
                }
            }
        }
        tx.commit()?;
        Ok(LinkSaveReport { saved, kept })
    }

    /// Conteúdo dos livros de uma edição (só livros com a edição confirmada pelo jogador).
    pub fn book_content(&self, edition: &str) -> Result<Vec<BookContent>> {
        let edition = validate_edition(Some(edition))?.unwrap_or_default();
        let conn = self.library_conn()?;
        let mut stmt = conn.prepare(
            "SELECT c.book_id, b.title, c.kind, c.entity_id, c.page, p.label, c.data_json, c.status
             FROM content c
             JOIN books b ON b.id = c.book_id
             LEFT JOIN pages p ON p.book_id = c.book_id AND p.number = c.page
             WHERE b.edition = ?1
             ORDER BY b.imported_at, c.kind, c.entity_id",
        )?;
        let rows = stmt.query_map([edition], |r| {
            let raw: String = r.get(6)?;
            Ok(BookContent {
                book_id: r.get(0)?,
                book_title: r.get(1)?,
                kind: r.get(2)?,
                entity_id: r.get(3)?,
                page: r.get(4)?,
                label: r.get(5)?,
                data: serde_json::from_str(&raw).unwrap_or(serde_json::Value::Null),
                status: r.get(7)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Marca um item do livro como revisado/validado (ou volta a "extraído").
    pub fn set_book_content_status(&self, id: &str, kind: &str, entity_id: &str, status: &str) -> Result<()> {
        validate_content_kind(kind)?;
        if !matches!(status, "extracted" | "reviewed" | "validated") {
            return Err(StorageError::Invalid(format!("situação inválida: {status}")));
        }
        let conn = self.library_conn()?;
        let book = get(&conn, id)?;
        let n = conn.execute(
            "UPDATE content SET status = ?4, updated_at = ?5 WHERE book_id = ?1 AND kind = ?2 AND entity_id = ?3",
            params![book.id, kind, entity_id, status, now_ms()],
        )?;
        if n == 0 {
            return Err(StorageError::NotFound(format!("{kind} {entity_id}")));
        }
        Ok(())
    }

    /// Melhor trecho para uma magia/talento/característica, só de livros com a edição
    /// confirmada igual à do personagem: validado > revisado > extraído; depois o livro mais novo.
    pub fn find_book_link(&self, edition: &str, kind: &str, key: &str) -> Result<Option<BookLink>> {
        validate_kind(kind)?;
        let edition = validate_edition(Some(edition))?.unwrap_or_default();
        let conn = self.library_conn()?;
        Ok(conn
            .query_row(
                "SELECT l.book_id, b.title, b.edition, l.kind, l.entity_key, l.page, p.label, l.text, l.status
                 FROM links l
                 JOIN books b ON b.id = l.book_id
                 LEFT JOIN pages p ON p.book_id = l.book_id AND p.number = l.page
                 WHERE b.edition = ?1 AND l.kind = ?2 AND l.entity_key = ?3
                 ORDER BY CASE l.status WHEN 'validated' THEN 0 WHEN 'reviewed' THEN 1 ELSE 2 END,
                          b.imported_at DESC
                 LIMIT 1",
                params![edition, kind, key],
                |r| {
                    Ok(BookLink {
                        book_id: r.get(0)?,
                        book_title: r.get(1)?,
                        edition: r.get(2)?,
                        kind: r.get(3)?,
                        key: r.get(4)?,
                        page: r.get(5)?,
                        label: r.get(6)?,
                        text: r.get(7)?,
                        status: r.get(8)?,
                    })
                },
            )
            .optional()?)
    }

    /// O jogador corrige o texto (vira "revisado") ou confirma ("validado").
    pub fn update_book_link(&self, book_id: &str, kind: &str, key: &str, text: &str, status: &str) -> Result<()> {
        validate_kind(kind)?;
        validate_status(status)?;
        if text.trim().is_empty() || text.len() > 50_000 {
            return Err(StorageError::Invalid("o texto do trecho não pode ficar vazio".into()));
        }
        let conn = self.library_conn()?;
        let book = get(&conn, book_id)?;
        let n = conn.execute(
            "UPDATE links SET text = ?4, status = ?5, updated_at = ?6
             WHERE book_id = ?1 AND kind = ?2 AND entity_key = ?3",
            params![book.id, kind, key, text, status, now_ms()],
        )?;
        if n == 0 {
            return Err(StorageError::NotFound(format!("trecho {kind} {key}")));
        }
        Ok(())
    }

    /// Busca nos livros lidos (página a página), com o trecho achado.
    pub fn search_books(&self, query: &str, limit: i64) -> Result<Vec<SearchHit>> {
        let Some(q) = fts_query(query) else { return Ok(vec![]) };
        let conn = self.library_conn()?;
        let mut stmt = conn.prepare(
            "SELECT b.id, b.title, b.edition, p.number, p.label, p.chapter,
                    snippet(pages_fts, 0, '[[', ']]', '…', 14)
             FROM pages_fts
             JOIN pages p ON p.rowid = pages_fts.rowid
             JOIN books b ON b.id = p.book_id
             WHERE pages_fts MATCH ?1
             ORDER BY bm25(pages_fts)
             LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![q, limit.clamp(1, 200)], |r| {
            Ok(SearchHit {
                book_id: r.get(0)?,
                book_title: r.get(1)?,
                edition: r.get(2)?,
                page: r.get(3)?,
                label: r.get(4)?,
                chapter: r.get(5)?,
                snippet: r.get(6)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup() -> (tempfile::TempDir, Storage) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("dados")).unwrap();
        (dir, s)
    }

    fn pdf(dir: &Path, name: &str, body: &str) -> PathBuf {
        let p = dir.join(name);
        std::fs::write(&p, format!("%PDF-1.7\n{body}")).unwrap();
        p
    }

    #[test]
    fn importa_copiando_e_recusa_duplicata_e_o_que_nao_e_pdf() {
        let (dir, s) = setup();
        let src = pdf(dir.path(), "LdJ_2024.pdf", "livro");
        let book = s.import_book(&src).unwrap();
        assert_eq!(book.title, "LdJ 2024");
        assert_eq!(book.original_name, "LdJ_2024.pdf");
        assert_eq!(book.edition, None);
        assert!(src.exists(), "o original continua lá");
        assert_eq!(s.book_bytes(&book.id).unwrap(), std::fs::read(&src).unwrap());

        let copy = pdf(dir.path(), "outro-nome.pdf", "livro");
        let err = s.import_book(&copy).unwrap_err();
        assert_eq!(err.code(), "already-exists");
        assert!(err.to_string().contains("LdJ 2024"));

        let txt = dir.path().join("x.pdf");
        std::fs::write(&txt, "não sou pdf").unwrap();
        assert_eq!(s.import_book(&txt).unwrap_err().code(), "invalid");
        assert_eq!(s.list_books().unwrap().len(), 1);
        let leftovers = std::fs::read_dir(s.library_dir().join("books")).unwrap().count();
        assert_eq!(leftovers, 1, "nenhum arquivo temporário sobra");
    }

    #[test]
    fn edicao_e_titulo_do_jogador() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        let b = s.update_book(&book.id, "  Livro do Jogador  ", Some("2024"), "Comprado na loja").unwrap();
        assert_eq!((b.title.as_str(), b.edition.as_deref()), ("Livro do Jogador", Some("2024")));
        assert!(s.update_book(&book.id, "x", Some("2025"), "").is_err());
        assert!(s.update_book(&book.id, " ", None, "").is_err());
    }

    #[test]
    fn paginas_lidas_substituem_a_leitura_anterior() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        let page = |n: i64, t: &str| page(n, None, t);
        s.save_book_pages(&book.id, 3, &[page(1, "um"), page(2, ""), page(3, "três")]).unwrap();
        let b = s.save_book_pages(&book.id, 2, &[page(1, "um de novo"), page(2, "dois")]).unwrap();
        assert_eq!((b.page_count, b.pages_with_text), (Some(2), Some(2)));
        assert_eq!(s.book_page(&book.id, 1).unwrap().text, "um de novo");
        assert_eq!(s.book_page(&book.id, 1).unwrap().status, "extracted");
        assert_eq!(s.book_page(&book.id, 3).unwrap_err().code(), "not-found");
        assert!(s.save_book_pages(&book.id, 2, &[page(5, "x")]).is_err());
    }

    #[test]
    fn remover_apaga_a_copia_e_o_texto() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        s.remove_book(&book.id).unwrap();
        assert!(s.list_books().unwrap().is_empty());
        assert!(!s.book_path(&book.sha256).exists());
        assert!(dir.path().join("a.pdf").exists());
    }

    #[test]
    fn copia_alterada_e_detectada() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        std::fs::write(s.book_path(&book.sha256), "%PDF-1.7\nmexido").unwrap();
        assert_eq!(s.book_bytes(&book.id).unwrap_err().code(), "integrity");
    }

    fn page(n: i64, label: Option<&str>, t: &str) -> BookPage {
        BookPage {
            number: n,
            label: label.map(Into::into),
            chapter: Some("Cap. 7".into()),
            text: t.into(),
            status: extracted(),
            source: from_text(),
        }
    }

    #[test]
    fn conteudo_do_livro_so_na_edicao_confirmada_e_revisado_fica() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        s.save_book_pages(&book.id, 3, &[page(1, Some("10"), "x"), page(2, None, "y")]).unwrap();
        let item = |id: &str, lv: i64| ContentIn {
            kind: "spell".into(),
            entity_id: id.into(),
            page: 1,
            data: serde_json::json!({ "id": id, "level": lv }),
        };
        assert_eq!(
            s.save_book_content(&book.id, &[item("livro-a", 1), item("livro-b", 2)]).unwrap(),
            LinkSaveReport { saved: 2, kept: 0 }
        );
        assert!(s.book_content("2024").unwrap().is_empty(), "sem edição confirmada, nada aparece");
        s.update_book(&book.id, "LdJ", Some("2024"), "").unwrap();
        let got = s.book_content("2024").unwrap();
        assert_eq!(got.len(), 2);
        assert_eq!((got[0].label.as_deref(), got[0].data["level"].as_i64()), (Some("10"), Some(1)));
        assert!(s.book_content("2014").unwrap().is_empty());

        s.set_book_content_status(&book.id, "spell", "livro-a", "reviewed").unwrap();
        // Nova leitura: o revisado fica como estava; o resto é trocado.
        let report = s.save_book_content(&book.id, &[item("livro-a", 9), item("livro-c", 3)]).unwrap();
        assert_eq!(report, LinkSaveReport { saved: 1, kept: 1 });
        let got = s.book_content("2024").unwrap();
        let ids: Vec<_> = got.iter().map(|c| (c.entity_id.as_str(), c.status.as_str(), c.data["level"].as_i64())).collect();
        assert_eq!(ids, vec![("livro-a", "reviewed", Some(1)), ("livro-c", "extracted", Some(3))]);
        assert_eq!(s.set_book_content_status(&book.id, "spell", "x", "reviewed").unwrap_err().code(), "not-found");
        assert_eq!(s.save_book_content(&book.id, &[ContentIn { kind: "x".into(), ..item("a", 1) }]).unwrap_err().code(), "invalid");
        // Remover o livro leva o conteúdo junto.
        s.remove_book(&book.id).unwrap();
        assert!(s.book_content("2024").unwrap().is_empty());
    }

    #[test]
    fn pagina_lida_de_imagem_so_preenche_pagina_sem_texto() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        s.save_book_pages(&book.id, 2, &[page(1, None, "texto do PDF"), page(2, None, "  ")]).unwrap();
        assert_eq!(s.list_books().unwrap()[0].pages_with_text, Some(1));
        let b = s.save_ocr_page(&book.id, 2, "Bola de Fogo 8d6").unwrap();
        assert_eq!(b.pages_with_text, Some(2));
        let p2 = s.book_page(&book.id, 2).unwrap();
        assert_eq!((p2.text.as_str(), p2.source.as_str(), p2.status.as_str()), ("Bola de Fogo 8d6", "ocr", "extracted"));
        assert_eq!(s.search_books("fogo", 5).unwrap()[0].page, 2, "a busca acha o texto lido de imagem");
        // Ler de novo a mesma página troca o texto lido de imagem…
        s.save_ocr_page(&book.id, 2, "Bola de Fogo 8d6 (de novo)").unwrap();
        // …mas nunca o texto que já estava no PDF.
        assert_eq!(s.save_ocr_page(&book.id, 1, "x").unwrap_err().code(), "invalid");
        assert_eq!(s.book_page(&book.id, 1).unwrap().source, "text");
    }

    #[test]
    fn busca_sem_acento_com_prefixo_e_numero_impresso() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        s.save_book_pages(&book.id, 2, &[page(1, Some("247"), "Bola de Fogo\nUma explosão de chamas."), page(2, None, "Mísseis Mágicos")]).unwrap();
        let hits = s.search_books("explosao", 10).unwrap();
        assert_eq!(hits.len(), 1);
        assert_eq!((hits[0].page, hits[0].label.as_deref()), (1, Some("247")));
        assert!(hits[0].snippet.contains("[[explosão]]"), "{}", hits[0].snippet);
        assert_eq!(s.search_books("missei", 10).unwrap()[0].page, 2);
        assert!(s.search_books("\" OR (", 10).unwrap().is_empty());
        assert!(s.search_books("   ", 10).unwrap().is_empty());
        // nova leitura troca o índice da busca
        s.save_book_pages(&book.id, 1, &[page(1, None, "outra coisa")]).unwrap();
        assert!(s.search_books("explosao", 10).unwrap().is_empty());
    }

    #[test]
    fn trechos_revisados_nao_sao_sobrescritos_e_so_valem_na_edicao_do_livro() {
        let (dir, s) = setup();
        let book = s.import_book(&pdf(dir.path(), "a.pdf", "a")).unwrap();
        s.save_book_pages(&book.id, 3, &[page(1, Some("10"), "x")]).unwrap();
        let l = |k: &str, t: &str| LinkIn { kind: "spell".into(), key: k.into(), page: 1, text: t.into() };
        assert_eq!(s.save_book_links(&book.id, &[l("fireball", "v1"), l("light", "luz")]).unwrap(), LinkSaveReport { saved: 2, kept: 0 });
        // sem edição confirmada, o trecho não aparece na ficha
        assert_eq!(s.find_book_link("2024", "spell", "fireball").unwrap(), None);
        s.update_book(&book.id, "LdJ", Some("2024"), "").unwrap();
        let found = s.find_book_link("2024", "spell", "fireball").unwrap().unwrap();
        assert_eq!((found.text.as_str(), found.status.as_str(), found.label.as_deref()), ("v1", "extracted", Some("10")));
        assert_eq!(s.find_book_link("2014", "spell", "fireball").unwrap(), None);

        s.update_book_link(&book.id, "spell", "fireball", "v1 corrigido", "reviewed").unwrap();
        let r = s.save_book_links(&book.id, &[l("fireball", "v2"), l("shield", "escudo")]).unwrap();
        assert_eq!(r, LinkSaveReport { saved: 1, kept: 1 });
        assert_eq!(s.find_book_link("2024", "spell", "fireball").unwrap().unwrap().text, "v1 corrigido");
        assert_eq!(s.find_book_link("2024", "spell", "light").unwrap(), None, "extraído que sumiu sai");
        assert!(s.update_book_link(&book.id, "spell", "fireball", " ", "validated").is_err());
        assert!(s.update_book_link(&book.id, "spell", "fireball", "x", "ok").is_err());
    }

    #[test]
    fn migracao_v1_para_v2_preserva_as_paginas() {
        let dir = tempfile::tempdir().unwrap();
        let lib = dir.path().join("library");
        std::fs::create_dir_all(&lib).unwrap();
        let mut conn = db::open(&lib.join("library.db")).unwrap();
        db::migrate(&mut conn, &db::LIBRARY_MIGRATIONS[..1], &lib.join("backups")).unwrap();
        conn.execute_batch(
            "INSERT INTO books (id, sha256, title, original_name, origin, size_bytes, imported_at)
             VALUES ('00000000-0000-4000-8000-000000000001', 'abc', 'LdJ', 'a.pdf', 'a.pdf', 1, 1);
             INSERT INTO pages (book_id, number, text) VALUES ('00000000-0000-4000-8000-000000000001', 1, 'Bola de Fogo');",
        )
        .unwrap();
        db::migrate(&mut conn, db::LIBRARY_MIGRATIONS, &lib.join("backups")).unwrap();
        let n: i64 = conn.query_row("SELECT count(*) FROM pages_fts WHERE pages_fts MATCH 'fogo'", [], |r| r.get(0)).unwrap();
        assert_eq!(n, 1);
    }
}
