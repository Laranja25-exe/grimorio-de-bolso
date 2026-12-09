//! Persistência de personagens. O Rust NÃO conhece regras de D&D: ele guarda o estado (JSON validado
//! pelo motor em TypeScript), garante consistência básica e registra o histórico de cada alteração.

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use super::{now_ms, parse_uuid, Result, Storage, StorageError};

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CharacterSummary {
    pub id: String,
    pub name: String,
    pub edition: String,
    pub summary: serde_json::Value,
    pub revision: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub archived_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CharacterRecord {
    #[serde(flatten)]
    pub meta: CharacterSummary,
    pub schema_version: i64,
    pub state: serde_json::Value,
}

/// Dados enviados pela interface ao salvar.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveCharacter {
    pub state: serde_json::Value,
    pub summary: serde_json::Value,
    /// Tipo do evento registrado no histórico (ex.: "created", "edited", "imported").
    pub event_type: String,
    pub event_payload: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CharacterEvent {
    pub revision: i64,
    #[serde(rename = "type")]
    pub kind: String,
    pub payload: serde_json::Value,
    pub at: i64,
}

/// Campos que o banco indexa, extraídos do estado e conferidos.
struct Indexed {
    id: String,
    name: String,
    edition: String,
    schema_version: i64,
}

fn index_state(state: &serde_json::Value) -> Result<Indexed> {
    let field = |k: &str| state.get(k).ok_or_else(|| StorageError::Invalid(format!("estado sem o campo {k:?}")));
    let id = parse_uuid(field("id")?.as_str().unwrap_or_default())?;
    let name = field("name")?.as_str().unwrap_or_default().trim().to_string();
    if name.is_empty() || name.chars().count() > 120 {
        return Err(StorageError::Invalid("nome do personagem inválido".into()));
    }
    let edition = field("edition")?.as_str().unwrap_or_default().to_string();
    if edition != "2014" && edition != "2024" {
        return Err(StorageError::Invalid(format!("edição inválida: {edition:?}")));
    }
    let schema_version = field("schemaVersion")?
        .as_i64()
        .filter(|v| *v >= 1)
        .ok_or_else(|| StorageError::Invalid("schemaVersion inválido".into()))?;
    Ok(Indexed { id, name, edition, schema_version })
}

fn validate_event_type(t: &str) -> Result<()> {
    let ok = !t.is_empty() && t.len() <= 40 && t.chars().all(|c| c.is_ascii_lowercase() || c == '-');
    if ok {
        Ok(())
    } else {
        Err(StorageError::Invalid(format!("tipo de evento inválido: {t:?}")))
    }
}

fn row_to_summary(r: &rusqlite::Row<'_>) -> rusqlite::Result<CharacterSummary> {
    let summary: String = r.get("summary_json")?;
    Ok(CharacterSummary {
        id: r.get("id")?,
        name: r.get("name")?,
        edition: r.get("edition")?,
        summary: serde_json::from_str(&summary).unwrap_or(serde_json::Value::Null),
        revision: r.get("revision")?,
        created_at: r.get("created_at")?,
        updated_at: r.get("updated_at")?,
        archived_at: r.get("archived_at")?,
    })
}

fn current_revision(conn: &Connection, id: &str) -> Result<Option<i64>> {
    Ok(conn
        .query_row("SELECT revision FROM characters WHERE id = ?1", [id], |r| r.get(0))
        .optional()?)
}

impl Storage {
    pub fn list_characters(&self, profile_id: &str, include_archived: bool) -> Result<Vec<CharacterSummary>> {
        let conn = self.profile_conn(profile_id)?;
        let sql = if include_archived {
            "SELECT * FROM characters ORDER BY name COLLATE NOCASE"
        } else {
            "SELECT * FROM characters WHERE archived_at IS NULL ORDER BY name COLLATE NOCASE"
        };
        let mut stmt = conn.prepare(sql)?;
        let rows = stmt.query_map([], row_to_summary)?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn get_character(&self, profile_id: &str, id: &str) -> Result<CharacterRecord> {
        let conn = self.profile_conn(profile_id)?;
        let id = parse_uuid(id)?;
        conn.query_row("SELECT * FROM characters WHERE id = ?1", [&id], |r| {
            let state: String = r.get("state_json")?;
            Ok((row_to_summary(r)?, r.get::<_, i64>("schema_version")?, state))
        })
        .optional()?
        .ok_or(StorageError::NotFound(format!("personagem {id}")))
        .and_then(|(meta, schema_version, state)| {
            Ok(CharacterRecord { meta, schema_version, state: serde_json::from_str(&state)? })
        })
    }

    /// Cria (`expected_revision = None`) ou atualiza um personagem, registrando o evento no histórico
    /// na MESMA transação. Atualizações exigem a revisão atual (concorrência otimista): se outra janela
    /// salvou antes, retorna `RevisionConflict` em vez de sobrescrever silenciosamente.
    pub fn save_character(
        &self,
        profile_id: &str,
        input: &SaveCharacter,
        expected_revision: Option<i64>,
    ) -> Result<CharacterRecord> {
        let idx = index_state(&input.state)?;
        validate_event_type(&input.event_type)?;
        let mut conn = self.profile_conn(profile_id)?;
        let tx = conn.transaction()?;
        let now = now_ms();
        let state_json = serde_json::to_string(&input.state)?;
        let summary_json = serde_json::to_string(&input.summary)?;

        let revision = match (expected_revision, current_revision(&tx, &idx.id)?) {
            (None, None) => {
                tx.execute(
                    "INSERT INTO characters (id, name, edition, summary_json, state_json, schema_version,
                        revision, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?7)",
                    params![idx.id, idx.name, idx.edition, summary_json, state_json, idx.schema_version, now],
                )?;
                1
            }
            (None, Some(_)) => return Err(StorageError::AlreadyExists(format!("personagem {}", idx.id))),
            (Some(_), None) => return Err(StorageError::NotFound(format!("personagem {}", idx.id))),
            (Some(expected), Some(actual)) if expected != actual => {
                return Err(StorageError::RevisionConflict { expected, actual })
            }
            (Some(_), Some(actual)) => {
                let stored_edition: String =
                    tx.query_row("SELECT edition FROM characters WHERE id = ?1", [&idx.id], |r| r.get(0))?;
                if stored_edition != idx.edition {
                    return Err(StorageError::Invalid("a edição de um personagem não pode ser trocada".into()));
                }
                tx.execute(
                    "UPDATE characters SET name = ?2, summary_json = ?3, state_json = ?4, schema_version = ?5,
                        revision = ?6, updated_at = ?7 WHERE id = ?1",
                    params![idx.id, idx.name, summary_json, state_json, idx.schema_version, actual + 1, now],
                )?;
                actual + 1
            }
        };

        tx.execute(
            "INSERT INTO character_events (character_id, revision, type, payload_json, at) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![idx.id, revision, input.event_type, serde_json::to_string(&input.event_payload)?, now],
        )?;
        tx.commit()?;
        drop(conn);
        self.get_character(profile_id, &idx.id)
    }

    pub fn set_character_archived(&self, profile_id: &str, id: &str, archived: bool) -> Result<CharacterSummary> {
        let conn = self.profile_conn(profile_id)?;
        let id = parse_uuid(id)?;
        let now = now_ms();
        let changed = conn.execute(
            "UPDATE characters SET archived_at = ?2, updated_at = ?3 WHERE id = ?1",
            params![id, if archived { Some(now) } else { None }, now],
        )?;
        if changed == 0 {
            return Err(StorageError::NotFound(format!("personagem {id}")));
        }
        Ok(conn.query_row("SELECT * FROM characters WHERE id = ?1", [&id], row_to_summary)?)
    }

    /// Exclusão definitiva: somente de personagens já arquivados (duas etapas, com confirmação na interface).
    pub fn delete_character(&self, profile_id: &str, id: &str) -> Result<()> {
        let conn = self.profile_conn(profile_id)?;
        let id = parse_uuid(id)?;
        let archived: Option<Option<i64>> = conn
            .query_row("SELECT archived_at FROM characters WHERE id = ?1", [&id], |r| r.get(0))
            .optional()?;
        match archived {
            None => Err(StorageError::NotFound(format!("personagem {id}"))),
            Some(None) => Err(StorageError::Invalid("arquive o personagem antes de excluí-lo".into())),
            Some(Some(_)) => {
                conn.execute("DELETE FROM characters WHERE id = ?1", [&id])?;
                Ok(())
            }
        }
    }

    pub fn character_history(&self, profile_id: &str, id: &str) -> Result<Vec<CharacterEvent>> {
        let conn = self.profile_conn(profile_id)?;
        let id = parse_uuid(id)?;
        let mut stmt =
            conn.prepare("SELECT revision, type, payload_json, at FROM character_events WHERE character_id = ?1 ORDER BY revision")?;
        let rows = stmt.query_map([&id], |r| {
            let payload: String = r.get(2)?;
            Ok(CharacterEvent {
                revision: r.get(0)?,
                kind: r.get(1)?,
                payload: serde_json::from_str(&payload).unwrap_or(serde_json::Value::Null),
                at: r.get(3)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const ID: &str = "11111111-1111-4111-8111-111111111111";

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let p = s.create_profile("Jogador", None).unwrap();
        (dir, s, p.id)
    }

    fn save(name: &str, edition: &str, event: &str) -> SaveCharacter {
        SaveCharacter {
            state: json!({ "schemaVersion": 1, "id": ID, "name": name, "edition": edition, "classes": [] }),
            summary: json!({ "level": 1 }),
            event_type: event.into(),
            event_payload: json!({}),
        }
    }

    #[test]
    fn create_then_update_increments_revision_and_records_history() {
        let (_d, s, p) = setup();
        let created = s.save_character(&p, &save("Thorin", "2014", "created"), None).unwrap();
        assert_eq!(created.meta.revision, 1);
        let updated = s.save_character(&p, &save("Thorin II", "2014", "edited"), Some(1)).unwrap();
        assert_eq!(updated.meta.revision, 2);
        assert_eq!(updated.meta.name, "Thorin II");
        assert_eq!(updated.state["name"], "Thorin II");
        let history: Vec<_> = s.character_history(&p, ID).unwrap().into_iter().map(|e| (e.revision, e.kind)).collect();
        assert_eq!(history, [(1, "created".to_string()), (2, "edited".to_string())]);
    }

    #[test]
    fn stale_revision_is_a_conflict_not_an_overwrite() {
        let (_d, s, p) = setup();
        s.save_character(&p, &save("A", "2014", "created"), None).unwrap();
        s.save_character(&p, &save("B", "2014", "edited"), Some(1)).unwrap();
        let err = s.save_character(&p, &save("C", "2014", "edited"), Some(1)).unwrap_err();
        assert!(matches!(err, StorageError::RevisionConflict { expected: 1, actual: 2 }));
        assert_eq!(s.get_character(&p, ID).unwrap().meta.name, "B");
    }

    #[test]
    fn edition_cannot_change_and_create_cannot_duplicate() {
        let (_d, s, p) = setup();
        s.save_character(&p, &save("A", "2014", "created"), None).unwrap();
        assert!(matches!(
            s.save_character(&p, &save("A", "2024", "edited"), Some(1)),
            Err(StorageError::Invalid(_))
        ));
        assert!(matches!(
            s.save_character(&p, &save("A", "2014", "created"), None),
            Err(StorageError::AlreadyExists(_))
        ));
    }

    #[test]
    fn rejects_inconsistent_state() {
        let (_d, s, p) = setup();
        let mut bad = save("A", "5e", "created");
        assert!(matches!(s.save_character(&p, &bad, None), Err(StorageError::Invalid(_))));
        bad = save("A", "2014", "Created!");
        assert!(matches!(s.save_character(&p, &bad, None), Err(StorageError::Invalid(_))));
        bad = save("A", "2014", "created");
        bad.state["id"] = json!("não-é-uuid");
        assert!(matches!(s.save_character(&p, &bad, None), Err(StorageError::Invalid(_))));
    }

    #[test]
    fn archive_then_delete() {
        let (_d, s, p) = setup();
        s.save_character(&p, &save("A", "2014", "created"), None).unwrap();
        assert!(matches!(s.delete_character(&p, ID), Err(StorageError::Invalid(_))));
        s.set_character_archived(&p, ID, true).unwrap();
        assert!(s.list_characters(&p, false).unwrap().is_empty());
        assert_eq!(s.list_characters(&p, true).unwrap().len(), 1);
        s.delete_character(&p, ID).unwrap();
        assert!(s.list_characters(&p, true).unwrap().is_empty());
        assert!(s.character_history(&p, ID).unwrap().is_empty(), "histórico removido junto (cascade)");
    }

    #[test]
    fn profiles_are_isolated() {
        let (_d, s, p1) = setup();
        let p2 = s.create_profile("Outro", None).unwrap().id;
        s.save_character(&p1, &save("A", "2014", "created"), None).unwrap();
        assert!(s.list_characters(&p2, true).unwrap().is_empty());
        assert!(matches!(s.get_character(&p2, ID), Err(StorageError::NotFound(_))));
        // O mesmo ID pode existir em outro perfil sem conflito (bancos separados).
        s.save_character(&p2, &save("B", "2024", "created"), None).unwrap();
        assert_eq!(s.get_character(&p1, ID).unwrap().meta.name, "A");
    }

    #[test]
    fn data_survives_reopening() {
        let dir = tempfile::tempdir().unwrap();
        let profile_id = {
            let (s, _) = Storage::open(dir.path()).unwrap();
            let p = s.create_profile("Jogador", None).unwrap().id;
            s.save_character(&p, &save("Persistente", "2024", "created"), None).unwrap();
            p
        };
        let (s, report) = Storage::open(dir.path()).unwrap();
        let latest = crate::storage::db::APP_MIGRATIONS.last().unwrap().version;
        assert_eq!((report.from, report.to), (latest, latest));
        assert_eq!(s.get_character(&profile_id, ID).unwrap().meta.name, "Persistente");
    }
}
