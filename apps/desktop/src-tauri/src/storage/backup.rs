//! Backup manual de perfil e transferência de arquivos (marco M7; prompt mestre §20 e §22).
//!
//! Backup = pasta autocontida:
//! ```text
//! DnDCompanion-<perfil>-<data>/
//!   manifest.json      formato, versões, lista de arquivos com SHA-256 e tamanho
//!   profile.db         cópia consistente (API de backup do SQLite) + integrity_check
//!   portraits/…        retratos do perfil
//!   key.json           só em perfis protegidos (M32): a chave trancada pela senha e pelo código
//! ```
//! Backup de perfil protegido (formato 2, `encrypted: true`): o banco e os retratos vão
//! criptografados com a mesma chave do perfil; restaurar cria um perfil trancado, que abre com a
//! senha (no mesmo Windows) ou com o código de recuperação (em qualquer computador).
//! Depois de gravar, o backup é RELIDO e conferido. A restauração confere tudo antes de copiar
//! e SEMPRE cria um perfil novo — nunca sobrescreve dados existentes.

use std::path::Path;

use rusqlite::params;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::profiles::Profile;
use super::{db, now_ms, Result, Storage, StorageError};

pub const BACKUP_FORMAT: &str = "dnd-companion/profile-backup";
/// Versão mais nova que este app lê. Backups sem criptografia continuam saindo como 1 (versões
/// antigas do app ainda os restauram); os criptografados saem como 2.
pub const BACKUP_FORMAT_VERSION: i64 = 2;
const MAX_TRANSFER_FILE: u64 = 25 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ManifestFile {
    pub path: String,
    pub sha256: String,
    pub bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub format: String,
    pub format_version: i64,
    pub app_version: String,
    pub created_at: i64,
    pub profile_id: String,
    pub profile_name: String,
    pub profile_schema_version: i64,
    pub character_count: i64,
    pub files: Vec<ManifestFile>,
    /// Banco e retratos criptografados com a chave do perfil (M32).
    #[serde(default)]
    pub encrypted: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupReport {
    pub folder: String,
    pub character_count: i64,
    pub files: usize,
    pub bytes: u64,
}

fn sha256_file(path: &Path) -> Result<(String, u64)> {
    let bytes = std::fs::read(path)?;
    Ok((format!("{:x}", Sha256::digest(&bytes)), bytes.len() as u64))
}

/// Nome de pasta seguro a partir do nome do perfil (sem separadores nem caracteres reservados do Windows).
fn safe_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if c.is_alphanumeric() || c == ' ' || c == '-' || c == '_' { c } else { '_' })
        .collect();
    let trimmed = cleaned.trim().chars().take(40).collect::<String>();
    if trimmed.is_empty() { "perfil".into() } else { trimmed }
}

/// Confere hashes e, quando dá para abrir o banco (sem criptografia ou com a chave), a integridade.
pub(super) fn verify_folder(folder: &Path) -> Result<Manifest> {
    verify_folder_keyed(folder, None)
}

pub(super) fn verify_folder_keyed(folder: &Path, key: Option<&db::DbKey>) -> Result<Manifest> {
    let raw = std::fs::read_to_string(folder.join("manifest.json"))
        .map_err(|_| StorageError::Invalid("a pasta escolhida não contém um backup do Grimório de Bolso".into()))?;
    let manifest: Manifest = serde_json::from_str(&raw)
        .map_err(|_| StorageError::Integrity("manifest.json ilegível".into()))?;
    if manifest.format != BACKUP_FORMAT {
        return Err(StorageError::Invalid("a pasta escolhida não contém um backup do Grimório de Bolso".into()));
    }
    if manifest.format_version > BACKUP_FORMAT_VERSION {
        return Err(StorageError::NewerSchema { found: manifest.format_version, supported: BACKUP_FORMAT_VERSION });
    }
    if !manifest.files.iter().any(|f| f.path == "profile.db") {
        return Err(StorageError::Integrity("backup sem profile.db".into()));
    }
    for f in &manifest.files {
        // Só caminhos relativos simples: impede que um manifesto adulterado aponte para fora da pasta.
        let ok = f.path == "profile.db"
            || (f.path == "key.json" && manifest.encrypted)
            || (f.path.starts_with("portraits/")
                && super::portraits::parse_portrait_name(&f.path["portraits/".len()..]).is_ok());
        if !ok {
            return Err(StorageError::Integrity(format!("caminho inválido no manifesto: {}", f.path)));
        }
        let (hash, bytes) = sha256_file(&folder.join(&f.path))
            .map_err(|_| StorageError::Integrity(format!("arquivo ausente: {}", f.path)))?;
        if hash != f.sha256 || bytes != f.bytes {
            return Err(StorageError::Integrity(format!("arquivo alterado ou corrompido: {}", f.path)));
        }
    }
    if manifest.encrypted && !manifest.files.iter().any(|f| f.path == "key.json") {
        return Err(StorageError::Integrity("backup criptografado sem key.json".into()));
    }
    if manifest.encrypted && key.is_none() {
        // Sem a chave, os hashes garantem que nada mudou; o SQLite não tem como olhar por dentro.
        return Ok(manifest);
    }
    let conn = rusqlite::Connection::open_with_flags(folder.join("profile.db"), rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    if let Some(k) = key.filter(|_| manifest.encrypted) {
        db::apply_key(&conn, k)?;
    }
    db::integrity_check(&conn).map_err(|_| StorageError::Integrity("o banco do backup não abre ou está corrompido".into()))?;
    Ok(manifest)
}

fn manifest_files(folder: &Path) -> Result<Vec<ManifestFile>> {
    let mut files = vec![];
    for name in ["profile.db", "key.json"] {
        if folder.join(name).exists() {
            let (sha256, bytes) = sha256_file(&folder.join(name))?;
            files.push(ManifestFile { path: name.into(), sha256, bytes });
        }
    }
    if folder.join("portraits").is_dir() {
        let mut portraits: Vec<_> = std::fs::read_dir(folder.join("portraits"))?.collect::<std::io::Result<_>>()?;
        portraits.sort_by_key(|e| e.file_name());
        for e in portraits {
            let (sha256, bytes) = sha256_file(&e.path())?;
            files.push(ManifestFile { path: format!("portraits/{}", e.file_name().to_string_lossy()), sha256, bytes });
        }
    }
    Ok(files)
}

/// Depois de converter os arquivos de um backup automático (ligar/desligar a proteção),
/// grava o key.json (ou o tira), refaz os hashes do manifesto e confere a pasta.
pub(super) fn reseal_folder(folder: &Path, key_json: Option<&[u8]>, key: Option<&db::DbKey>) -> Result<()> {
    let raw = std::fs::read_to_string(folder.join("manifest.json"))?;
    let mut manifest: Manifest = serde_json::from_str(&raw).map_err(|_| StorageError::Integrity("manifest.json ilegível".into()))?;
    match key_json {
        Some(k) => std::fs::write(folder.join("key.json"), k)?,
        None => {
            let _ = std::fs::remove_file(folder.join("key.json"));
        }
    }
    manifest.encrypted = key_json.is_some();
    manifest.format_version = if manifest.encrypted { 2 } else { 1 };
    manifest.files = manifest_files(folder)?;
    let tmp = folder.join("manifest.json.tmp");
    std::fs::write(&tmp, serde_json::to_vec_pretty(&manifest)?)?;
    std::fs::rename(&tmp, folder.join("manifest.json"))?;
    verify_folder_keyed(folder, key)?;
    Ok(())
}

impl Storage {
    /// Faz backup verificado do perfil dentro de `dest_dir` (pasta escolhida pelo usuário).
    pub fn backup_profile(&self, profile_id: &str, dest_dir: &Path) -> Result<BackupReport> {
        self.backup_profile_as(profile_id, dest_dir, false)
    }

    /// Como `backup_profile`; `auto` marca a pasta com "-auto" (só essas a limpeza automática apaga).
    pub fn backup_profile_as(&self, profile_id: &str, dest_dir: &Path, auto: bool) -> Result<BackupReport> {
        let profile = super::profiles::get(&self.app_conn()?, profile_id)?;
        let conn = self.profile_conn(&profile.id)?;
        db::integrity_check(&conn)?;
        let key = self.profile_key(&profile.id)?;
        let key = key.as_deref();
        if !dest_dir.is_dir() {
            return Err(StorageError::Invalid("a pasta de destino não existe".into()));
        }
        let stamp = chrono_like_stamp(now_ms());
        let suffix = if auto { "-auto" } else { "" };
        let mut folder = dest_dir.join(format!("DnDCompanion-{}-{stamp}{suffix}", safe_name(&profile.name)));
        let mut n = 2;
        while folder.exists() {
            folder = dest_dir.join(format!("DnDCompanion-{}-{stamp}-{n}{suffix}", safe_name(&profile.name)));
            n += 1;
        }
        // Grava numa pasta temporária e só renomeia no fim: nunca deixa um backup "pela metade" com nome final.
        let tmp = dest_dir.join(format!(".dndc-backup-tmp-{}", uuid::Uuid::new_v4()));
        let result = (|| -> Result<BackupReport> {
            std::fs::create_dir_all(tmp.join("portraits"))?;
            db::backup_to_keyed(&conn, &tmp.join("profile.db"), key)?;
            if key.is_some() {
                std::fs::copy(self.profile_dir(&profile.id)?.join("key.json"), tmp.join("key.json"))?;
            }
            let src_portraits = self.profile_dir(&profile.id)?.join("portraits");
            if src_portraits.is_dir() {
                for entry in std::fs::read_dir(&src_portraits)? {
                    let entry = entry?;
                    let name = entry.file_name().to_string_lossy().to_string();
                    if super::portraits::parse_portrait_name(&name).is_ok() {
                        std::fs::copy(entry.path(), tmp.join("portraits").join(&name))?;
                    }
                }
            }
            let files = manifest_files(&tmp)?;
            let character_count: i64 = conn.query_row("SELECT count(*) FROM characters", [], |r| r.get(0))?;
            let manifest = Manifest {
                format: BACKUP_FORMAT.into(),
                format_version: if key.is_some() { 2 } else { 1 },
                app_version: env!("CARGO_PKG_VERSION").into(),
                created_at: now_ms(),
                profile_id: profile.id.clone(),
                profile_name: profile.name.clone(),
                profile_schema_version: db::user_version(&conn)?,
                character_count,
                files,
                encrypted: key.is_some(),
            };
            std::fs::write(tmp.join("manifest.json"), serde_json::to_vec_pretty(&manifest)?)?;
            verify_folder_keyed(&tmp, key)?; // relê e confere tudo antes de dar o backup por concluído
            std::fs::rename(&tmp, &folder)?;
            Ok(BackupReport {
                folder: folder.display().to_string(),
                character_count,
                files: manifest.files.len(),
                bytes: manifest.files.iter().map(|f| f.bytes).sum(),
            })
        })();
        if result.is_err() {
            let _ = std::fs::remove_dir_all(&tmp);
        }
        result
    }

    /// Restaura um backup como um NOVO perfil (o nome recebe "(restaurado)"). Confere tudo antes.
    pub fn restore_profile(&self, backup_folder: &Path) -> Result<Profile> {
        let manifest = verify_folder(backup_folder)?;
        if manifest.profile_schema_version > db::PROFILE_MIGRATIONS.last().map(|m| m.version).unwrap_or(0) {
            return Err(StorageError::NewerSchema {
                found: manifest.profile_schema_version,
                supported: db::PROFILE_MIGRATIONS.last().map(|m| m.version).unwrap_or(0),
            });
        }
        let id = uuid::Uuid::new_v4().hyphenated().to_string();
        let dir = self.profile_dir(&id)?;
        let staging = self.root().join(format!(".restore-{id}"));
        let result = (|| -> Result<Profile> {
            std::fs::create_dir_all(staging.join("portraits"))?;
            std::fs::copy(backup_folder.join("profile.db"), staging.join("profile.db"))?;
            if manifest.encrypted {
                std::fs::copy(backup_folder.join("key.json"), staging.join("key.json"))?;
            }
            for f in manifest.files.iter().filter(|f| f.path.starts_with("portraits/")) {
                std::fs::copy(backup_folder.join(&f.path), staging.join(&f.path))?;
            }
            std::fs::create_dir_all(dir.parent().expect("profiles/"))?;
            std::fs::rename(&staging, &dir)?;
            let name: String = format!("{} (restaurado)", manifest.profile_name).chars().take(80).collect();
            let now = now_ms();
            self.app_conn()?.execute(
                "INSERT INTO profiles (id, name, avatar, created_at, updated_at) VALUES (?1, ?2, NULL, ?3, ?3)",
                params![id, name, now],
            )?;
            if !manifest.encrypted {
                self.profile_conn(&id)?; // migra, se o backup veio de uma versão anterior (com backup pré-migração)
            } // protegido: chega trancado; migra quando for destrancado
            super::profiles::get(&self.app_conn()?, &id)
        })();
        if result.is_err() {
            let _ = std::fs::remove_dir_all(&staging);
            if dir.exists() && super::profiles::get(&self.app_conn()?, &id).is_err() {
                let _ = std::fs::remove_dir_all(&dir);
            }
        }
        result
    }

    /// Grava um arquivo de exportação (JSON) no caminho escolhido pelo usuário, de forma atômica.
    pub fn write_export(&self, path: &Path, contents: &str) -> Result<()> {
        if path.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("json")) != Some(true) {
            return Err(StorageError::Invalid("o arquivo de exportação deve terminar em .json".into()));
        }
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, contents)?;
        std::fs::rename(&tmp, path)?;
        Ok(())
    }

    /// Lê um arquivo escolhido para importação (texto, até 25 MB).
    pub fn read_import(&self, path: &Path) -> Result<String> {
        let size = std::fs::metadata(path)?.len();
        if size > MAX_TRANSFER_FILE {
            return Err(StorageError::Invalid("arquivo grande demais para ser uma ficha".into()));
        }
        String::from_utf8(std::fs::read(path)?).map_err(|_| StorageError::Invalid("o arquivo não é texto (JSON)".into()))
    }

    /// Salva um retrato recebido como `data:` URL (importação de ficha), com a mesma validação do seletor.
    pub fn save_portrait_data(&self, profile_id: &str, data_url: &str) -> Result<String> {
        use base64::Engine;
        let b64 = data_url
            .split_once(";base64,")
            .map(|(_, b)| b)
            .ok_or_else(|| StorageError::Invalid("retrato em formato inválido".into()))?;
        let bytes = base64::engine::general_purpose::STANDARD
            .decode(b64)
            .map_err(|_| StorageError::Invalid("retrato em formato inválido".into()))?;
        let tmp = self.root().join(format!(".portrait-{}", uuid::Uuid::new_v4()));
        std::fs::write(&tmp, &bytes)?;
        let result = self.import_portrait(profile_id, &tmp);
        let _ = std::fs::remove_file(&tmp);
        result
    }

    pub fn restore_preview(&self, backup_folder: &Path) -> Result<Manifest> {
        verify_folder(backup_folder)
    }
}

/// AAAAMMDD-HHMMSS (UTC) a partir de milissegundos, sem dependência de calendário externo.
fn chrono_like_stamp(ms: i64) -> String {
    let secs = ms.div_euclid(1000);
    let days = secs.div_euclid(86_400);
    let rem = secs.rem_euclid(86_400);
    // Algoritmo civil-from-days (Howard Hinnant), domínio público.
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}{m:02}{d:02}-{:02}{:02}{:02}", rem / 3600, (rem % 3600) / 60, rem % 60)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::storage::characters::SaveCharacter;
    use serde_json::json;
    use std::path::PathBuf;

    const ID: &str = "11111111-1111-4111-8111-111111111111";
    const PNG: &[u8] = b"\x89PNG\r\n\x1a\n0000000000";

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("data")).unwrap();
        let p = s.create_profile("Rafa: mesa/terça", None).unwrap().id;
        s.save_character(
            &p,
            &SaveCharacter {
                state: json!({ "schemaVersion": 1, "id": ID, "name": "Aldric", "edition": "2014" }),
                summary: json!({}),
                event_type: "created".into(),
                event_payload: json!({}),
            },
            None,
        )
        .unwrap();
        let src = dir.path().join("img.png");
        std::fs::write(&src, PNG).unwrap();
        s.import_portrait(&p, &src).unwrap();
        std::fs::create_dir_all(dir.path().join("pendrive")).unwrap();
        (dir, s, p)
    }

    #[test]
    fn stamp_is_utc_calendar_date() {
        assert_eq!(chrono_like_stamp(0), "19700101-000000");
        // Valores de referência calculados com o módulo datetime do Python (fonte independente).
        assert_eq!(chrono_like_stamp(1_794_755_812_262), "20261115-151652");
        assert_eq!(chrono_like_stamp(951_782_400_000), "20000229-000000"); // ano bissexto
        assert_eq!(chrono_like_stamp(4_102_444_799_000), "20991231-235959");
    }

    #[test]
    fn backup_then_delete_then_restore_recovers_everything() {
        let (dir, s, p) = setup();
        let report = s.backup_profile(&p, &dir.path().join("pendrive")).unwrap();
        assert_eq!(report.character_count, 1);
        assert_eq!(report.files, 2); // profile.db + 1 retrato
        let folder = PathBuf::from(&report.folder);
        assert!(folder.file_name().unwrap().to_string_lossy().starts_with("DnDCompanion-Rafa_ mesa_terça-"));

        // Apaga o perfil original
        s.set_profile_archived(&p, true).unwrap();
        s.delete_profile(&p).unwrap();
        assert!(s.list_profiles(true).unwrap().is_empty());

        let restored = s.restore_profile(&folder).unwrap();
        assert_eq!(restored.name, "Rafa: mesa/terça (restaurado)");
        assert_ne!(restored.id, p, "restauração cria um perfil novo");
        let c = s.get_character(&restored.id, ID).unwrap();
        assert_eq!(c.meta.name, "Aldric");
        assert_eq!(s.character_history(&restored.id, ID).unwrap().len(), 1);
        let portraits = std::fs::read_dir(s.profile_dir(&restored.id).unwrap().join("portraits")).unwrap().count();
        assert_eq!(portraits, 1);
    }

    #[test]
    fn restore_detects_tampering_and_never_creates_a_profile() {
        let (dir, s, p) = setup();
        let folder = PathBuf::from(s.backup_profile(&p, &dir.path().join("pendrive")).unwrap().folder);
        let db = folder.join("profile.db");
        let mut bytes = std::fs::read(&db).unwrap();
        let last = bytes.len() - 1;
        bytes[last] ^= 0xFF;
        std::fs::write(&db, bytes).unwrap();
        assert!(matches!(s.restore_profile(&folder), Err(StorageError::Integrity(_))));
        assert_eq!(s.list_profiles(true).unwrap().len(), 1, "nenhum perfil criado");
    }

    #[test]
    fn restore_rejects_foreign_folders_and_path_tricks() {
        let (dir, s, p) = setup();
        assert!(matches!(s.restore_profile(&dir.path().join("pendrive")), Err(StorageError::Invalid(_))));
        let folder = PathBuf::from(s.backup_profile(&p, &dir.path().join("pendrive")).unwrap().folder);
        let mut m: Manifest = serde_json::from_str(&std::fs::read_to_string(folder.join("manifest.json")).unwrap()).unwrap();
        m.files.push(ManifestFile { path: "../../app.db".into(), sha256: "x".into(), bytes: 0 });
        std::fs::write(folder.join("manifest.json"), serde_json::to_vec(&m).unwrap()).unwrap();
        assert!(matches!(s.restore_profile(&folder), Err(StorageError::Integrity(_))));
    }

    #[test]
    fn export_and_import_files() {
        let (dir, s, p) = setup();
        let path = dir.path().join("pendrive").join("aldric.json");
        s.write_export(&path, "{\"ok\":true}").unwrap();
        assert_eq!(s.read_import(&path).unwrap(), "{\"ok\":true}");
        assert!(matches!(s.write_export(&dir.path().join("x.exe"), "{}"), Err(StorageError::Invalid(_))));
        let data = format!("data:image/png;base64,{}", {
            use base64::Engine;
            base64::engine::general_purpose::STANDARD.encode(PNG)
        });
        assert!(s.save_portrait_data(&p, &data).unwrap().ends_with(".png"));
        assert!(matches!(s.save_portrait_data(&p, "data:text/plain;base64,b2k="), Err(StorageError::Invalid(_))));
    }
}
