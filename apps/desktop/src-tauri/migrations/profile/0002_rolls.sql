-- profile.db v2: histórico de rolagens (prompt mestre §14 e §19).
-- `character_id` nulo = rolagem livre do perfil. `private` = só aparece no histórico do próprio
-- personagem, nunca no histórico compartilhado do perfil.
CREATE TABLE rolls (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id TEXT REFERENCES characters (id) ON DELETE CASCADE,
    private      INTEGER NOT NULL CHECK (private IN (0, 1)),
    data_json    TEXT NOT NULL CHECK (json_valid(data_json)),
    at           INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_rolls_character ON rolls (character_id, id);
