-- library.db v3 (M28): de onde veio o texto da página.
-- 'text' = texto que já estava no PDF; 'ocr' = lido de imagem pelo reconhecimento do Windows
-- (pode ter erros de leitura: o jogador revisa antes de confiar).
ALTER TABLE pages ADD COLUMN source TEXT NOT NULL DEFAULT 'text' CHECK (source IN ('text', 'ocr'));
