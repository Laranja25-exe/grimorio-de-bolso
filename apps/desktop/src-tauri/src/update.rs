//! Atualização manual conferida (M30, prompt mestre §27).
//!
//! Decisão do usuário (17/11/2026): por enquanto sem atualização automática — o repositório é
//! privado e o app não deve guardar senha para baixar. O jogador baixa o instalador novo à mão e
//! o app:
//! 1. confere a **assinatura** (`<instalador>.sig`, gerada pelo GitHub com a chave do projeto) contra
//!    a chave pública embutida abaixo — arquivo alterado ou de outra origem é recusado;
//! 2. recusa versão **mais antiga** (o banco de uma versão nova não abre numa antiga);
//! 3. faz **backup conferido de todos os perfis** antes de abrir o instalador;
//! 4. abre o instalador e fecha o app. Os dados ficam na pasta de dados, que o instalador não toca;
//!    se a instalação falhar, a versão anterior continua lá e os backups também.

use std::path::Path;

use minisign_verify::{PublicKey, Signature};
use serde::Serialize;

/// Chave pública do projeto (minisign, formato do `tauri signer`). A privada fica só nos segredos
/// do GitHub e com o dono do projeto.
pub const PUBLIC_KEY: &str = "RWQOJRFurMcBPW0lKo01oV74jLfLDzrfe3oTz2ATRLhcqFqOPxnXf3g+";

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct InstallerCheck {
    pub file_name: String,
    pub size_bytes: u64,
    /// Versão lida do nome do arquivo (`Grimório de Bolso_1.0.0_x64-setup.exe`).
    pub version: Option<String>,
    pub current_version: String,
    /// "ok", "missing" (sem o .sig ao lado) ou "invalid" (não confere / outra chave / alterado).
    pub signature: &'static str,
    /// "newer", "same", "older" ou "unknown".
    pub comparison: &'static str,
}

impl InstallerCheck {
    pub fn installable(&self) -> bool {
        self.signature == "ok" && matches!(self.comparison, "newer" | "same")
    }
}

/// Versão no nome do instalador gerado pelo Tauri (`<produto>_<versão>_<arq>-setup.exe`).
pub fn version_from_name(name: &str) -> Option<String> {
    let re = regex::Regex::new(r"_(\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?)_").ok()?;
    re.captures(name).map(|c| c[1].to_string())
}

fn parse(v: &str) -> Option<(u64, u64, u64, bool)> {
    let (core, pre) = match v.split_once('-') {
        Some((c, _)) => (c, true),
        None => (v, false),
    };
    let mut it = core.split('.').map(|p| p.parse::<u64>().ok());
    Some((it.next()??, it.next()??, it.next()??, pre))
}

/// Compara versões semânticas simples; pré-lançamento (`-beta`) vem antes da versão final.
pub fn compare(candidate: &str, current: &str) -> &'static str {
    match (parse(candidate), parse(current)) {
        (Some(a), Some(b)) => {
            let key = |v: (u64, u64, u64, bool)| (v.0, v.1, v.2, !v.3);
            match key(a).cmp(&key(b)) {
                std::cmp::Ordering::Greater => "newer",
                std::cmp::Ordering::Equal => "same",
                std::cmp::Ordering::Less => "older",
            }
        }
        _ => "unknown",
    }
}

/// Confere a assinatura de `data` com o conteúdo do `.sig` (base64 do texto minisign).
pub fn verify_signature(data: &[u8], sig_file: &str, public_key: &str) -> bool {
    use base64::Engine;
    let Ok(pk) = PublicKey::from_base64(public_key) else { return false };
    let Ok(raw) = base64::engine::general_purpose::STANDARD.decode(sig_file.trim()) else { return false };
    let Ok(text) = String::from_utf8(raw) else { return false };
    let Ok(sig) = Signature::decode(&text) else { return false };
    pk.verify(data, &sig, false).is_ok()
}

/// Lê o instalador e o `.sig` ao lado dele e devolve o que o app sabe sobre o arquivo.
pub fn check_installer(path: &Path, current_version: &str, public_key: &str) -> std::io::Result<InstallerCheck> {
    let data = std::fs::read(path)?;
    let file_name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let sig_path = path.with_file_name(format!("{file_name}.sig"));
    let signature = match std::fs::read_to_string(&sig_path) {
        Err(_) => "missing",
        Ok(sig) if verify_signature(&data, &sig, public_key) => "ok",
        Ok(_) => "invalid",
    };
    let version = version_from_name(&file_name);
    let comparison = version.as_deref().map(|v| compare(v, current_version)).unwrap_or("unknown");
    Ok(InstallerCheck {
        file_name,
        size_bytes: data.len() as u64,
        version,
        current_version: current_version.to_string(),
        signature,
        comparison,
    })
}

/// Backup conferido de todos os perfis (inclusive arquivados) antes de instalar. Qualquer falha
/// interrompe a atualização: melhor não instalar do que instalar sem cópia dos dados.
pub fn backup_all_profiles(storage: &crate::storage::Storage) -> crate::storage::Result<usize> {
    let profiles = storage.list_profiles(true)?;
    for p in &profiles {
        storage.run_auto_backup(&p.id, crate::storage::now_ms(), true)?;
    }
    Ok(profiles.len())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn backup_all_profiles_before_installing() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = crate::storage::Storage::open(dir.path()).unwrap();
        let a = s.create_profile("A", None).unwrap().id;
        let b = s.create_profile("B", None).unwrap().id;
        s.set_profile_archived(&b, true).unwrap();
        // Backup automático desligado não impede o backup antes de atualizar.
        s.set_auto_backup_settings(&a, false, 24, 10, None).unwrap();
        assert_eq!(backup_all_profiles(&s).unwrap(), 2);
        assert_eq!(s.list_backups(&a).unwrap().len(), 1);
        assert_eq!(s.list_backups(&b).unwrap().len(), 1);
    }

    fn fixture() -> std::path::PathBuf {
        Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/D&D Companion_9.9.9_x64-setup.exe")
    }

    #[test]
    fn signed_installer_from_the_project_key_is_accepted() {
        let c = check_installer(&fixture(), "0.4.0", PUBLIC_KEY).unwrap();
        assert_eq!(c.signature, "ok");
        assert_eq!(c.version.as_deref(), Some("9.9.9"));
        assert_eq!(c.comparison, "newer");
        assert!(c.installable());
    }

    #[test]
    fn altered_missing_or_foreign_signature_is_refused() {
        let dir = tempfile::tempdir().unwrap();
        let name = "D&D Companion_9.9.9_x64-setup.exe";
        let mut data = std::fs::read(fixture()).unwrap();
        let sig = std::fs::read_to_string(fixture().with_file_name(format!("{name}.sig"))).unwrap();

        // Sem o .sig ao lado.
        let alone = dir.path().join(name);
        std::fs::write(&alone, &data).unwrap();
        assert_eq!(check_installer(&alone, "0.4.0", PUBLIC_KEY).unwrap().signature, "missing");

        // Um byte alterado.
        data[0] ^= 1;
        std::fs::write(&alone, &data).unwrap();
        std::fs::write(dir.path().join(format!("{name}.sig")), &sig).unwrap();
        let c = check_installer(&alone, "0.4.0", PUBLIC_KEY).unwrap();
        assert_eq!(c.signature, "invalid");
        assert!(!c.installable());

        // Arquivo certo, mas outra chave pública (outra origem).
        let other = "RWRR3UOEdJteixEPiNtRmHDvCXiZy6LP/N1zW1v0io1t1Z+I/hWHGi7I";
        let original = std::fs::read(fixture()).unwrap();
        assert!(!verify_signature(&original, &sig, other));
        assert!(verify_signature(&original, &sig, PUBLIC_KEY));
        assert!(!verify_signature(&original, "lixo", PUBLIC_KEY));
    }

    #[test]
    fn older_versions_are_not_installable() {
        let c = check_installer(&fixture(), "10.0.0", PUBLIC_KEY).unwrap();
        assert_eq!(c.comparison, "older");
        assert!(!c.installable());
        assert_eq!(check_installer(&fixture(), "9.9.9", PUBLIC_KEY).unwrap().comparison, "same");
    }

    #[test]
    fn versions_are_read_and_compared() {
        assert_eq!(version_from_name("D&D Companion_0.5.0_x64-setup.exe").as_deref(), Some("0.5.0"));
        assert_eq!(version_from_name("D&D Companion_1.0.0-beta.1_x64-setup.exe").as_deref(), Some("1.0.0-beta.1"));
        // Nome novo do app (1.0): o instalador muda de nome, a leitura da versão não.
        assert_eq!(version_from_name("Grimório de Bolso_1.0.0_x64-setup.exe").as_deref(), Some("1.0.0"));
        assert_eq!(version_from_name("instalador.exe"), None);
        assert_eq!(compare("0.10.0", "0.9.9"), "newer");
        assert_eq!(compare("1.0.0-beta", "1.0.0"), "older");
        assert_eq!(compare("1.0.0", "1.0.0-beta"), "newer");
        assert_eq!(compare("x", "1.0.0"), "unknown");
    }
}
