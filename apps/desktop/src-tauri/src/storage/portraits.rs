//! Retratos de personagens: cópia validada para `profiles/<uuid>/portraits/<uuid>.<ext>`.
//! O arquivo original do usuário nunca é alterado. O tipo é verificado pelos bytes iniciais
//! (não pela extensão) e o nome final é gerado pelo app — nunca vem do usuário.

use std::path::Path;

use base64::Engine;

use super::{Result, Storage, StorageError};

pub const MAX_PORTRAIT_BYTES: u64 = 10 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ImageKind {
    Png,
    Jpeg,
    Webp,
}

impl ImageKind {
    fn sniff(bytes: &[u8]) -> Option<ImageKind> {
        if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
            Some(ImageKind::Png)
        } else if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
            Some(ImageKind::Jpeg)
        } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
            Some(ImageKind::Webp)
        } else {
            None
        }
    }
    fn ext(self) -> &'static str {
        match self {
            ImageKind::Png => "png",
            ImageKind::Jpeg => "jpg",
            ImageKind::Webp => "webp",
        }
    }
    fn mime(self) -> &'static str {
        match self {
            ImageKind::Png => "image/png",
            ImageKind::Jpeg => "image/jpeg",
            ImageKind::Webp => "image/webp",
        }
    }
    fn from_ext(ext: &str) -> Option<ImageKind> {
        match ext {
            "png" => Some(ImageKind::Png),
            "jpg" => Some(ImageKind::Jpeg),
            "webp" => Some(ImageKind::Webp),
            _ => None,
        }
    }
}

/// Valida um nome de retrato gerado pelo app: `<uuid>.<png|jpg|webp>`. Impede caminhos maliciosos.
pub fn parse_portrait_name(name: &str) -> Result<(String, &'static str)> {
    let invalid = || StorageError::Invalid(format!("nome de retrato inválido: {name:?}"));
    let (stem, ext) = name.rsplit_once('.').ok_or_else(invalid)?;
    let kind = ImageKind::from_ext(ext).ok_or_else(invalid)?;
    let id = uuid::Uuid::parse_str(stem).map_err(|_| invalid())?.hyphenated().to_string();
    Ok((format!("{id}.{}", kind.ext()), kind.mime()))
}

impl Storage {
    /// Copia uma imagem escolhida pelo usuário para a pasta do perfil e devolve o nome gerado.
    pub fn import_portrait(&self, profile_id: &str, source: &Path) -> Result<String> {
        self.profile_conn(profile_id)?; // garante que o perfil existe
        let size = std::fs::metadata(source)?.len();
        if size > MAX_PORTRAIT_BYTES {
            return Err(StorageError::Invalid(format!(
                "a imagem tem {:.1} MB; o limite é {} MB",
                size as f64 / 1_048_576.0,
                MAX_PORTRAIT_BYTES / 1_048_576
            )));
        }
        let bytes = std::fs::read(source)?;
        let kind = ImageKind::sniff(&bytes)
            .ok_or_else(|| StorageError::Invalid("o arquivo não é uma imagem PNG, JPEG ou WebP".into()))?;
        let name = format!("{}.{}", uuid::Uuid::new_v4().hyphenated(), kind.ext());
        let dir = self.profile_dir(profile_id)?.join("portraits");
        std::fs::create_dir_all(&dir)?;
        // Grava em arquivo temporário e renomeia: nunca deixa um retrato pela metade.
        let tmp = dir.join(format!("{name}.tmp"));
        // Perfil protegido (M32): o retrato é gravado criptografado com a chave do perfil.
        match self.profile_key(profile_id)? {
            Some(key) => std::fs::write(&tmp, super::protection::encrypt_file_bytes(&key, &bytes)?)?,
            None => std::fs::write(&tmp, &bytes)?,
        }
        std::fs::rename(&tmp, dir.join(&name))?;
        Ok(name)
    }

    /// Lê um retrato como `data:` URL (exibido pela interface sem abrir acesso ao sistema de arquivos).
    pub fn read_portrait(&self, profile_id: &str, name: &str) -> Result<String> {
        let (name, mime) = parse_portrait_name(name)?;
        let path = self.profile_dir(profile_id)?.join("portraits").join(&name);
        let bytes = std::fs::read(&path).map_err(|e| match e.kind() {
            std::io::ErrorKind::NotFound => StorageError::NotFound(format!("retrato {name}")),
            _ => e.into(),
        })?;
        let b64 = if super::protection::is_encrypted_file(&bytes) {
            let key = self.profile_key(profile_id)?.ok_or(StorageError::Locked)?;
            let plain = super::protection::decrypt_file_bytes(&key, &bytes)?;
            base64::engine::general_purpose::STANDARD.encode(&*plain)
        } else {
            base64::engine::general_purpose::STANDARD.encode(bytes)
        };
        Ok(format!("data:{mime};base64,{b64}"))
    }
}

/// Retratos sem uso de um perfil (pendência B-09).
#[derive(Debug, serde::Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct OrphanPortraits {
    pub profile_id: String,
    pub files: u64,
    pub bytes: u64,
}

/// Um retrato recém-importado ainda pode estar numa criação de personagem em andamento:
/// só conta como sem uso depois de um dia sem nenhuma ficha apontar para ele.
pub const ORPHAN_MIN_AGE_MS: i64 = 24 * 60 * 60 * 1000;

impl Storage {
    /// Retratos da pasta do perfil que nenhuma ficha (inclusive arquivada) usa e que têm mais de um dia.
    fn orphan_portrait_paths(&self, profile_id: &str, now: i64) -> Result<Vec<(std::path::PathBuf, u64)>> {
        let conn = self.profile_conn(profile_id)?;
        let mut stmt = conn.prepare(
            "SELECT json_extract(state_json, '$.portrait') FROM characters WHERE json_extract(state_json, '$.portrait') IS NOT NULL",
        )?;
        let used: std::collections::HashSet<String> =
            stmt.query_map([], |r| r.get::<_, String>(0))?.collect::<std::result::Result<_, _>>()?;
        let dir = self.profile_dir(profile_id)?.join("portraits");
        let Ok(entries) = std::fs::read_dir(&dir) else { return Ok(Vec::new()) };
        let mut out = Vec::new();
        for e in entries.flatten() {
            let name = e.file_name().to_string_lossy().into_owned();
            if parse_portrait_name(&name).is_err() || used.contains(&name) {
                continue;
            }
            let Ok(meta) = e.metadata() else { continue };
            let modified = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as i64)
                .unwrap_or(now);
            if now - modified >= ORPHAN_MIN_AGE_MS {
                out.push((e.path(), meta.len()));
            }
        }
        Ok(out)
    }

    /// Retratos sem uso de cada perfil (só perfis que têm algum).
    pub fn orphan_portraits(&self, now: i64) -> Result<Vec<OrphanPortraits>> {
        let mut out = Vec::new();
        for p in self.list_profiles(true)? {
            let files = self.orphan_portrait_paths(&p.id, now)?;
            if !files.is_empty() {
                out.push(OrphanPortraits {
                    profile_id: p.id,
                    files: files.len() as u64,
                    bytes: files.iter().map(|(_, b)| b).sum(),
                });
            }
        }
        Ok(out)
    }

    /// Move os retratos sem uso para `trash/retratos-<perfil>-<agora>/` (dá para recuperar à mão).
    /// Devolve quantos arquivos foram movidos.
    pub fn clean_orphan_portraits(&self, now: i64) -> Result<u64> {
        let mut moved = 0;
        for p in self.list_profiles(true)? {
            let files = self.orphan_portrait_paths(&p.id, now)?;
            if files.is_empty() {
                continue;
            }
            let trash = self.root().join("trash").join(format!("retratos-{}-{now}", p.id));
            std::fs::create_dir_all(&trash)?;
            for (path, _) in files {
                let name = path.file_name().expect("arquivo tem nome").to_owned();
                std::fs::rename(&path, trash.join(name))?;
                moved += 1;
            }
        }
        Ok(moved)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::storage::now_ms;

    #[test]
    fn orphans_are_old_unused_portraits_and_go_to_the_trash() {
        let (dir, s, p) = setup();
        let src = dir.path().join("r.png");
        std::fs::write(&src, PNG_1X1).unwrap();
        let used = s.import_portrait(&p, &src).unwrap();
        let unused = s.import_portrait(&p, &src).unwrap();
        let fresh = s.import_portrait(&p, &src).unwrap();
        let state = serde_json::json!({ "name": "A", "portrait": used });
        s.profile_conn(&p)
            .unwrap()
            .execute(
                "INSERT INTO characters (id, name, edition, summary_json, state_json, schema_version, revision, created_at, updated_at)
                 VALUES ('a', 'A', '2014', '{}', ?1, 1, 1, 1, 1)",
                [state.to_string()],
            )
            .unwrap();
        let dir_p = s.profile_dir(&p).unwrap().join("portraits");
        let old = std::time::SystemTime::now() - std::time::Duration::from_secs(2 * 24 * 3600);
        for n in [&used, &unused] {
            std::fs::File::options().write(true).open(dir_p.join(n)).unwrap().set_modified(old).unwrap();
        }
        let now = now_ms();
        let found = s.orphan_portraits(now).unwrap();
        assert_eq!(found, vec![OrphanPortraits { profile_id: p.clone(), files: 1, bytes: PNG_1X1.len() as u64 }]);

        assert_eq!(s.clean_orphan_portraits(now).unwrap(), 1);
        assert!(dir_p.join(&used).exists(), "o retrato em uso fica");
        assert!(dir_p.join(&fresh).exists(), "o recém-importado (criação em andamento) fica");
        assert!(!dir_p.join(&unused).exists());
        let trash = s.root().join("trash").join(format!("retratos-{p}-{now}")).join(&unused);
        assert!(trash.exists(), "foi para a lixeira, não apagado");
        assert!(s.orphan_portraits(now).unwrap().is_empty());
    }

    const PNG_1X1: &[u8] = &[
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
        0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
        0x0A, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D,
        0xB4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
    ];

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("data")).unwrap();
        let p = s.create_profile("Jogador", None).unwrap().id;
        (dir, s, p)
    }

    #[test]
    fn imports_by_content_and_reads_back_as_data_url() {
        let (dir, s, p) = setup();
        // Extensão enganosa: o tipo vem dos bytes, não do nome.
        let src = dir.path().join("retrato.jpeg");
        std::fs::write(&src, PNG_1X1).unwrap();
        let name = s.import_portrait(&p, &src).unwrap();
        assert!(name.ends_with(".png"));
        assert!(std::fs::read(&src).unwrap() == PNG_1X1, "original intacto");
        let url = s.read_portrait(&p, &name).unwrap();
        assert!(url.starts_with("data:image/png;base64,iVBORw0KGgo"));
    }

    #[test]
    fn rejects_non_images_and_oversized_files() {
        let (dir, s, p) = setup();
        let txt = dir.path().join("nota.png");
        std::fs::write(&txt, b"isto nao e imagem").unwrap();
        assert!(matches!(s.import_portrait(&p, &txt), Err(StorageError::Invalid(_))));

        let big = dir.path().join("grande.png");
        let f = std::fs::File::create(&big).unwrap();
        f.set_len(MAX_PORTRAIT_BYTES + 1).unwrap();
        assert!(matches!(s.import_portrait(&p, &big), Err(StorageError::Invalid(_))));
    }

    #[test]
    fn read_rejects_path_tricks() {
        let (_dir, s, p) = setup();
        for bad in ["../../app.db", "x.png", "11111111-1111-4111-8111-111111111111.exe", "a/b.png"] {
            assert!(matches!(s.read_portrait(&p, bad), Err(StorageError::Invalid(_))), "{bad}");
        }
        let missing = "11111111-1111-4111-8111-111111111111.png";
        assert!(matches!(s.read_portrait(&p, missing), Err(StorageError::NotFound(_))));
    }
}
