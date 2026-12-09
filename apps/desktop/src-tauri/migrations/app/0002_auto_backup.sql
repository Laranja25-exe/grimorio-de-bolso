-- app.db v2 (prompt mestre §20): backup automático por perfil.
-- Sem linha = padrão (ligado, a cada 24 h, guarda os 10 últimos, sem cópia extra).
CREATE TABLE auto_backup (
    profile_id            TEXT PRIMARY KEY NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
    enabled               INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    interval_hours        INTEGER NOT NULL DEFAULT 24 CHECK (interval_hours BETWEEN 1 AND 720),
    keep                  INTEGER NOT NULL DEFAULT 10 CHECK (keep BETWEEN 1 AND 100),
    -- Pasta da cópia extra (pendrive, HD externo); NULL = sem cópia extra.
    extra_dir             TEXT,
    last_run_at           INTEGER,
    -- Impressão digital do conteúdo do perfil no último backup: sem mudança, sem backup novo.
    last_fingerprint      TEXT,
    last_extra_fingerprint TEXT,
    last_extra_at         INTEGER,
    last_error            TEXT
) STRICT;
