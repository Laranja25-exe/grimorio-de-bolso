use serde::Serialize;

/// Erros da camada de armazenamento. Cada variante tem um código estável que a interface
/// usa para mostrar uma mensagem em pt-BR. Nunca contém dados sensíveis.
#[derive(Debug, thiserror::Error)]
pub enum StorageError {
    #[error("banco de dados: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("arquivo: {0}")]
    Io(#[from] std::io::Error),
    #[error("JSON inválido: {0}")]
    Json(#[from] serde_json::Error),
    #[error("não encontrado: {0}")]
    NotFound(String),
    #[error("já existe: {0}")]
    AlreadyExists(String),
    #[error("conflito de revisão: esperada {expected}, atual {actual}")]
    RevisionConflict { expected: i64, actual: i64 },
    #[error("dados criados por uma versão mais nova do app (versão do banco {found}, suportada até {supported})")]
    NewerSchema { found: i64, supported: i64 },
    #[error("falha na verificação de integridade: {0}")]
    Integrity(String),
    #[error("entrada inválida: {0}")]
    Invalid(String),
    #[error("o perfil está trancado; destranque com a senha ou o PIN")]
    Locked,
    #[error("{0}")]
    WrongSecret(String),
}

impl StorageError {
    pub fn code(&self) -> &'static str {
        match self {
            StorageError::Sqlite(_) => "sqlite",
            StorageError::Io(_) => "io",
            StorageError::Json(_) => "json",
            StorageError::NotFound(_) => "not-found",
            StorageError::AlreadyExists(_) => "already-exists",
            StorageError::RevisionConflict { .. } => "revision-conflict",
            StorageError::NewerSchema { .. } => "newer-schema",
            StorageError::Integrity(_) => "integrity",
            StorageError::Invalid(_) => "invalid",
            StorageError::Locked => "locked",
            StorageError::WrongSecret(_) => "wrong-secret",
        }
    }
}

/// Forma serializada enviada à interface.
#[derive(Debug, Serialize)]
pub struct ErrorPayload {
    pub code: &'static str,
    pub message: String,
}

impl From<StorageError> for ErrorPayload {
    fn from(e: StorageError) -> Self {
        ErrorPayload { code: e.code(), message: e.to_string() }
    }
}

pub type Result<T> = std::result::Result<T, StorageError>;
