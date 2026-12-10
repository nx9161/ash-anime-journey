import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const dataDir=new URL('../src/anime/',import.meta.url);
const read=n=>fs.readFileSync(new URL(n,dataDir),'utf8');
const chapters=JSON.parse(read('chapters.json')),dex=JSON.parse(read('pokedex.json'));
assert.ok(chapters.length>=26);
let prev=1;
for(const c of chapters){
  assert.ok(c.season>=prev && c.season<=25 && /^[A-Z]{2}\d{3}$/.test(c.episode),c.episode);
  assert.ok(dex.pokemon[c.lead] && (!c.foe || dex.pokemon[c.foe]),c.episode);
  assert.ok(c.moves.every(m=>dex.moves[m]) && c.foeMoves.every(m=>dex.moves[m]),c.episode);
  assert.ok(!c.foeMoves.length || (c.foe && c.moves.length),c.episode);
  assert.ok(!c.ability || dex.pokemon[c.lead].abilities.includes(c.ability),c.episode+' ability');
  prev=c.season;
}
const data=JSON.stringify({chapters,dex}).replaceAll('<','\\u003c');
const css=read('campaign.css');
const script=read('campaign.mjs');
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ash’s Anime Journey · Fan Prototype</title><style>'+css+
':root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0c1b27;color:#eff7fa;min-height:100dvh;display:grid;place-items:center;font:16px/1.55 system-ui;padding:16px}main.saga-home{max-width:600px;padding:28px;background:#152c38;border:1px solid #42606e;border-radius:14px}h1{font-size:clamp(34px,8vw,64px);line-height:1.02;margin:8px 0 12px}.sg-home-copy{color:#c3d9e3}p{margin:0 0 12px}#saga-open{margin:8px 0}.saga-home small{display:block;color:#abc4d0}</style></head><body>'+
'<main class="saga-home"><p class="sg-overline">Unofficial fan prototype · 27 chapters</p><h1>Ash’s Anime Journey</h1><p class="sg-home-copy">From a storm outside Pallet Town to the last road Ash and Pikachu take together. Follow the major beats in order, then try the episode matchups for yourself.</p><button id="saga-open" type="button">Start or continue →</button><small>Saves progress on this device when browser storage is available. Does not connect to Kian’s Journey.</small></main>'+
'<dialog id="saga-dialog" aria-labelledby="saga-name"><header class="sg-banner"><strong id="saga-name">Ash’s Anime Journey</strong><span id="saga-chapter"></span><progress class="sg-progress" aria-label="Chapters unlocked"></progress><button id="saga-close" type="button">Close</button></header>'+
'<main class="sg-body"></main></dialog><script type="application/json" id="saga-data">'+data+'</script><script>'+script+'</script></body></html>\n';
const target=path.resolve(process.argv[2]||'index.html');
fs.writeFileSync(target,html);
console.log('Validated '+chapters.length+' chapters, '+Object.keys(dex.pokemon).length+' Pokémon, '+Object.keys(dex.moves).length+' moves, and '+Object.keys(dex.types).length+' types; wrote '+Buffer.byteLength(html)+' bytes.');
