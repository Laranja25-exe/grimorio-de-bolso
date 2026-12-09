//! Logs com censura de segredos (prompt mestre §26: nunca registrar senhas, chaves ou credenciais).
//! A censura é aplicada a TODA mensagem antes de ir para o arquivo, como rede de segurança — o código
//! também não deve registrar esses dados em primeiro lugar.

use std::sync::OnceLock;

use regex::Regex;

fn patterns() -> &'static [Regex] {
    static PATTERNS: OnceLock<Vec<Regex>> = OnceLock::new();
    PATTERNS.get_or_init(|| {
        [
            // chave=valor / chave: valor para nomes sensíveis
            r#"(?i)\b(password|senha|passphrase|pin|secret|segredo|token|api[_-]?key|chave|key)\b(\s*["']?\s*[:=]\s*["']?)([^\s"',;}]+)"#,
            // cabeçalho de autorização: censura o resto da linha (esquema + credencial)
            r"(?im)\b(authorization)\b(\s*[:=]\s*)(.+)$",
            // token Bearer solto
            r"(?i)\b(bearer)(\s+)([^\s\[]\S*)",
        ]
        .iter()
        .map(|p| Regex::new(p).expect("regex de censura válida"))
        .collect()
    })
}

pub fn redact(message: &str) -> String {
    let mut out = message.to_string();
    for re in patterns() {
        out = re.replace_all(&out, "${1}${2}[CENSURADO]").into_owned();
    }
    out
}

#[cfg(test)]
mod tests {
    use super::redact;

    #[test]
    fn redacts_secrets() {
        assert_eq!(redact("senha=hunter2 ok"), "senha=[CENSURADO] ok");
        assert_eq!(redact(r#"{"password": "abc123"}"#), r#"{"password": "[CENSURADO]"}"#);
        assert_eq!(redact("api_key: sk-123"), "api_key: [CENSURADO]");
        assert_eq!(redact("Authorization: Bearer xyz"), "Authorization: [CENSURADO]");
        assert_eq!(redact("usando Bearer abc.def"), "usando Bearer [CENSURADO]");
        assert!(!redact("header Authorization=Bearer s3cr3t\nlinha 2").contains("s3cr3t"));
    }

    #[test]
    fn keeps_normal_messages() {
        let msg = "perfil 1234 aberto; migração v0 → v1 concluída";
        assert_eq!(redact(msg), msg);
    }
}
