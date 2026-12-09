//! Histórico de rolagens do perfil (prompt mestre §14 e §19).
//!
//! - Histórico **pessoal**: todas as rolagens de um personagem (inclusive as privadas).
//! - Histórico **compartilhado**: rolagens do perfil inteiro, SEM as privadas.
//! - Guarda as 1000 mais recentes por perfil; limpar apaga de vez (com confirmação na interface).

use rusqlite::params;
use serde::{Deserialize, Serialize};

use super::{now_ms, parse_uuid, Result, Storage, StorageError};

pub const MAX_ROLLS_PER_PROFILE: i64 = 1000;
const MAX_DATA_BYTES: usize = 16 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RollEntry {
    pub id: i64,
    pub character_id: Option<String>,
    pub private: bool,
    pub data: serde_json::Value,
    pub at: i64,
}

impl Storage {
    pub fn add_roll(
        &self,
        profile_id: &str,
        character_id: Option<&str>,
        private: bool,
        data: &serde_json::Value,
    ) -> Result<RollEntry> {
        let conn = self.profile_conn(profile_id)?;
        let character_id = character_id.map(parse_uuid).transpose()?;
        let json = serde_json::to_string(data)?;
        if json.len() > MAX_DATA_BYTES || !data.is_object() {
            return Err(StorageError::Invalid("rolagem em formato inválido".into()));
        }
        let at = now_ms();
        let tx = conn.unchecked_transaction()?;
        tx.execute(
            "INSERT INTO rolls (character_id, private, data_json, at) VALUES (?1, ?2, ?3, ?4)",
            params![character_id, private as i64, json, at],
        )?;
        let id = tx.last_insert_rowid();
        tx.execute(
            "DELETE FROM rolls WHERE id <= (SELECT id FROM rolls ORDER BY id DESC LIMIT 1 OFFSET ?1)",
            [MAX_ROLLS_PER_PROFILE],
        )?;
        tx.commit()?;
        Ok(RollEntry { id, character_id, private, data: data.clone(), at })
    }

    /// `character_id`: histórico pessoal (com privadas). `None`: compartilhado do perfil (sem privadas).
    pub fn list_rolls(&self, profile_id: &str, character_id: Option<&str>, limit: i64) -> Result<Vec<RollEntry>> {
        let conn = self.profile_conn(profile_id)?;
        let limit = limit.clamp(1, MAX_ROLLS_PER_PROFILE);
        let map = |r: &rusqlite::Row| -> rusqlite::Result<RollEntry> {
            let data: String = r.get(3)?;
            Ok(RollEntry {
                id: r.get(0)?,
                character_id: r.get(1)?,
                private: r.get::<_, i64>(2)? == 1,
                data: serde_json::from_str(&data).unwrap_or(serde_json::Value::Null),
                at: r.get(4)?,
            })
        };
        let rows = match character_id {
            Some(c) => {
                let c = parse_uuid(c)?;
                let mut stmt = conn.prepare(
                    "SELECT id, character_id, private, data_json, at FROM rolls WHERE character_id = ?1 ORDER BY id DESC LIMIT ?2",
                )?;
                let v = stmt.query_map(params![c, limit], map)?.collect::<rusqlite::Result<Vec<_>>>()?;
                v
            }
            None => {
                let mut stmt = conn.prepare(
                    "SELECT id, character_id, private, data_json, at FROM rolls WHERE private = 0 ORDER BY id DESC LIMIT ?1",
                )?;
                let v = stmt.query_map([limit], map)?.collect::<rusqlite::Result<Vec<_>>>()?;
                v
            }
        };
        Ok(rows)
    }

    /// Apaga o histórico de um personagem (`Some`) ou do perfil inteiro (`None`). Devolve quantas apagou.
    pub fn clear_rolls(&self, profile_id: &str, character_id: Option<&str>) -> Result<usize> {
        let conn = self.profile_conn(profile_id)?;
        let n = match character_id {
            Some(c) => conn.execute("DELETE FROM rolls WHERE character_id = ?1", [parse_uuid(c)?])?,
            None => conn.execute("DELETE FROM rolls", [])?,
        };
        Ok(n)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::storage::characters::SaveCharacter;
    use serde_json::json;

    const A: &str = "11111111-1111-4111-8111-111111111111";
    const B: &str = "22222222-2222-4222-8222-222222222222";

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("data")).unwrap();
        let p = s.create_profile("Rafa", None).unwrap().id;
        for id in [A, B] {
            s.save_character(
                &p,
                &SaveCharacter {
                    state: json!({ "schemaVersion": 1, "id": id, "name": "X", "edition": "2014" }),
                    summary: json!({}),
                    event_type: "created".into(),
                    event_payload: json!({}),
                },
                None,
            )
            .unwrap();
        }
        (dir, s, p)
    }

    #[test]
    fn personal_history_includes_private_shared_excludes_it() {
        let (_d, s, p) = setup();
        s.add_roll(&p, Some(A), false, &json!({ "kind": "d20", "total": 11 })).unwrap();
        s.add_roll(&p, Some(A), true, &json!({ "kind": "d20", "total": 3 })).unwrap();
        s.add_roll(&p, Some(B), false, &json!({ "kind": "d20", "total": 20 })).unwrap();
        s.add_roll(&p, None, false, &json!({ "kind": "expression", "total": 7 })).unwrap();

        let a = s.list_rolls(&p, Some(A), 50).unwrap();
        assert_eq!(a.iter().map(|r| r.data["total"].as_i64().unwrap()).collect::<Vec<_>>(), vec![3, 11]);
        let shared = s.list_rolls(&p, None, 50).unwrap();
        assert_eq!(shared.iter().map(|r| r.data["total"].as_i64().unwrap()).collect::<Vec<_>>(), vec![7, 20, 11]);
        assert!(shared.iter().all(|r| !r.private));
    }

    #[test]
    fn clear_per_character_or_profile_and_cascade_on_delete() {
        let (_d, s, p) = setup();
        s.add_roll(&p, Some(A), false, &json!({ "t": 1 })).unwrap();
        s.add_roll(&p, Some(B), false, &json!({ "t": 2 })).unwrap();
        assert_eq!(s.clear_rolls(&p, Some(A)).unwrap(), 1);
        assert_eq!(s.list_rolls(&p, None, 50).unwrap().len(), 1);
        s.set_character_archived(&p, B, true).unwrap();
        s.delete_character(&p, B).unwrap();
        assert!(s.list_rolls(&p, None, 50).unwrap().is_empty(), "rolagens somem com o personagem");
    }

    #[test]
    fn keeps_only_the_most_recent_and_rejects_bad_data() {
        let (_d, s, p) = setup();
        for i in 0..(MAX_ROLLS_PER_PROFILE + 5) {
            s.add_roll(&p, None, false, &json!({ "i": i })).unwrap();
        }
        let all = s.list_rolls(&p, None, MAX_ROLLS_PER_PROFILE).unwrap();
        assert_eq!(all.len() as i64, MAX_ROLLS_PER_PROFILE);
        assert_eq!(all[0].data["i"], MAX_ROLLS_PER_PROFILE + 4);
        assert!(matches!(s.add_roll(&p, None, false, &json!([1, 2])), Err(StorageError::Invalid(_))));
        assert!(matches!(s.add_roll(&p, Some("nao-e-uuid"), false, &json!({})), Err(StorageError::Invalid(_))));
    }
}
