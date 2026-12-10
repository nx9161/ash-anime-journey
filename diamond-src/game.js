(() => {
'use strict';
const D=JSON.parse(document.getElementById('dex').textContent);
const $=id=>document.getElementById(id), canvas=$('world'), c=canvas.getContext('2d');
const upper=$('upper-ui'), lower=$('lower-ui'), buttons=$('touch-screen');
const size=16, WW=canvas.width, HH=canvas.height, KEY='sinnoh.diamond.opening.v1';
const evo={turtwig:['grotle',18],chimchar:['monferno',14],piplup:['prinplup',16],starly:['staravia',14],bidoof:['bibarel',15],shinx:['luxio',15],kricketot:['kricketune',10]};
const starterType={turtwig:'Grass',chimchar:'Fire',piplup:'Water'};
const rivalry={turtwig:'chimchar',chimchar:'piplup',piplup:'turtwig'};
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[x]));
const init=()=>({map:'twin',x:13,y:12,dir:'up',party:[],box:[],balls:0,potions:1,cash:3000,flags:{},checks:[],steps:0});
let S=init(), deepSave=load(), page='title', battle=null, talk=null, screen='', nextScene=null, stamp='', stampTime=0;
let spriteAP=0, trail=null, flash=0, motionAt=0, activeSound=false, ac=null, ignoreSteps=0;
let held='', lastStep=0, heldKey=false;
const now=()=>performance.now();
const mapNow=()=>maps[S.map];
const saving=()=> {try{localStorage.setItem(KEY,JSON.stringify(S));deepSave=true;return true}catch{return false}};
function load(){try{const p=JSON.parse(localStorage.getItem(KEY));return p&&maps[p.map]&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Array.isArray(p.party)&&p.party.every(x=>D.p[x.id]&&Array.isArray(x.moves))?p:null}catch{return null}}
function beep(type='ok'){if(!activeSound)return;try{ac ||= new AudioContext();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();const t=ac.currentTime;o.type='triangle';o.frequency.setValueAtTime({ok:620,hit:180,win:880,warp:440}[type]||520,t);o.frequency.exponentialRampToValueAtTime(type==='hit'?82:750,t+.12);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.14)}catch{}}
function objective(){const f=S.flags;return f.badge?'Coal Badge earned. Keep exploring and training.':!f['met-barry']?'Find Barry in Twinleaf Town.':!f.starter?'Follow Barry to Lake Verity. (Route 201 west)':!f.rowan?'Visit Professor Rowan in Sandgem Town.':!f['met-city']?'Go north through Route 202 to Jubilife City.':!f['rival-win']?'Find Barry east of Jubilife City on Route 203.':!f.mine?'Find Roark in Oreburgh Mine.': 'Challenge Roark in the Oreburgh Gym.'}
function start(resume){if(resume){const p=load();if(p)S=p}else S=init();page='world';$('splash').hidden=true;rememberSpot();show()}
function rememberSpot(){stamp=mapNow().name;stampTime=now()}
function text(name,lines,onDone){talk={name,lines:Array.isArray(lines)?lines:[lines],i:0,onDone};screen='';show()}
function closeText(){const t=talk;if(!t)return;if(++t.i<t.lines.length){show();return}talk=null;t.onDone?.();show()}
function nameOf(id){return D.p[id].name}
function stats(id,L){const p=D.p[id].stats;let out={};for(const [s,b] of Object.entries(p))out[s]=Math.floor((2*b+17)*L/100)+(s==='hp'?L+10:5);return out}
function canMove(k){const m=D.m[k];return !!m&&(m.power||['growl','leer','tail-whip','withdraw','defense-curl','harden','rock-polish','stealth-rock','splash','teleport'].includes(k))}
function movesFor(id,l){let m=D.p[id].learn.filter(([k,L])=>L<=l&&canMove(k)).map(([k])=>k).slice(-4);if(!m.some(k=>D.m[k].power))m=[...m.slice(-3),'tackle'];return [...new Set(m)].map(id=>({id,pp:D.m[id].pp}))}
function mon(id,L){const a=stats(id,L);return {id,L,max:a.hp,hp:a.hp,xp:L**3,moves:movesFor(id,L)}}
const live=v=>v&&v.hp>0;
function heal(){for(const p of S.party){p.hp=p.max;p.moves.forEach(m=>m.pp=D.m[m.id].pp)}}
function event(action){beep();const f=S.flags;
 switch(action){
 case 'home': heal(); text('Mom',[f.starter?'Get some rest. You and your Pokémon are ready to go again.':'Barry was looking for you. Check the path north of home.']);saving();break;
 case 'neighbors': text('Neighbor','Rowan’s lab is in Sandgem Town, east of Route 201.');break;
 case 'barry-home':case 'barry-intro': f['met-barry']=true;text('Barry',['You’re finally here! Let’s check Lake Verity.','Go north to Route 201, then take the west path.']);saving();break;
 case 'briefcase':if(f.starter)text('Barry','That Starly came out of nowhere. Rowan’s lab is in Sandgem.');else{talk=null;screen='starter';show()}break;
 case 'potion':if(!f.potion){S.potions++;f.potion=true;text('Clerk','Take this Potion. It restores 20 HP.');saving()}else text('Clerk','Walk through the tall grass to find wild Pokémon.');break;
 case 'rowan':if(!f.starter){text('Rowan','Visit Lake Verity first. Barry is waiting.');break}if(!f.rowan){f.rowan=true;S.balls+=5;heal();text('Professor Rowan',['You handled yourself well at the lake. Keep your Pokémon.','Take a Pokédex and five Poké Balls. The route to Jubilife City is open.']);saving()}else text('Professor Rowan','See how many species you can register in your Pokédex.');break;
 case 'sand-guide':text('Dawn','The lab is the blue building west of here. Route 202 goes north.');break;
 case 'heal':heal();f.checkpoint={map:S.map,x:S.x,y:S.y};text('Nurse','Your team’s HP and PP have been restored.');saving();break;
 case 'shop':screen='shop';show();break;
 case 'school':f['met-city']=true;text('Trainer’s School',['Moves use PP. Types and move categories affect damage. Restock Potions and train your team before the Gym.','Barry is waiting on Route 203, east of Jubilife.']);saving();break;
 case 'watch':f.watch=true;text('Pokétch President','Here’s a Pokétch. You can now see your step count on the touch screen.');saving();break;
 case 'city-barry':f['met-city']=true;text('Barry','I’ll be waiting east of town on Route 203. Let’s see which starter is stronger!');saving();break;
 case 'rival-battle': if(!f['rival-win'])begin('rival',[['starly',7],[rivalry[S.flags.starter],9]],'Barry','rival-win');else text('Barry','You got me this time. Oreburgh is east, through the cave.');break;
 case 'rock-smash':if(!f.rocksmash){f.rocksmash=true;saving()}text('Hiker','Take HM06: Rock Smash. Roark’s Coal Badge gives you permission to use it outside battle.');break;
 case 'ore-guide':text('Gym Guide',f.mine?'The Gym is open. Water, Grass, and Fighting help against Rock.':'Roark went to the mine. Follow the south road.');break;
 case 'mine-roark':f.mine=true;text('Roark',['Rock Smash breaks brittle rock. You’ll need my badge to use it in the field.','Meet me at the Gym. I’ll be waiting.']);saving();break;
 case 'miner':text('Miner','Onix and Geodude turn up in the mine. The Pokémon Center is back in the city.');break;
 case 'gym-door':if(!f.mine)text('Notice','Roark is at Oreburgh Mine, south of town.');else enter({id:'gym',x:14,y:18});break;
 case 'roark':if(!f.badge)begin('gym',[['geodude',12],['onix',12],['cranidos',14]],'Leader Roark','badge');else text('Roark','That Coal Badge is earned. Well played.');break;
 case 'tristan':if(!f.tristan)begin('trainer',[['starly',5]],'Youngster Tristan','tristan');else text('Tristan','You can heal in Jubilife City.');break;
 case 'kaitlin':if(!f.kaitlin)begin('trainer',[['bidoof',5],['starly',5]],'Lass Kaitlin','kaitlin');else text('Kaitlin','The cave ahead leads to Oreburgh.');break;
 case 'jonathon':if(!f.jonathon)begin('trainer',[['geodude',10]],'Youngster Jonathon','jonathon');else text('Jonathon','Roark is on the north platform.');break;
 case 'darius':if(!f.darius)begin('trainer',[['geodude',8],['onix',8]],'Youngster Darius','darius');else text('Darius','Your team has come a long way.');break;
 }
}
function enter(w){if(w.gate&&!S.flags[w.gate]){const hint={starter:'Barry is waiting at Lake Verity. Head west.',rowan:'Talk to Professor Rowan before leaving Sandgem.','rival-win':'Barry cuts in. You need to battle him before leaving Route 203.'};text('',hint[w.gate]);return false}
 S.map=w.id;S.x=w.x;S.y=w.y;trail=null;ignoreSteps=2;screen='';if(S.map==='city')S.flags['met-city']=true;rememberSpot();beep('warp');saving();show();return true;
}
function objects(m){return m.npcs.filter(n=>!(n.action==='mine-roark'&&S.flags.mine)&&!(n.action==='barry-intro'&&S.flags.starter))}
function touch(){if(page!=='world'||screen||talk)return;const m=mapNow(),[dx,dy]=dirs[S.dir],x=S.x+dx,y=S.y+dy;
 const n=objects(m).find(n=>n.x===x&&n.y===y);if(n){event(n.action);return}
 const d=m.doors.find(d=>(d.at[0]===S.x&&d.at[1]===S.y&&S.dir==='up')||(d.door[0]===x&&d.door[1]===y));if(d){event(d.action);return}
 const u=m.signs.find(s=>s.x===x&&s.y===y||s.x===S.x&&s.y===S.y);if(u)text('Sign',u.txt);
}
function walk(dir){if(page!=='world'||screen||talk||!dirs[dir])return;S.dir=dir;const m=mapNow(),[dx,dy]=dirs[dir],x=S.x+dx,y=S.y+dy,t=m.cells[y]?.[x];
 const w=m.links[x+','+y];if(w){enter(w);return}
 if(!t||['tree','water','solid','wall','rock'].includes(t)||objects(m).some(n=>n.x===x&&n.y===y)){return}
 trail={x:S.x,y:S.y,toX:x,toY:y,when:now()};S.x=x;S.y=y;S.steps++;lastStep=now();spriteAP++;
 if(ignoreSteps>0){ignoreSteps--;return}
 if((t==='grass'||t==='cavegrass')&&S.party.some(live)&&m.enc.length&&Math.random()<.16){
 let i=Math.random()*100,row=m.enc.find(a=>(i-=a[3])<0)||m.enc[0];
 begin('wild',[[row[0],row[1]+Math.floor(Math.random()*(row[2]-row[1]+1))]]);
 }
}
function starter(p){if(S.flags.starter||!Object.hasOwn(starterType,p))return;
 S.flags.starter=p;S.flags['met-barry']=true;S.party=[mon(p,5)];screen='';saving();begin('tutorial',[['starly',2]]);
}
function begin(kind,team,who='',flag=''){if(!S.party.some(live)){heal()}
 battle={kind,team:team.map(([id,l])=>mon(id,l)),i:0,ally:S.party.findIndex(live),who,flag,ui:'commands',log:who?who+' challenges you!':kind==='tutorial'?'A wild Starly attacks!':'A wild '+nameOf(team[0][0])+' appeared!',mods:[{},{}],hazard:[false,false],forced:false};
 S.checks=[...new Set([...S.checks,team[0][0]])];screen='';talk=null;page='battle';flash=now();beep('warp');show();}
const A=()=>S.party[battle.ally], F=()=>battle.team[battle.i];
function typeFactor(move,foe){const row=D.t[move.type];return D.p[foe.id].types.reduce((a,t)=>a*(row?.no_damage_to.includes(t)?0:row?.double_damage_to.includes(t)?2:row?.half_damage_to.includes(t)?.5:1),1)}
const mult=x=> x<0?2/(2-x):(2+x)/2;
function attack(who,id){
 const user=who===0?A():F(), foe=who===0?F():A(), own=battle.mods[who], other=battle.mods[1-who], mv=D.m[id]||{name:'Struggle',type:'normal',cat:'physical',power:50,acc:100};
 const q=user.moves.find(m=>m.id===id);if(q)q.pp=Math.max(0,q.pp-1);
 let s=nameOf(user.id)+' used '+mv.name+'!';
 if(Math.random()*100>=mv.acc)return s+' It missed.';
 if(id==='stealth-rock'){battle.hazard[1-who]=true;return s+' Pointed stones surround the other team.'}
 if(!mv.power){const mods={growl:['attack',-1,other],leer:['defense',-1,other],'tail-whip':['defense',-1,other],withdraw:['defense',1,own],'defense-curl':['defense',1,own],harden:['defense',1,own],'rock-polish':['speed',2,own]};const spec=mods[id];if(!spec)return s+' Nothing happened.';spec[2][spec[0]]=Math.max(-6,Math.min(6,(spec[2][spec[0]]||0)+spec[1]));return s+' '+(spec[1]>0?'Raised ':'Lowered ')+spec[0]+'.'}
 const factor=typeFactor(mv,foe), off=mv.cat==='special'?'special-attack':'attack',def=mv.cat==='special'?'special-defense':'defense';
 if(factor===0)return s+' It had no effect.';
 let pow=mv.power;
 const ability=D.p[user.id].ability;
 if(user.hp*3<=user.max&&((mv.type==='fire'&&ability.includes('blaze'))||(mv.type==='water'&&ability.includes('torrent'))||(mv.type==='grass'&&ability.includes('overgrow'))))pow*=1.5;
 const power=Math.floor((Math.floor(2*user.L/5+2)*pow*stats(user.id,user.L)[off]*mult(own[off]||0)/(stats(foe.id,foe.L)[def]*mult(other[def]||0)))/50)+2;
 const crit=Math.random()<.0625;
 const damage=Math.max(1,Math.floor(power*factor*(D.p[user.id].types.includes(mv.type)?1.5:1)*(crit?2:1)*(.85+Math.random()*.15)));
 foe.hp=Math.max(0,foe.hp-damage);
 if(['absorb','mega-drain','leech-life'].includes(id))user.hp=Math.min(user.max,user.hp+Math.floor(damage/2));
 if(id==='struggle')user.hp=Math.max(0,user.hp-Math.max(1,Math.floor(user.max/4)));
 motionAt=now();spriteAP=who===0?1:2;beep('hit');
 return s+(crit?' Critical hit!':'')+(factor>1?' Super effective!':factor<1?' Not very effective.':'');
}
function foePick(){
 const foe=F();const picks=foe.moves.filter(m=>m.pp>0).map(m=>m.id);if(!picks.length)return 'struggle';
 if(battle.kind==='gym'){
 let pattern={geodude:['rock-throw','stealth-rock','defense-curl'],onix:['rock-throw','rock-polish','screech'],cranidos:['headbutt','pursuit','leer']}[foe.id];
 if(pattern){const i=picks.filter(x=>pattern.includes(x));if(i.length)return i.sort((a,b)=>score(b)-score(a))[0]}
 }
 return picks[0+Math.floor(Math.random()*picks.length)];
 function score(k){const m=D.m[k];return (m.power||5)*typeFactor(m,A())}
}
function stepBattle(id){
 const b=battle;if(!b||b.ui==='end'||b.forced)return;
 if(id!=='struggle'&&!A().moves.some(m=>m.id===id&&m.pp>0))return;
 const e=foePick(), pa=D.m[id]?.priority||0, pb=D.m[e]?.priority||0;
 const f=pa===pb?(stats(A().id,A().L).speed*mult(b.mods[0].speed||0)>=stats(F().id,F().L).speed*mult(b.mods[1].speed||0)):pa>pb;
 const logs=[];if(f){logs.push(attack(0,id));if(live(F())&&live(A()))logs.push(attack(1,e))}else{logs.push(attack(1,e));if(live(A())&&live(F()))logs.push(attack(0,id))}
 b.log=logs.join(' ');resolve();show();
}
function xp(p,foe){const out=[];const n=Math.ceil((D.p[foe.id].exp||50)*foe.L/7*(battle.who?1.5:1));p.xp+=n;out.push('Gained '+n+' EXP.');
 while((p.L+1)**3<=p.xp&&p.L<100){p.L++;let evolution=evo[p.id];if(evolution&&p.L>=evolution[1]){out.push(nameOf(p.id)+' evolved into '+nameOf(evolution[0])+'!');p.id=evolution[0]}
  const max=stats(p.id,p.L).hp;p.hp+=max-p.max;p.max=max;out.push('Lv. '+p.L+'!');
  for(const [id,l] of D.p[p.id].learn)if(l===p.L&&canMove(id)&&!p.moves.some(q=>q.id===id)){if(p.moves.length===4){const i=p.moves.findIndex(q=>!D.m[q.id].power);p.moves.splice(Math.max(0,i),1)}p.moves.push({id,pp:D.m[id].pp});out.push('Learned '+D.m[id].name+'!')}
 }
 return out.join(' ');
}
function resolve(){
 const b=battle;if(!live(F())){
 const down=F();b.log+=' '+nameOf(down.id)+' fainted. '+xp(A(),down);
 if(b.i+1<b.team.length){b.i++;b.mods[1]={};S.checks=[...new Set([...S.checks,F().id])];b.log+=' '+b.who+' sent out '+nameOf(F().id)+'!';b.ui='commands'}else{
 if(b.flag)S.flags[b.flag]=true;if(b.kind==='gym'){S.cash+=1680;S.flags.tm76=true;b.log='Roark was defeated! You earned the Coal Badge and TM76. The first-badge build is complete.'}else if(b.who){S.cash+=320;b.log+=' You beat '+b.who+'!'}else if(b.kind==='tutorial')b.log='Starly fled. Your starter is safe. Take it to Professor Rowan in Sandgem Town.';
 b.ui='end';beep('win');saving();
 }}
 if(!live(A())&&b.ui!=='end'){const i=S.party.findIndex(live);if(i>=0){b.forced=true;b.ui='party';b.log+=' Choose your next Pokémon.'}else{
 b.ui='end';b.lost=true;b.log='Your team fainted. You returned to get healed.';
 if(b.kind==='tutorial'){b.lost=false;b.log='Barry helped you get away from Starly. Rowan is waiting in Sandgem.'}
 }}
 if(b.ui!=='end'&&!b.forced)b.ui='commands';
}
function switchTo(i){const b=battle;if(!live(S.party[i])||i===b.ally)return;const forced=b.forced;b.ally=i;b.forced=false;b.mods[0]={};b.log='Go, '+nameOf(A().id)+'!';
 if(b.hazard[0]){A().hp=Math.max(0,A().hp-Math.max(1,Math.floor(A().max/8)));b.log+=' Pointed stones hurt it!'}
 if(!forced&&live(A()))b.log+=' '+attack(1,foePick());resolve();show();}
function tryBall(){const b=battle;if(b.kind!=='wild'||S.balls<1)return;S.balls--;
 const f=F(), odds=((3*f.max-2*f.hp)*D.p[f.id].catch)/(3*f.max*255);
 if(Math.random()<odds){if(S.party.length<6)S.party.push(f);else S.box.push(f);b.log='Caught '+nameOf(f.id)+'! '+(S.party.includes(f)?'Added to your party.':'Sent to storage.');b.ui='end';beep('win');saving()}
 else{b.log='The Pokémon broke free! '+attack(1,foePick());resolve()}
 show();
}
function potion(index){const item=S.party[index];if(!live(item)||item.hp===item.max||S.potions<1)return;S.potions--;item.hp=Math.min(item.max,item.hp+20);
 if(page==='battle'){battle.log='Used a Potion. '+attack(1,foePick());resolve()}else saving();show();}
function endBattle(){
 const b=battle;battle=null;page='world';ignoreSteps=3;
 if(b.lost){heal();const h=S.flags.checkpoint||{map:'twin',x:13,y:12};S.map=h.map;S.x=h.x;S.y=h.y;trail=null;rememberSpot()}
 else if(!S.party.some(live))heal();
 saving();show();
}
const imgCache={};function img(id,side){const key=id+'-'+side;if(!imgCache[key]){let p=new Image();if(D.p[id][side])p.src='data:image/png;base64,'+D.p[id][side];imgCache[key]=p}return imgCache[key]}
function hp(p,kind){const pc=p.hp/p.max*100;return '<div class="hp '+kind+'"><div class="row"><b>'+esc(nameOf(p.id))+'</b><span>Lv'+p.L+'</span></div><div class="track"><i style="width:'+pc+'%;background:'+(pc>50?'#43a956':pc>23?'#d8a43d':'#c85142')+'"></i></div>'+ (kind==='player'?'<span>'+p.hp+'/'+p.max+' HP</span>':'')+'</div>'}
function dialog(name,message){return '<div class="dialog" role="status">'+(name?'<b>'+esc(name)+'</b>':'')+esc(message)+'<span class="arrow" aria-hidden="true">▼</span></div>'}
const goButton=(action,label,cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
function top(){const b=battle;if(page==='battle'&&b)upper.innerHTML=hp(F(),'foe')+hp(A(),'player')+dialog('',b.log);else upper.innerHTML=talk?dialog(talk.name,talk.lines[talk.i]):''}
function show(){
 $('location').textContent=(page==='battle'?'BATTLE · ':'')+mapNow().name.toUpperCase();
 $('game-badge').textContent=S.flags.badge?'◆ 1 / 1':'◇ 0 / 1';$('objective-top').textContent=page==='battle'?'COMMANDS':S.flags.watch?S.steps+' STEPS':'ADVENTURE';top();
 if(page==='title'){lower.innerHTML='<p class="objective">A top-down monster-catching RPG.</p><p class="panelnote">Explore from Twinleaf Town to Oreburgh Gym.</p>';return}
 if(page==='battle'){
 const b=battle;if(b.ui==='end'){lower.innerHTML='<div class="grid">'+goButton('battle-end','Continue →','primary')+'</div>';return}
 if(b.ui==='fight'){const m=A().moves.some(x=>x.pp>0)?A().moves:[{id:'struggle',pp:1}];lower.innerHTML='<div class="grid">'+m.map(q=>{const d=D.m[q.id],title=d?esc(d.name)+'<small>'+esc(d.type.toUpperCase())+' · '+q.pp+'/'+d.pp+' PP</small>':'Struggle';return goButton('move:'+q.id,title,'primary',!q.pp)}).join('')+'</div>';return}
 if(b.ui==='bag'){lower.innerHTML='<div class="grid">'+goButton('ball','Poké Ball ×'+S.balls,'blue',S.balls<1||b.kind!=='wild')+goButton('potion-party','Potion ×'+S.potions,'blue',S.potions<1)+'</div><p class="panelnote">'+(b.kind==='wild'?'Weaken a wild Pokémon to improve your chances.':'Poké Balls are only for wild encounters.')+'</p>';return}
 if(b.ui==='party'||b.ui==='potionparty'){lower.innerHTML=party('combat',b.ui==='potionparty');return}
 lower.innerHTML='<div class="grid">'+goButton('fight','FIGHT','warn')+goButton('bag','BAG','blue')+goButton('party','POKÉMON','blue')+goButton('run','RUN','',!['wild'].includes(b.kind))+'</div>';return;
 }
 if(talk){lower.innerHTML=goButton('message','Continue →','primary');return}
 if(screen==='starter'){lower.innerHTML='<p class="objective">Choose your first Pokémon</p><div class="grid three">'+Object.entries(starterType).map(([m,t])=>goButton('starter:'+m,'<img class="starter-icon" alt="" src="data:image/png;base64,'+D.p[m].front+'">'+esc(nameOf(m))+'<small>'+t+'</small>','primary')).join('')+'</div>';return}
 if(screen==='menu'){lower.innerHTML='<div class="grid">'+goButton('world-party','Pokémon')+goButton('dex-page','Pokédex')+goButton('world-bag','Bag')+goButton('save','Save')+goButton('close','Back')+'</div>';return}
 if(screen==='party'||screen==='potionparty'){lower.innerHTML=party('world',screen==='potionparty')+goButton('back-menu','Back');return}
 if(screen==='dex'){lower.innerHTML='<p class="objective">Seen '+S.checks.length+' · Owned '+new Set([...S.party,...S.box].map(x=>x.id)).size+'</p><p class="panelnote">'+S.checks.map(x=>esc(nameOf(x))).join(' · ')+'</p>'+goButton('back-menu','Back');return}
 if(screen==='tm'){lower.innerHTML='<p class="objective">Teach Stealth Rock</p>'+S.party.map((p,i)=>goButton('teach:'+i,esc(nameOf(p.id)),'',!['geodude','onix','cranidos'].includes(p.id)||p.moves.some(m=>m.id==='stealth-rock'))).join('')+goButton('world-bag','Back');return}
 if(screen==='bag'){lower.innerHTML='<div class="grid">'+goButton('world-potion','Potion ×'+S.potions,'',S.potions<1)+(S.flags.tm76?goButton('use-tm','Use TM76'):'')+goButton('back-menu','Back')+'</div><p class="panelnote">Poké Balls ×'+S.balls+' · ₽'+S.cash+(S.flags.badge?' · Coal Badge · TM76':'')+(S.flags.rocksmash?' · HM06':'')+'</p>';return}
 if(screen==='shop'){lower.innerHTML='<div class="grid">'+goButton('buy-ball','Buy Poké Ball · ₽200','',S.cash<200)+goButton('buy-potion','Buy Potion · ₽300','',S.cash<300)+goButton('close','Leave')+'</div><p class="panelnote">Wallet ₽'+S.cash+' · You have '+S.balls+' Balls and '+S.potions+' Potions</p>';return}
 lower.innerHTML='<p class="objective">'+esc(objective())+'</p><div class="grid">'+goButton('interact','Talk / Inspect','primary')+goButton('open-menu','Menu / Save')+'</div>';
}
function party(context,pot){return S.party.length?S.party.map((p,i)=>'<div class="party-row"><img alt="" src="data:image/png;base64,'+D.p[p.id].front+'">'+goButton((pot?'heal:':context==='combat'?'switch:':'lead:')+i,esc(nameOf(p.id))+' · Lv'+p.L+' · '+p.hp+'/'+p.max+' HP','',pot?p.hp===p.max||!live(p):context==='combat'?i===battle.ally||!live(p):i===0)+'</div>').join(''):'<p class="panelnote">You haven’t chosen your starter yet.</p>'}
function act(action){beep();const [key,v]=action.split(':');
 if(key==='starter')return starter(v);if(key==='message')return closeText();if(key==='battle-end')return endBattle();
 if(page==='battle'){
 switch(key){
 case 'fight':case 'bag':case 'party':battle.ui=key;break;
 case 'move':return stepBattle(v);
 case 'switch':return switchTo(+v);
 case 'heal':return potion(+v);
 case 'ball':return tryBall();
 case 'potion-party':battle.ui='potionparty';break;
 case 'run':if(battle.kind==='wild'){battle.log='Got away safely.';battle.ui='end'}break;
 }show();return;
 }
 switch(key){
 case 'interact':return touch();
 case 'open-menu':case 'back-menu':screen='menu';break;
 case 'world-party':screen='party';break;
 case 'dex-page':screen='dex';break;
 case 'world-bag':screen='bag';break;
 case 'world-potion':screen='potionparty';break;
 case 'use-tm':if(S.flags.tm76)screen='tm';break;
 case 'teach':{
   const p=S.party[+v];if(!S.flags.tm76||!p||!['geodude','onix','cranidos'].includes(p.id)||p.moves.some(m=>m.id==='stealth-rock'))break;
   if(p.moves.length>=4)p.moves.shift();p.moves.push({id:'stealth-rock',pp:D.m['stealth-rock'].pp});
   S.flags.tm76=false;saving();return text('TM76',nameOf(p.id)+' learned Stealth Rock.');
 }
 case 'close':screen='';break;
 case 'save':return text('Save',saving()?'Your progress was saved.':'Browser storage is unavailable.');
 case 'lead':if(+v>0&&live(S.party[+v])){const [p]=S.party.splice(+v,1);S.party.unshift(p);saving()}break;
 case 'heal':return potion(+v);
 case 'buy-ball':if(S.cash>=200){S.cash-=200;S.balls++;saving()}break;
 case 'buy-potion':if(S.cash>=300){S.cash-=300;S.potions++;saving()}break;
 }show();}
function back(){if(page==='battle'){if(battle.ui==='end')endBattle();else if(!battle.forced){battle.ui='commands';show()}return}if(talk){closeText();return}if(screen==='starter')return;screen='';show()}
function confirm(){if(page==='title'){start(!!deepSave);return}if(talk){closeText();return}if(page==='battle'){if(battle.ui==='end')endBattle();else lower.querySelector('button:not(:disabled)')?.click();return}if(screen){lower.querySelector('button:not(:disabled)')?.click();return}touch();}
buttons.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled)act(b.dataset.action)});
$('confirm').onclick=confirm;$('cancel').onclick=back;
$('menu').onclick=()=>{if(page==='world'&&!talk&&screen!=='starter'){screen=screen?'':'menu';show()}};
$('sound').onclick=()=>{activeSound=!activeSound;$('sound').textContent=activeSound?'♫':'♪';$('sound').setAttribute('aria-pressed',String(activeSound));beep()};
$('start').textContent=deepSave?'Continue':'Start game';$('start').onclick=()=>start(!!deepSave);
function direction(e){return {ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}[e.code]}
document.addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code)){return}const d=direction(e);if(d){e.preventDefault();if(!e.repeat){held=d;heldKey=true;walk(d)}return}if(e.repeat)return;if(['KeyZ','Space'].includes(e.code)){e.preventDefault();confirm()}if(['KeyX','Escape','Backspace'].includes(e.code)){e.preventDefault();back()}if(e.code==='Enter'){e.preventDefault();$('menu').click()}});
document.addEventListener('keyup',e=>{if(direction(e)===held&&heldKey){held='';heldKey=false}});
window.addEventListener('blur',()=>{held='';heldKey=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){held='';if(page==='world'&&!talk)saving()}});
document.querySelectorAll('[data-dir]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held=b.dataset.dir;heldKey=false;walk(held)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(!heldKey)held=''};b.onclick=e=>{if(e.detail===0)walk(b.dataset.dir)}});
const px=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
const ellipse=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()};
const pal={town:['#87b86a','#58934f','#a9cc7e'],route:['#8cb96a','#57964f','#a8c977'],city:['#92ad8a','#6f9a72','#abc496'],lake:['#7fae77','#4d9164','#9fc891']};
function tile(t,x,y,theme,n,r){
 const p=pal[theme]||pal.route;
 if(t==='water'){px(x,y,16,16,'#509fbd');px(x,y,16,2,'#79c6cf');px(x+(n+Math.floor(r/420))%8,y+5,6,1,'#8ed2db');px(x+((n+3)%9),y+11,6,1,'#4085a8');return}
 if(t==='road'){px(x,y,16,16,'#b7c4c3');px(x,y,16,1,'#d4ddd7');px(x+((n%2)*8),y,1,16,'#a4b8b7');px(x+2,y+10,6,1,'#c4d3c9');return}
 if(t==='sand'){px(x,y,16,16,'#d9bd8b');px(x+(n%12),y+((n>>4)%13),2,1,'#ead2a5');px(x+((n>>3)%13),y+(n%15),1,1,'#bba073');return}
 if(['stone','wall','cavegrass','rock','stage','gymfloor'].includes(t)){
 if(t==='gymfloor'||t==='stage'){px(x,y,16,16,t==='stage'?'#a2a9a2':'#bac2ae');px(x,y,16,1,'#a4b29e');px(x,y,1,16,'#9da88f');return}
 px(x,y,16,16,t==='wall'?'#5d5355':'#907d68');px(x+((n>>2)%13),y+n%13,3,1,'#bea184');
 if(t==='wall'||t==='rock'){px(x+1,y+3,13,11,'#493f45');px(x+3,y+1,10,10,'#756568');px(x+6,y+3,6,3,'#978286');px(x+4,y+10,8,2,'#665758')}
 else if(t==='cavegrass'){px(x+2,y+9,6,4,'#655653');px(x+9,y+3,4,5,'#74625c')};return}
 px(x,y,16,16,p[0]);
 if(t==='tree'){
 px(x+5,y+12,6,4,'#4f5142');px(x+6,y+11,4,4,'#78634a');
 px(x+1,y+5,14,8,'#326545');px(x+3,y+2,10,10,'#41854b');px(x+5,y,6,9,'#529659');px(x+4,y+4,5,4,'#6aaf60');return;
 }
 if(t==='grass'){px(x,y+13,16,3,'#6da55c');for(let i=0;i<4;i++){const xx=(i*4+(n+i)%3)%15;px(x+xx,y+5+(i%2)*3,1,7,p[1]);px(x+Math.min(xx+1,15),y+7+(i%2)*3,1,3,'#3c8147');px(x+xx,y+4+(i%2)*3,1,2,p[2]);}}
 else {px(x+(n%13),y+((n>>5)%13),2,1,p[2]);if(t==='flowers'){for(let i=0;i<3;i++){let xx=(n+i*5)%14, yy=((n>>4)+i*7)%13;px(x+xx,y+yy,2,2,['#f8dd82','#f9e4f0','#f694a6'][i]);px(x+xx,y+yy+2,1,2,p[1]);}}}
}
function building(d,x,y,t){
 const w=d.w*16,h=d.h*16, roof={home:'#ae545b',rival:'#9b5454',lab:'#4e789b',center:'#ce616a',mart:'#537ba9',school:'#8470a0',gym:'#7c635f'}[d.kind]||'#6d7d8e';
 const side={gym:'#a1988a',lab:'#c2cbd0',center:'#efe6ce',mart:'#dfdfde'}[d.kind]||'#e2d1b3';
 px(x+5,y+h-1,w,5,'#527453');px(x+2,y+23,w-4,h-23,'#4f5562');px(x+4,y+21,w-8,h-23,side);px(x+7,y+29,w-14,2,'#b6afb4');
 px(x,y+16,w,12,'#4f454d');px(x+2,y+11,w-4,13,roof);px(x+8,y+4,w-16,17,roof);px(x+12,y+5,w-24,2,'#d0b4ac');px(x+2,y+15,w-4,1,'#e4b8b355');
 for(let i=8;i<w-6;i+=9)px(x+i,y+13,1,11,'#25293736');
 const doorX=x+Math.floor(d.w/2)*16+2;px(doorX,y+h-18,12,16,'#243742');px(doorX+2,y+h-16,8,13,'#6e8a98');px(doorX+2,y+h-10,8,1,'#a2c4d5');px(doorX+9,y+h-7,1,2,'#f1d47b');
 for(const wx of [x+11,x+w-23]){px(wx,y+h-22,12,10,'#565a62');px(wx+1,y+h-21,10,7,'#76a9bd');px(wx+2,y+h-20,8,2,'#a7d1e1');px(wx+5,y+h-21,1,7,'#50748a')}
 if(['lab','center','mart','school','gym'].includes(d.kind)){const sign={lab:'LAB',center:'POKé',mart:'MART',school:'SCHOOL',gym:'GYM'}[d.kind];px(x+Math.floor(w/2)-17,y+20,34,10,'#e9e8db');c.fillStyle='#263b56';c.font='bold 8px monospace';c.textAlign='center';c.fillText(sign,x+w/2,y+28)}
}
function person(x,y,col,dir,t,role=''){
 ellipse(x+8,y+15,6,2,'#263d3755');
 px(x+3,y+3,10,9,'#31333b');px(x+2,y+7,12,5,'#303742');
 px(x+4,y+2,8,9,col);px(x+3,y+6,10,2,col);px(x+5,y+3,5,1,'#ffffff50');
 if(dir!=='up'){px(x+4,y+8,8,4,'#e9b785');px(x+(dir==='right'?10:dir==='left'?5:6),y+9,dir==='down'?5:1,1,'#42383e');}
 else px(x+4,y+8,8,4,'#725240');
 px(x+3,y+12,10,3,role==='rival'?'#bc7e33':role==='leader'?'#6b4749':'#25395d');
 px(x+4,y+15,3,2+(t?1:0),'#283848');px(x+9,y+15,3,2+(t?0:1),'#283848');
 if(role==='player'){px(x+3,y+12,3,2,'#d96f58');px(x+9,y+5,3,1,'#e7d6c6')}
}
function signArt(x,y){px(x+7,y+6,2,8,'#745b47');px(x+2,y+3,12,6,'#5a594d');px(x+3,y+4,10,4,'#e6cc91');px(x+5,y+5,6,1,'#a88d67')}
function renderWorld(t){
 const m=mapNow(), frac=trail?Math.min(1,(t-trail.when)/106):1;
 const cx=trail&&frac<1?trail.x+(trail.toX-trail.x)*frac:S.x;
 const cy=trail&&frac<1?trail.y+(trail.toY-trail.y)*frac:S.y;
 const vw=WW/1.18,vh=HH/1.18;
 const ox=Math.max(0,Math.min(W*size-vw,Math.floor(cx*size+8-vw/2)));
 const oy=Math.max(0,Math.min(H*size-vh,Math.floor(cy*size+8-vh/2)));
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i*size-ox,y=j*size-oy;if(x<-16||y<-16||x>WW||y>HH)continue;tile(m.cells[j][i],x,y,m.theme,((i*1973)^(j*1237))&255,t)}
 for(const d of m.doors)building(d,d.x*size-ox,d.y*size-oy,t);
 for(const d of m.signs)signArt(d.x*size-ox,d.y*size-oy);
 if(S.map==='lake'&&!S.flags.starter){px(14*16-ox+12,8*16-oy+10,11,6,'#35303a');px(14*16-ox+13,8*16-oy+11,9,4,'#be8757');px(14*16-ox+16,8*16-oy+9,4,2,'#594e4a')}
 const entities=objects(m).map(n=>({x:n.x,y:n.y,col:n.color,dir:'down',role:n.role}));entities.push({x:cx,y:cy,col:'#ba4b4e',dir:S.dir,role:'player'});
 entities.sort((a,b)=>a.y-b.y).forEach(n=>person(n.x*16-ox,n.y*16-oy-2,n.col,n.dir,n.role==='player'&&frac<1&&spriteAP%2,n.role));
 if(page!=='title'&&t-stampTime<1600&&!talk){const a=Math.min(1,(1600-(t-stampTime))/250);c.globalAlpha=a;px(7,7,150,21,'#233c52e8');px(7,7,3,21,'#a4d6ed');c.font='bold 11px monospace';c.textAlign='left';c.fillStyle='#fff';c.fillText(stamp,15,21);c.globalAlpha=1;}
}
function renderBattle(t){const m=mapNow(), cave=m.theme==='cave'||m.theme==='gym';
 px(0,0,WW,HH,cave?'#77767c':'#8fc9d6');for(let i=0;i<HH;i+=8){const p=i/HH;px(0,i,WW,8,cave?'rgb('+Math.ceil(156-p*44)+','+Math.ceil(147-p*37)+','+Math.ceil(143-p*34)+')':'rgb('+Math.ceil(139+p*51)+','+Math.ceil(193+p*24)+','+Math.ceil(215-p*39)+')')}
 if(!cave){px(0,99,WW,157,'#9eb580');px(0,101,WW,14,'#aabc8c');for(let i=0;i<12;i++){const x=i*38;px(x,95-(i%3)*4,21,15,'#7da985');px(x+4,92-(i%3)*4,17,8,'#83b292');}}
 ellipse(285,104,73,15,cave?'#665953':'#739e63');ellipse(285,101,67,12,cave?'#b5997c':'#bbcf8e');
 ellipse(104,191,86,18,cave?'#71615a':'#6d9a5c');ellipse(104,185,80,15,cave?'#b6967a':'#b5cc89');
 const k=t-motionAt<190?Math.sin((t-motionAt)/190*Math.PI)*10:0;
 const foe=img(F().id,'front'),ally=img(A().id,'back');
 if(foe.complete&&foe.naturalWidth)c.drawImage(foe,226-(spriteAP===2?k:0),5,116,116);
 if(ally.complete&&ally.naturalWidth)c.drawImage(ally,38+(spriteAP===1?k:0),72,136,136);
 if(t-flash<240){c.globalAlpha=.85*(1-(t-flash)/240);px(0,0,WW,HH,'#e9f4ff');c.globalAlpha=1}
}
function frame(t){c.imageSmoothingEnabled=false;if(held&&t-lastStep>=124&&page==='world'&&!screen&&!talk){lastStep=t;walk(held)}
 if(page==='battle'){c.setTransform(1,0,0,1,0,0);renderBattle(t)}
 else {c.setTransform(1.18,0,0,1.18,0,0);renderWorld(t)}
 requestAnimationFrame(frame)}
if(window.SINNOH_TEST===true)window.qa={start,walk,touch,act,event,state:()=>S,over:()=>battle,mon,maps,load,show,enter};
show();requestAnimationFrame(frame);
})();
