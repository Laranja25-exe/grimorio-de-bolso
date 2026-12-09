use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;

use super::{now_ms, parse_uuid, Result, Storage, StorageError};

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub avatar: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    pub archived_at: Option<i64>,
}

fn validate_name(name: &str) -> Result<String> {
    let trimmed = name.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 80 {
        return Err(StorageError::Invalid("o nome do perfil deve ter entre 1 e 80 caracteres".into()));
    }
    Ok(trimmed.to_string())
}

fn row_to_profile(r: &rusqlite::Row<'_>) -> rusqlite::Result<Profile> {
    Ok(Profile {
        id: r.get("id")?,
        name: r.get("name")?,
        avatar: r.get("avatar")?,
        created_at: r.get("created_at")?,
        updated_at: r.get("updated_at")?,
        archived_at: r.get("archived_at")?,
    })
}

pub fn get(conn: &Connection, id: &str) -> Result<Profile> {
    let id = parse_uuid(id)?;
    conn.query_row("SELECT * FROM profiles WHERE id = ?1", [&id], row_to_profile)
        .optional()?
        .ok_or(StorageError::NotFound(format!("perfil {id}")))
}

pub fn list(conn: &Connection, include_archived: bool) -> Result<Vec<Profile>> {
    let sql = if include_archived {
        "SELECT * FROM profiles ORDER BY name COLLATE NOCASE"
    } else {
        "SELECT * FROM profiles WHERE archived_at IS NULL ORDER BY name COLLATE NOCASE"
    };
    let mut stmt = conn.prepare(sql)?;
    let rows = stmt.query_map([], row_to_profile)?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

impl Storage {
    /// Cria o perfil e já inicializa (e migra) o banco próprio dele.
    pub fn create_profile(&self, name: &str, avatar: Option<&str>) -> Result<Profile> {
        let name = validate_name(name)?;
        let id = uuid::Uuid::new_v4().hyphenated().to_string();
        let now = now_ms();
        let conn = self.app_conn()?;
        conn.execute(
            "INSERT INTO profiles (id, name, avatar, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?4)",
            params![id, name, avatar, now],
        )?;
        if let Err(e) = self.profile_conn(&id) {
            // Não deixa um perfil "fantasma" sem banco.
            conn.execute("DELETE FROM profiles WHERE id = ?1", [&id])?;
            return Err(e);
        }
        get(&conn, &id)
    }

    pub fn list_profiles(&self, include_archived: bool) -> Result<Vec<Profile>> {
        list(&self.app_conn()?, include_archived)
    }

    pub fn update_profile(&self, id: &str, name: &str, avatar: Option<&str>) -> Result<Profile> {
        let conn = self.app_conn()?;
        let id = get(&conn, id)?.id;
        let name = validate_name(name)?;
        conn.execute(
            "UPDATE profiles SET name = ?2, avatar = ?3, updated_at = ?4 WHERE id = ?1",
            params![id, name, avatar, now_ms()],
        )?;
        get(&conn, &id)
    }

    pub fn set_profile_archived(&self, id: &str, archived: bool) -> Result<Profile> {
        let conn = self.app_conn()?;
        let id = get(&conn, id)?.id;
        let now = now_ms();
        conn.execute(
            "UPDATE profiles SET archived_at = ?2, updated_at = ?3 WHERE id = ?1",
            params![id, if archived { Some(now) } else { None }, now],
        )?;
        get(&conn, &id)
    }

    /// Exclusão definitiva: só para perfis já arquivados. A pasta do perfil é MOVIDA para `trash/`
    /// (nunca apagada aqui), para permitir recuperação manual em caso de engano.
    pub fn delete_profile(&self, id: &str) -> Result<std::path::PathBuf> {
        let conn = self.app_conn()?;
        let profile = get(&conn, id)?;
        if profile.archived_at.is_none() {
            return Err(StorageError::Invalid("arquive o perfil antes de excluí-lo".into()));
        }
        let dir = self.profile_dir(&profile.id)?;
        let trash = self.root().join("trash").join(format!("{}-{}", profile.id, now_ms()));
        if dir.exists() {
            std::fs::create_dir_all(trash.parent().expect("trash tem pai"))?;
            std::fs::rename(&dir, &trash)?;
        }
        conn.execute("DELETE FROM profiles WHERE id = ?1", [&profile.id])?;
        Ok(trash)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn storage() -> (tempfile::TempDir, Storage) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        (dir, s)
    }

    #[test]
    fn create_list_update_profiles() {
        let (_d, s) = storage();
        let a = s.create_profile("  Rafa  ", None).unwrap();
        s.create_profile("Ana", Some("avatar.png")).unwrap();
        assert_eq!(a.name, "Rafa");
        let names: Vec<_> = s.list_profiles(false).unwrap().into_iter().map(|p| p.name).collect();
        assert_eq!(names, ["Ana", "Rafa"]);
        let renamed = s.update_profile(&a.id, "Rafael", None).unwrap();
        assert_eq!(renamed.name, "Rafael");
        assert!(s.profile_dir(&a.id).unwrap().join("profile.db").exists());
    }

    #[test]
    fn rejects_invalid_names_and_ids() {
        let (_d, s) = storage();
        assert!(matches!(s.create_profile("   ", None), Err(StorageError::Invalid(_))));
        assert!(matches!(s.update_profile("../../etc", "x", None), Err(StorageError::Invalid(_))));
    }

    #[test]
    fn delete_requires_archive_and_moves_to_trash() {
        let (_d, s) = storage();
        let p = s.create_profile("Teste", None).unwrap();
        assert!(matches!(s.delete_profile(&p.id), Err(StorageError::Invalid(_))));
        s.set_profile_archived(&p.id, true).unwrap();
        assert!(s.list_profiles(false).unwrap().is_empty());
        assert_eq!(s.list_profiles(true).unwrap().len(), 1);
        let trash = s.delete_profile(&p.id).unwrap();
        assert!(trash.join("profile.db").exists(), "dados movidos para a lixeira, não apagados");
        assert!(s.list_profiles(true).unwrap().is_empty());
    }
}
