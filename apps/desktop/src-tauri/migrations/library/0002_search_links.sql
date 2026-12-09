-- library.db v2 (M26): número impresso da página, busca FTS5 e ligação com o conteúdo do app.
ALTER TABLE pages ADD COLUMN label TEXT;

-- Busca em português sem depender de acento ("magia" acha "mágica"? não; "fogo" acha "Fogo").
CREATE VIRTUAL TABLE pages_fts USING fts5 (
    text,
    content = 'pages',
    content_rowid = 'rowid',
    tokenize = 'unicode61 remove_diacritics 2'
);
CREATE TRIGGER pages_fts_ai AFTER INSERT ON pages BEGIN
    INSERT INTO pages_fts (rowid, text) VALUES (new.rowid, new.text);
END;
CREATE TRIGGER pages_fts_ad AFTER DELETE ON pages BEGIN
    INSERT INTO pages_fts (pages_fts, rowid, text) VALUES ('delete', old.rowid, old.text);
END;
CREATE TRIGGER pages_fts_au AFTER UPDATE ON pages BEGIN
    INSERT INTO pages_fts (pages_fts, rowid, text) VALUES ('delete', old.rowid, old.text);
    INSERT INTO pages_fts (rowid, text) VALUES (new.rowid, new.text);
END;
INSERT INTO pages_fts (pages_fts) VALUES ('rebuild');

-- Trecho do livro ligado a uma magia, talento ou característica do app.
-- `status`: extraído automaticamente → revisado (o jogador conferiu/corrigiu) → validado.
-- Uma nova leitura do livro só troca os trechos ainda "extracted" (§17: nunca sobrescrever em
-- silêncio o que o jogador revisou ou validou).
CREATE TABLE links (
    book_id    TEXT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('spell', 'feat', 'feature')),
    entity_key TEXT NOT NULL,
    page       INTEGER NOT NULL,
    text       TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'reviewed', 'validated')),
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (book_id, kind, entity_key)
) STRICT;
