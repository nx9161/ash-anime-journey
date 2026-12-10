import json,sys,pathlib
root=pathlib.Path(__file__).parent
read=lambda f:(root/f).read_text()
d=json.loads(read('dex.json')); assert len(d['p'])>=20 and len(d['m'])>=25 and len(d['t'])==17
code=read('world.js')+'\n'+read('game.js')
assert '</script' not in code.lower()
data=json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
html=read('shell.html').replace('/*STYLE*/',read('style.css')).replace('<!--DEX-->',data).replace('/*CODE*/',code).replace('<!--ANIME_LINK-->','./anime/')
(root/'index.html').write_text(html)
print('Build OK:',len(html.encode()),'bytes')
