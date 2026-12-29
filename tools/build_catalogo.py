"""Gera data/cards.json. Uso: build_catalogo.py <pasta do repo pokemon-tcg-data>"""
import json,glob,sys,os,re,collections,urllib.request
R=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','cards.json')
# (rótulo, raridades de origem) da mais rara para a mais comum
G=[("Hiper rara (dourada)",["Hyper Rare","Mega Hyper Rare","Black White Rare","Futuristic Rare"]),
("Ilustração especial rara",["Special Illustration Rare"]),("Secreta",["Rare Secret"]),("Arco-íris",["Rare Rainbow"]),
("Estrela dourada",["Rare Holo Star"]),("Brilhante ultra rara",["Shiny Ultra Rare","Rare Shiny GX"]),
("Ilustração rara",["Illustration Rare"]),("Ultra rara",["Ultra Rare","Rare Ultra","MEGA_ATTACK_RARE"]),
("Brilhante",["Rare Shining","Rare Shiny","Shiny Rare"]),("LEGEND",["LEGEND"]),("LV.X",["Rare Holo LV.X"]),("Prime",["Rare Prime"]),
("Amazing",["Amazing Rare"]),("Radiante",["Radiant Rare"]),("ACE SPEC",["ACE SPEC Rare","Rare ACE"]),("Prism Star",["Rare Prism Star"]),("BREAK",["Rare BREAK"]),
("VMAX",["Rare Holo VMAX","Holo Rare VMAX"]),("VSTAR",["Rare Holo VSTAR","Holo Rare VSTAR"]),("V",["Rare Holo V","Holo Rare V"]),("GX",["Rare Holo GX"]),("EX",["Rare Holo EX","Rare Holo ex"]),
("Dupla rara",["Double Rare"]),("Pikachu rara",["Pikachu Rare"]),("Coleção clássica",["Classic Collection"]),("Galeria do Treinador",["Trainer Gallery Rare Holo"]),
("Rara holográfica",["Rare Holo"]),("Rara",["Rare"]),("Promocional",["Promo"]),("Incomum",["Uncommon"]),("Comum",["Common"]),("Sem raridade definida",[None])]
ri={r:i for i,(_,rs) in enumerate(G) for r in rs}
sets=sorted(json.load(open(f'{R}/sets/en.json')),key=lambda s:s['releaseDate']); si={s['id']:i for i,s in enumerate(sets)}
raw=[(os.path.basename(f)[:-5],c) for f in sorted(glob.glob(f'{R}/cards/en/*.json')) for c in json.load(open(f))]
# espécie = o nome contido no maior número de cartas daquele número da Pokédex
names=collections.defaultdict(collections.Counter)
for _,c in raw:
    d=c.get('nationalPokedexNumbers') or []
    if len(d)==1: names[d[0]][c['name']]+=1
species={}
for d,cn in names.items():
    species[d]=max(cn,key=lambda n:(sum(k for m,k in cn.items() if n in m),cn[n]))
# coleções de 2026: imagens no TCGdex
TD={'me2pt5':'me02.5','me3':'me03','me4':'me04','me5':'me05','me55':'30th','me55c':'30th-c','me6':'me06'}
strip=lambda n:n.lstrip('0') or '0'
tcg={}
for s,t in TD.items():
    j=json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.tcgdex.net/v2/en/sets/{t}',headers={'User-Agent':'Mozilla/5.0'})))
    for x in j['cards']:
        if 'image' in x: tcg[s,strip(x['localId'])]=(x['image'].split('/en/',1)[1],x['name'])
FIX={'ecard2-67':'ecard/ecard2/67','ex5-102':'ex/ex5/102'} # ausentes na fonte principal
unk=collections.Counter(); dif=[]; cards=[]
for s,c in raw:
    r=c.get('rarity')
    if r not in ri: unk[r]+=1
    d=c.get('nationalPokedexNumbers') or []
    sp=species.get(d[0],c['name']) if d else c['name']
    im=c['images']; std=f"https://images.pokemontcg.io/{s}/{c['number']}"
    if s in('mcd14','mcd15','mcd17','mcd18') or c['id'] in('me55-R','me55-G','me55-B','svp-102'): u=[f"https://images.scrydex.com/pokemon/{c['id']}/{z}" for z in('small','large')]
    elif c['id']=='hsp-HGSS18': u=['',''] # sem imagem em nenhuma fonte
    elif c['id'] in FIX: u=FIX[c['id']]
    elif im['large']==std+'_hires.png' and im['small']==std+'.png': u=0
    elif (s,strip(c['number'])) in tcg:
        u,n=tcg[s,strip(c['number'])]
        if n.lower()[:4]!=c['name'].lower()[:4]: dif.append((c['id'],c['name'],n))
    else: u=[im['small'],im['large']]
    cards.append([c['id'],c['name'],0 if sp==c['name'] else sp,si[s],c['number'],ri.get(r,len(G)-1),u,(c.get('types') or [0])[0]])
if unk: print('raridades novas, sem grupo:',dict(unk))
json.dump({'rarities':[g for g,_ in G],'sets':[[s['id'],s['name'],s.get('printedTotal') or s['total'],s['releaseDate'][:4]] for s in sets],'cards':cards},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print('nomes divergentes',len(dif),dif[:5],'| outros hosts',[x[0] for x in cards if isinstance(x[6],list) and 'scrydex' in x[6][1]])
print(len(cards),'cartas',os.path.getsize(OUT)//1024,'KB'); print([species.get(i) for i in (1,6,25,29,83,122,150,250,474,1000)])
