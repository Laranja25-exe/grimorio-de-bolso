//! Camada de armazenamento (arquitetura §5). Independente do Tauri para poder ser testada isoladamente.
//!
//! Layout em disco (raiz = pasta de dados do app):
//! ```text
//! app.db                         perfis e configurações globais
//! backups/                       backups automáticos do app.db
//! profiles/<uuid>/profile.db     personagens e histórico de UM perfil (isolamento físico)
//! profiles/<uuid>/backups/
//! trash/                         perfis excluídos (recuperáveis manualmente)
//! library/library.db             biblioteca de livros em PDF (do computador, fora dos perfis)
//! library/books/<sha256>.pdf     cópias dos PDFs importados (o original nunca é tocado)
//! impressao/                     cópia da ficha em PDF aberta para imprimir
//! ```

pub mod autobackup;
pub mod backup;
pub mod characters;
pub mod db;
pub mod diagnostics;
pub mod error;
pub mod library;
pub mod pdf;
pub mod portraits;
pub mod preferences;
pub mod rolls;
pub mod profiles;
pub mod protection;

use std::path::{Path, PathBuf};

use rusqlite::Connection;

pub use error::{Result, StorageError};

pub fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// UUID v4 em texto. Validado na entrada para nunca virar caminho de arquivo malicioso.
pub fn parse_uuid(id: &str) -> Result<String> {
    uuid::Uuid::parse_str(id)
        .map(|u| u.hyphenated().to_string())
        .map_err(|_| StorageError::Invalid(format!("ID inválido: {id:?}")))
}

#[derive(Debug, Clone)]
pub struct Storage {
    root: PathBuf,
    /// Chaves dos perfis protegidos que estão destrancados (só na memória).
    keys: protection::KeyRing,
}

impl Storage {
    /// Abre a raiz de dados, criando-a e migrando o `app.db` se necessário.
    pub fn open(root: impl Into<PathBuf>) -> Result<(Storage, db::MigrationReport)> {
        let storage = Storage { root: root.into(), keys: protection::KeyRing::default() };
        std::fs::create_dir_all(&storage.root)?;
        let mut conn = db::open(&storage.app_db_path())?;
        let report = db::migrate(&mut conn, db::APP_MIGRATIONS, &storage.root.join("backups"))?;
        Ok((storage, report))
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    fn app_db_path(&self) -> PathBuf {
        self.root.join("app.db")
    }

    pub fn app_conn(&self) -> Result<Connection> {
        db::open(&self.app_db_path())
    }

    pub fn profile_dir(&self, profile_id: &str) -> Result<PathBuf> {
        Ok(self.root.join("profiles").join(parse_uuid(profile_id)?))
    }

    /// Conexão com o banco de um perfil existente, migrado para a versão atual.
    pub fn profile_conn(&self, profile_id: &str) -> Result<Connection> {
        profiles::get(&self.app_conn()?, profile_id)?;
        let dir = self.profile_dir(profile_id)?;
        let key = self.profile_key(profile_id)?; // erro "locked" se protegido e trancado
        let key = key.as_deref();
        let mut conn = db::open_keyed(&dir.join("profile.db"), key)?;
        db::migrate_keyed(&mut conn, db::PROFILE_MIGRATIONS, &dir.join("backups"), key)?;
        Ok(conn)
    }
}
