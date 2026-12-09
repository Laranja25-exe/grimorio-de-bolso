//! Abertura de bancos SQLite com as garantias de integridade do projeto (arquitetura §5.3)
//! e executor de migrações versionadas com backup automático.

use std::path::{Path, PathBuf};

use rusqlite::{backup::Backup, Connection, OpenFlags};

use super::error::{Result, StorageError};
use super::now_ms;

/// Uma migração: versão alvo + SQL. As migrações são embutidas no binário.
pub struct Migration {
    pub version: i64,
    pub sql: &'static str,
}

pub const APP_MIGRATIONS: &[Migration] = &[
    Migration { version: 1, sql: include_str!("../../migrations/app/0001_init.sql") },
    Migration { version: 2, sql: include_str!("../../migrations/app/0002_auto_backup.sql") },
];

pub const LIBRARY_MIGRATIONS: &[Migration] = &[
    Migration { version: 1, sql: include_str!("../../migrations/library/0001_init.sql") },
    Migration { version: 2, sql: include_str!("../../migrations/library/0002_search_links.sql") },
    Migration { version: 3, sql: include_str!("../../migrations/library/0003_ocr.sql") },
    Migration { version: 4, sql: include_str!("../../migrations/library/0004_book_content.sql") },
    Migration { version: 5, sql: include_str!("../../migrations/library/0005_option_lists.sql") },
    Migration { version: 6, sql: include_str!("../../migrations/library/0006_beasts.sql") },
];

pub const PROFILE_MIGRATIONS: &[Migration] = &[
    Migration {
        version: 1,
        sql: include_str!("../../migrations/profile/0001_init.sql"),
    },
    Migration {
        version: 2,
        sql: include_str!("../../migrations/profile/0002_rolls.sql"),
    },
];

/// Chave de 256 bits de um perfil protegido (M32). Nunca aparece em registros nem mensagens.
pub type DbKey = [u8; 32];

/// `PRAGMA key` do SQLCipher com a chave crua (sem derivação: ela já é aleatória). Tem de ser o
/// primeiro comando na conexão.
pub fn apply_key(conn: &Connection, key: &DbKey) -> Result<()> {
    let hex: String = key.iter().map(|b| format!("{b:02x}")).collect();
    let mut sql = format!("PRAGMA key = \"x'{hex}'\";");
    let r = conn.execute_batch(&sql);
    zeroize::Zeroize::zeroize(&mut sql);
    r?;
    Ok(())
}

/// Abre (ou cria) um banco com WAL, chaves estrangeiras e espera em caso de bloqueio.
pub fn open(path: &Path) -> Result<Connection> {
    open_keyed(path, None)
}

/// Como `open`; com `key`, o arquivo é criptografado pelo SQLCipher (AES-256).
pub fn open_keyed(path: &Path, key: Option<&DbKey>) -> Result<Connection> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let conn = Connection::open_with_flags(
        path,
        OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_CREATE | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )?;
    if let Some(k) = key {
        apply_key(&conn, k)?;
    }
    conn.busy_timeout(std::time::Duration::from_secs(5))?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "foreign_keys", true)?;
    conn.pragma_update(None, "synchronous", "NORMAL")?;
    Ok(conn)
}

pub fn user_version(conn: &Connection) -> Result<i64> {
    Ok(conn.pragma_query_value(None, "user_version", |r| r.get(0))?)
}

/// `PRAGMA integrity_check` — retorna erro se o banco estiver corrompido.
pub fn integrity_check(conn: &Connection) -> Result<()> {
    let result: String = conn.pragma_query_value(None, "integrity_check", |r| r.get(0))?;
    if result == "ok" {
        Ok(())
    } else {
        Err(StorageError::Integrity(result))
    }
}

/// Cópia consistente do banco (API de backup do SQLite) seguida de verificação de integridade da cópia.
pub fn backup_to(conn: &Connection, dest: &Path) -> Result<()> {
    backup_to_keyed(conn, dest, None)
}

/// Como `backup_to`; banco criptografado copia para um destino com a mesma chave.
pub fn backup_to_keyed(conn: &Connection, dest: &Path, key: Option<&DbKey>) -> Result<()> {
    if let Some(dir) = dest.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let mut target = Connection::open(dest)?;
    if let Some(k) = key {
        apply_key(&target, k)?;
    }
    {
        let backup = Backup::new(conn, &mut target)?;
        backup.run_to_completion(256, std::time::Duration::from_millis(0), None)?;
    }
    integrity_check(&target)?;
    Ok(())
}

/// Copia um banco trocando a criptografia (`sqlcipher_export`): de `from` (None = sem chave) para
/// `to` (None = sem chave). O destino não pode existir. Confere a integridade da cópia.
pub fn rekey_copy(src: &Path, from: Option<&DbKey>, dest: &Path, to: Option<&DbKey>) -> Result<()> {
    if dest.exists() {
        return Err(StorageError::AlreadyExists(dest.display().to_string()));
    }
    let conn = Connection::open(src)?;
    if let Some(k) = from {
        apply_key(&conn, k)?;
    }
    let version = user_version(&conn)?;
    let hex = |k: &DbKey| k.iter().map(|b| format!("{b:02x}")).collect::<String>();
    let mut attach = format!(
        "ATTACH DATABASE ?1 AS dest KEY \"{}\";",
        to.map(|k| format!("x'{}'", hex(k))).unwrap_or_default()
    );
    let r = (|| -> Result<()> {
        conn.execute(&attach, [dest.to_string_lossy()])?;
        conn.query_row("SELECT sqlcipher_export('dest')", [], |_| Ok(()))?;
        conn.execute_batch(&format!("PRAGMA dest.user_version = {version}; DETACH DATABASE dest;"))?;
        Ok(())
    })();
    zeroize::Zeroize::zeroize(&mut attach);
    r?;
    let check = Connection::open(dest)?;
    if let Some(k) = to {
        apply_key(&check, k)?;
    }
    integrity_check(&check)?;
    if user_version(&check)? != version {
        return Err(StorageError::Integrity("a cópia criptografada perdeu a versão do banco".into()));
    }
    Ok(())
}

/// Resultado de `migrate`, para registro e diagnóstico.
#[derive(Debug, PartialEq, Eq)]
pub struct MigrationReport {
    pub from: i64,
    pub to: i64,
    /// Backup feito antes de migrar (somente quando o banco já tinha dados).
    pub backup: Option<PathBuf>,
}

/// Aplica as migrações pendentes.
///
/// Garantias (prompt mestre §19 e §32, regra 10 — nunca apagar dados em atualizações):
/// 1. Recusa abrir bancos criados por uma versão mais nova do app.
/// 2. Verifica a integridade antes de migrar.
/// 3. Faz backup verificado em `backup_dir` antes de migrar um banco existente.
/// 4. Aplica cada migração dentro de uma transação: se falhar, o banco volta ao estado anterior.
pub fn migrate(conn: &mut Connection, migrations: &[Migration], backup_dir: &Path) -> Result<MigrationReport> {
    migrate_keyed(conn, migrations, backup_dir, None)
}

/// Como `migrate`, para banco criptografado (o backup pré-migração sai com a mesma chave).
pub fn migrate_keyed(
    conn: &mut Connection,
    migrations: &[Migration],
    backup_dir: &Path,
    key: Option<&DbKey>,
) -> Result<MigrationReport> {
    let latest = migrations.last().map(|m| m.version).unwrap_or(0);
    let current = user_version(conn)?;

    if current > latest {
        return Err(StorageError::NewerSchema { found: current, supported: latest });
    }
    if current == latest {
        return Ok(MigrationReport { from: current, to: current, backup: None });
    }

    let mut backup = None;
    if current > 0 {
        integrity_check(conn)?;
        let path = backup_dir.join(format!("pre-migration-v{current}-to-v{latest}-{}.db", now_ms()));
        backup_to_keyed(conn, &path, key)?;
        backup = Some(path);
    }

    for m in migrations.iter().filter(|m| m.version > current) {
        let tx = conn.transaction()?;
        tx.execute_batch(m.sql)?;
        tx.pragma_update(None, "user_version", m.version)?;
        tx.commit()?;
    }

    Ok(MigrationReport { from: current, to: latest, backup })
}

#[cfg(test)]
mod tests {
    use super::*;

    const V1: Migration = Migration { version: 1, sql: "CREATE TABLE t (x INTEGER NOT NULL) STRICT;" };
    const V2: Migration = Migration { version: 2, sql: "ALTER TABLE t ADD COLUMN y TEXT;" };
    const V2_BROKEN: Migration = Migration {
        version: 2,
        sql: "ALTER TABLE t ADD COLUMN y TEXT; THIS IS NOT SQL;",
    };

    #[test]
    fn new_database_is_migrated_without_backup() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("a.db")).unwrap();
        let report = migrate(&mut conn, &[V1], &dir.path().join("backups")).unwrap();
        assert_eq!(report, MigrationReport { from: 0, to: 1, backup: None });
        assert_eq!(user_version(&conn).unwrap(), 1);
    }

    #[test]
    fn existing_database_gets_verified_backup_with_data_before_migrating() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("a.db")).unwrap();
        migrate(&mut conn, &[V1], &dir.path().join("backups")).unwrap();
        conn.execute("INSERT INTO t (x) VALUES (42)", []).unwrap();

        let report = migrate(&mut conn, &[V1, V2], &dir.path().join("backups")).unwrap();
        assert_eq!((report.from, report.to), (1, 2));
        let backup_path = report.backup.expect("deveria haver backup");
        let backup = Connection::open(&backup_path).unwrap();
        let x: i64 = backup.query_row("SELECT x FROM t", [], |r| r.get(0)).unwrap();
        assert_eq!(x, 42);
        assert_eq!(user_version(&backup).unwrap(), 1);
    }

    #[test]
    fn failed_migration_rolls_back_and_keeps_data() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("a.db")).unwrap();
        migrate(&mut conn, &[V1], &dir.path().join("backups")).unwrap();
        conn.execute("INSERT INTO t (x) VALUES (7)", []).unwrap();

        assert!(migrate(&mut conn, &[V1, V2_BROKEN], &dir.path().join("backups")).is_err());
        assert_eq!(user_version(&conn).unwrap(), 1, "versão não pode avançar");
        let x: i64 = conn.query_row("SELECT x FROM t", [], |r| r.get(0)).unwrap();
        assert_eq!(x, 7, "dados preservados");
        let cols: i64 = conn
            .query_row("SELECT count(*) FROM pragma_table_info('t') WHERE name = 'y'", [], |r| r.get(0))
            .unwrap();
        assert_eq!(cols, 0, "alteração parcial desfeita");
    }

    #[test]
    fn refuses_database_from_newer_app_version() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("a.db")).unwrap();
        migrate(&mut conn, &[V1, V2], &dir.path().join("backups")).unwrap();
        let err = migrate(&mut conn, &[V1], &dir.path().join("backups")).unwrap_err();
        assert!(matches!(err, StorageError::NewerSchema { found: 2, supported: 1 }));
    }

    #[test]
    fn profile_v1_with_a_character_upgrades_to_v2_keeping_data_and_making_a_backup() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("profile.db");
        let mut conn = open(&path).unwrap();
        migrate(&mut conn, &PROFILE_MIGRATIONS[..1], dir.path()).unwrap();
        conn.execute(
            "INSERT INTO characters (id, name, edition, summary_json, state_json, schema_version, revision, created_at, updated_at)
             VALUES ('a', 'AURA', '2014', '{}', '{\"name\":\"AURA\"}', 1, 3, 1, 1)",
            [],
        )
        .unwrap();
        let report = migrate(&mut conn, PROFILE_MIGRATIONS, dir.path()).unwrap();
        assert_eq!((report.from, report.to), (1, 2));
        let backup = report.backup.expect("backup antes de migrar");
        let old = Connection::open(&backup).unwrap();
        let name: String = old.query_row("SELECT name FROM characters", [], |r| r.get(0)).unwrap();
        assert_eq!(name, "AURA", "o backup tem os dados de antes");
        let kept: (String, i64) = conn
            .query_row("SELECT name, revision FROM characters", [], |r| Ok((r.get(0)?, r.get(1)?)))
            .unwrap();
        assert_eq!(kept, ("AURA".to_string(), 3));
        let rolls: i64 = conn.query_row("SELECT count(*) FROM rolls", [], |r| r.get(0)).unwrap();
        assert_eq!(rolls, 0);
    }

    #[test]
    fn library_v5_content_upgrades_to_v6_keeping_rows_and_accepting_beasts() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("library.db")).unwrap();
        migrate(&mut conn, &LIBRARY_MIGRATIONS[..5], dir.path()).unwrap();
        conn.execute_batch(
            "INSERT INTO books (id, sha256, title, original_name, origin, edition, size_bytes, imported_at)
               VALUES ('b', 'h', 'MM', 'm.pdf', '', '2014', 1, 1);
             INSERT INTO content (book_id, kind, entity_id, page, data_json, status, updated_at)
               VALUES ('b', 'options', 'lista', 3, '{}', 'reviewed', 7);",
        )
        .unwrap();
        assert!(conn
            .execute("INSERT INTO content VALUES ('b', 'beast', 'livro-x', 1, '{}', 'extracted', 1)", [])
            .is_err());
        let report = migrate(&mut conn, LIBRARY_MIGRATIONS, dir.path()).unwrap();
        assert_eq!((report.from, report.to), (5, 6));
        let kept: (String, String) =
            conn.query_row("SELECT entity_id, status FROM content", [], |r| Ok((r.get(0)?, r.get(1)?))).unwrap();
        assert_eq!(kept, ("lista".to_string(), "reviewed".to_string()));
        conn.execute("INSERT INTO content VALUES ('b', 'beast', 'livro-x', 1, '{}', 'extracted', 1)", []).unwrap();
    }

    #[test]
    fn library_v4_content_upgrades_to_v5_keeping_rows_and_accepting_option_lists() {
        let dir = tempfile::tempdir().unwrap();
        let mut conn = open(&dir.path().join("library.db")).unwrap();
        migrate(&mut conn, &LIBRARY_MIGRATIONS[..4], dir.path()).unwrap();
        conn.execute_batch(
            "INSERT INTO books (id, sha256, title, original_name, origin, edition, size_bytes, imported_at)
               VALUES ('b', 'h', 'LdJ', 'l.pdf', '', '2024', 1, 1);
             INSERT INTO content (book_id, kind, entity_id, page, data_json, status, updated_at)
               VALUES ('b', 'spell', 'livro-x', 3, '{}', 'reviewed', 7);",
        )
        .unwrap();
        assert!(conn
            .execute("INSERT INTO content VALUES ('b', 'options', 'y', 1, '{}', 'extracted', 1)", [])
            .is_err());
        let report = migrate(&mut conn, &LIBRARY_MIGRATIONS[..5], dir.path()).unwrap();
        assert_eq!((report.from, report.to), (4, 5));
        let kept: (String, i64, String) = conn
            .query_row("SELECT entity_id, page, status FROM content", [], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
            .unwrap();
        assert_eq!(kept, ("livro-x".to_string(), 3, "reviewed".to_string()));
        conn.execute("INSERT INTO content VALUES ('b', 'options', 'y', 1, '{}', 'extracted', 1)", []).unwrap();
        // Apagar o livro ainda apaga o conteúdo dele.
        conn.execute("DELETE FROM books", []).unwrap();
        let left: i64 = conn.query_row("SELECT count(*) FROM content", [], |r| r.get(0)).unwrap();
        assert_eq!(left, 0);
    }

    #[test]
    fn real_migrations_apply_cleanly() {
        let dir = tempfile::tempdir().unwrap();
        for (name, migrations) in [("app", APP_MIGRATIONS), ("profile", PROFILE_MIGRATIONS), ("library", LIBRARY_MIGRATIONS)] {
            let mut conn = open(&dir.path().join(format!("{name}.db"))).unwrap();
            migrate(&mut conn, migrations, &dir.path().join("b")).unwrap();
            integrity_check(&conn).unwrap();
            assert_eq!(user_version(&conn).unwrap(), migrations.last().unwrap().version);
            let fk: i64 = conn.pragma_query_value(None, "foreign_keys", |r| r.get(0)).unwrap();
            assert_eq!(fk, 1);
        }
    }
}
