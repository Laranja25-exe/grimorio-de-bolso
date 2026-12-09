//! Preferências por perfil (ex.: modo de visualização da biblioteca). Valores JSON livres;
//! chaves restritas para evitar lixo no banco.

use rusqlite::{params, OptionalExtension};

use super::{Result, Storage, StorageError};

fn validate_key(key: &str) -> Result<()> {
    let ok = !key.is_empty() && key.len() <= 64 && key.chars().all(|c| c.is_ascii_lowercase() || c == '-' || c == '.');
    if ok {
        Ok(())
    } else {
        Err(StorageError::Invalid(format!("chave de preferência inválida: {key:?}")))
    }
}

impl Storage {
    pub fn get_preference(&self, profile_id: &str, key: &str) -> Result<Option<serde_json::Value>> {
        validate_key(key)?;
        let conn = self.profile_conn(profile_id)?;
        let raw: Option<String> = conn
            .query_row("SELECT value_json FROM preferences WHERE key = ?1", [key], |r| r.get(0))
            .optional()?;
        Ok(raw.map(|s| serde_json::from_str(&s)).transpose()?)
    }

    pub fn set_preference(&self, profile_id: &str, key: &str, value: &serde_json::Value) -> Result<()> {
        validate_key(key)?;
        let conn = self.profile_conn(profile_id)?;
        conn.execute(
            "INSERT INTO preferences (key, value_json) VALUES (?1, ?2)
             ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json",
            params![key, serde_json::to_string(value)?],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn preferences_roundtrip_per_profile() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let a = s.create_profile("A", None).unwrap().id;
        let b = s.create_profile("B", None).unwrap().id;
        assert_eq!(s.get_preference(&a, "library.view").unwrap(), None);
        s.set_preference(&a, "library.view", &json!("list")).unwrap();
        s.set_preference(&a, "library.view", &json!("grid")).unwrap();
        assert_eq!(s.get_preference(&a, "library.view").unwrap(), Some(json!("grid")));
        assert_eq!(s.get_preference(&b, "library.view").unwrap(), None);
        assert!(matches!(s.set_preference(&a, "DROP TABLE", &json!(1)), Err(StorageError::Invalid(_))));
    }
}
