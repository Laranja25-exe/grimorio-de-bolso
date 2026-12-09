//! Ficha em PDF (M24): grava o PDF gerado pela interface e prepara a cópia para imprimir.
//! O Rust não monta o PDF; só confere que é um PDF e grava de forma atômica.

use super::{Result, Storage, StorageError};
use std::path::{Path, PathBuf};

/// Limite de um PDF de ficha (com retrato), bem acima do normal (~100 KB).
const MAX_PDF: usize = 30 * 1024 * 1024;

fn decode(data_b64: &str) -> Result<Vec<u8>> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data_b64)
        .map_err(|_| StorageError::Invalid("PDF em formato inválido".into()))?;
    if bytes.len() > MAX_PDF {
        return Err(StorageError::Invalid("PDF grande demais".into()));
    }
    if !bytes.starts_with(b"%PDF-") {
        return Err(StorageError::Invalid("o conteúdo não é um PDF".into()));
    }
    Ok(bytes)
}

fn write_atomic(path: &Path, bytes: &[u8]) -> Result<()> {
    let tmp = path.with_extension("pdf.tmp");
    std::fs::write(&tmp, bytes)?;
    std::fs::rename(&tmp, path)?;
    Ok(())
}

/// Nome de arquivo seguro a partir do nome do personagem.
fn safe_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if c.is_alphanumeric() || c == ' ' || c == '-' || c == '_' { c } else { '_' })
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() { "ficha".into() } else { trimmed.chars().take(80).collect() }
}

impl Storage {
    /// Salva o PDF no caminho escolhido pelo jogador (precisa terminar em .pdf).
    pub fn write_pdf(&self, path: &Path, data_b64: &str) -> Result<()> {
        if path.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("pdf")) != Some(true) {
            return Err(StorageError::Invalid("o arquivo deve terminar em .pdf".into()));
        }
        write_atomic(path, &decode(data_b64)?)
    }

    /// Grava uma cópia para imprimir na pasta `impressao` do app (apagando as anteriores) e
    /// devolve o caminho. Quem abre o arquivo no leitor de PDF é o comando.
    pub fn write_print_copy(&self, name: &str, data_b64: &str) -> Result<PathBuf> {
        let bytes = decode(data_b64)?;
        let dir = self.root().join("impressao");
        if dir.exists() {
            for entry in std::fs::read_dir(&dir)?.flatten() {
                if entry.path().extension().and_then(|e| e.to_str()) == Some("pdf") {
                    let _ = std::fs::remove_file(entry.path());
                }
            }
        }
        std::fs::create_dir_all(&dir)?;
        let path = dir.join(format!("{}.pdf", safe_name(name)));
        write_atomic(&path, &bytes)?;
        Ok(path)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use base64::Engine;

    fn b64(b: &[u8]) -> String {
        base64::engine::general_purpose::STANDARD.encode(b)
    }

    #[test]
    fn grava_pdf_e_recusa_o_que_nao_e_pdf() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let out = dir.path().join("lia.pdf");
        s.write_pdf(&out, &b64(b"%PDF-1.3 teste")).unwrap();
        assert_eq!(std::fs::read(&out).unwrap(), b"%PDF-1.3 teste");
        assert!(s.write_pdf(&dir.path().join("lia.txt"), &b64(b"%PDF-1.3")).is_err());
        assert!(s.write_pdf(&out, &b64(b"<html>")).is_err());
        assert!(s.write_pdf(&out, "não é base64").is_err());
    }

    #[test]
    fn copia_para_imprimir_substitui_a_anterior() {
        let dir = tempfile::tempdir().unwrap();
        let (s, _) = Storage::open(dir.path()).unwrap();
        let a = s.write_print_copy("Lia", &b64(b"%PDF-a")).unwrap();
        let b = s.write_print_copy("Aldric/../x", &b64(b"%PDF-b")).unwrap();
        assert!(!a.exists());
        assert!(b.exists());
        assert_eq!(b.file_name().unwrap(), "Aldric____x.pdf");
        assert_eq!(b.parent().unwrap(), dir.path().join("impressao"));
    }
}
