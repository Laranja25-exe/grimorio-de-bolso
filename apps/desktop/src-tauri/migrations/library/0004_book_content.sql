-- library.db v4 (M33): conteúdo dos livros do jogador que não está no SRD (magias, depois talentos,
-- antecedentes, espécies e subclasses), lido do PDF. Fica só neste computador.
-- `data_json`: o item já no formato do app (ex.: uma magia do pacote de conteúdo).
-- `status`: extraído automaticamente → revisado → validado. Uma nova leitura só troca os "extracted".
CREATE TABLE content (
    book_id    TEXT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('spell', 'feat', 'background', 'species', 'subclass')),
    entity_id  TEXT NOT NULL,
    page       INTEGER NOT NULL CHECK (page >= 1),
    data_json  TEXT NOT NULL CHECK (json_valid(data_json)),
    status     TEXT NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'reviewed', 'validated')),
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (book_id, kind, entity_id)
) STRICT;
