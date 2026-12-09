//! Reconhecimento de texto em páginas escaneadas (M28, prompt mestre §17), com o OCR que já vem
//! no Windows (`Windows.Media.Ocr`) — decisão do usuário (17/11/2026): nada a mais no instalador.
//!
//! A interface desenha a página do PDF numa imagem (pdf.js) e manda o PNG; aqui o Windows devolve
//! as palavras com a posição de cada uma, para a interface separar as colunas como faz com o texto
//! do PDF. Fora do Windows o recurso não existe e o app diz isso.

use serde::Serialize;

/// Palavra reconhecida, com a caixa em pixels da imagem (origem no canto de cima à esquerda).
#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct OcrWord {
    pub text: String,
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct OcrPage {
    /// Idioma usado pelo Windows (ex.: "pt-BR"; outro quando o português não está instalado).
    pub language: String,
    pub words: Vec<OcrWord>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct OcrStatus {
    pub available: bool,
    /// Idioma que será usado, se houver algum.
    pub language: Option<String>,
    /// O reconhecimento em português está instalado no Windows.
    pub portuguese: bool,
    /// Maior lado da imagem aceito pelo Windows, em pixels.
    pub max_dimension: u32,
}

#[cfg(windows)]
mod imp {
    use super::{OcrPage, OcrStatus, OcrWord};
    use windows::core::{Interface, HSTRING};
    use windows::Globalization::Language;
    use windows::Graphics::Imaging::{BitmapAlphaMode, BitmapDecoder, BitmapPixelFormat};
    use windows::Media::Ocr::OcrEngine;
    use windows::Storage::Streams::{DataWriter, InMemoryRandomAccessStream};
    use windows::Win32::System::WinRT::{RoInitialize, RO_INIT_MULTITHREADED};
    use windows_future::IAsyncOperation;

    const PORTUGUESE: [&str; 3] = ["pt-BR", "pt-PT", "pt"];

    fn init() {
        // A linha pode já estar iniciada (ou em outro modo): nos dois casos o WinRT funciona.
        let _ = unsafe { RoInitialize(RO_INIT_MULTITHREADED) };
    }

    /// Português se o Windows tiver; senão, os idiomas do usuário no Windows.
    fn engine() -> windows::core::Result<(OcrEngine, bool)> {
        for tag in PORTUGUESE {
            let lang = Language::CreateLanguage(&HSTRING::from(tag))?;
            if OcrEngine::IsLanguageSupported(&lang)? {
                return Ok((OcrEngine::TryCreateFromLanguage(&lang)?, true));
            }
        }
        Ok((OcrEngine::TryCreateFromUserProfileLanguages()?, false))
    }

    fn language_of(engine: &OcrEngine) -> String {
        engine
            .RecognizerLanguage()
            .and_then(|l| l.LanguageTag())
            .map(|t| t.to_string())
            .unwrap_or_default()
    }

    pub fn status() -> OcrStatus {
        init();
        let max_dimension = OcrEngine::MaxImageDimension().unwrap_or(0);
        match engine() {
            Ok((e, portuguese)) => OcrStatus {
                available: true,
                language: Some(language_of(&e)),
                portuguese,
                max_dimension,
            },
            Err(_) => OcrStatus { available: false, language: None, portuguese: false, max_dimension },
        }
    }

    pub fn recognize(png: &[u8]) -> Result<OcrPage, String> {
        init();
        let run = || -> windows::core::Result<OcrPage> {
            let stream = InMemoryRandomAccessStream::new()?;
            let writer = DataWriter::CreateDataWriter(&stream)?;
            writer.WriteBytes(png)?;
            let stored: IAsyncOperation<u32> = writer.StoreAsync()?.cast()?;
            stored.join()?;
            writer.FlushAsync()?.join()?;
            writer.DetachStream()?;
            stream.Seek(0)?;
            let decoder = BitmapDecoder::CreateAsync(&stream)?.join()?;
            let bitmap = decoder
                .GetSoftwareBitmapConvertedAsync(BitmapPixelFormat::Bgra8, BitmapAlphaMode::Premultiplied)?
                .join()?;
            let (engine, _) = engine()?;
            let result = engine.RecognizeAsync(&bitmap)?.join()?;
            let mut words = Vec::new();
            for line in result.Lines()? {
                for w in line.Words()? {
                    let r = w.BoundingRect()?;
                    words.push(OcrWord { text: w.Text()?.to_string(), x: r.X, y: r.Y, w: r.Width, h: r.Height });
                }
            }
            Ok(OcrPage { language: language_of(&engine), words })
        };
        run().map_err(|e| e.message().to_string())
    }
}

#[cfg(not(windows))]
mod imp {
    use super::{OcrPage, OcrStatus};

    pub fn status() -> OcrStatus {
        OcrStatus { available: false, language: None, portuguese: false, max_dimension: 0 }
    }

    pub fn recognize(_png: &[u8]) -> Result<OcrPage, String> {
        Err("o reconhecimento de texto usa o do Windows e só existe no app para Windows".into())
    }
}

/// Modo de teste (variável `DNDC_OCR_FAKE`, só nos testes ponta a ponta): finge um reconhecimento
/// que devolve as medidas do PNG recebido, para conferir no app de verdade que a página foi
/// desenhada e enviada. O reconhecimento em si é testado no Windows (`windows_reads_the_sample_image`).
fn fake() -> bool {
    std::env::var_os("DNDC_OCR_FAKE").is_some_and(|v| !v.is_empty())
}

/// Largura e altura de um PNG, lidas do cabeçalho IHDR.
pub fn png_size(png: &[u8]) -> Option<(u32, u32)> {
    if png.len() < 24 || &png[0..8] != b"\x89PNG\r\n\x1a\n" || &png[12..16] != b"IHDR" {
        return None;
    }
    let w = u32::from_be_bytes(png[16..20].try_into().ok()?);
    let h = u32::from_be_bytes(png[20..24].try_into().ok()?);
    Some((w, h))
}

pub fn status() -> OcrStatus {
    if fake() {
        return OcrStatus { available: true, language: Some("pt-BR".into()), portuguese: true, max_dimension: 4000 };
    }
    imp::status()
}

pub fn recognize(png: &[u8]) -> Result<OcrPage, String> {
    if fake() {
        let (w, h) = png_size(png).ok_or("a imagem recebida não é um PNG")?;
        let word = |text: String, x: f32| OcrWord { text, x, y: 100.0, w: 200.0, h: 40.0 };
        return Ok(OcrPage {
            language: "pt-BR".into(),
            words: vec![word("Imagem".into(), 100.0), word(format!("{w}x{h}"), 320.0)],
        });
    }
    imp::recognize(png)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Imagem de teste com texto em inglês e português, gerada para este teste (não vem de livro).
    const SAMPLE: &[u8] = include_bytes!("../tests/fixtures/ocr-amostra.png");

    #[cfg(windows)]
    #[test]
    fn windows_reads_the_sample_image() {
        let s = status();
        assert!(s.available, "o Windows do CI deveria ter algum idioma de OCR: {s:?}");
        let page = recognize(SAMPLE).expect("reconhecer a imagem");
        let text: String = page.words.iter().map(|w| w.text.as_str()).collect::<Vec<_>>().join(" ");
        assert!(text.contains("Companion"), "{text}");
        assert!(text.contains("8d6"), "{text}");
        assert!(page.words.iter().all(|w| w.w > 0.0 && w.h > 0.0));
        // Duas colunas: a palavra da direita começa depois do meio da imagem.
        let right = page.words.iter().find(|w| w.text.contains("Direita")).expect("coluna da direita");
        assert!(right.x > 600.0, "{right:?}");
    }

    #[test]
    fn reads_png_size() {
        assert_eq!(png_size(SAMPLE), Some((1200, 700)));
        assert_eq!(png_size(b"nada"), None);
    }

    #[cfg(not(windows))]
    #[test]
    fn outside_windows_ocr_is_reported_unavailable() {
        assert!(!status().available);
        assert!(recognize(SAMPLE).is_err());
    }
}
