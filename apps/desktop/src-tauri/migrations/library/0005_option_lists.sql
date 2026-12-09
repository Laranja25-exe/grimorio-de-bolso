-- library.db v5 (M33): listas de opções de classe lidas do livro (Invocações Místicas, Metamagia,
-- Manobras, Disciplinas Elementais). O SQLite não muda um CHECK no lugar: a tabela é recriada com
-- os mesmos dados.
CREATE TABLE content_v5 (
    book_id    TEXT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('spell', 'feat', 'background', 'species', 'subclass', 'options')),
    entity_id  TEXT NOT NULL,
    page       INTEGER NOT NULL CHECK (page >= 1),
    data_json  TEXT NOT NULL CHECK (json_valid(data_json)),
    status     TEXT NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'reviewed', 'validated')),
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (book_id, kind, entity_id)
) STRICT;
INSERT INTO content_v5 (book_id, kind, entity_id, page, data_json, status, updated_at)
    SELECT book_id, kind, entity_id, page, data_json, status, updated_at FROM content;
DROP TABLE content;
ALTER TABLE content_v5 RENAME TO content;
