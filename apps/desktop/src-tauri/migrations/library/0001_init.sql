-- library.db v1: biblioteca de livros em PDF (M25, prompt mestre §17).
-- Uma biblioteca para o computador, separada dos perfis (decisão do usuário, 17/11/2026).
-- O PDF fica em library/books/<sha256>.pdf; aqui só os dados e o texto lido de cada página.
CREATE TABLE books (
    id              TEXT PRIMARY KEY,
    sha256          TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    original_name   TEXT NOT NULL,
    origin          TEXT NOT NULL,
    -- NULL = edição ainda não confirmada pelo jogador.
    edition         TEXT CHECK (edition IN ('2014', '2024')),
    size_bytes      INTEGER NOT NULL,
    imported_at     INTEGER NOT NULL,
    page_count      INTEGER,
    pages_with_text INTEGER,
    extracted_at    INTEGER
) STRICT;

-- Texto de cada página. `status`: extraído automaticamente → revisado → validado (§17).
CREATE TABLE pages (
    book_id TEXT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    number  INTEGER NOT NULL CHECK (number >= 1),
    chapter TEXT,
    text    TEXT NOT NULL,
    status  TEXT NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'reviewed', 'validated')),
    PRIMARY KEY (book_id, number)
) STRICT;
