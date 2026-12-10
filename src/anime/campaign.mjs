// Inlined after the base game script. Does not import, replace, or mutate its engine.
(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('saga-data').textContent);
  const chapters = data.chapters;
  const dex = data.dex;
  const key = 'ash-saga.progress.v1';
  const sheet = document.getElementById('saga-dialog');
  const body = sheet.querySelector('.sg-body');
  const open = document.getElementById('saga-open');
  const focusStart = document.getElementById('saga-close');
  let at = 0, max = 0, battle = null, page = 'story', result = '', modeOpen = false;
  try {
    const save = JSON.parse(localStorage.getItem(key));
    if (save && Number.isInteger(save.max) && Number.isInteger(save.at)) {
      max = Math.min(chapters.length - 1, Math.max(0, save.max));
      at = Math.min(max, Math.max(0, save.at));
      if (save.final === true && at === chapters.length - 1) page = 'outcome';
    }
  } catch { /* fresh slot when storage is unavailable */ }
  const save = () => { try { localStorage.setItem(key, JSON.stringify({ at, max, final: at === chapters.length-1 && page === 'outcome' })); } catch {} };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const monName = (s) => ({'charizard-mega-x':'Mega Charizard X','raichu-alola':'Alolan Raichu','lycanroc-midnight':'Midnight Lycanroc','lycanroc-dusk':'Dusk Lycanroc','greninja-ash':'Ash-Greninja','lucario-mega':'Mega Lucario'}[s] || dex.pokemon[s].name);
  const icon = {electric:'ϟ',fire:'▲',water:'◆',grass:'✿',ice:'✷',flying:'↟',dragon:'◈',ghost:'◍',poison:'✚',fighting:'✦',normal:'●',rock:'⬢',ground:'▰',steel:'▣',fairy:'✧',psychic:'◎',dark:'◐',bug:'✳'};
  const typeText = (types) => types.map(t => '<span class="sg-type sg-'+esc(t)+'">'+esc(cap(t))+'</span>').join('');
  const mult = (type, enemy) => {
    const chart = dex.types[type];
    return enemy.types.reduce((m,t) => m*(chart.no_damage_to.includes(t)?0:chart.double_damage_to.includes(t)?2:chart.half_damage_to.includes(t)?0.5:1),1);
  };
  function stats(id, level) {
    const p = dex.pokemon[id];
    const hp = Math.floor((p.stats.hp*2+31)*level/100)+level+10;
    return {id, p, hp, max:hp, level, paralyzed:false};
  }
  function newBattle(c) {
    const level = Math.min(60, 12+at*2);
    const moves = [...c.moves];
    battle = {p:stats(c.lead,level),f:stats(c.foe,level),moves,foeMoves:c.foeMoves,
      pp:Object.fromEntries(moves.map(m => [m,dex.moves[m].pp])),
      logs:['Choose an attack. The story’s outcome stays canon.'],turn:0,ended:false};
    battle.p.ability=c.ability;
    page='battle';
  }
  function damage(a,b,m,k) {
    const s = m.class === 'special';
    const stat = (p,k) => Math.floor((p.p.stats[k]*2+31)*p.level/100)+5;
    const x = stat(a,s?'special-attack':'attack')/stat(b,s?'special-defense':'defense');
    const factor = mult(m.type,b.p);
    if (factor === 0) return 0;
    if (k === 'seismic-toss') return a.level;
    const stab = !a.p.types.includes(m.type) ? 1 : a.ability === 'adaptability' ? 2 : 1.5;
    const blaze = a.ability === 'blaze' && a.hp*3<=a.max && m.type==='fire' ? 1.5 : 1;
    return Math.max(1,Math.floor(((2*a.level/5+2)*(m.power || 1)*x/50+2)*factor*stab*blaze));
  }
  function attack(a,b,k,logs) {
    const m=dex.moves[k], name=monName(a.id);
    if(a.paralyzed && Math.random()<.25) { logs.push(name+' is paralyzed and cannot move.'); return; }
    if(m.accuracy !== null && Math.random()*100 >= m.accuracy) { logs.push(name+' missed '+m.name+'.'); return; }
    const hit=damage(a,b,m,k);
    b.hp=Math.max(0,b.hp-hit);
    if (hit && b.hp>0 && b.ability==='static' && !a.paralyzed && !a.p.types.includes('electric') && k==='double-slap' && Math.random()<.3) {
      a.paralyzed=true; logs.push(monName(b.id)+'’s Static paralyzed '+name+'!');
    }
    const f=mult(m.type,b.p);
    logs.push(name+' used '+m.name+'! '+(hit===0?'No effect.':hit+' HP'+(f>1?' · super effective!':f<1?' · resisted.':'.')));
  }
  function turn(k) {
    const b=battle;
    if(!b || b.ended || !b.moves.includes(k) || b.pp[k]<1) return;
    b.turn++; b.pp[k]--;
    const fkey=b.foeMoves[(b.turn-1)%b.foeMoves.length];
    const speed = m => m.p.stats.speed * (m.paralyzed ? .5 : 1);
    const pfirst=dex.moves[k].priority>dex.moves[fkey].priority ||
      (dex.moves[k].priority===dex.moves[fkey].priority && speed(b.p)>=speed(b.f));
    const pair=pfirst?[[b.p,b.f,k],[b.f,b.p,fkey]]:[[b.f,b.p,fkey],[b.p,b.f,k]];
    const logs=[];
    for(const [a,d,m] of pair) if(a.hp>0&&d.hp>0) attack(a,d,m,logs);
    b.logs=logs;
    if(b.p.hp===0 || b.f.hp===0 || !b.moves.some(m=>b.pp[m]>0)) {
      b.ended=true; result=b.f.hp===0?'Won the practice battle.':b.p.hp===0?'Your Pokémon fainted.':'No PP left. You can retry.';
    }
  }
  function jump(index) {
    if (!Number.isInteger(index) || index<0 || index>max) return;
    at=index; battle=null; page='story'; result=''; save(); draw();
  }
  const chapterSource = (episode) => 'https://bulbapedia.bulbagarden.net/wiki/'+encodeURIComponent(episode);
  function portrait(id) {
    const p=dex.pokemon[id];
    return p.sprite
      ? '<img class="sg-sprite" alt="" src="data:image/png;base64,'+p.sprite+'">'
      : '<div class="sg-sigil" aria-hidden="true">'+icon[p.types[0]]+'</div>';
  }
  function profile(p, role) {
    const types=p.p.types;
    return '<section class="sg-mon sg-'+esc(types[0])+'"><span class="sg-mon-label">'+esc(role)+'</span>'+portrait(p.id)+'<h3>'+esc(monName(p.id))+'</h3>'+typeText(types)+'<div class="sg-health" role="meter" aria-label="'+esc(monName(p.id))+' HP" aria-valuemin="0" aria-valuemax="'+p.max+'" aria-valuenow="'+p.hp+'"><i style="width:'+(p.hp/p.max*100)+'%"></i></div><span class="sg-hp">'+p.hp+' / '+p.max+' HP</span></section>';
  }
  function draw() {
    const c=chapters[at];
    sheet.querySelector('#saga-chapter').textContent=(at+1)+' / '+chapters.length;
    sheet.querySelector('.sg-progress').value=max+1;
    sheet.querySelector('.sg-progress').max=chapters.length;
    const region=esc(c.region);
    const cast=[c.lead,c.foe].filter(Boolean).map(id=>'<div>'+portrait(id)+'<strong>'+esc(monName(id))+'</strong>'+typeText(dex.pokemon[id].types)+'</div>').join('');
    const sceneCast='<div class="sg-cast">'+cast+'</div>';
    const options=chapters.map((ch,i)=>'<option value="'+i+'" '+(i===at?'selected':'')+(i>max?' disabled':'')+'>'+('0'+(i+1)).slice(-2)+' · '+esc(ch.region)+' / '+esc(ch.title)+'</option>').join('');
    const nav='<label class="sg-choose">Chapter<select id="saga-select">'+options+'</select></label>';
    const skill = c.ability ? '<span class="sg-overline"> · '+esc(c.ability.replaceAll('-',' '))+'</span>' : '';
    const ability = c.event ? '<div class="sg-story sg-event"><span class="sg-overline">'+esc(c.scene || 'Episode detail')+'</span>'+skill+'<p>'+esc(c.event)+'</p></div>' : '';
    let content;
    if(page==='battle') {
      const b=battle;
      const buttons=b.ended?'':b.moves.map(k=>{const m=dex.moves[k], f=mult(m.type,b.f.p);return '<button class="sg-move" data-move="'+esc(k)+'" '+(b.pp[k]?'':'disabled')+'>'+esc(m.name)+typeText([m.type])+'<small>'+b.pp[k]+' / '+m.pp+' PP'+(f===1?'':' · '+f+'×')+'</small></button>';}).join('');
      content='<div class="sg-field">'+profile(b.p,'Ash’s partner')+profile(b.f,'Opponent')+'</div><p class="sg-log" role="status">'+esc(b.logs.join(' '))+'</p><div class="sg-moves">'+buttons+'</div><div class="sg-actions">'+(b.ended?'<strong>'+esc(result)+'</strong><button data-action="retry">Retry practice</button>':'')+'<button class="sg-primary" data-action="outcome">See what happened in the anime</button></div>';
    } else if(page==='outcome') {
      content='<div class="sg-story"><span class="sg-overline">WHAT HAPPENED</span><p>'+esc(c.end)+'</p></div><div class="sg-actions">'+(at<chapters.length-1?'<button class="sg-primary" data-action="advance">Next chapter →</button>':'<strong class="sg-finish">Journey complete</strong><button data-action="restart">Back to Pallet Town</button>')+'</div>';
    } else {
      content=sceneCast+'<div class="sg-story"><span class="sg-overline">THE SETUP</span><p>'+esc(c.setup)+'</p><span class="sg-overline">THE TURN</span><p>'+esc(c.turn)+'</p></div>'+ability+'<div class="sg-actions">'+(c.foeMoves.length?'<button class="sg-primary" data-action="battle">Play practice battle</button>':'')+'<button '+(c.foeMoves.length?'':'class="sg-primary" ')+'data-action="outcome">'+(c.foeMoves.length?'Skip to story outcome':at===chapters.length-1?'Finish the journey':c.moves.length?'Play '+esc(dex.moves[c.moves[0]].name)+' scene':'See what happened next')+'</button></div>';
    }
    body.innerHTML='<div class="sg-head">'+nav+'<p class="sg-overline">'+region+' · '+(at===chapters.length-1?'EPILOGUE':'SEASON '+c.season)+'</p><h2>'+esc(c.title)+'</h2><p class="sg-place">'+esc(c.place)+'</p></div>'+content+'<p class="sg-credit">Unofficial fan adaptation · <a href="'+chapterSource(c.episode)+'" target="_blank" rel="noopener">Episode '+esc(c.episode)+'</a> · <a href="https://pokeapi.co/v2" target="_blank" rel="noopener">PokéAPI data</a></p>';
  }
  function launch() {
    if (modeOpen) return;
    modeOpen=true; sheet.showModal(); draw(); focusStart.focus();
  }
  open.addEventListener('click',launch);
  focusStart.addEventListener('click',()=>sheet.close());
  sheet.addEventListener('close',() => { modeOpen=false; open.focus(); });
  sheet.addEventListener('keydown', e => { e.stopPropagation(); });
  sheet.addEventListener('keyup', e => { e.stopPropagation(); });
  body.addEventListener('change',e => { if(e.target.id==='saga-select') { jump(Number(e.target.value)); body.querySelector('select').focus(); } });
  body.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    let jumpTo=null;
    switch(b.dataset.action){
      case 'battle': case 'retry': newBattle(chapters[at]); break;
      case 'outcome': page='outcome'; save(); break;
      case 'advance': max=Math.max(max,at+1); jumpTo=at+1; break;
      case 'restart': jumpTo=0; break;
      default: if(b.dataset.move) turn(b.dataset.move); else return;
    }
    if(jumpTo!==null) jump(jumpTo); else draw();
    if(b.dataset.move && !battle.ended) {
      const target=Array.from(body.querySelectorAll('[data-move]')).find(x=>x.dataset.move===b.dataset.move&&!x.disabled);
      (target || body.querySelector('[data-move]:not(:disabled)'))?.focus();
    } else body.querySelector('.sg-primary, [data-action="restart"], .sg-move')?.focus();
  });
  if(new URLSearchParams(location.search).get('mode')==='anime') launch();
})();
