from concurrent.futures import ThreadPoolExecutor
import base64,json,subprocess
from pathlib import Path
base='https://pokeapi.co/api/v2'
cache=Path('/tmp/diamond-dex');cache.mkdir(exist_ok=True)
species='turtwig grotle chimchar monferno piplup prinplup starly staravia bidoof bibarel shinx luxio kricketot kricketune geodude onix cranidos zubat budew machop abra magikarp psyduck'.split()
def get(family,key):
 p=cache/f'{family}-{key}.json'
 if not p.exists():
  b=subprocess.check_output(['curl','-fLsS','--max-time','20','--retry','2',f'{base}/{family}/{key}/'])
  json.loads(b);p.write_bytes(b)
 return json.loads(p.read_text())
def sprite(x,id,back=False):
 skin=x['sprites'].get('versions',{}).get('generation-iv',{}).get('diamond-pearl',{})
 key=('back' if back else 'front')+'_default'
 path=cache/f'{id}-{key}.png'
 if not path.exists():
  url=skin.get(key) or x['sprites'].get(key)
  if not url or not url.startswith('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'): return ''
  buf=subprocess.check_output(['curl','-fLsS','--max-time','15','--retry','2',url])
  if not buf.startswith(b'\x89PNG\r\n\x1a\n') or len(buf)>12000: raise ValueError(url)
  path.write_bytes(buf)
 return base64.b64encode(path.read_bytes()).decode()
def mon(k):
 x=get('pokemon',k); sx=get('pokemon-species',k)
 learn={}
 for entry in x['moves']:
  for row in entry['version_group_details']:
   if row['version_group']['name']=='diamond-pearl' and row['move_learn_method']['name']=='level-up' and row['level_learned_at']<=21:
    learn[entry['move']['name']]=row['level_learned_at']
 return k,dict(no=x['id'],name=k.title(), types=[a['type']['name'] for a in x['types']],stats={a['stat']['name']:a['base_stat'] for a in x['stats']},exp=x['base_experience'],catch=sx['capture_rate'],ability=[a['ability']['name'] for a in x['abilities'] if not a['is_hidden']],learn=sorted(learn.items(),key=lambda p:(p[1],p[0])),front=sprite(x,x['id']),back=sprite(x,x['id'],True))
def move(k):
 x=get('move',k)
 dp=next((a for a in x.get('past_values',[]) if a['version_group']['name']=='black-white'),None) or {}
 val=lambda f: dp.get(f) if dp.get(f) is not None else x[f]
 power=val('power')
 overrides={'tackle':35,'vine-whip':35,'leech-life':20,'rock-tomb':50}
 return k,dict(name=next((a['name'] for a in x['names'] if a['language']['name']=='en'),k.title()),type=x['type']['name'],power=overrides.get(k,power) or 0,acc=val('accuracy') or 100,pp=val('pp') or 10,cat=x['damage_class']['name'],priority=x['priority'])
with ThreadPoolExecutor(max_workers=8) as ex:
 p=dict(ex.map(mon,species))
 legal_types='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark'.split()
 def typ(t):
  x=get('type',t); past=next((v['damage_relations'] for v in x['past_damage_relations'] if v['generation']['name']=='generation-v'),x['damage_relations'])
  return t,{k:[a['name'] for a in past[k] if a['name'] in legal_types] for k in ['double_damage_to','half_damage_to','no_damage_to']}
 chart=dict(ex.map(typ,legal_types))
 ms=dict(ex.map(move,sorted({m for x in p.values() for m,l in x['learn']}|set('tackle scratch pound growl leer withdraw ember water-gun absorb razor-leaf rock-throw stealth-rock headbutt pursuit quick-attack defense-curl rock-polish rock-tomb'.split()))))
Path('dex.json').write_text(json.dumps(dict(p=p,m=ms,t=chart),separators=(',',':'),ensure_ascii=False)+'\n')
print(len(p),len(ms),len(chart))
