"""
Gera um pacote temático a partir da prancha do canvas (mesma estrutura da do Bosque):
  packs/<id>-kit.css  variáveis --tk-* e o material das peças (CSS da prancha, prefixado)
  packs/<id>.css      peças da ficha em blocos (a partir de bosque.css, com as cores do pacote)
  packs/<id>/corner-tl.svg, corner-br.svg, seal.svg
Uso: python3 mkpack.py <id> <css-da-prancha> <config.json>   (rodar de apps/desktop/src/themes)
"""
import json, re, sys

pid, css_path, cfg_path = sys.argv[1:4]
cfg = json.load(open(cfg_path))
P = f':root[data-theme="{pid}"]'
DROP = ('body', '.vine', '.v-tl', '.v-br', '.v-tr', '.leaf', '.pl', '.lid', '.ring', '.stone', '.moss', '.hint', '.skill')

css = open(css_path).read()
css = re.sub(r'@keyframes fall\{[^{}]*(\{[^{}]*\}[^{}]*)*\}', '', css)
for k, v in cfg.get('font_fix', {}).items():
    css = css.replace(k, v)


def conv_rules(block):
    res = []
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', block):
        sels = [x.strip() for x in m.group(1).split(',')]
        body = m.group(2)
        keep = []
        for sel in sels:
            first = re.split(r'[\s:>]', sel)[0]
            if first in DROP:
                continue
            if sel.startswith('.bg'):
                if 'background' in body and sel == '.bg':
                    keep.append(P + ' body')
                else:
                    keep.append(P + ' .tk' + sel[3:] if sel != '.bg' else P + ' .tk')
            else:
                keep.append(P + ' ' + sel)
        if not keep:
            continue
        if sels == ['.bg']:
            body = body.replace('position:relative;overflow:hidden;', '')
        res.append(',\n'.join(keep) + ' {' + body + '}')
    return res


media = []
for mq in re.finditer(r'@media([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}', css):
    inner = conv_rules(mq.group(2))
    if inner:
        media.append('@media' + mq.group(1) + '{\n' + '\n'.join(inner) + '\n}')
flat = re.sub(r'@media[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}', '', css)
rules = conv_rules(flat)

vars_css = '\n'.join(f'  --tk-{k}: {v};' for k, v in cfg['vars'].items())
head = f'''/*
 * Peças da ficha temática "{cfg['name']}", geradas por scripts/theme-packs/mkpack.py a partir
 * da prancha "{cfg['board']}" (canvas). Raiz: .tk. Não editar à mão: mude a configuração.
 */
{P} {{
{vars_css}
}}
{P} .tk {{
  color: var(--tk-ink);
}}
'''
open(f'packs/{pid}-kit.css', 'w').write(head + '\n'.join(rules) + '\n' + '\n'.join(media) + '\n')

base = open('packs/bosque.css').read().replace('data-theme="bosque"', f'data-theme="{pid}"')
for k, v in cfg['base_replace'].items():
    base = base.replace(k, v)
base = base.replace('url("./bosque/vine-tl.svg")', f'url("./{pid}/corner-tl.svg")')
base = base.replace('url("./bosque/vine-br.svg")', f'url("./{pid}/corner-br.svg")')
base = base.replace('url("./bosque/trunk.svg")', f'url("./{pid}/seal.svg")')
base = re.sub(r'Pacote temático "Bosque Ancestral" \(guia de design §2\.1\)',
              f'Pacote temático "{cfg["name"]}" (gerado de bosque.css por scripts/theme-packs/mkpack.py)', base)
open(f'packs/{pid}.css', 'w').write(base)

import os
os.makedirs(f'packs/{pid}', exist_ok=True)
corner = cfg['corner_svg']
open(f'packs/{pid}/corner-tl.svg', 'w').write(corner)
open(f'packs/{pid}/corner-br.svg', 'w').write(
    corner.replace('viewBox="0 0 86 86">', 'viewBox="0 0 86 86"><g transform="rotate(180 43 43)">', 1).replace('</svg>', '</g></svg>'))
open(f'packs/{pid}/seal.svg', 'w').write(cfg['seal_svg'])
print(pid, len(rules), 'regras')
