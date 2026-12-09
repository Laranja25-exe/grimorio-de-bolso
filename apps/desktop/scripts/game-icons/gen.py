import json, re, os, glob
REPO='/tmp/gi/repo'
raw=json.load(open('/tmp/gix/raw.json'))
ori=json.load(open('/tmp/gix/ori_map.json'))
files={}
for p in glob.glob(REPO+'/*/*.svg'):
    files.setdefault(os.path.basename(p)[:-4],[]).append(p)
FIX={'star-sattelites':'star-satellites','battering-ram':'knapsack','bucket':'empty-wood-bucket-handle','grappling-hook':'grapple',
 'hand-mirror':'mirror-mirror','holly-branch':'sprout','lute':'lyre','wicker-basket':'basket','flask':'round-bottom-flask'}
def kebab(n):
    if n.islower() or '-' in n: return FIX.get(n,n)
    k=re.sub(r'(?<!^)(?=[A-Z])','-',n).lower()
    return FIX.get(k,k)

used=set()
def G(n):
    k=kebab(n); used.add(k); return k

# ---- classes (board) ----
CLASS_COLORS={}; FEATURES={}; EMBLEMS={}
for sid,v in raw['cls'].items():
    if sid.startswith('em-'):
        cls=sid[3:]; EMBLEMS[cls]=[G(v['g'][0]),v['s']]; CLASS_COLORS[cls]=[v['c'],v['l']]
for sid,v in raw['cls'].items():
    if sid.startswith('f-'):
        cls,fid=sid[2:].split('-',1)
        FEATURES[f'{cls}:{fid}']=[G(v['g'][0]),v['s']]
# features the board doesn't show: same template, drawings from the same set
EXTRA={'spellcasting':('spell-book','ci'),'weapon-mastery':('sword-brandish','ci'),'epic-boon':('star-medal','ci'),
       'fighting-style':('crossed-swords','ci'),'primal-order':('oak','ci'),'divine-order':('heraldic-sun','ci'),
       'improvement':('upgrade','ci'),'turn-the-unholy':('sunbeams','sq')}
EXTRA_G={k:[G(a),b] for k,(a,b) in EXTRA.items()}

# ---- origins (board) ----
def spec(sid):
    v=raw['ori'][sid]; return [G(v['g'][0]),v['s'],v['c'],v['l']]
RACES={k:spec(v) for k,v in ori['race'].items()}
TRAITS={k:spec(v) for k,v in ori['trait'].items()}
FEATS={k:spec(v) for k,v in ori['feat'].items()}
RACES['half-elf']=spec('sp-9'); RACES['half-orc']=spec('sp-10')
sub={'sp-0-2':['black','blue','brass','bronze','copper','gold','green','red','silver','white'],
     'sp-2-4':['drow','high-elf','wood-elf'],'sp-3-2':['forest-gnome','rock-gnome'],
     'sp-4-2':['clouds-jaunt','fires-burn','frosts-chill','hills-tumble','stones-endurance','storms-thunder'],
     'sp-8-0':['abyssal','chthonic','infernal']}
SUBRACES={}
for sid,ids in sub.items():
    for i in ids:
        SUBRACES[i]=spec(sid); TRAITS[f'{i}-benefit']=spec(sid)
for i in ['drow','high-elf','wood-elf']: TRAITS[f'{i}-lineage-spells']=spec('sp-2-4')
SUBRACES['hill-dwarf']=spec('sp-1'); SUBRACES['lightfoot']=spec('sp-5'); 
TRAITS['extra-language']=spec('sp-6-2')
BOOK={'feat':spec('fb-0'),'trait':spec('fb-1'),'option':spec('fb-3')}

# ---- weapons & items (Ladino/Guerreiro prototype colors) ----
W=['#a8802a','#fff0c8']; A=['#4a6a8a','#e0ecff']; R=['#b8382a','#ffe0c8']; P=['#7a52c8','#e8dcff']
GR=['#3f8a4a','#d8f5c0']; B=['#8a5a2a','#f6e0c0']
WEAP={'battleaxe':'battle-axe','blowgun':'dart','club':'wood-club','dagger':'plain-dagger','dart':'dart','flail':'flail',
 'glaive':'glaive','greataxe':'war-axe','greatclub':'wood-club','greatsword':'two-handed-sword','halberd':'halberd',
 'hand-crossbow':'crossbow','handaxe':'sharp-axe','heavy-crossbow':'crossbow','javelin':'thrown-spear','lance':'spears',
 'light-crossbow':'crossbow','light-hammer':'claw-hammer','longbow':'bow-arrow','longsword':'broadsword','mace':'flanged-mace',
 'maul':'warhammer','morningstar':'spiked-mace','musket':'crossbow','pike':'spears','pistol':'crossbow','quarterstaff':'wizard-staff',
 'rapier':'broadsword','scimitar':'curvy-knife','shortbow':'bow-arrow','shortsword':'broadsword','sickle':'sickle','sling':'sling',
 'spear':'spears','trident':'trident','war-pick':'gear-hammer','warhammer':'warhammer','whip':'whip'}
ITEMS={k:[G(v),'sq']+W for k,v in WEAP.items()}
ITEMS['cooks-utensils']=[G('cooking-pot'),'sq']+B
ARM={'breastplate':'breastplate','chain-mail':'mail-shirt','chain-shirt':'mail-shirt','half-plate-armor':'breastplate','hide-armor':'leather-vest',
 'leather-armor':'leather-armor','padded-armor':'leather-vest','plate-armor':'abdominal-armor','ring-mail':'mail-shirt','scale-mail':'scale-mail',
 'shield':'shield','splint-armor':'abdominal-armor','studded-leather-armor':'leather-armor'}
ITEMS.update({k:[G(v),'sq']+A for k,v in ARM.items()})
GEAR_KW=[('potion','health-potion',R),('antitoxin','round-bottom-flask',R),('acid','fizzing-flask',R),('alchemists-fire','fire-bottle',R),
 ('holy-water','holy-water',W),('poison','poison-bottle',P),('vial','round-bottom-flask',B),('flask','flask',B),('bottle','flask',B),
 ('torch','torch',R),('lantern','lantern',W),('lamp','magic-lamp',W),('candle','candles',W),('rope','rope-coil',B),('chain','crossed-chains',A),
 ('rations','bread',B),('bedroll','sleeping-bag',B),('blanket','sleeping-bag',B),('tent','camping-tent',B),('backpack','knapsack',B),
 ('sack','knapsack',B),('pouch','pouch-with-beads',B),('waterskin','waterskin',B),('book','book-cover',P),('spellbook','spell-book',P),
 ('scroll','scroll-unfurled',P),('map','treasure-map',B),('parchment','scroll-unfurled',B),('paper','scroll-unfurled',B),('ink','scroll-quill',B),
 ('manacles','manacles',A),('hunting-trap','wolf-trap',A),('caltrops','caltrops',A),('ball-bearings','caltrops',A),('crowbar','crowbar',A),
 ('grappling-hook','grappling-hook',A),('hammer','claw-hammer',A),('shovel','spade',A),('pick','war-pick',A),('lock','padlock',A),
 ('mirror','hand-mirror',A),('spyglass','spyglass',W),('magnifying','magnifying-glass',W),('hourglass','hourglass',W),('signet','ring',W),
 ('clothes','robe',B),('costume','robe',B),('robe','robe',B),('healers-kit','healing',R),('climbers-kit','mountain-climbing',B),
 ('herbalism','herbs-bundle',GR),('thieves','lockpicks',P),('disguise','domino-mask',P),('forgery','scroll-quill',P),('poisoners','poison-bottle',P),
 ('navigators','compass',W),('dice','rolling-dices',W),('card','card-pickup',W),('dragonchess','chess-knight',W),('three-dragon','card-pickup',W),
 ('bagpipes','bagpipes',W),('drum','drum',W),('dulcimer','lyre',W),('flute','flute',W),('horn','hunting-horn',W),('lute','lute',W),
 ('lyre','lyre',W),('shawm','flute',W),('viol','violin',W),('arrow','arrow-cluster',W),('bolt','arrow-cluster',W),('bullet','stone-sphere',W),
 ('needle','dart',W),('quiver','quiver',W),('crystal','crystal-wand',P),('orb','orb-wand',P),('rod','winged-scepter',P),('staff','wizard-staff',P),
 ('wand','crystal-wand',P),('sprig','holly-branch',GR),('totem','totem-head',GR),('wooden-staff','wizard-staff',GR),('yew-wand','fairy-wand',GR),
 ('amulet','gem-pendant',W),('emblem','holy-symbol',W),('reliquary','holy-grail',W),('pack','knapsack',B),('supplies','toolbox',B),('tools','toolbox',B),
 ('kit','toolbox',B),('whistle','whistle',B),('bell','ringing-bell',W),('net','fishing-net',B),('fishing','fishing-pole',B),('pole','wood-stick',B),
 ('ladder','ladder',B),('barrel','barrel',B),('bucket','bucket',B),('chest','locked-chest',B),('basket','wicker-basket',B),('jug','jug',B),('pot','cauldron',B),
 ('mess-kit','cauldron',B),('oil','oil-drum',B),('perfume','perfume-bottle',P),('soap','soap',B),('tinderbox','campfire',R),('whetstone','stone-block',A),
 ('ram','battering-ram',B),('block-and-tackle','pulley-hook',B),('abacus','abacus',B),('scale','scales',W),('chalk','chalk-outline-murder',B),
 ('sealing-wax','wax-seal',R),('spike','spikes',A),('piton','spikes',A),('component','pouch-with-beads',P),('string','sewing-string',B),
 ('iron-pot','cauldron',B)]
items=json.load(open('/tmp/gix/items.json'))
for iid,desc in items.items():
    if iid in ITEMS: continue
    kind,cat,_=desc.split('/',2)
    if cat=='druidic-focus':
        ITEMS[iid]=[kebab({'sprig-of-mistletoe':'sprout','totem':'totem-head','wooden-staff':'wizard-staff','yew-wand':'fairy-wand'}.get(iid,'sprout')),'sq']+GR; continue
    if cat=='arcane-focus':
        ITEMS[iid]=[{'crystal':'crystal-wand','orb':'orb-wand','rod':'winged-scepter','staff':'wizard-staff','wand':'crystal-wand'}.get(iid,'orb-wand'),'sq']+P; continue
    if cat=='holy-symbol':
        ITEMS[iid]=[{'amulet':'gem-pendant','emblem':'holy-symbol','reliquary':'holy-grail'}.get(iid,'holy-symbol'),'sq']+W; continue
    for kw,g,col in GEAR_KW:
        if kw in iid:
            ITEMS[iid]=[kebab(g),'sq']+col; break
GENERIC_ITEM=['knapsack','sq']+B
missing=sorted({v[0] for v in ITEMS.values()}|{GENERIC_ITEM[0]}) 
bad=[g for g in missing if g not in files]
print('itens sem desenho no repositório:',bad)
for iid in list(ITEMS):
    if ITEMS[iid][0] in bad: ITEMS[iid]=GENERIC_ITEM if ITEMS[iid][0]!='knapsack' else ITEMS[iid]
for v in ITEMS.values(): used.add(v[0])
used.add(GENERIC_ITEM[0])
unmapped=[i for i,d in items.items() if i not in ITEMS]
print('itens sem mapa:',unmapped)
for g in ['punch-blast','fire-spell-cast','sparkles']: used.add(g)
# ---- glyph data ----
glyph={}; author={}
for g in sorted(used):
    if g not in files: print('FALTA desenho:',g); continue
    p=sorted(files[g],key=lambda x:'/badges/' in x)[0]
    svg=open(p).read()
    ds=re.findall(r'<path[^>]*d="([^"]+)"',svg)
    ds=[d for d in ds if not d.startswith('M0 0h512v512H0z')]
    glyph[g]=' '.join(ds)
    author[g]=p.split('/')[-2]
print('desenhos:',len(glyph),'tamanho:',sum(len(d) for d in glyph.values()))
json.dump(dict(CLASS_COLORS=CLASS_COLORS,FEATURES=FEATURES,EMBLEMS=EMBLEMS,EXTRA=EXTRA_G,RACES=RACES,SUBRACES=SUBRACES,TRAITS=TRAITS,FEATS=FEATS,BOOK=BOOK,ITEMS=ITEMS,GENERIC_ITEM=GENERIC_ITEM),open('/tmp/gix/map.json','w'))
json.dump(dict(glyph=glyph,author=author),open('/tmp/gix/glyphs.json','w'))
from collections import Counter
print(Counter(author.values()))

# A saída para o app é escrita por write_ts.py (glyphs.ts, authors.ts, map.ts).
