//! Backup automático (prompt mestre §20): por perfil, no intervalo escolhido, só quando algo
//! mudou, com histórico limitado e uma cópia extra opcional (pendrive, HD externo).
//!
//! Cada backup é o mesmo backup verificado do M7 (`backup_profile_as`), numa pasta marcada com
//! "-auto". A limpeza só apaga pastas "-auto" deste perfil — nunca backups feitos à mão.
//! Os livros da biblioteca ficam fora (decisão do usuário, 17/11/2026).

use std::path::{Path, PathBuf};

use rusqlite::{params, OptionalExtension};
use serde::Serialize;
use sha2::{Digest, Sha256};

use super::backup::{verify_folder, BackupReport, Manifest};
use super::{profiles, Result, Storage, StorageError};

const HOUR_MS: i64 = 3_600_000;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AutoBackupSettings {
    pub enabled: bool,
    pub interval_hours: i64,
    pub keep: i64,
    pub extra_dir: Option<String>,
    pub last_run_at: Option<i64>,
    pub last_extra_at: Option<i64>,
    pub last_error: Option<String>,
}

impl Default for AutoBackupSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            interval_hours: 24,
            keep: 10,
            extra_dir: None,
            last_run_at: None,
            last_extra_at: None,
            last_error: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum RunStatus {
    /// Backup novo feito (e conferido).
    Done,
    /// Nada mudou desde o último: não precisa de outro.
    Unchanged,
    /// Ainda não deu o intervalo.
    NotDue,
    /// Backup automático desligado neste perfil.
    Disabled,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutoRunReport {
    pub status: RunStatus,
    pub local: Option<BackupReport>,
    /// Cópia extra feita agora.
    pub extra: Option<BackupReport>,
    /// Problema com a cópia extra (pendrive fora, pasta sumiu…). O backup local vale mesmo assim.
    pub extra_error: Option<String>,
    pub pruned: usize,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BackupEntry {
    pub folder: String,
    /// "local" (neste computador) ou "extra" (cópia extra).
    pub location: String,
    pub created_at: i64,
    pub character_count: i64,
    pub bytes: u64,
    pub auto: bool,
    pub app_version: String,
}

/// Impressão digital do conteúdo do perfil: todas as tabelas (em ordem estável) e os retratos.
/// Muda quando qualquer dado muda; não muda só porque o arquivo do banco foi reorganizado.
fn fingerprint(storage: &Storage, profile_id: &str) -> Result<String> {
    let conn = storage.profile_conn(profile_id)?;
    let mut h = Sha256::new();
    let mut tables: Vec<String> = conn
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")?
        .query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?;
    tables.sort();
    for t in tables {
        h.update(t.as_bytes());
        let mut stmt = conn.prepare(&format!("SELECT * FROM \"{}\" ORDER BY rowid", t.replace('"', "\"\"")))?;
        let n = stmt.column_count();
        let mut rows = stmt.query([])?;
        while let Some(row) = rows.next()? {
            for i in 0..n {
                use rusqlite::types::ValueRef::*;
                match row.get_ref(i)? {
                    Null => h.update(b"\x00N"),
                    Integer(v) => h.update(format!("\x00I{v}")),
                    Real(v) => h.update(format!("\x00R{v}")),
                    Text(v) => {
                        h.update(b"\x00T");
                        h.update(v);
                    }
                    Blob(v) => {
                        h.update(b"\x00B");
                        h.update(v);
                    }
                }
            }
            h.update(b"\x01");
        }
    }
    let portraits = storage.profile_dir(profile_id)?.join("portraits");
    if portraits.is_dir() {
        let mut names: Vec<_> = std::fs::read_dir(&portraits)?.flatten().collect();
        names.sort_by_key(|e| e.file_name());
        for e in names {
            h.update(e.file_name().to_string_lossy().as_bytes());
            h.update(Sha256::digest(std::fs::read(e.path())?));
        }
    }
    Ok(format!("{:x}", h.finalize()))
}

fn read_manifest(folder: &Path) -> Option<Manifest> {
    let raw = std::fs::read_to_string(folder.join("manifest.json")).ok()?;
    serde_json::from_str(&raw).ok()
}

/// Backups deste perfil numa pasta (só lê o manifesto; a conferência completa é `verify_backup`).
fn backups_in(dir: &Path, profile_id: &str, location: &str) -> Vec<BackupEntry> {
    let Ok(entries) = std::fs::read_dir(dir) else { return vec![] };
    let mut out = vec![];
    for e in entries.flatten() {
        let path = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if !path.is_dir() || !name.starts_with("DnDCompanion-") {
            continue;
        }
        let Some(m) = read_manifest(&path) else { continue };
        if m.profile_id != profile_id {
            continue;
        }
        out.push(BackupEntry {
            folder: path.display().to_string(),
            location: location.into(),
            created_at: m.created_at,
            character_count: m.character_count,
            bytes: m.files.iter().map(|f| f.bytes).sum(),
            auto: name.ends_with("-auto"),
            app_version: m.app_version,
        });
    }
    out
}

/// Apaga os backups automáticos mais antigos deste perfil além de `keep`.
fn prune(dir: &Path, profile_id: &str, keep: i64) -> usize {
    let mut autos: Vec<_> = backups_in(dir, profile_id, "").into_iter().filter(|b| b.auto).collect();
    autos.sort_by_key(|b| std::cmp::Reverse(b.created_at));
    let mut removed = 0;
    for b in autos.into_iter().skip(keep.max(1) as usize) {
        if std::fs::remove_dir_all(&b.folder).is_ok() {
            removed += 1;
        }
    }
    removed
}

impl Storage {
    fn auto_backup_dir(&self, profile_id: &str) -> PathBuf {
        self.root().join("auto-backups").join(profile_id)
    }

    pub fn auto_backup_settings(&self, profile_id: &str) -> Result<AutoBackupSettings> {
        let conn = self.app_conn()?;
        let p = profiles::get(&conn, profile_id)?;
        Ok(conn
            .query_row(
                "SELECT enabled, interval_hours, keep, extra_dir, last_run_at, last_extra_at, last_error
                 FROM auto_backup WHERE profile_id = ?1",
                [&p.id],
                |r| {
                    Ok(AutoBackupSettings {
                        enabled: r.get::<_, i64>(0)? == 1,
                        interval_hours: r.get(1)?,
                        keep: r.get(2)?,
                        extra_dir: r.get(3)?,
                        last_run_at: r.get(4)?,
                        last_extra_at: r.get(5)?,
                        last_error: r.get(6)?,
                    })
                },
            )
            .optional()?
            .unwrap_or_default())
    }

    pub fn set_auto_backup_settings(
        &self,
        profile_id: &str,
        enabled: bool,
        interval_hours: i64,
        keep: i64,
        extra_dir: Option<&str>,
    ) -> Result<AutoBackupSettings> {
        if !(1..=720).contains(&interval_hours) || !(1..=100).contains(&keep) {
            return Err(StorageError::Invalid("intervalo ou quantidade de backups fora do permitido".into()));
        }
        let extra = extra_dir.map(str::trim).filter(|d| !d.is_empty());
        if let Some(d) = extra {
            if !Path::new(d).is_dir() {
                return Err(StorageError::Invalid(format!("a pasta da cópia extra não existe: {d}")));
            }
        }
        let conn = self.app_conn()?;
        let p = profiles::get(&conn, profile_id)?;
        conn.execute(
            "INSERT INTO auto_backup (profile_id, enabled, interval_hours, keep, extra_dir)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT (profile_id) DO UPDATE SET
               enabled = excluded.enabled, interval_hours = excluded.interval_hours,
               keep = excluded.keep,
               last_extra_fingerprint = CASE WHEN extra_dir IS excluded.extra_dir THEN last_extra_fingerprint END,
               extra_dir = excluded.extra_dir",
            params![p.id, enabled as i64, interval_hours, keep, extra],
        )?;
        self.auto_backup_settings(&p.id)
    }

    /// Faz o backup automático se estiver na hora e algo tiver mudado (`force`: agora, mesmo sem mudança).
    pub fn run_auto_backup(&self, profile_id: &str, now: i64, force: bool) -> Result<AutoRunReport> {
        let settings = self.auto_backup_settings(profile_id)?;
        let conn = self.app_conn()?;
        let (last_fp, last_extra_fp): (Option<String>, Option<String>) = conn
            .query_row(
                "SELECT last_fingerprint, last_extra_fingerprint FROM auto_backup WHERE profile_id = ?1",
                [profile_id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()?
            .unwrap_or((None, None));
        let mut report =
            AutoRunReport { status: RunStatus::Done, local: None, extra: None, extra_error: None, pruned: 0 };
        if !force {
            if !settings.enabled {
                report.status = RunStatus::Disabled;
                return Ok(report);
            }
            if settings.last_run_at.is_some_and(|t| now - t < settings.interval_hours * HOUR_MS) {
                report.status = RunStatus::NotDue;
                return Ok(report);
            }
        }
        let fp = fingerprint(self, profile_id)?;
        let changed = force || last_fp.as_deref() != Some(fp.as_str());

        // Garante que a linha existe (padrão) antes de gravar o resultado.
        conn.execute("INSERT OR IGNORE INTO auto_backup (profile_id) VALUES (?1)", [profile_id])?;
        if changed {
            let dir = self.auto_backup_dir(profile_id);
            std::fs::create_dir_all(&dir)?;
            match self.backup_profile_as(profile_id, &dir, true) {
                Ok(r) => report.local = Some(r),
                Err(e) => {
                    conn.execute(
                        "UPDATE auto_backup SET last_error = ?2 WHERE profile_id = ?1",
                        params![profile_id, format!("backup local falhou: {e}")],
                    )?;
                    return Err(e);
                }
            }
            report.pruned += prune(&dir, profile_id, settings.keep);
        } else {
            report.status = RunStatus::Unchanged;
        }

        // Cópia extra: tenta sempre que o conteúdo mudou desde a última cópia extra (o pendrive
        // pode ter ficado fora da última vez).
        let mut extra_fp = last_extra_fp;
        let mut extra_at: Option<i64> = None;
        if let Some(d) = &settings.extra_dir {
            if force || extra_fp.as_deref() != Some(fp.as_str()) {
                let dir = Path::new(d);
                if dir.is_dir() {
                    match self.backup_profile_as(profile_id, dir, true) {
                        Ok(r) => {
                            report.extra = Some(r);
                            report.pruned += prune(dir, profile_id, settings.keep);
                            extra_fp = Some(fp.clone());
                            extra_at = Some(now);
                        }
                        Err(e) => report.extra_error = Some(format!("cópia extra falhou: {e}")),
                    }
                } else {
                    report.extra_error =
                        Some(format!("a pasta da cópia extra não está disponível (pendrive ou HD fora?): {d}"));
                }
            }
        }
        conn.execute(
            "UPDATE auto_backup SET last_run_at = ?2, last_fingerprint = ?3, last_extra_fingerprint = ?4,
                    last_extra_at = COALESCE(?5, last_extra_at), last_error = ?6
             WHERE profile_id = ?1",
            params![profile_id, now, fp, extra_fp, extra_at, report.extra_error],
        )?;
        Ok(report)
    }

    /// Roda o backup automático de todos os perfis ativos que estiverem na hora. Um perfil com
    /// problema não impede os outros; o erro fica registrado nele.
    pub fn run_due_auto_backups(&self, now: i64) -> Vec<(String, Result<AutoRunReport>)> {
        let Ok(list) = self.list_profiles(false) else { return vec![] };
        // Perfil protegido e trancado fica de fora até ser destrancado (sem a chave não há como copiar).
        list.into_iter()
            .filter(|p| !matches!(self.profile_key(&p.id), Err(StorageError::Locked)))
            .map(|p| (p.id.clone(), self.run_auto_backup(&p.id, now, false)))
            .collect()
    }

    /// Histórico: backups deste perfil neste computador e na cópia extra, do mais novo ao mais antigo.
    pub fn list_backups(&self, profile_id: &str) -> Result<Vec<BackupEntry>> {
        let settings = self.auto_backup_settings(profile_id)?;
        let mut out = backups_in(&self.auto_backup_dir(profile_id), profile_id, "local");
        if let Some(d) = &settings.extra_dir {
            out.extend(backups_in(Path::new(d), profile_id, "extra"));
        }
        out.sort_by_key(|b| std::cmp::Reverse(b.created_at));
        Ok(out)
    }

    /// Confere um backup por inteiro (hashes de todos os arquivos e integridade do banco).
    pub fn verify_backup(&self, folder: &Path) -> Result<Manifest> {
        verify_folder(folder)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("dados")).unwrap();
        let p = s.create_profile("Rafa", None).unwrap();
        (dir, s, p.id)
    }

    fn touch(s: &Storage, profile: &str, value: &str) {
        s.set_preference(profile, "teste", &serde_json::json!(value)).unwrap();
    }

    #[test]
    fn padrao_ligado_a_cada_24h_guarda_10() {
        let (_d, s, p) = setup();
        let st = s.auto_backup_settings(&p).unwrap();
        assert_eq!((st.enabled, st.interval_hours, st.keep, st.extra_dir), (true, 24, 10, None));
    }

    #[test]
    fn faz_no_intervalo_so_quando_algo_mudou() {
        let (_d, s, p) = setup();
        let t0 = 1_000 * HOUR_MS;
        let r = s.run_auto_backup(&p, t0, false).unwrap();
        assert_eq!(r.status, RunStatus::Done);
        assert!(r.local.as_ref().unwrap().folder.ends_with("-auto"));
        assert_eq!(s.run_auto_backup(&p, t0 + HOUR_MS, false).unwrap().status, RunStatus::NotDue);
        assert_eq!(s.run_auto_backup(&p, t0 + 25 * HOUR_MS, false).unwrap().status, RunStatus::Unchanged);
        touch(&s, &p, "mudou");
        assert_eq!(s.run_auto_backup(&p, t0 + 50 * HOUR_MS, false).unwrap().status, RunStatus::Done);
        assert_eq!(s.list_backups(&p).unwrap().len(), 2);
        // "Fazer backup agora" faz mesmo sem mudança e sem esperar o intervalo
        assert_eq!(s.run_auto_backup(&p, t0 + 51 * HOUR_MS, true).unwrap().status, RunStatus::Done);
        assert_eq!(s.list_backups(&p).unwrap().len(), 3);
    }

    #[test]
    fn desligado_nao_faz_e_limpa_so_os_automaticos_alem_do_limite() {
        let (d, s, p) = setup();
        s.set_auto_backup_settings(&p, false, 24, 2, None).unwrap();
        assert_eq!(s.run_auto_backup(&p, 0, false).unwrap().status, RunStatus::Disabled);
        s.set_auto_backup_settings(&p, true, 1, 2, None).unwrap();
        let manual = d.path().join("manual");
        std::fs::create_dir_all(&manual).unwrap();
        for i in 0..4 {
            touch(&s, &p, &format!("v{i}"));
            s.run_auto_backup(&p, (i + 1) * 2 * HOUR_MS, false).unwrap();
        }
        let list = s.list_backups(&p).unwrap();
        assert_eq!(list.len(), 2, "guarda só os 2 automáticos mais novos");
        assert!(list[0].created_at >= list[1].created_at);
        // backup manual na mesma pasta não é apagado pela limpeza
        let local = s.auto_backup_dir(&p);
        let m = s.backup_profile(&p, &local).unwrap();
        touch(&s, &p, "v9");
        s.run_auto_backup(&p, 100 * HOUR_MS, false).unwrap();
        assert!(Path::new(&m.folder).exists());
    }

    #[test]
    fn copia_extra_fica_pendente_sem_o_pendrive_e_e_feita_quando_ele_volta() {
        let (d, s, p) = setup();
        let pen = d.path().join("pendrive");
        std::fs::create_dir_all(&pen).unwrap();
        s.set_auto_backup_settings(&p, true, 1, 10, Some(pen.to_str().unwrap())).unwrap();
        std::fs::remove_dir_all(&pen).unwrap(); // pendrive tirado
        let r = s.run_auto_backup(&p, 10 * HOUR_MS, false).unwrap();
        assert_eq!(r.status, RunStatus::Done);
        assert!(r.extra_error.as_deref().unwrap().contains("não está disponível"));
        assert!(s.auto_backup_settings(&p).unwrap().last_error.is_some());
        std::fs::create_dir_all(&pen).unwrap(); // pendrive de volta
        let r = s.run_auto_backup(&p, 12 * HOUR_MS, false).unwrap();
        assert_eq!(r.status, RunStatus::Unchanged, "o perfil não mudou…");
        assert!(r.extra.is_some(), "…mas a cópia extra pendente foi feita");
        let st = s.auto_backup_settings(&p).unwrap();
        assert_eq!((st.last_error, st.last_extra_at), (None, Some(12 * HOUR_MS)));
        let list = s.list_backups(&p).unwrap();
        assert_eq!(list.iter().filter(|b| b.location == "extra").count(), 1);
        let extra = list.iter().find(|b| b.location == "extra").unwrap();
        assert_eq!(s.verify_backup(Path::new(&extra.folder)).unwrap().profile_id, p);
    }

    #[test]
    fn valida_configuracao() {
        let (d, s, p) = setup();
        assert!(s.set_auto_backup_settings(&p, true, 0, 10, None).is_err());
        assert!(s.set_auto_backup_settings(&p, true, 24, 0, None).is_err());
        assert!(s.set_auto_backup_settings(&p, true, 24, 10, Some(d.path().join("nao-existe").to_str().unwrap())).is_err());
    }

    #[test]
    fn backup_corrompido_e_detectado_na_verificacao() {
        let (_d, s, p) = setup();
        let r = s.run_auto_backup(&p, 0, true).unwrap();
        let folder = PathBuf::from(r.local.unwrap().folder);
        std::fs::write(folder.join("profile.db"), b"estragado").unwrap();
        assert_eq!(s.verify_backup(&folder).unwrap_err().code(), "integrity");
    }

    #[test]
    fn todos_os_perfis_no_horario() {
        let (_d, s, p) = setup();
        let q = s.create_profile("Bia", None).unwrap().id;
        let out = s.run_due_auto_backups(5 * HOUR_MS);
        assert_eq!(out.len(), 2);
        assert!(out.iter().all(|(_, r)| r.as_ref().unwrap().status == RunStatus::Done));
        assert!(out.iter().any(|(id, _)| id == &p) && out.iter().any(|(id, _)| id == &q));
    }
}
