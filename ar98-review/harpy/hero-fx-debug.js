// Korean capture laboratory. All simulation overrides are scoped to this disposable run.
window.AR98_HEROFX_DEBUG=(()=>{
 const q=new URLSearchParams(location.search),enabled=q.get('ar98debug')==='1'&&q.get('ar98herofx')==='1';
 if(!enabled)return {enabled:false};
 const integer=(name,fallback,min,max)=>{const raw=q.get(name),n=raw===null?fallback:Number(raw);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.floor(n))):fallback;};
 const aliases={ranged:'0',magic:'1',melee:'2',hybrid:'3',enchant:'3'};
 const requested=q.get('ar98heroattack')||'sword',attackTypes=['sword','lightning','flame','0','1','2','3'];
 let type=aliases[requested]||requested;if(!attackTypes.includes(type))type='sword';
 const finisherTypes={storm:'sword',flash:'0',meteor:'1',quake:'2',execute:'3',thunder:'lightning',eruption:'flame'};
 let selectedFinisher=Object.hasOwn(finisherTypes,q.get('ar98herofinisher'))?q.get('ar98herofinisher'):'';if(selectedFinisher)type=finisherTypes[selectedFinisher];
 let run=null,paused=false,steps=0,speed=[.25,.5,1].includes(Number(q.get('ar98herospeed')))?Number(q.get('ar98herospeed')):1;
 let repeat=true,last=-10,hitbox=false,direction=integer('ar98herodir',0,0,7),brightness=1;
 let grade=integer('ar98herograde',0,0,2),enemy=['normal','elite','boss'].includes(q.get('ar98heroenemy'))?q.get('ar98heroenemy'):'normal';
 let count=integer('ar98herocount',3,1,24),mounted=false,panel=null;
 const ids=['C01','C02','C03','C13','C17','C18','C25','C04','C05','C06','C14','C19','C20','C07','C08','C09','C15','C21','C22','C26','C27','C28'];
 const cards=new Set((q.get('ar98herocards')||'').split(',').filter(id=>ids.includes(id))),controls={};
 if(q.get('ar98herorage')==='1')cards.add('C28');
 const anchors=new WeakMap();let preparedBurn=q.get('ar98heroburn')==='1';let slots=[],allowKill=q.get('ar98herokill')==='1',enemyDistance=integer('ar98herodist',48,12,240);
 function spawnSlot(slot){
  const e=spawnEnemy(run,enemy==='boss'?G37_ROOMS[2]:enemy==='elite'?'ELITE_OGRE':'SLIME_R1');e.x=slot.x;e.y=slot.y;
  if(!allowKill)e.hp=e.maxHp=1e15;if(preparedBurn){e.dotRemaining=3;e.dotTick=0;}
  anchors.set(e,{x:e.x,y:e.y});slot.enemy=e;slot.deadAt=null;return e;
 }
 function populate(){
  if(!run)return;run.enemies=[];slots=[];
  for(let i=0;i<count;i++){
   const u=enemyDistance+Math.floor(i/3)*32+(i%3?10:0),v=[0,-38,38][i%3],a=direction*Math.PI/4;
   const slot={x:Math.max(72,Math.min(888,run.hero.x+Math.cos(a)*u-Math.sin(a)*v)),y:Math.max(72,Math.min(888,run.hero.y+Math.sin(a)*u+Math.cos(a)*v))};slots.push(slot);spawnSlot(slot);
  }
  run.hazards=[];run.projectiles=[];run.pendingSpawns=[];
 }
 function respawn(){
  if(!allowKill)return;
  for(const slot of slots){if(slot.enemy.dead||slot.enemy.hp<=0){if(slot.deadAt===null)slot.deadAt=run.playtime;if(run.playtime-slot.deadAt>=1.5-1e-9)spawnSlot(slot);}}
 }
 // Observe native deaths immediately, including C22 secondary victims, without changing rewards/damage.
 AR98_HERO_FX.on((r,e)=>{if(r===run&&allowKill&&e.kind==='kill'){const slot=slots.find(s=>s.enemy.id===e.hits[0].id);if(slot&&slot.deadAt===null)slot.deadAt=r.playtime;}});
 const scheduled=allScheduled;allScheduled=function(r){return r===run&&allowKill?false:scheduled(r);};
 const levels=processLevelThresholds;processLevelThresholds=function(r,...args){if(r!==run||!allowKill)return levels.call(this,r,...args);r.pendingLevelUps=0;};
 function reset(){
  run=createRun(1398);startRoom(run,0);run.settings={...run.settings,sound:false,speed};
  run.weapons={sword:false,lightning:false,flame:false};run.hero.hp=run.hero.maxHp=1e15;
  if(cards.has('C28'))run.hero.hp=run.hero.maxHp*.2;
  run.waveSpawnFlags.fill(true);RUN=run;LAST_SCENE=null;accumulator=0;populate();last=-10;
  attack(!!selectedFinisher);
 }
 function attack(finisher=false){
  if(!run){reset();return;}
  if(finisher&&selectedFinisher){type=finisherTypes[selectedFinisher];if(controls['공격 종류'])controls['공격 종류'].value=type;}
  run.cards=[...cards];run.collectionConversion=/^[0-3]$/.test(type)?type+':'+grade:null;
  if(finisher){
   const card=type==='lightning'?'C26':type==='flame'?'C27':'C25';if(!run.cards.includes(card))run.cards.push(card);
   const kind=type==='sword'?'storm':type==='lightning'?'thunder':type==='flame'?'fire':['pierce','meteor','earth','execute'][+type];
   run.finisherCounts??={};run.finisherCounts[card]=FINISHER_STACK_LIMITS[kind]-1;
   if(kind==='execute'){if(!run.cards.includes('C03'))run.cards.push('C03');for(const e of run.enemies)e.enchantedMarkUntil=run.playtime+4;}
  }
  run.hero.facing=direction*Math.PI/4;
  ({sword:basicAttack,lightning:lightningAttack,flame:flameAttack}[type]||basicAttack)(run);last=run.playtime;
 }
 function step(){paused=true;steps++;if(controls['일시정지'])controls['일시정지'].checked=true;}
 function setSpeed(value){speed=[.25,.5,1].includes(Number(value))?Number(value):1;if(run)run.settings.speed=speed;if(appEls.speed)appEls.speed.textContent='×'+speed+' 배속';}
 // Keep targets in the captured frame. Native attacks, pending releases, DoT and
 // collision still run; enemy movement/attacks are disabled only in this laboratory.
 const nativeAI=enemyAI;
 enemyAI=function(r,dt){
  if(r!==run)return nativeAI.call(this,r,dt);
  for(const e of r.enemies){
   const anchor=anchors.get(e);if(anchor){e.x=anchor.x;e.y=anchor.y;}
   if(e.dead||e.hp<=0)continue;if(!allowKill){e.hp=e.maxHp=1e15;e.dead=false;}e.hitFlash=Math.max(0,e.hitFlash-dt);
   if(e.dotRemaining>0){e.dotRemaining=Math.max(0,e.dotRemaining-dt);e.dotTick+=dt;
    while(e.dotTick>=1&&!e.dead){e.dotTick-=1;hurtEnemy(r,e,4*(r.cards.includes('C15')?1.25:1),'burn');}
   }
  }
 };
 const nativeGuide=ar23DrawGuide;ar23DrawGuide=function(c,r){if(r!==run)return nativeGuide.call(this,c,r);};
 const nativeMove=manualHero;manualHero=function(r,...args){if(r!==run)return nativeMove.call(this,r,...args);};
 const nativeTick=tick;
 tick=function(r,...args){
  if(r!==run)return nativeTick.call(this,r,...args);
  if(paused&&!steps)return;steps=Math.max(0,steps-1);
  respawn();r.roomTimer=Math.min(r.roomTimer,1);r.pendingLevelUps=0;
  const result=nativeTick.call(this,r,...args);
  for(const e of r.enemies){const p=anchors.get(e);if(p){e.x=p.x;e.y=p.y;}}respawn();
  if(repeat&&r.playtime-last>Math.max(selectedFinisher?1.4:.32,weaponCooldownDuration(r,'sword')))attack(!!selectedFinisher);
  return result;
 };
 const delta=AR98_DEBUG.delta;
 AR98_DEBUG.delta=function(d,tickDuration,gameSpeed){
  if(!run)return delta(d,tickDuration,gameSpeed);
  // initialize() awaits storage boot and may replace RUN after DOMContentLoaded.
  // Reattach once it reaches its first frame; never require the reset button.
  if(RUN!==run){RUN=run;LAST_SCENE=null;accumulator=0;}
  run.settings.speed=speed;
  if(paused){if(steps){accumulator=0;return tickDuration/speed;}return 0;}
  return d; // frame() applies run.settings.speed exactly once.
 };
 const oldHud=AR98_DEBUG.draw;
 AR98_DEBUG.draw=function(c,r){
  if(r!==run)return oldHud(c,r);if(!c)return;
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#8FFFC3';c.font='12px sans-serif';
  c.fillText('공격 검수 · '+speed+'배 · '+(paused?'일시정지':'재생 중'),6,16);c.restore();
 };
 const paint=paintWorld;
 paintWorld=function(c,r,...args){const result=paint.call(this,c,r,...args);if(r===run){c.save();c.globalAlpha=1-brightness;c.fillStyle='#000';c.fillRect(0,0,args[0],args[1]);c.restore();}return result;};
 const draw=AR98_HERO_FX.draw;
 AR98_HERO_FX.draw=function(c,r){
  draw(c,r);if(r===run&&type==='lightning'&&repeat&&AR98_HERO_FX.enabled){const left=Math.max(.32,weaponCooldownDuration(r,'sword'))-(r.playtime-last);if(left>0&&left<=2/60&&targetEnemies(r).length)AR98_HERO_LIGHTNING.charge(c,r,r.hero.attackFacing);}
  if(!hitbox||r!==run)return;c.save();c.strokeStyle='#59ff86';
  for(const e of AR98_HERO_FX.state(r).events)if(['sword','flameRush','collectionSlash'].includes(e.kind)){
   c.beginPath();c.moveTo(e.x,e.y);c.arc(e.x,e.y,e.radius,e.angle-e.arc/2,e.angle+e.arc/2);c.closePath();c.stroke();
  }else if(['collectionImpact','collectionWave','collectionCluster'].includes(e.kind)){c.beginPath();c.arc(e.x,e.y,e.radius,0,Math.PI*2);c.stroke();if(e.inner){c.beginPath();c.arc(e.x,e.y,e.inner,0,Math.PI*2);c.stroke();}}
  c.restore();
 };
 function mount(){
  if(mounted)return;mounted=true;
  panel=document.createElement('details');panel.open=false;panel.id='ar98HeroFxPanel';
  panel.style.cssText='position:fixed;right:4px;top:6px;z-index:99999;width:max-content;max-width:min(300px,85vw);max-height:65vh;overflow:auto;background:#111e;color:white;padding:7px;font:12px sans-serif;border:1px solid #75c7ed;border-radius:5px';
  const summary=document.createElement('summary');summary.textContent='공격 효과 검수';summary.style.cursor='pointer';panel.appendChild(summary);
  const body=document.createElement('div');body.style.cssText='width:270px;max-width:75vw;padding-top:6px;line-height:1.8';panel.appendChild(body);
  function select(label,values,value,fn){
   const row=document.createElement('label');row.textContent=label+' ';const s=document.createElement('select');s.setAttribute('aria-label',label);
   for(const [v,name] of values){const o=document.createElement('option');o.value=v;o.textContent=name;s.appendChild(o);}
   s.value=String(value);s.onchange=()=>fn(s.value);row.appendChild(s);body.appendChild(row);body.appendChild(document.createElement('br'));controls[label]=s;
  }
  function check(label,value,fn){const row=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=value;i.setAttribute('aria-label',label);i.onchange=()=>fn(i.checked);row.appendChild(i);row.appendChild(document.createTextNode(label));body.appendChild(row);controls[label]=i;}
  function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;body.appendChild(b);}
  select('공격 종류',[['sword','회전검'],['lightning','번개'],['flame','화염'],['0','원거리 · 쿠나이'],['1','원거리 마법'],['2','근거리 마법'],['3','하이브리드']],type,v=>{type=v;selectedFinisher='';if(controls['필살기'])controls['필살기'].value='';});
  select('등급',[[0,'일반'],[1,'희귀'],[2,'전설']],grade,v=>grade=+v);
  for(const id of ids.filter(id=>id!=='C28'))check(id,cards.has(id),v=>v?cards.add(id):cards.delete(id));
  select('필살기',[['','공격 종류에 맞춤'],['storm','폭풍참'],['flash','섬광 일직선'],['meteor','유성 낙하'],['quake','대지 붕괴'],['execute','각인 처형'],['thunder','천둥 일격'],['eruption','화염 분출']],selectedFinisher,v=>{selectedFinisher=v;if(v){type=finisherTypes[v];controls['공격 종류'].value=type;}});
  body.appendChild(document.createElement('br'));button('공격',()=>attack());button('필살기 즉시 발동',()=>attack(true));
  check('분노',cards.has('C28'),v=>{cards[v?'add':'delete']('C28');run.cards=[...cards];run.hero.hp=v?run.hero.maxHp*.2:run.hero.maxHp;});
  select('적 종류',[['normal','일반'],['elite','정예'],['boss','보스']],enemy,v=>{enemy=v;populate();});
  select('수',Array.from(new Set([1,3,6,12,24,count])).sort((a,b)=>a-b).map(n=>[n,String(n)]),count,v=>{count=+v;populate();});
  select('방향',Array.from({length:8},(_,i)=>[i,i*45+'°']),direction,v=>{direction=+v;populate();});
  check('연소 상태 준비',preparedBurn,v=>{preparedBurn=v;for(const e of run.enemies)if(!e.dead){e.dotRemaining=v?3:0;e.dotTick=0;}});
  check('처치 허용',allowKill,v=>{allowKill=v;populate();});
  select('적 거리',Array.from(new Set([24,48,72,96,120,160,200,240,enemyDistance])).sort((a,b)=>a-b).map(n=>[n,n+'px']),enemyDistance,v=>{enemyDistance=+v;populate();});
  check('자동 반복',true,v=>repeat=v);check('기존 효과 보기',AR98_HERO_FX.previous,v=>AR98_HERO_FX.previous=v);
  select('속도',[[.25,'0.25배'],[.5,'0.5배'],[1,'1배']],speed,setSpeed);
  check('일시정지',false,v=>paused=v);button('한 프레임',step);
  check('판정 범위',false,v=>hitbox=v);check('저사양',false,v=>run.settings.lowFx=v);
  select('배경 밝기',[[1,'100%'],[.65,'65%'],[.35,'35%']],brightness,v=>brightness=+v);
  select('방',[[0,'1'],[2,'3'],[8,'9']],0,v=>{startRoom(run,+v);run.waveSpawnFlags.fill(true);populate();});
  button('초기화',reset);document.body.appendChild(panel);reset();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
 return {enabled,mount,attack,reset,setSpeed,step,controls,get run(){return run;},get panel(){return panel;},get speed(){return speed;},get finisher(){return selectedFinisher;},get slots(){return slots;},get allowKill(){return allowKill;},get enemyDistance(){return enemyDistance;}};
})();
