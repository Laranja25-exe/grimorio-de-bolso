-- profile.db v1: personagens e histórico de um perfil (arquitetura §5.2).
-- O estado do personagem guarda SOMENTE escolhas (validado pelo motor em TypeScript antes de gravar).
CREATE TABLE characters (
    id             TEXT PRIMARY KEY NOT NULL,
    name           TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    edition        TEXT NOT NULL CHECK (edition IN ('2014', '2024')),
    -- Resumo para a biblioteca (raça, classes, nível) sem precisar ler o estado inteiro.
    summary_json   TEXT NOT NULL CHECK (json_valid(summary_json)),
    state_json     TEXT NOT NULL CHECK (json_valid(state_json)),
    schema_version INTEGER NOT NULL CHECK (schema_version >= 1),
    -- Controle de concorrência otimista e base para sincronização futura.
    revision       INTEGER NOT NULL CHECK (revision >= 1),
    created_at     INTEGER NOT NULL,
    updated_at     INTEGER NOT NULL,
    archived_at    INTEGER
) STRICT;

CREATE INDEX idx_characters_name ON characters (name COLLATE NOCASE);
CREATE INDEX idx_characters_edition ON characters (edition);
CREATE INDEX idx_characters_archived ON characters (archived_at);

-- Histórico de alterações: um registro por revisão (arquitetura §4.4).
CREATE TABLE character_events (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id TEXT NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
    revision     INTEGER NOT NULL,
    type         TEXT NOT NULL,
    payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
    at           INTEGER NOT NULL,
    UNIQUE (character_id, revision)
) STRICT;

CREATE TABLE preferences (
    key        TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL CHECK (json_valid(value_json))
) STRICT;
