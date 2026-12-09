"""Escreve glyphs.ts, authors.ts e map.ts a partir da saída de gen.py (/tmp/gix/*.json)."""
import json
g = json.load(open('/tmp/gix/glyphs.json'))
m = json.load(open('/tmp/gix/map.json'))
out = 'apps/desktop/src/features/sheet/themed/gameicons/'
NAMES = {'lorc': 'Lorc', 'delapouite': 'Delapouite', 'skoll': 'Skoll', 'sbed': 'Sbed', 'caro-asercion': 'Caro Asercion',
         'carl-olsen': 'Carl Olsen', 'quoting': 'Quoting', 'lucasms': 'Lucas', 'felbrigg': 'Felbrigg', 'kier-heyl': 'Kier Heyl',
         'zeromancer': 'Zeromancer', 'willdabeast': 'Willdabeast', 'seregacthtuf': 'SeregaCthtuf', 'darkzaitzev': 'DarkZaitzev',
         'zajkonur': 'Zajkonur'}
assert set(g['author'].values()) <= set(NAMES)
head = '// Gerado por apps/desktop/scripts/game-icons (github.com/game-icons/icons, CC BY 3.0). Não editar à mão.\n'
with open(out + 'glyphs.ts', 'w') as f:
    f.write(head + 'export const GLYPHS: Record<string, string> = ' + json.dumps(g['glyph'], separators=(',', ':')) + ';\n')
with open(out + 'authors.ts', 'w') as f:
    f.write(head + '/** Pasta do autor no repositório game-icons. */\nexport const GLYPH_AUTHOR: Record<string, string> = '
            + json.dumps(g['author'], separators=(',', ':')) + ';\nexport const AUTHOR_NAMES: Record<string, string> = '
            + json.dumps(NAMES, ensure_ascii=False) + ';\n')
with open(out + 'map.ts', 'w') as f:
    f.write(head + '// [desenho, formato] ou [desenho, formato, cor, brilho]. sq = você usa, ci = passiva, oc = reação.\n')
    f.write('export type Shape = "sq" | "ci" | "oc";\nexport type Spec = [string, Shape] | [string, Shape, string, string];\n')
    for k in ['CLASS_COLORS', 'FEATURES', 'EMBLEMS', 'EXTRA', 'RACES', 'SUBRACES', 'TRAITS', 'FEATS', 'BOOK', 'ITEMS']:
        t = 'Record<string, [string, string]>' if k == 'CLASS_COLORS' else 'Record<string, Spec>'
        f.write(f'export const {k}: {t} = ' + json.dumps(m[k], separators=(',', ':')) + ';\n')
    f.write('export const GENERIC_ITEM = ' + json.dumps(m['GENERIC_ITEM']) + ' as Spec;\n')
