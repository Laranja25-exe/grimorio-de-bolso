//! Proteção dos dados de um perfil (marco M32; prompt mestre §19). Decisões do usuário (18/11/2026):
//! senha ou PIN por perfil, opcional; código de recuperação; livros fora; bloqueio após 15 min parado.
//!
//! Como funciona:
//! - Cada perfil protegido tem uma **chave de dados** aleatória de 256 bits. O `profile.db` é
//!   criptografado pelo SQLCipher (AES-256) com ela; os retratos, pelo AES-256-GCM.
//! - A chave de dados nunca é gravada aberta. O `key.json` do perfil guarda duas cópias trancadas:
//!   1. pela **senha/PIN** (Argon2id → AES-256-GCM) e, no Windows, também pela conta do Windows
//!      (DPAPI): copiar os arquivos para outro computador não deixa adivinhar um PIN curto;
//!   2. pelo **código de recuperação** (24 caracteres, 120 bits, Argon2id → AES-256-GCM), que serve
//!      em qualquer computador — inclusive para abrir um backup restaurado em outro lugar.
//! - PIN não é criptografia: é só o segredo que destranca a chave; muitas tentativas erradas
//!   esperam cada vez mais.
//! - Esquecer a senha **e** perder o código = os dados do perfil não abrem mais. Não existe porta
//!   dos fundos (o app avisa isso ao ligar a proteção).

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce};
use argon2::{Algorithm, Argon2, Params, Version};
use base64::Engine;
use serde::{Deserialize, Serialize};
use zeroize::Zeroizing;

use super::db::{self, DbKey};
use super::{now_ms, Result, Storage, StorageError};

const B64: base64::engine::GeneralPurpose = base64::engine::general_purpose::STANDARD;
/// Arquivos criptografados (retratos) começam com esta marca, seguida do nonce de 12 bytes.
const FILE_MAGIC: &[u8; 8] = b"DNDCENC1";
const KEY_FILE: &str = "key.json";
const LOCK_FILE: &str = "lock-state.json";
const RECOVERY_ALPHABET: &[u8] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford: sem I, L, O, U

/// Chaves dos perfis destrancados, só na memória; zeradas ao trancar e ao fechar o app.
#[derive(Clone, Default)]
pub struct KeyRing(Arc<Mutex<HashMap<String, Zeroizing<DbKey>>>>);

impl std::fmt::Debug for KeyRing {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let n = self.0.lock().map(|m| m.len()).unwrap_or(0);
        write!(f, "KeyRing({n} perfis destrancados)")
    }
}

impl KeyRing {
    fn get(&self, id: &str) -> Option<Zeroizing<DbKey>> {
        self.0.lock().ok()?.get(id).cloned()
    }
    fn put(&self, id: &str, key: Zeroizing<DbKey>) {
        if let Ok(mut m) = self.0.lock() {
            m.insert(id.to_string(), key);
        }
    }
    fn remove(&self, id: &str) {
        if let Ok(mut m) = self.0.lock() {
            m.remove(id); // Zeroizing zera a memória ao sair
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum SecretKind {
    Password,
    Pin,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct KdfParams {
    m_kib: u32,
    t: u32,
    p: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Wrapped {
    salt: String,
    nonce: String,
    ciphertext: String,
    /// A cópia trancada pela senha também passou pela DPAPI (conta do Windows).
    #[serde(default)]
    dpapi: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct KeyFile {
    version: u32,
    kind: SecretKind,
    kdf: KdfParams,
    secret: Wrapped,
    recovery: Wrapped,
    created_at: i64,
    updated_at: i64,
}

/// O que a interface precisa saber (sem nada secreto).
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProtectionStatus {
    pub protected: bool,
    pub kind: Option<SecretKind>,
    pub locked: bool,
    /// Tentativas erradas seguidas e até quando esperar (ms desde 1970), se for o caso.
    pub failures: u32,
    pub wait_until: Option<i64>,
    /// A senha só funciona nesta conta do Windows (o código de recuperação, em qualquer lugar).
    pub tied_to_windows: bool,
}

/// Resultado de ligar a proteção ou gerar um código novo: o código aparece UMA vez.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecoveryCode {
    pub code: String,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct LockState {
    failures: u32,
    wait_until: Option<i64>,
}

fn kdf() -> KdfParams {
    // 64 MiB, 3 passagens: ~0,3–0,5 s num PC comum. Nos testes, leve.
    if cfg!(test) {
        KdfParams { m_kib: 256, t: 1, p: 1 }
    } else {
        KdfParams { m_kib: 64 * 1024, t: 3, p: 1 }
    }
}

fn random<const N: usize>() -> Result<[u8; N]> {
    let mut b = [0u8; N];
    getrandom::fill(&mut b).map_err(|e| StorageError::Invalid(format!("sem fonte de aleatoriedade: {e}")))?;
    Ok(b)
}

fn derive(secret: &[u8], salt: &[u8], p: &KdfParams) -> Result<Zeroizing<DbKey>> {
    let params = Params::new(p.m_kib, p.t, p.p, Some(32)).map_err(|e| StorageError::Invalid(e.to_string()))?;
    let mut out = Zeroizing::new([0u8; 32]);
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(secret, salt, out.as_mut())
        .map_err(|e| StorageError::Invalid(e.to_string()))?;
    Ok(out)
}

fn seal(key: &DbKey, plain: &[u8]) -> Result<([u8; 12], Vec<u8>)> {
    let nonce = random::<12>()?;
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| StorageError::Invalid(e.to_string()))?;
    let ct = cipher
        .encrypt(Nonce::from_slice(&nonce), plain)
        .map_err(|_| StorageError::Invalid("falha ao criptografar".into()))?;
    Ok((nonce, ct))
}

fn unseal(key: &DbKey, nonce: &[u8], ct: &[u8]) -> Option<Zeroizing<Vec<u8>>> {
    if nonce.len() != 12 {
        return None;
    }
    let cipher = Aes256Gcm::new_from_slice(key).ok()?;
    cipher.decrypt(Nonce::from_slice(nonce), ct).ok().map(Zeroizing::new)
}

// ───────────────────────────── DPAPI (conta do Windows) ─────────────────────────────

#[cfg(windows)]
mod dpapi {
    use windows::core::PCWSTR;
    use windows::Win32::Foundation::{LocalFree, HLOCAL};
    use windows::Win32::Security::Cryptography::{
        CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
    };

    fn run(data: &[u8], protect: bool) -> Option<Vec<u8>> {
        let input = CRYPT_INTEGER_BLOB { cbData: data.len() as u32, pbData: data.as_ptr() as *mut u8 };
        let mut output = CRYPT_INTEGER_BLOB::default();
        // SAFETY: os blobs apontam para memória válida durante a chamada; a saída é liberada com LocalFree.
        unsafe {
            let ok = if protect {
                CryptProtectData(&input, PCWSTR::null(), None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut output)
            } else {
                CryptUnprotectData(&input, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut output)
            };
            if ok.is_err() || output.pbData.is_null() {
                return None;
            }
            let out = std::slice::from_raw_parts(output.pbData, output.cbData as usize).to_vec();
            let _ = LocalFree(Some(HLOCAL(output.pbData as *mut core::ffi::c_void)));
            Some(out)
        }
    }
    pub fn protect(data: &[u8]) -> Option<Vec<u8>> {
        run(data, true)
    }
    pub fn unprotect(data: &[u8]) -> Option<Vec<u8>> {
        run(data, false)
    }
}

#[cfg(not(windows))]
mod dpapi {
    // Fora do Windows (desenvolvimento e testes) não há DPAPI: a cópia fica só com a senha.
    pub fn protect(_data: &[u8]) -> Option<Vec<u8>> {
        None
    }
    pub fn unprotect(_data: &[u8]) -> Option<Vec<u8>> {
        None
    }
}

// ───────────────────────────── Segredos ─────────────────────────────

/// Confere a senha/PIN escolhidos (o app não guarda nem registra o segredo).
fn validate_secret(kind: SecretKind, secret: &str) -> Result<()> {
    match kind {
        SecretKind::Pin if !(6..=12).contains(&secret.len()) || !secret.chars().all(|c| c.is_ascii_digit()) => {
            Err(StorageError::Invalid("o PIN deve ter de 6 a 12 números".into()))
        }
        SecretKind::Password if secret.chars().count() < 8 => {
            Err(StorageError::Invalid("a senha deve ter pelo menos 8 caracteres".into()))
        }
        _ if secret.len() > 256 => Err(StorageError::Invalid("segredo longo demais".into())),
        _ => Ok(()),
    }
}

fn new_recovery_code() -> Result<Zeroizing<String>> {
    let bytes = Zeroizing::new(random::<24>()?);
    let mut code = Zeroizing::new(String::with_capacity(29));
    for (i, b) in bytes.iter().enumerate() {
        if i > 0 && i % 4 == 0 {
            code.push('-');
        }
        code.push(RECOVERY_ALPHABET[(*b as usize) % RECOVERY_ALPHABET.len()] as char);
    }
    Ok(code)
}

/// "abcd efgh-…" → "ABCDEFGH…"; O→0 e I/L→1 (quem copia à mão confunde).
fn normalize_recovery(code: &str) -> Zeroizing<String> {
    Zeroizing::new(
        code.chars()
            .filter(|c| c.is_ascii_alphanumeric())
            .map(|c| match c.to_ascii_uppercase() {
                'O' => '0',
                'I' | 'L' => '1',
                c => c,
            })
            .collect(),
    )
}

fn wrap(dek: &DbKey, secret: &[u8], params: &KdfParams, use_dpapi: bool) -> Result<Wrapped> {
    let salt = random::<16>()?;
    let kek = derive(secret, &salt, params)?;
    let (nonce, mut ct) = seal(&kek, dek)?;
    let mut dpapi = false;
    if use_dpapi {
        if let Some(p) = dpapi::protect(&ct) {
            ct = p;
            dpapi = true;
        }
    }
    Ok(Wrapped { salt: B64.encode(salt), nonce: B64.encode(nonce), ciphertext: B64.encode(ct), dpapi })
}

fn unwrap_key(w: &Wrapped, secret: &[u8], params: &KdfParams) -> Option<Zeroizing<DbKey>> {
    let salt = B64.decode(&w.salt).ok()?;
    let nonce = B64.decode(&w.nonce).ok()?;
    let mut ct = B64.decode(&w.ciphertext).ok()?;
    if w.dpapi {
        ct = dpapi::unprotect(&ct)?;
    }
    let kek = derive(secret, &salt, params).ok()?;
    let plain = unseal(&kek, &nonce, &ct)?;
    let mut key = Zeroizing::new([0u8; 32]);
    if plain.len() != 32 {
        return None;
    }
    key.copy_from_slice(&plain);
    Some(key)
}

/// Retrato (ou outro arquivo) criptografado com a chave do perfil.
pub fn encrypt_file_bytes(key: &DbKey, plain: &[u8]) -> Result<Vec<u8>> {
    let (nonce, ct) = seal(key, plain)?;
    let mut out = Vec::with_capacity(FILE_MAGIC.len() + 12 + ct.len());
    out.extend_from_slice(FILE_MAGIC);
    out.extend_from_slice(&nonce);
    out.extend_from_slice(&ct);
    Ok(out)
}

pub fn is_encrypted_file(bytes: &[u8]) -> bool {
    bytes.starts_with(FILE_MAGIC)
}

pub fn decrypt_file_bytes(key: &DbKey, bytes: &[u8]) -> Result<Zeroizing<Vec<u8>>> {
    if !is_encrypted_file(bytes) || bytes.len() < FILE_MAGIC.len() + 12 {
        return Err(StorageError::Integrity("arquivo criptografado inválido".into()));
    }
    let (nonce, ct) = bytes[FILE_MAGIC.len()..].split_at(12);
    unseal(key, nonce, ct).ok_or_else(|| StorageError::Integrity("arquivo criptografado alterado ou de outra chave".into()))
}

// ───────────────────────────── Storage ─────────────────────────────

impl Storage {
    fn key_file_path(&self, profile_id: &str) -> Result<PathBuf> {
        Ok(self.profile_dir(profile_id)?.join(KEY_FILE))
    }

    fn read_key_file(&self, profile_id: &str) -> Result<Option<KeyFile>> {
        let path = self.key_file_path(profile_id)?;
        match std::fs::read(&path) {
            Ok(raw) => Ok(Some(serde_json::from_slice(&raw).map_err(|_| StorageError::Integrity("key.json ilegível".into()))?)),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e.into()),
        }
    }

    fn write_key_file(&self, profile_id: &str, kf: &KeyFile) -> Result<()> {
        let path = self.key_file_path(profile_id)?;
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, serde_json::to_vec_pretty(kf)?)?;
        std::fs::rename(&tmp, &path)?;
        Ok(())
    }

    pub fn is_protected(&self, profile_id: &str) -> Result<bool> {
        Ok(self.key_file_path(profile_id)?.exists())
    }

    /// Chave do perfil para abrir o banco: `None` se não é protegido; erro "locked" se está trancado.
    pub(super) fn profile_key(&self, profile_id: &str) -> Result<Option<Zeroizing<DbKey>>> {
        if !self.is_protected(profile_id)? {
            return Ok(None);
        }
        let id = super::parse_uuid(profile_id)?;
        self.keys.get(&id).map(Some).ok_or(StorageError::Locked)
    }

    fn lock_state(&self, profile_id: &str) -> Result<LockState> {
        let path = self.profile_dir(profile_id)?.join(LOCK_FILE);
        Ok(std::fs::read(&path).ok().and_then(|r| serde_json::from_slice(&r).ok()).unwrap_or_default())
    }

    fn save_lock_state(&self, profile_id: &str, st: &LockState) -> Result<()> {
        let path = self.profile_dir(profile_id)?.join(LOCK_FILE);
        std::fs::write(path, serde_json::to_vec(st)?)?;
        Ok(())
    }

    pub fn protection_status(&self, profile_id: &str) -> Result<ProtectionStatus> {
        super::profiles::get(&self.app_conn()?, profile_id)?;
        let kf = self.read_key_file(profile_id)?;
        let st = self.lock_state(profile_id)?;
        let id = super::parse_uuid(profile_id)?;
        Ok(ProtectionStatus {
            protected: kf.is_some(),
            kind: kf.as_ref().map(|k| k.kind),
            locked: kf.is_some() && self.keys.get(&id).is_none(),
            failures: st.failures,
            wait_until: st.wait_until.filter(|w| *w > now_ms()),
            tied_to_windows: kf.as_ref().map(|k| k.secret.dpapi).unwrap_or(false),
        })
    }

    /// Liga a proteção: criptografa o banco, os retratos e os backups automáticos do perfil.
    /// Devolve o código de recuperação (mostrado uma única vez).
    pub fn protection_enable(&self, profile_id: &str, kind: SecretKind, secret: &str) -> Result<RecoveryCode> {
        validate_secret(kind, secret)?;
        if self.is_protected(profile_id)? {
            return Err(StorageError::AlreadyExists("o perfil já está protegido".into()));
        }
        let id = super::parse_uuid(profile_id)?;
        // Garante o banco na versão atual antes de converter (migra sem chave, com backup).
        drop(self.profile_conn(&id)?);
        let dek = Zeroizing::new(random::<32>()?);
        let code = new_recovery_code()?;
        let params = kdf();
        let now = now_ms();
        let kf = KeyFile {
            version: 1,
            kind,
            secret: wrap(&dek, secret.as_bytes(), &params, true)?,
            recovery: wrap(&dek, normalize_recovery(&code).as_bytes(), &params, false)?,
            kdf: params,
            created_at: now,
            updated_at: now,
        };
        let dir = self.profile_dir(&id)?;
        let key_json = serde_json::to_vec_pretty(&kf)?;
        self.convert_profile_files(&dir, None, Some(&dek), Some(&key_json))?;
        self.write_key_file(&id, &kf)?;
        self.keys.put(&id, dek);
        self.save_lock_state(&id, &LockState::default())?;
        log::info!("proteção ligada no perfil {id} ({kind:?})");
        Ok(RecoveryCode { code: code.to_string() })
    }

    fn register_failure(&self, profile_id: &str) -> Result<()> {
        let mut st = self.lock_state(profile_id)?;
        st.failures += 1;
        // Depois de 5 erros seguidos: 30 s, 1 min, 2 min… até 15 min.
        if st.failures >= 5 {
            let secs = (30u64 << (st.failures - 5).min(5)).min(15 * 60);
            st.wait_until = Some(now_ms() + secs as i64 * 1000);
        }
        self.save_lock_state(profile_id, &st)
    }

    fn check_wait(&self, profile_id: &str) -> Result<()> {
        if let Some(w) = self.lock_state(profile_id)?.wait_until {
            if w > now_ms() {
                return Err(StorageError::Invalid(format!(
                    "muitas tentativas erradas; tente de novo em {} s",
                    (w - now_ms() + 999) / 1000
                )));
            }
        }
        Ok(())
    }

    /// Destranca com a senha/PIN.
    pub fn protection_unlock(&self, profile_id: &str, secret: &str) -> Result<ProtectionStatus> {
        let id = super::parse_uuid(profile_id)?;
        let kf = self.read_key_file(&id)?.ok_or_else(|| StorageError::Invalid("o perfil não é protegido".into()))?;
        self.check_wait(&id)?;
        match unwrap_key(&kf.secret, secret.as_bytes(), &kf.kdf) {
            Some(dek) => {
                self.keys.put(&id, dek);
                self.save_lock_state(&id, &LockState::default())?;
                drop(self.profile_conn(&id)?); // confere a chave e migra o banco, se preciso
                self.protection_status(&id)
            }
            None => {
                self.register_failure(&id)?;
                if kf.secret.dpapi && dpapi::unprotect(&B64.decode(&kf.secret.ciphertext).unwrap_or_default()).is_none() {
                    return Err(StorageError::WrongSecret(
                        "a senha deste perfil só funciona na conta do Windows onde foi criada; use o código de recuperação"
                            .into(),
                    ));
                }
                Err(StorageError::WrongSecret("senha ou PIN incorreto".into()))
            }
        }
    }

    /// Destranca com o código de recuperação e troca a senha/PIN (o código continua o mesmo).
    pub fn protection_recover(&self, profile_id: &str, code: &str, kind: SecretKind, new_secret: &str) -> Result<ProtectionStatus> {
        validate_secret(kind, new_secret)?;
        let id = super::parse_uuid(profile_id)?;
        let mut kf = self.read_key_file(&id)?.ok_or_else(|| StorageError::Invalid("o perfil não é protegido".into()))?;
        self.check_wait(&id)?;
        let Some(dek) = unwrap_key(&kf.recovery, normalize_recovery(code).as_bytes(), &kf.kdf) else {
            self.register_failure(&id)?;
            return Err(StorageError::WrongSecret("código de recuperação incorreto".into()));
        };
        kf.kind = kind;
        kf.secret = wrap(&dek, new_secret.as_bytes(), &kf.kdf, true)?;
        kf.updated_at = now_ms();
        self.write_key_file(&id, &kf)?;
        self.keys.put(&id, dek);
        self.save_lock_state(&id, &LockState::default())?;
        drop(self.profile_conn(&id)?);
        log::info!("perfil {id} destrancado com o código de recuperação; senha trocada");
        self.protection_status(&id)
    }

    pub fn protection_lock(&self, profile_id: &str) -> Result<()> {
        let id = super::parse_uuid(profile_id)?;
        self.keys.remove(&id);
        Ok(())
    }

    /// Tranca todos os perfis (ao fechar o app, por exemplo).
    pub fn protection_lock_all(&self) {
        if let Ok(mut m) = self.keys.0.lock() {
            m.clear();
        }
    }

    /// Troca a senha/PIN (pede a atual).
    pub fn protection_change(&self, profile_id: &str, current: &str, kind: SecretKind, new_secret: &str) -> Result<()> {
        validate_secret(kind, new_secret)?;
        let id = super::parse_uuid(profile_id)?;
        let mut kf = self.read_key_file(&id)?.ok_or_else(|| StorageError::Invalid("o perfil não é protegido".into()))?;
        self.check_wait(&id)?;
        let Some(dek) = unwrap_key(&kf.secret, current.as_bytes(), &kf.kdf) else {
            self.register_failure(&id)?;
            return Err(StorageError::WrongSecret("senha ou PIN atual incorreto".into()));
        };
        kf.kind = kind;
        kf.secret = wrap(&dek, new_secret.as_bytes(), &kf.kdf, true)?;
        kf.updated_at = now_ms();
        self.write_key_file(&id, &kf)?;
        self.keys.put(&id, dek);
        Ok(())
    }

    /// Gera um código de recuperação novo (o antigo deixa de valer). Pede a senha/PIN.
    pub fn protection_new_recovery(&self, profile_id: &str, current: &str) -> Result<RecoveryCode> {
        let id = super::parse_uuid(profile_id)?;
        let mut kf = self.read_key_file(&id)?.ok_or_else(|| StorageError::Invalid("o perfil não é protegido".into()))?;
        self.check_wait(&id)?;
        let Some(dek) = unwrap_key(&kf.secret, current.as_bytes(), &kf.kdf) else {
            self.register_failure(&id)?;
            return Err(StorageError::WrongSecret("senha ou PIN incorreto".into()));
        };
        let code = new_recovery_code()?;
        kf.recovery = wrap(&dek, normalize_recovery(&code).as_bytes(), &kf.kdf, false)?;
        kf.updated_at = now_ms();
        self.write_key_file(&id, &kf)?;
        Ok(RecoveryCode { code: code.to_string() })
    }

    /// Desliga a proteção: volta o banco, os retratos e os backups automáticos para sem criptografia.
    pub fn protection_disable(&self, profile_id: &str, current: &str) -> Result<()> {
        let id = super::parse_uuid(profile_id)?;
        let kf = self.read_key_file(&id)?.ok_or_else(|| StorageError::Invalid("o perfil não é protegido".into()))?;
        self.check_wait(&id)?;
        let Some(dek) = unwrap_key(&kf.secret, current.as_bytes(), &kf.kdf) else {
            self.register_failure(&id)?;
            return Err(StorageError::WrongSecret("senha ou PIN incorreto".into()));
        };
        let dir = self.profile_dir(&id)?;
        self.convert_profile_files(&dir, Some(&dek), None, None)?;
        std::fs::remove_file(self.key_file_path(&id)?)?;
        self.keys.remove(&id);
        let _ = std::fs::remove_file(dir.join(LOCK_FILE));
        log::info!("proteção desligada no perfil {id}");
        Ok(())
    }

    /// Troca a criptografia de tudo o que é do perfil: banco, retratos, backups pré-migração e
    /// backups automáticos locais. Cada arquivo é convertido numa cópia conferida e só então
    /// substitui o original (nada fica pela metade).
    fn convert_profile_files(
        &self,
        dir: &Path,
        from: Option<&DbKey>,
        to: Option<&DbKey>,
        key_json: Option<&[u8]>,
    ) -> Result<()> {
        let id = dir.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        // 1. O banco principal (sem WAL pendente: a conversão lê tudo pelo SQLite).
        convert_db_file(&dir.join("profile.db"), from, to)?;
        // 2. Retratos.
        convert_files_in(&dir.join("portraits"), from, to)?;
        // 3. Backups pré-migração (profiles/<id>/backups/*.db).
        let pre = dir.join("backups");
        if pre.is_dir() {
            for e in std::fs::read_dir(&pre)? {
                let p = e?.path();
                if p.extension().and_then(|x| x.to_str()) == Some("db") {
                    convert_db_file(&p, from, to)?;
                }
            }
        }
        // 4. Backups automáticos locais (as cópias em pendrive/HD e os manuais ficam como estão).
        let auto = self.root().join("auto-backups").join(&id);
        if auto.is_dir() {
            for e in std::fs::read_dir(&auto)? {
                let folder = e?.path();
                if folder.join("manifest.json").exists() {
                    convert_db_file(&folder.join("profile.db"), from, to)?;
                    convert_files_in(&folder.join("portraits"), from, to)?;
                    super::backup::reseal_folder(&folder, key_json, to)?;
                }
            }
        }
        Ok(())
    }
}

/// Converte um banco no lugar: cópia com a nova criptografia → confere → troca.
fn convert_db_file(path: &Path, from: Option<&DbKey>, to: Option<&DbKey>) -> Result<()> {
    if !path.exists() {
        return Ok(());
    }
    // Junta o WAL ao arquivo antes (a conexão é fechada ao sair do bloco).
    {
        let conn = rusqlite::Connection::open(path)?;
        if let Some(k) = from {
            db::apply_key(&conn, k)?;
        }
        conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);")?;
    }
    let tmp = path.with_extension("db.converting");
    let _ = std::fs::remove_file(&tmp);
    db::rekey_copy(path, from, &tmp, to)?;
    for ext in ["db-wal", "db-shm"] {
        let _ = std::fs::remove_file(path.with_extension(ext));
    }
    std::fs::rename(&tmp, path)?;
    Ok(())
}

fn convert_files_in(dir: &Path, from: Option<&DbKey>, to: Option<&DbKey>) -> Result<()> {
    if !dir.is_dir() {
        return Ok(());
    }
    for e in std::fs::read_dir(dir)? {
        let path = e?.path();
        if !path.is_file() || path.extension().and_then(|x| x.to_str()) == Some("tmp") {
            continue;
        }
        let bytes = std::fs::read(&path)?;
        let plain: Zeroizing<Vec<u8>> = match (from, is_encrypted_file(&bytes)) {
            (Some(k), true) => decrypt_file_bytes(k, &bytes)?,
            _ => Zeroizing::new(bytes),
        };
        let out = match to {
            Some(k) => encrypt_file_bytes(k, &plain)?,
            None => plain.to_vec(),
        };
        let tmp = path.with_extension("converting.tmp");
        std::fs::write(&tmp, &out)?;
        std::fs::rename(&tmp, &path)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::storage::characters::SaveCharacter;
    use serde_json::json;

    const ID: &str = "11111111-1111-4111-8111-111111111111";
    const PNG: &[u8] = b"\x89PNG\r\n\x1a\nretrato-de-teste";

    fn setup() -> (tempfile::TempDir, Storage, String) {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path().join("data")).unwrap();
        let p = s.create_profile("Mesa de sábado", None).unwrap().id;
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
        (dir, s, p)
    }

    fn add_portrait(s: &Storage, p: &str, dir: &tempfile::TempDir) -> String {
        let src = dir.path().join("foto.png");
        std::fs::write(&src, PNG).unwrap();
        s.import_portrait(p, &src).unwrap()
    }

    fn file_has(path: &Path, needle: &[u8]) -> bool {
        let b = std::fs::read(path).unwrap();
        b.windows(needle.len()).any(|w| w == needle)
    }

    #[test]
    fn segredos_validados() {
        assert!(validate_secret(SecretKind::Pin, "12345").is_err());
        assert!(validate_secret(SecretKind::Pin, "12a456").is_err());
        assert!(validate_secret(SecretKind::Pin, "123456").is_ok());
        assert!(validate_secret(SecretKind::Password, "curta").is_err());
        assert!(validate_secret(SecretKind::Password, "uma senha boa").is_ok());
    }

    #[test]
    fn codigo_de_recuperacao_tem_24_caracteres_e_aceita_digitacao_solta() {
        let c = new_recovery_code().unwrap();
        assert_eq!(c.len(), 29);
        assert_eq!(c.split('-').count(), 6);
        assert!(c.chars().all(|ch| ch == '-' || RECOVERY_ALPHABET.contains(&(ch as u8))));
        let solto = c.to_lowercase().replace('-', " ").replace('0', "o");
        assert_eq!(*normalize_recovery(&solto), c.replace('-', ""));
    }

    #[test]
    fn ligar_criptografa_banco_e_retrato_e_trancar_bloqueia() {
        let (dir, s, p) = setup();
        let portrait = add_portrait(&s, &p, &dir);
        let pdir = s.profile_dir(&p).unwrap();
        assert!(file_has(&pdir.join("profile.db"), b"Aldric"));

        let code = s.protection_enable(&p, SecretKind::Pin, "246810").unwrap().code;
        assert_eq!(code.len(), 29);
        // Nada legível em disco.
        assert!(!file_has(&pdir.join("profile.db"), b"Aldric"));
        assert!(!file_has(&pdir.join("profile.db"), b"SQLite format 3"));
        assert!(is_encrypted_file(&std::fs::read(pdir.join("portraits").join(&portrait)).unwrap()));
        assert!(!file_has(&pdir.join(KEY_FILE), b"246810"));
        // Destrancado logo depois de ligar: tudo funciona.
        assert_eq!(s.get_character(&p, ID).unwrap().state["name"], "Aldric");
        assert!(s.read_portrait(&p, &portrait).unwrap().starts_with("data:image/png;base64,"));
        let st = s.protection_status(&p).unwrap();
        assert!(st.protected && !st.locked && st.kind == Some(SecretKind::Pin));

        s.protection_lock(&p).unwrap();
        assert!(matches!(s.get_character(&p, ID), Err(StorageError::Locked)));
        assert!(matches!(s.read_portrait(&p, &portrait), Err(StorageError::Locked)));
        assert!(s.protection_status(&p).unwrap().locked);

        assert!(matches!(s.protection_unlock(&p, "000000"), Err(StorageError::WrongSecret(_))));
        s.protection_unlock(&p, "246810").unwrap();
        assert_eq!(s.get_character(&p, ID).unwrap().state["name"], "Aldric");
        assert_eq!(s.protection_status(&p).unwrap().failures, 0);
    }

    #[test]
    fn outros_perfis_e_um_storage_novo_nao_herdam_a_chave() {
        let (_dir, s, p) = setup();
        let q = s.create_profile("Outro", None).unwrap().id;
        s.protection_enable(&p, SecretKind::Password, "senha comprida").unwrap();
        assert!(s.list_characters(&q, false).unwrap().is_empty());
        // Reabrir o app = tudo trancado de novo.
        let (s2, _) = Storage::open(s.root().to_path_buf()).unwrap();
        assert!(matches!(s2.list_characters(&p, false), Err(StorageError::Locked)));
        s2.protection_unlock(&p, "senha comprida").unwrap();
        assert_eq!(s2.list_characters(&p, false).unwrap().len(), 1);
    }

    #[test]
    fn codigo_de_recuperacao_abre_e_troca_a_senha() {
        let (_dir, s, p) = setup();
        let code = s.protection_enable(&p, SecretKind::Pin, "135790").unwrap().code;
        s.protection_lock(&p).unwrap();
        assert!(s.protection_recover(&p, "AAAA-AAAA-AAAA-AAAA-AAAA-AAAA", SecretKind::Pin, "111222").is_err());
        s.protection_recover(&p, &code.to_lowercase(), SecretKind::Password, "nova senha longa").unwrap();
        assert_eq!(s.list_characters(&p, false).unwrap().len(), 1);
        s.protection_lock(&p).unwrap();
        assert!(s.protection_unlock(&p, "135790").is_err());
        s.protection_unlock(&p, "nova senha longa").unwrap();
        // O mesmo código continua valendo.
        s.protection_lock(&p).unwrap();
        s.protection_recover(&p, &code, SecretKind::Pin, "999888").unwrap();
    }

    #[test]
    fn trocar_senha_novo_codigo_e_desligar() {
        let (dir, s, p) = setup();
        let portrait = add_portrait(&s, &p, &dir);
        let old = s.protection_enable(&p, SecretKind::Pin, "123123").unwrap().code;
        assert!(s.protection_change(&p, "999999", SecretKind::Pin, "456456").is_err());
        s.protection_change(&p, "123123", SecretKind::Pin, "456456").unwrap();
        let new = s.protection_new_recovery(&p, "456456").unwrap().code;
        assert_ne!(old, new);
        s.protection_lock(&p).unwrap();
        assert!(s.protection_recover(&p, &old, SecretKind::Pin, "777777").is_err());
        s.protection_unlock(&p, "456456").unwrap();

        assert!(s.protection_disable(&p, "000000").is_err());
        s.protection_disable(&p, "456456").unwrap();
        let pdir = s.profile_dir(&p).unwrap();
        assert!(!pdir.join(KEY_FILE).exists());
        assert!(file_has(&pdir.join("profile.db"), b"SQLite format 3"));
        assert_eq!(std::fs::read(pdir.join("portraits").join(&portrait)).unwrap(), PNG);
        assert_eq!(s.list_characters(&p, false).unwrap().len(), 1);
        assert!(!s.protection_status(&p).unwrap().protected);
    }

    #[test]
    fn muitas_tentativas_erradas_fazem_esperar() {
        let (_dir, s, p) = setup();
        s.protection_enable(&p, SecretKind::Pin, "123456").unwrap();
        s.protection_lock(&p).unwrap();
        for _ in 0..5 {
            let _ = s.protection_unlock(&p, "000000");
        }
        let st = s.protection_status(&p).unwrap();
        assert_eq!(st.failures, 5);
        assert!(st.wait_until.is_some());
        // Nem a senha certa entra durante a espera.
        assert!(matches!(s.protection_unlock(&p, "123456"), Err(StorageError::Invalid(_))));
    }

    #[test]
    fn backups_de_perfil_protegido_vao_criptografados_e_restauram_trancados() {
        let (dir, s, p) = setup();
        let portrait = add_portrait(&s, &p, &dir);
        // Um backup automático feito ANTES de ligar a proteção também é convertido.
        let before = s.run_auto_backup(&p, 0, true).unwrap().local.unwrap();
        let before = Path::new(&before.folder).to_path_buf();
        assert!(file_has(&before.join("profile.db"), b"Aldric"));

        let code = s.protection_enable(&p, SecretKind::Pin, "424242").unwrap().code;
        assert!(!file_has(&before.join("profile.db"), b"Aldric"));
        let m = s.verify_backup(&before).unwrap();
        assert!(m.encrypted && m.format_version == 2);

        let dest = dir.path().join("pendrive");
        std::fs::create_dir_all(&dest).unwrap();
        let r = s.backup_profile(&p, &dest).unwrap();
        let folder = Path::new(&r.folder);
        assert!(folder.join(KEY_FILE).exists());
        assert!(!file_has(&folder.join("profile.db"), b"Aldric"));
        assert!(is_encrypted_file(&std::fs::read(folder.join("portraits").join(&portrait)).unwrap()));
        assert!(s.verify_backup(folder).unwrap().encrypted);

        // Restaurar = perfil novo, trancado; abre com o código de recuperação.
        let restored = s.restore_profile(folder).unwrap();
        assert!(s.protection_status(&restored.id).unwrap().locked);
        assert!(matches!(s.list_characters(&restored.id, false), Err(StorageError::Locked)));
        s.protection_recover(&restored.id, &code, SecretKind::Pin, "515151").unwrap();
        assert_eq!(s.list_characters(&restored.id, false).unwrap().len(), 1);
        assert!(s.read_portrait(&restored.id, &portrait).is_ok());

        // Desligar devolve os backups automáticos ao formato 1, legíveis.
        s.protection_disable(&p, "424242").unwrap();
        let m = s.verify_backup(&before).unwrap();
        assert!(!m.encrypted && m.format_version == 1);
        assert!(!before.join(KEY_FILE).exists());
    }

    #[test]
    fn arquivo_criptografado_detecta_alteracao_e_chave_errada() {
        let k1 = [7u8; 32];
        let k2 = [8u8; 32];
        let mut enc = encrypt_file_bytes(&k1, b"conteudo").unwrap();
        assert_eq!(&*decrypt_file_bytes(&k1, &enc).unwrap(), b"conteudo");
        assert!(decrypt_file_bytes(&k2, &enc).is_err());
        let last = enc.len() - 1;
        enc[last] ^= 1;
        assert!(decrypt_file_bytes(&k1, &enc).is_err());
    }

    #[test]
    fn diagnostico_mostra_perfil_trancado_sem_falhar() {
        let (_dir, s, p) = setup();
        s.protection_enable(&p, SecretKind::Pin, "123456").unwrap();
        s.protection_lock(&p).unwrap();
        let d = s.diagnose().unwrap();
        let db = d.databases.iter().find(|d| d.profile_id.as_deref() == Some(p.as_str())).unwrap();
        assert_eq!(db.integrity, "locked");
    }
}
