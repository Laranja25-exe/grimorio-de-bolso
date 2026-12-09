//! Diagnóstico (M30, prompt mestre §26): integridade e versão de cada banco, contagens, tamanhos
//! das pastas, registros (logs) recentes e a versão do app vista na última abertura.
//!
//! Nada aqui altera dados do jogador: só lê, exceto as configurações globais do próprio
//! diagnóstico (modo de depuração e última versão aberta) no `app.db`.

use std::path::{Path, PathBuf};

use rusqlite::{Connection, OptionalExtension};
use serde::Serialize;

use super::{db, Result, Storage, StorageError};

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DbCheck {
    /// "app", "library" ou "profile".
    pub kind: &'static str,
    /// Perfil dono do banco (só para `profile`).
    pub profile_id: Option<String>,
    pub size_bytes: u64,
    pub version: Option<i64>,
    pub supported_version: i64,
    /// "ok" ou a mensagem do SQLite/erro ao abrir.
    pub integrity: String,
    pub foreign_key_problems: i64,
    /// Personagens (perfil), perfis (app) ou livros (biblioteca).
    pub records: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderSize {
    pub name: &'static str,
    pub bytes: u64,
    pub files: u64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Diagnostics {
    pub generated_at: i64,
    pub data_dir: String,
    pub databases: Vec<DbCheck>,
    pub folders: Vec<FolderSize>,
    pub debug_logging: bool,
}

const DEBUG_KEY: &str = "diagnostics.debug";
const VERSION_KEY: &str = "app.last-version";

/// Tamanho do banco somado ao diário WAL (o que ainda não foi gravado no arquivo principal).
fn db_size(path: &Path) -> u64 {
    let wal = PathBuf::from(format!("{}-wal", path.display()));
    [path, wal.as_path()].iter().filter_map(|p| std::fs::metadata(p).ok()).map(|m| m.len()).sum()
}

/// Tamanho e número de arquivos de uma pasta (recursivo). Pasta ausente conta como vazia.
pub fn folder_size(dir: &Path) -> (u64, u64) {
    let Ok(entries) = std::fs::read_dir(dir) else { return (0, 0) };
    let mut total = (0, 0);
    for e in entries.flatten() {
        let Ok(meta) = e.metadata() else { continue };
        if meta.is_dir() {
            let (b, f) = folder_size(&e.path());
            total = (total.0 + b, total.1 + f);
        } else {
            total = (total.0 + meta.len(), total.1 + 1);
        }
    }
    total
}

fn check(conn: &Connection, count_sql: &str) -> (String, i64, Option<i64>, Option<i64>) {
    let integrity = match db::integrity_check(conn) {
        Ok(()) => "ok".to_string(),
        Err(e) => e.to_string(),
    };
    let fk = conn
        .prepare("PRAGMA foreign_key_check")
        .and_then(|mut s| s.query_map([], |_| Ok(())).map(|rows| rows.count() as i64))
        .unwrap_or(-1);
    let version = db::user_version(conn).ok();
    let records = conn.query_row(count_sql, [], |r| r.get(0)).ok();
    (integrity, fk, version, records)
}

fn failed(kind: &'static str, profile_id: Option<String>, path: &Path, supported: i64, e: impl ToString) -> DbCheck {
    DbCheck {
        kind,
        profile_id,
        size_bytes: db_size(path),
        version: None,
        supported_version: supported,
        integrity: e.to_string(),
        foreign_key_problems: 0,
        records: None,
    }
}

fn latest(m: &[db::Migration]) -> i64 {
    m.last().map(|m| m.version).unwrap_or(0)
}

impl Storage {
    /// Configuração global do app (tabela `settings` do `app.db`).
    pub fn global_setting(&self, key: &str) -> Result<Option<serde_json::Value>> {
        let raw: Option<String> = self
            .app_conn()?
            .query_row("SELECT value_json FROM settings WHERE key = ?1", [key], |r| r.get(0))
            .optional()?;
        Ok(raw.map(|s| serde_json::from_str(&s)).transpose()?)
    }

    pub fn set_global_setting(&self, key: &str, value: &serde_json::Value) -> Result<()> {
        self.app_conn()?.execute(
            "INSERT INTO settings (key, value_json) VALUES (?1, ?2)
             ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json",
            rusqlite::params![key, serde_json::to_string(value)?],
        )?;
        Ok(())
    }

    pub fn debug_logging(&self) -> bool {
        matches!(self.global_setting(DEBUG_KEY), Ok(Some(serde_json::Value::Bool(true))))
    }

    pub fn set_debug_logging(&self, on: bool) -> Result<()> {
        self.set_global_setting(DEBUG_KEY, &serde_json::Value::Bool(on))
    }

    /// Registra a versão aberta agora e devolve a anterior, quando mudou (ex.: depois de instalar
    /// uma atualização). Na primeira abertura não há anterior.
    pub fn note_app_version(&self, current: &str) -> Result<Option<String>> {
        let previous = self.global_setting(VERSION_KEY)?.and_then(|v| v.as_str().map(str::to_string));
        if previous.as_deref() != Some(current) {
            self.set_global_setting(VERSION_KEY, &serde_json::Value::String(current.to_string()))?;
        }
        Ok(previous.filter(|p| p != current))
    }

    /// Confere todos os bancos (app, biblioteca e um por perfil, inclusive arquivados) e as pastas.
    pub fn diagnose(&self) -> Result<Diagnostics> {
        let mut databases = Vec::new();

        let app_path = self.root().join("app.db");
        let app_conn = self.app_conn()?;
        let (integrity, fk, version, records) = check(&app_conn, "SELECT count(*) FROM profiles");
        databases.push(DbCheck {
            kind: "app",
            profile_id: None,
            size_bytes: db_size(&app_path),
            version,
            supported_version: latest(db::APP_MIGRATIONS),
            integrity,
            foreign_key_problems: fk,
            records,
        });

        let lib_path = self.root().join("library").join("library.db");
        databases.push(match self.library_conn() {
            Ok(conn) => {
                let (integrity, fk, version, records) = check(&conn, "SELECT count(*) FROM books");
                DbCheck {
                    kind: "library",
                    profile_id: None,
                    size_bytes: db_size(&lib_path),
                    version,
                    supported_version: latest(db::LIBRARY_MIGRATIONS),
                    integrity,
                    foreign_key_problems: fk,
                    records,
                }
            }
            Err(e) => failed("library", None, &lib_path, latest(db::LIBRARY_MIGRATIONS), e),
        });

        for p in self.list_profiles(true)? {
            let path = self.profile_dir(&p.id)?.join("profile.db");
            let supported = latest(db::PROFILE_MIGRATIONS);
            databases.push(match self.profile_conn(&p.id) {
                Ok(conn) => {
                    let (integrity, fk, version, records) = check(&conn, "SELECT count(*) FROM characters");
                    DbCheck {
                        kind: "profile",
                        profile_id: Some(p.id.clone()),
                        size_bytes: db_size(&path),
                        version,
                        supported_version: supported,
                        integrity,
                        foreign_key_problems: fk,
                        records,
                    }
                }
                // Perfil protegido e trancado: sem a chave não dá para conferir por dentro (não é defeito).
                Err(StorageError::Locked) => failed("profile", Some(p.id.clone()), &path, supported, "locked"),
                Err(e) => failed("profile", Some(p.id.clone()), &path, supported, e),
            });
        }

        let folders = [("profiles", "profiles"), ("books", "library/books"), ("backups", "backups"), ("trash", "trash")]
            .into_iter()
            .map(|(name, rel)| {
                let (bytes, files) = folder_size(&self.root().join(rel));
                FolderSize { name, bytes, files }
            })
            .collect();

        Ok(Diagnostics {
            generated_at: super::now_ms(),
            data_dir: self.root().display().to_string(),
            databases,
            folders,
            debug_logging: self.debug_logging(),
        })
    }
}

/// Últimas `max_lines` linhas dos registros, do arquivo mais novo para trás (o app gira os arquivos).
pub fn read_log_tail(dir: &Path, max_lines: usize) -> Vec<String> {
    let mut files: Vec<(std::time::SystemTime, PathBuf)> = std::fs::read_dir(dir)
        .map(|rd| {
            rd.flatten()
                .filter(|e| e.path().extension().is_some_and(|x| x == "log"))
                .filter_map(|e| Some((e.metadata().ok()?.modified().ok()?, e.path())))
                .collect()
        })
        .unwrap_or_default();
    files.sort_by_key(|f| std::cmp::Reverse(f.0));
    let mut out: Vec<String> = Vec::new();
    for (_, path) in files {
        let Ok(bytes) = std::fs::read(&path) else { continue };
        let text = String::from_utf8_lossy(&bytes);
        let lines: Vec<&str> = text.lines().filter(|l| !l.trim().is_empty()).collect();
        let take = (max_lines - out.len()).min(lines.len());
        let mut chunk: Vec<String> = lines[lines.len() - take..].iter().map(|s| s.to_string()).collect();
        chunk.append(&mut out);
        out = chunk;
        if out.len() >= max_lines {
            break;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn diagnose_checks_every_database_and_counts_records() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let a = s.create_profile("A", None).unwrap().id;
        s.create_profile("B", None).unwrap();
        s.set_profile_archived(&a, true).unwrap();
        let d = s.diagnose().unwrap();
        assert_eq!(d.databases.len(), 4, "app, biblioteca e os dois perfis (inclusive arquivado)");
        for db in &d.databases {
            assert_eq!(db.integrity, "ok", "{db:?}");
            assert_eq!(db.foreign_key_problems, 0);
            assert_eq!(db.version, Some(db.supported_version));
            assert!(db.size_bytes > 0);
        }
        assert_eq!(d.databases[0].records, Some(2));
        assert_eq!(d.databases[2].records, Some(0));
        assert!(!d.debug_logging);
    }

    #[test]
    fn broken_profile_database_is_reported_not_fatal() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let id = s.create_profile("A", None).unwrap().id;
        let path = s.profile_dir(&id).unwrap().join("profile.db");
        let _ = std::fs::remove_file(PathBuf::from(format!("{}-wal", path.display())));
        let _ = std::fs::remove_file(PathBuf::from(format!("{}-shm", path.display())));
        std::fs::write(&path, b"isto nao e um banco sqlite, so lixo para o teste de diagnostico").unwrap();
        let d = s.diagnose().unwrap();
        let p = d.databases.iter().find(|x| x.kind == "profile").unwrap();
        assert_ne!(p.integrity, "ok");
        assert_eq!(p.version, None);
    }

    #[test]
    fn debug_setting_and_version_tracking() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        s.set_debug_logging(true).unwrap();
        assert!(s.debug_logging());
        assert_eq!(s.note_app_version("0.4.0").unwrap(), None, "primeira abertura");
        assert_eq!(s.note_app_version("0.4.0").unwrap(), None, "mesma versão");
        assert_eq!(s.note_app_version("0.5.0").unwrap().as_deref(), Some("0.4.0"));
        assert_eq!(s.note_app_version("0.5.0").unwrap(), None);
    }

    #[test]
    fn log_tail_reads_newest_files_last_lines() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join("old.log"), "a1\na2\na3\n").unwrap();
        std::thread::sleep(std::time::Duration::from_millis(20));
        std::fs::write(dir.path().join("new.log"), "b1\nb2\n").unwrap();
        std::fs::write(dir.path().join("x.txt"), "ignorado\n").unwrap();
        assert_eq!(read_log_tail(dir.path(), 3), vec!["a3", "b1", "b2"]);
        assert_eq!(read_log_tail(dir.path(), 10), vec!["a1", "a2", "a3", "b1", "b2"]);
        assert!(read_log_tail(&dir.path().join("nada"), 5).is_empty());
    }
}
