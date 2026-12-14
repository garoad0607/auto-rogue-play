(() => {
'use strict';
const AR90_ENABLED=true;
if(!AR90_ENABLED){void initialize();return;}
const routes=Object.freeze({
 impact:{blocked:'',remaining:'밀쳐내기',kind:'push',help:'봉인 지점에서 충전하세요.'},
 summon:{blocked:'소환',remaining:'장판',kind:'eruption',help:'빨간 원이 터지기 전에 바깥으로 이동하세요.'},
 eruption:{blocked:'장판',remaining:'소환',kind:'summon',help:'추가로 나타난 적과 부딪히지 않게 이동하세요.'}
});
const rooms=[0,1,11];
const nativeBoss=room12BossAI, nativeClear=clearRoom, nativeCombat=combatView, nativeResult=resultView,
 nativeClearView=roomClearView,nativeRoomConfig=roomConfigForRun,nativeModeLabel=ar87ModeLabel,nativeStats=ar87CombatStats,
 nativeTick=tick,nativeDialog=openDialog,nativeBossVictory=room12CheckVictory;
const nativeEnemyConfig=enemyConfig,nativeBossDamage=room12BossDamage;
const nativeSpawn=spawnEnemy,nativeHurtEnemy=hurtEnemy,nativeWarnings=drawRoom12Warnings;
const BOSS_HP_MULT=.60*1.2,BOSS_DAMAGE_MULT=.65*1.3*1.5;
const MOB_HP_MULT=2,MOB_DAMAGE_MULT=1.5,NEST_HP_MULT=1.5;
const CHASE={warn:1.25,gap:.58,radius:58,count:3,recover:.60};
const PULL={warn:1.35,radius:115,steps:6,recover:.65};
// AR-90: preserve exactly the reviewed integer HP (halve, then raise by 25%).
// Future gates apply this same non-compounding treatment to their own baseline HP.
const approvedBossHp=base=>Math.round(Math.round(base*.5)*1.25);
const bossHpFor=(base,st)=>(st.mode==='gate'||(st.mode==='dungeon'&&st.k==='altar'))?approvedBossHp(base):base;
const bossAttackScale=st=>st.mode==='dungeon'&&(st.k==='nest'||st.k==='altar') ? .5 : 1;
const gateNumber=st=>st.mode==='gate'?(st.gate||1):0;
const gateCurve=Object.freeze([0,1.3,1.4,1.5,1.55,1.60,1.65,1.70,1.75,1.80,1.85]);
const encounterMult=st=>st.mode==='gate'?gateCurve[gateNumber(st)]:1;
const tierMult=r=>1+(.05*((r.ar90.tier||1)-1));
const PULSE={warn:1.65,travel:.48,min:20,max:118,width:15,recover:.72,damage:25};
const readyForCombat=r=>r.scene==='COMBAT'&&!r.manualPaused&&!r.backgroundPaused&&!r.awaitingResume;
const heading='균열 봉쇄';
const roomNames=['균열 진입로','패턴 연습실','균열 감시자'];
const inSeal=r=>!!r?.ar90;
const route=r=>routes[r?.ar90?.sealed||'summon'];
const combatMode=r=>r.ar90.mode==='gate'?'관문':names[r.ar90.k]+' · '+r.ar90.tier+'단계 · '+r.ar90.stage+'/3';
const R=RiftPhase1, DB=RiftPhase1Store;
const names={hall:'잠식 회랑',nest:'번식 둥지',altar:'균열 제단'};
const stats={hall:'최대 HP',nest:'공격력',altar:'쿨타임 감소'};
const hints={hall:'장판을 피해 안전한 곳으로 이동하세요.',nest:'둥지 가까이 다가가 먼저 부수세요.',altar:'봉인 지점에 머무르며 충전하세요.'};
const sealTypes={hall:'summon',nest:'eruption',altar:'impact'};
function impact(k,l){
 const chapter=ar87CanStartChapter2()&&selectedChapterStart===9?2:1;
 const foe=CONFIG.foes[chapter===2?'ABYSS_STALKER_R10':'SLIME_R1'];
 const levels=PROFILE_META.statLevels, gs=AutoRogueRules.growthStats(levels);
 const collect=id=>collectionBonus(id,collectionProgress(PROFILE_META.collection.counts[id]).level);
 const v=R.levelPower(l);
 if(k==='hall'){
  const hp=gs.maxHp+collect('hp')+Math.round(v);
  const hit=Math.max(1,Math.round(foe.damage*Math.max(.01,gs.defenseMultiplier-collect('defense'))));
  const extra=(Math.ceil(hp/hit))*hit+1-hp;
  return '예상 · '+foe.name+' 한 대 더 버티려면 최대 HP +'+Math.ceil(extra);
 }
 if(k==='nest'){
  if(PROFILE_META.collection.equipped!=null)return '예상 · 계열 변환에 따라 처치 타수가 달라져요.';
  const damage=(18*(1+collect('attack'))+gs.attackFlat)*(1+v/100);
  const count=Math.ceil(foe.hp/damage);
  if(count<=1)return '예상 · '+foe.name+' 기본 공격 1타';
  return '예상 · '+foe.name+' 기본 공격 '+count+'타 · 1타 줄이려면 피해 +'+Math.max(0,Math.ceil(foe.hp/(count-1)-damage));
 }
 const base=CONFIG.weapons.lightning.cooldown, sec=AutoRogueRules.cooldown(base,levels,collect('cooldown'),false);
 const percent=Math.max(0,100*(1-sec/base)), max=100*(1-.45/base);
 const apply=R.bonus('altar',l,percent,max);
 const interval=Math.max(.45,sec-base*apply.cdr/100);
 const limit=Math.max(0,Math.floor((60+1e-9)/interval));
 return '예상 · 번개가 계속 적중할 때 1분 '+limit+'회'+(apply.skillDamage?' · 상한 초과 자동 스킬 피해 +'+apply.skillDamage.toFixed(1)+'%':'');
}
let screenRun=null, campaignBefore=null;
const nativeTitle=titleView;
function page(tag,title,html){
 $('screen').innerHTML='<main class="ar90-page"><section class="ar90-card"><div class="pretitle">'+tag+'</div><h1>'+title+'</h1>'+html+'</section></main>';
}
function showLobby(){
 closeDialog();resetMovement();
 if(campaignBefore){RUN=campaignBefore.run;SAVED_RUN=campaignBefore.saved;campaignBefore=null;}
 screenRun=null;renderScene(true);
}
function act(button,fn){
 if(!button)return;
 button.onclick=async()=>{if(button.disabled)return;button.disabled=true;try{await fn();}catch{flash('균열 기록을 처리하지 못했습니다.');}finally{button.disabled=false;}};
}
function error(result){
 if(!result?.reason)return false;
 flash(result.reason==='locks-unavailable'?'이 브라우저에서는 균열 저장을 사용할 수 없어요.':result.reason==='save-failed'?'기록을 저장하지 못했어요. 다시 시도해 주세요.':'아직 조건을 충족하지 않았어요.');return true;
}
function chamber(armed=null){
 let s;try{s=DB.read();}catch{page('균열 봉쇄','기록을 확인할 수 없어요','<button id="riftBack">로비</button>');act($('riftBack'),showLobby);return;}
 const unlocked=ar87CanStartChapter2();
 const html=['<p>세 던전의 공략을 익혀 인장을 강화하세요. 처음 깨는 단계는 열쇠를 쓰지 않습니다.</p><p>균열 정수 '+s.essence+' · 관문 열쇠 '+s.keys.gate+'/3 · 지급 05:00</p>'];
 if(s.active)html.push('<p>끝나지 않은 균열 도전이 있습니다.</p><button class="secondary" id="riftCancel">이전 도전 포기</button>');
 for(const k of R.IDS){
   const r=s.records[k], peak=Math.max(0,...Object.keys(r).map(Number));
   html.push('<section><h2>'+names[k]+'</h2><p>'+hints[k]+'<br>열쇠 '+s.keys[k]+'/6 · 최고 '+peak+'단계'+(peak?' · 최단 '+(r[peak]/1000).toFixed(1)+'초':'')+'</p>');
   if(!R.unlockedTier(s,k,1,unlocked)){html.push('<p>'+({hall:'챕터 1 완료 후 입장',nest:'잠식 회랑 1단계 완료 후 입장',altar:'번식 둥지 1단계 완료 후 입장'}[k])+'</p>');}
   else for(let t=1;t<=R.CAP;t++){
     const enabled=!s.active&&R.unlockedTier(s,k,t,unlocked)&&(t>peak||s.keys[k]>0);
     html.push('<button class="secondary" data-dungeon="'+k+'" data-tier="'+t+'" '+(enabled?'':'disabled')+'>'+t+'단계 · '+(t<=peak?(s.keys[k]?'다시 도전':'열쇠 없음 · 05:00 지급'):'첫 클리어 도전')+'</button>');
   }
   const l=s.levels[k], power=R.levelPower(l);
   html.push('<p>'+stats[k]+' Lv'+l+' · '+(k==='hall'?'+'+Math.round(power):'+'+power+(k==='altar'?'%p':'%'))+' · 전용 재료 '+s.materials[k]+'</p><p class="ar90-note">'+impact(k,l)+'</p>');
   const gate=R.gateFor(l+1),needStage=R.stageFor(l+1);
   if(l<R.MAX&&!gate){
     const need=!R.requirement(s,k,l+1), next=R.IDS[(R.IDS.indexOf(k)+1)%3], second=R.IDS[(R.IDS.indexOf(k)+2)%3];
     const hint=l===2?names[next]+' 2단계':l===4?names[second]+' 3단계':needStage?'세 던전 '+needStage+'단계':'';
     html.push('<button data-level="'+k+'" '+(!s.active&&!need&&s.essence+s.materials[k]>=R.cost(l+1)?'':'disabled')+'>Lv'+(l+1)+' 강화 · 재료 '+R.cost(l+1)+(need?' · 필요: '+hint:'')+'</button>');
   }
   if(l>0)html.push('<button data-equip="'+k+'" '+(!s.active&&s.equipped!==k?'':'disabled')+'>'+(s.equipped===k?'선택됨':'선택')+'</button>');
   if(gate)html.push('<button data-gate="'+k+'" '+(!s.active&&s.equipped===k&&s.keys.gate>0&&s.essence+s.materials[k]>=R.cost(l+1)&&R.requirement(s,k,l+1)?'':'disabled')+'>관문 · Lv'+l+' → '+(l+1)+' · 세 던전 '+needStage+'단계 · 재료 '+R.cost(l+1)+' · 열쇠 1</button>');
   html.push('</section>');
 }
 html.push('<button class="ghost" id="riftBack">로비로</button>');
 page('AR-90','균열 봉쇄',html.join(''));
 act($('riftBack'),showLobby);
 act($('riftCancel'),async()=>{const r=await DB.transact({type:'abandon',id:s.active.id});if(!error(r)){screenRun=null;chamber();}});
 for(const b of $('screen').querySelectorAll('[data-dungeon]'))act(b,()=>begin(b.dataset.dungeon,+b.dataset.tier,'dungeon',b));
 for(const b of $('screen').querySelectorAll('[data-gate]'))act(b,()=>begin(b.dataset.gate,1,'gate',b));
 for(const b of $('screen').querySelectorAll('[data-level]'))act(b,async()=>{const r=await DB.transact({type:'level',k:b.dataset.level});if(!error(r))chamber();});
 for(const b of $('screen').querySelectorAll('[data-equip]'))act(b,async()=>{const r=await DB.transact({type:'equip',k:b.dataset.equip});if(!error(r))chamber();});
}
async function begin(k,tier,mode,b){
 if(!ar87CanStartChapter2()){flash('챕터 1 완료 후 입장할 수 있어요.');return;}
 const stage=mode==='gate'?3:1;
 // Retry an asset download without creating a second reservation.
 if(screenRun&&screenRun.k===k&&screenRun.tier===tier&&screenRun.mode===mode&&DB.read().active?.id===screenRun.id){
   loadStage(stage,b,true);return;
 }
 const id=crypto.randomUUID();
 const grant=await DB.transact({type:'daily',now:Date.now()});if(grant.reason!=='already-granted'&&error(grant))return;
 const result=await DB.transact({type:'start',id,k,tier,mode,chapter1:ar87CanStartChapter2()});
 if(error(result))return;
 screenRun=result.value;loadStage(stage,b,true);
}
const baseMovementBlocks=movementBlocks;
movementBlocks=function(run){
 if(run?.ar90?.k==='hall'&&run.ar90.stage===2){
  // Width 252; stage-two pool diameter 132 leaves 120, including body clearance.
  const y=run.ar90.tier>=6?90:140;return [{x:64,y,w:290,h:960-2*y},{x:606,y,w:290,h:960-2*y}];
 }
 return baseMovementBlocks(run);
};
function plan(run,stage){
 const waves=stage===1?(run.ar90.k==='nest'?[{at:0,SLIME_R1:3,BAT_R1:3},{at:5,SLIME_R1:2,BAT_R1:2}]:[{at:0,SLIME_R1:3,BAT_R1:2},{at:5,SLIME_R1:2,BAT_R1:1}]):
 stage===2?[{at:0,BAT_R2:2,SKELETON_R2:1},{at:6,SKELETON_R2:2}]:[{at:0,[ROOM12_BOSS]:1}];
 return {ruleVersion:'AR90-P3',room:rooms[stage-1],waves,scheduled:waves.reduce((n,w)=>n+Object.entries(w).reduce((m,[k,v])=>m+(k==='at'?0:v),0),0),timerLimit:stage===3?(gateNumber(run.ar90)>=3?120:95):stage===2&&run.ar90.tier>=10?70:55};
}
const nativeChapterSelect=ar87ChapterSelectView;
ar87ChapterSelectView=function(...args){
 nativeChapterSelect(...args);
 const start=$('start');
 if(!start)return;
 try{
  const s=DB.read(), k=s.equipped; if(!k||!s.levels[k])return;
  const p=document.createElement('p');p.className='ar90-note';p.textContent='이번 새 원정: '+stats[k]+' +'+(k==='hall'?Math.round(R.levelPower(s.levels[k])):R.levelPower(s.levels[k])+(k==='altar'?'%p':'%'));
  start.before(p);
 }catch{}
};
function installStage(stage,fresh=false){
 const run=fresh?createRun(crypto.getRandomValues(new Uint32Array(1))[0]):RUN;
 if(fresh){
  run.r12Prototype=true;
  run.ar90={...screenRun,sealed:sealTypes[screenRun.k],stage:1};
  run.metaAtRunStart={attack:6,hp:7,defense:6,move:6,cooldown:6};
  run.combatLevel=16;run.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'];
  run.weapons={sword:true,lightning:true,flame:true};
  const b=screenRun.mode==='gate'?R.bonus(screenRun.k,screenRun.level??8,0,100):{hp:0,atk:0,cdr:0,skillDamage:0};

  run.hero.maxHp=AutoRogueRules.growthStats(run.metaAtRunStart).maxHp+b.hp;run.hero.hp=run.hero.maxHp;
  run.settings.sound=false;refreshRunStats(run);
 }
 Object.assign(run.ar90,{stage,drillCount:0,casts:[],notice:'',extra:null,extraLog:[],blastQueue:[],blastCount:0,castLog:[],charge:0,shield:0,doneZones:0,zone:null,zoneWave:-1,nextHazard:3.5,nestWaves:null});
 run.result=null;run.finalResult=null;run.room12=null;run.awaitingResume=false;
 run.backgroundPaused=false;run.manualPaused=false;
 startRoom(run,rooms[stage-1]);run.roomPlan=plan(run,stage);run.waveSpawnFlags=run.roomPlan.waves.map(()=>false);
 RUN=run;accumulator=0;lastFrame=0;endSceneTransition=null;renderScene(true);
}
function loadStage(stage,b,fresh=false){b.disabled=false;AR60Assets.enter(b,rooms[stage-1],null,()=>installStage(stage,fresh));}
titleView=function(){
 nativeTitle();if($('ar90Start'))return;
 if(ar87LobbyTab!=='main')return;
 const wrap=$('screen').querySelector('.ar88-primary')||$('screen').querySelector('.menu')||$('screen').firstElementChild||$('screen');
 const b=document.createElement('button');b.id='ar90Start';b.className='secondary mainbtn';b.textContent=ar87CanStartChapter2()?'균열 봉쇄':'균열 봉쇄 · 챕터 1 완료 후';b.disabled=!ar87CanStartChapter2();wrap.append(b);
 act(b,async()=>{if(!ar87CanStartChapter2())return;const r=await DB.transact({type:'daily',now:Date.now()});if(r.reason!=='already-granted'&&error(r))return;campaignBefore={run:RUN,saved:SAVED_RUN};chamber();});
};

roomConfigForRun=function(run){
 const config=nativeRoomConfig(run);
 return inSeal(run)?{...config,name:run.ar90.stage===3?(run.ar90.mode==='gate'?'관문 감시자':names[run.ar90.k]+' 감시자'):names[run.ar90.k]+' · '+roomNames[run.ar90.stage-1],subtitle:run.ar90.mode==='gate'?'공격 예고를 보고 피하세요.':hints[run.ar90.k]}:config;
};
ar87ModeLabel=run=>inSeal(run)?combatMode(run):nativeModeLabel(run);
ar87CombatStats=run=>inSeal(run)?'HP '+Math.max(0,Math.ceil(run.hero.hp))+'/'+Math.ceil(run.hero.maxHp):nativeStats(run);
combatView=function(){
 nativeCombat();
 if(!inSeal(RUN))return;
 const banner=$('roomBanner')?.querySelector('small');
 if(banner)banner.textContent=combatMode(RUN)+(RUN.ar90.mode==='gate'?' · 승급전':' · '+route(RUN).remaining+' 공략');
 const n=document.createElement('div');n.id='ar90PatternNotice';n.setAttribute('role','status');n.hidden=true;
 $('arena').append(n);
};
const nativeHud=updateCombatHUD;
updateCombatHUD=function(){
 nativeHud();if(!inSeal(RUN))return;
 const notice=$('ar90PatternNotice');if(!notice)return;
 const r=route(RUN), visible=RUN.roomTimer>=1 || RUN.ar90.stage===3;
 notice.hidden=!visible;
 const s=RUN.room12;
 const text=RUN.ar90.stage===1?(RUN.hazards.some(h=>h.pattern==='ar90Blast')?'변이 폭발 · 붉은 원 밖으로':'주황 표식 적은 처치 뒤 폭발해요'):
 RUN.ar90.stage===2?(RUN.ar90.notice||r?.help):
 (RUN.ar90.pulse?(RUN.ar90.pulse.push?'밀쳐내기':'충격파 · 바깥 테두리 너머로'):s?.phase==='warn'&&s.kind===r?.kind?'주의: '+r.remaining:(r?.remaining+' 공략'));
 const st=RUN.ar90;const gateHint=st.extra?.kind==='sealTrial'?'봉인 지점 안에서 충전 '+Math.floor(st.extra.charge/2.25*100)+'%':st.mode==='gate'?(st.pulse?'충격파 · 원 바깥으로':st.extra?.kind==='raiseNest'?'둥지부터 파괴':s?.phase==='warn'?({eruption:'장판 예고',dash:'돌진 예고',summon:'소환 예고',sweep:'휩쓸기 예고'}[s.kind]||''):'공격 예고를 보고 피하세요.'):null;const progress=st.k==='altar'&&st.mode==='dungeon'?(st.shield>0?' · 보호막 해제 '+st.shield.toFixed(1)+'초':' · 충전 '+Math.floor(st.charge||0)+'%'):'';
 const label=(gateHint??text)+progress;if(notice.textContent!==label)notice.textContent=label;
};
roomClearView=function(){
 if(!inSeal(RUN))return nativeClearView();
 const next=RUN.ar90.stage+1;
 page('AR-90 · '+RUN.ar90.stage+'/3','방 클리어','<p>'+hints[RUN.ar90.k]+'</p><button class="accent" id="riftNext">'+(next===3?'보스 방 입장':'다음 방')+'</button>');
 act($('riftNext'),()=>loadStage(next,$('riftNext')));
};
resultView=function(){
 if(!inSeal(RUN))return nativeResult();
 const finished=RUN,win=finished.result?.win===true;

 page('AR-90 · 결과',win?'균열 봉쇄 성공':'도전 종료','<p id="riftResultStatus">'+(win?'결과 저장 중':'보상 없음 · 열쇠 유지')+'</p><button class="accent" id="riftResultAction" disabled>균열 로비</button>');
 const b=$('riftResultAction'), p=$('riftResultStatus');
 async function commit(){
  b.disabled=true;const r=await DB.transact({type:'settle',id:finished.ar90.id,win,elapsed:Math.round(finished.playtime*1000)});
  if($('riftResultAction')!==b)return;
  b.disabled=false;
  if(r.reason){p.textContent='결과를 저장하지 못했습니다.';b.textContent='다시 시도';act(b,commit);return;}
  const v=r.value;
  if(win)p.textContent=v.gate?('관문 통과 · '+stats[v.k]+' +'+(v.k==='hall'?Math.round(v.from):v.from)+' → +'+(v.k==='hall'?Math.round(v.to):v.to)+(v.k==='nest'?'%':v.k==='altar'?'%p':'')):(v.first?'첫 클리어 · 열쇠 미사용':'열쇠 1개 사용')+' · 정수 +'+v.essence+' · 특화 재료 +'+v.material;
  b.textContent='균열 로비';act(b,()=>{RUN=createRun();renderScene(true);chamber();});
 }
 void commit();
};
clearRoom=function(run){
 if(!inSeal(run))return nativeClear(run);
 if(run.scene!=='COMBAT'||run.ar90.stage===3)return;
 const st=run.ar90;
 if(st.k==='hall'&&(st.blastQueue.length||run.hazards.some(h=>h.pattern==='ar90Blast')))return;
 if(st.k==='hall'&&st.stage===2&&!st.drillCount)return;
 if(st.k==='altar'&&st.doneZones<(st.stage===1?1:st.tier>=4?3:2))return;
 if(st.k==='nest'&&st.stage===2&&(!st.nestWaves||run.enemies.some(e=>!e.dead&&e.ar90Nest)))return;
 run.scene='ROOM_CLEAR';run.controls={x:0,y:0};run.pendingLevelUps=0;
};

room12CheckVictory=function(run){
 if(!inSeal(run))return nativeBossVictory(run);
 if(run.ar90.stage!==3||run.scene!=='COMBAT'||!run.enemies.some(e=>e.type===ROOM12_BOSS&&e.dead))return false;
 finish(run,true,'균열 감시자 격파');return true;
};
// Compared to I2. These hooks never modify the runtime configuration tables.
enemyConfig=function(run,type){
 const c=nativeEnemyConfig(run,type);
 if(!inSeal(run)||!c)return c;
 if(run.ar90.stage===3){
  if(type===ROOM12_BOSS)return {...c,hp:bossHpFor(Math.round(c.hp*BOSS_HP_MULT*tierMult(run)*encounterMult(run.ar90)),run.ar90),damage:c.damage*BOSS_DAMAGE_MULT*tierMult(run)*encounterMult(run.ar90)*bossAttackScale(run.ar90)};
  if(type===ROOM12_ADD)return {...c,hp:c.hp*MOB_HP_MULT,damage:c.damage*BOSS_DAMAGE_MULT*tierMult(run)*encounterMult(run.ar90)};
  if(type==='BAT_R2')return {...c,hp:c.hp*MOB_HP_MULT,damage:c.damage*MOB_DAMAGE_MULT};
  return c;
 }
 return {...c,hp:c.hp*1.5*tierMult(run)*MOB_HP_MULT,damage:c.damage*1.3*tierMult(run)*MOB_DAMAGE_MULT};
};
spawnEnemy=function(run,type,opts){
 const e=nativeSpawn(run,type,opts);
 if(e&&inSeal(run)&&run.ar90.k==='hall'&&run.ar90.stage===2){
  const candidates=[{x:425,y:225},{x:538,y:735},{x:530,y:280},{x:432,y:700}];
  const p=candidates.sort((a,b)=>dist(b,run.hero)-dist(a,run.hero)||a.x-b.x)[0];
  e.x=p.x+(run.enemyUid%3)*12;e.y=p.y+(run.enemyUid%4)*14;
 }
 if(e&&inSeal(run)){if(type===ROOM12_BOSS)e.radius*=1.5;if(run.ar90.k==='nest'&&run.ar90.stage===1&&[2,5].includes(run.spawned))e.ar90Split=true;if(run.ar90.k==='hall'&&run.ar90.stage===1&&[1,6,...(run.ar90.tier>=4?[3,7]:[])].includes(run.spawned))e.ar90Mutation='blast';}
 return e;
};
hurtEnemy=function(run,e,...args){
 const alive=e&&!e.dead&&e.hp>0;
 if(inSeal(run)&&e.type===ROOM12_BOSS&&run.ar90.extra?.kind==='sealTrial')return false;
 if(inSeal(run)&&e.type===ROOM12_BOSS&&run.ar90.k==='altar'&&run.ar90.mode==='dungeon'&&!(run.ar90.shield>0))return false;
 const result=nativeHurtEnemy(run,e,...args);
 if(alive&&e.dead&&inSeal(run)&&run.ar90.stage===1&&e.ar90Mutation==='blast')
  run.ar90.blastQueue.push({x:e.x,y:e.y});
 if(alive&&e.dead&&inSeal(run)&&e.ar90Split){
  for(const dx of [-26,26]){
   if(baseTargets(run).filter(x=>x.ar90Summon).length>=8)break;
   const q=nativeSpawn(run,'BAT_R2');
   if(q){Object.assign(q,{x:clamp(e.x+dx,84,876),y:clamp(e.y,84,876),hp:q.hp*.55,maxHp:q.maxHp*.55,ar90Summon:true});}
  }
 }
 return result;
};
room12BossDamage=function(s,kind){
 if(!s.ar90Practice)return nativeBossDamage(s,kind);
 return ROOM12_TIMING[kind].damage*BOSS_DAMAGE_MULT*(s.ar90Mult||1)*(s.ar90AttackScale??1)*(s.ar90OriginalRage?ROOM12_RAGE_MULTIPLIER:1);
};
const specialPattern={hall:'chase',nest:'raiseNest',altar:'pull'};
function patternOrder(run,s){
 const st=run.ar90,g=gateNumber(st),phase2=s.rageAt!=null;
 if(g===1)return ['eruption','summon','dash','shockwave'];
 if(g===2)return ['eruption','raiseNest','dash','shockwave'];
 if(g>=3)return phase2?['eruption','shockwave','raiseNest','dash','sealTrial']:['eruption','raiseNest','sealTrial','dash','shockwave'];
 const kind=route(run).kind,extra=st.tier>=3?[specialPattern[st.k]]:[];
 if(st.tier>=7&&phase2)return [kind,st.k==='nest'?'dash':'shockwave','sweep',...extra];
 return [kind,'dash','shockwave','sweep',...extra];
}
function pendingKind(run,s){
 const order=patternOrder(run,s), raw=order[run.ar90.casts.length%order.length];
 const st=run.ar90;
 if(raw==='pull'&&st.shield>0)return 'sweep';
 if(raw==='sealTrial'&&st.gateExposedUntil>run.playtime)return 'sweep';
 if(raw==='raiseNest'&&st.nestWaves?.some(w=>w.boss&&!w.e.dead))return 'sweep';
 return raw==='summon'&&(s.used>=2||baseTargets(run).some(x=>x.type===ROOM12_ADD))?'sweep':raw;
}
function waitForNext(run,s){
 const special=pendingKind(run,s)===route(run).kind;
 const base=s.rageAt==null?1:(special ? .80 : .90);
 const g=gateNumber(run.ar90);
 // Only idle gaps get shorter. Telegraphs, active hits and movement recovery do not.
 return g>=7?Math.max(.66,base-(g-6)*.035):base;
}
room12BossAI=function(run,e,dt){
 if(!inSeal(run)||run.ar90.stage!==3)return nativeBoss(run,e,dt);
 const st=run.ar90,s=room12State(run),r=route(run);s.ar90Practice=true;s.ar90Mult=tierMult(run)*encounterMult(st);s.ar90AttackScale=bossAttackScale(st);
 s.ar90OriginalRage=e.hp/e.maxHp<=ROOM12_PHASE_2_HP;
 if(s.rageAt==null&&e.hp/e.maxHp<=.50){
  s.rageAt=run.playtime;
  st.phase2At=run.roomTimer;
  logRun(run,'균열 감시자 분노 · 페이즈 2');
 }
 if(st.extra){
  const x=st.extra;x.elapsed+=dt;
  if(x.kind==='sealTrial'){
   if(dist(run.hero,x)<=48)x.charge+=dt;
   if(x.charge+1e-9>=2.25||x.elapsed>=7){
    if(x.charge+1e-9>=2.25)st.gateExposedUntil=run.playtime+10;
    // This custom pattern has no native recovery animation.
    st.extra=null;s.kind=null;s.phase='wait';s.left=.85;return;
   }
   return;
  }
  if(x.kind==='chase'){
   while(x.count<CHASE.count&&x.elapsed+1e-8>=x.count*CHASE.gap){
    run.hazards.push({type:'circle',pattern:'ar90Chase',unitId:e.id,x:run.hero.x,y:run.hero.y,radius:CHASE.radius,t:CHASE.warn,warn:CHASE.warn,damage:18*BOSS_DAMAGE_MULT*s.ar90Mult*s.ar90AttackScale});
    x.count++;
   }
   if(x.elapsed<(CHASE.count-1)*CHASE.gap+CHASE.warn+CHASE.recover)return;
  }else if(x.kind==='pull'){
   if(!(st.shield>0)&&!x.used&&x.elapsed>=PULL.warn){
    x.used=true;
    if(dist(x,run.hero)<=PULL.radius+11){
     const a=Math.atan2(x.y-run.hero.y,x.x-run.hero.x);
     for(let i=0;i<PULL.steps;i++){
      const q={x:run.hero.x+Math.cos(a)*7,y:run.hero.y+Math.sin(a)*7};
      if(dist(q,e)<=e.radius+16||pointBlocked(run,q,16)||lineBlocked(run,run.hero,q,16))break;
      Object.assign(run.hero,q);
     }
    }
   }
   if(!(st.shield>0)&&x.elapsed<PULL.warn+PULL.recover)return;
  }else{
   if(!x.used&&x.elapsed>=1.2){x.used=true;addNest(run,x.x,x.y,true);}
   if(x.elapsed<1.95)return;
  }
  st.extra=null;s.phase='wait';s.kind=null;s.left=waitForNext(run,s);return;
 }
 s.walking=s.phase==='wait'&&s.walking;
 if(st.pulse){
  const p=st.pulse;const before=p.elapsed;p.elapsed+=dt;
  if(p.elapsed>=PULSE.warn&&before<PULSE.warn)p.hit=false;
  if(p.elapsed>=PULSE.warn&&p.elapsed<PULSE.warn+PULSE.travel){
   const f=t=>clamp((t-PULSE.warn)/PULSE.travel,0,1);
   const rr=t=>PULSE.min+(PULSE.max-PULSE.min)*f(t);
   const d=dist(p,run.hero);
   if(!p.hit&&d>=rr(before)-PULSE.width&&d<=rr(p.elapsed)+PULSE.width){
    p.hit=true;hurtHero(run,PULSE.damage*BOSS_DAMAGE_MULT*s.ar90Mult*s.ar90AttackScale,'ar90Shockwave');
    if(p.push){const angle=Math.atan2(run.hero.y-p.y,run.hero.x-p.x);for(let i=0;i<6;i++){const q={x:clamp(run.hero.x+Math.cos(angle)*7,160,800),y:clamp(run.hero.y+Math.sin(angle)*7,160,800)};if(!pointBlocked(run,q,16))Object.assign(run.hero,q);}}
   }
  }
  if(p.elapsed>=PULSE.warn+PULSE.travel+PULSE.recover){
   st.pulse=null;s.kind=null;s.phase='wait';s.left=waitForNext(run,s);
  }
  return;
 }
 if(!['wait','recover'].includes(s.phase)){
  // Preserve old warning and erupt spacing even at 50%; only inter-pattern gaps shorten.
  return nativeBoss(run,e,(s.rageAt!=null&&s.phase!=='warn'&&s.phase!=='dash')?dt/ROOM12_RAGE_MULTIPLIER:dt);
 }
 // Feed unscaled time to native movement while neutralizing its rage clock for pauses.
 const physical=(s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1);
 if(s.phase==='recover'){
  if(s.left>dt+1e-8)return nativeBoss(run,e,dt/physical);
  s.phase='wait';s.left=waitForNext(run,s);return;
 }
 if(s.left>dt+1e-8)return nativeBoss(run,e,dt/physical);
 s.walking=false;s.walkDistance=0;
 const kind=pendingKind(run,s);
 st.casts.push(kind);st.castLog.push({kind,phase:s.rageAt==null?1:2,at:run.roomTimer,wait:waitForNext(run,s)});
 // Summons don't begin or complete strikes during a boss telegraph/attack.
 for(const add of run.enemies)if(add.type===ROOM12_ADD)add.windup=0;
 if(kind==='sealTrial'){
  const spot=[{x:480,y:520},{x:380,y:500},{x:575,y:500}].find(p=>!pointBlocked(run,p,24)&&dist(p,e)>90&&dist(p,run.hero)<230);
  if(!spot){s.left=1;return;}
  st.extra={...spot,kind,elapsed:0,charge:0};s.kind=null;s.phase='ar90-extra';return;
 }
 if(['chase','pull','raiseNest'].includes(kind)){
  const x={kind,elapsed:0,count:0,used:false,x:e.x,y:e.y};
  if(kind==='pull'&&st.shield>0){s.left=waitForNext(run,s);return;}
  if(kind==='raiseNest'){
   const spot=[{x:350,y:420},{x:608,y:450},{x:480,y:590}].find(p=>dist(p,run.hero)>84&&dist(p,e)>90&&!pointBlocked(run,p,30));
   if(!spot){s.left=waitForNext(run,s);return;} Object.assign(x,spot);
  }
  st.extraLog.push({kind,at:run.roomTimer,shield:st.shield||0});
  st.extra=x;s.kind=null;s.phase='ar90-extra';return;
 }
 if(kind==='shockwave'||kind==='push'){
  const p=kind==='push'&&st.tier>=5&&st.zone?st.zone:e;
  st.pulse={elapsed:0,x:p.x,y:p.y,hit:false,push:kind==='push'};
  s.kind=null;s.phase='ar90-pulse';return;
 }
 room12Cast(run,e,s,kind);s.castClock=1;
 if(kind==='eruption'&&st.k==='hall'&&st.tier>=3){
  s.left=st.tier>=8?1.1:1.3;
  if(st.tier>=5){
   st.eruptionCycle=(st.eruptionCycle||0)+1;
   const dest={x:clamp(run.hero.x+(Math.floor((st.eruptionCycle-1)/2)%2===0?148:-148),86,874),y:run.hero.y};
   if(!pointBlocked(run,dest,18)&&!lineBlocked(run,run.hero,dest,18)){
    s.points=s.points.filter((p,i)=>i===0||dist(p,movePoint(run.hero,dest,90))>87&&dist(p,dest)>91);
    st.safeHint={...dest,left:s.left};
   }
  }
 }
};
drawRoom12Warnings=function(ctx,run){
 nativeWarnings(ctx,run);
 const st=run.ar90;if(st?.safeHint?.left>0){const h=st.safeHint;ctx.save();ctx.strokeStyle='#86e9cc';ctx.lineWidth=3;ctx.setLineDash([8,4]);ctx.beginPath();ctx.arc(h.x,h.y,30,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(st?.k==='altar'&&st.mode==='dungeon'&&st.zone&&!st.dualZones){const z=st.zone;ctx.save();ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText('충전 '+Math.floor(st.charge||0)+'%',z.x,z.y-z.r-6);ctx.restore();}
 if(st?.poolTrail?.length){ctx.save();ctx.fillStyle='rgba(255,70,100,.23)';ctx.strokeStyle='#ff7385';for(const h of st.poolTrail){ctx.beginPath();ctx.arc(h.x,h.y,h.radius,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
 if((st?.dualZones||st?.extra?.kind==='sealTrial')){
  const zones=st.dualZones||[{...st.extra,r:48,charge:st.extra.charge/2.25*100}];
  for(const z of zones){ctx.save();ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.stroke();ctx.font='16px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('충전 '+Math.floor(z.charge)+'%',z.x,z.y-z.r-6);ctx.restore();}
 }
 const extra=st?.extra?.kind==='sealTrial'?null:st?.extra;
 if(extra){
  const rings=extra.kind==='chase'?run.hazards.filter(h=>h.pattern==='ar90Chase'):extra.used?[]:[{...extra,radius:extra.kind==='pull'?PULL.radius:26}];
  const label={chase:'추적 장판',pull:'끌어당기기',raiseNest:'둥지 생성'}[extra.kind];
  for(const q of rings){
   ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,q.radius,0,Math.PI*2);ctx.strokeStyle='#f7b259';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.stroke();ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(label,q.x,q.y-q.radius-6);ctx.restore();
  }
 }
 const p=st?.pulse;if(!p||p.elapsed>=PULSE.warn+PULSE.travel)return;
 const warn=p.elapsed<PULSE.warn;
 const f=warn?0:clamp((p.elapsed-PULSE.warn)/PULSE.travel,0,1);
 ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,warn?PULSE.max+PULSE.width:PULSE.min+(PULSE.max-PULSE.min)*f,0,Math.PI*2);
 ctx.strokeStyle=warn?'#f7b259':'#ffe3a1';ctx.lineWidth=warn?3:14;ctx.setLineDash(warn?[9,6]:[]);
 if(warn){ctx.fillStyle='#ba65212a';ctx.fill();}
 ctx.stroke();if(p.push&&warn){
  ctx.fillStyle='#fff';ctx.font='18px sans-serif';ctx.fillText('밀쳐내기',p.x-42,p.y-PULSE.max-14);
  const a=Math.atan2(run.hero.y-p.y,run.hero.x-p.x),u=Math.cos(a),v=Math.sin(a),x=p.x+u*136,y=p.y+v*136;
  ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x-u*18,y-v*18);ctx.lineTo(x,y);
  ctx.lineTo(x-u*10-v*6,y-v*10+u*6);ctx.moveTo(x,y);ctx.lineTo(x-u*10+v*6,y-v*10-u*6);ctx.stroke();
 }ctx.restore();
};
let riftInEnemyAi=false;
const baseEnemyAI=enemyAI;
const usesNests=r=>inSeal(r)&&((r.ar90.k==='nest'&&r.ar90.mode==='dungeon'&&r.ar90.stage>=2)||gateNumber(r.ar90)>=2);
enemyAI=function(run,dt){
 if(!usesNests(run))return baseEnemyAI(run,dt);
 const dummy=run.enemies.filter(e=>e.ar90Nest&&!e.dead);
 for(const e of dummy)e.dead=true;
 riftInEnemyAi=true;
 try{baseEnemyAI(run,dt);}finally{riftInEnemyAi=false;for(const e of dummy)e.dead=false;}
};
const baseTargets=targetEnemies;
targetEnemies=function(run){
 const living=baseTargets(run);
 if(riftInEnemyAi||!usesNests(run))return living;
 const inRange=living.filter(e=>e.ar90Nest&&dist(e,run.hero)<=swordRadius(run)+(e.radius||0));
 if(inRange.length){const locked=inRange.find(e=>e.id===run.ar90.target)||inRange.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];run.ar90.target=locked.id;return [locked];}
 run.ar90.target=null;return living.filter(e=>!e.ar90Nest||dist(e,run.hero)<=260);
};
function altarTick(run,dt){
 const s=run.ar90,n=s.stage===1||s.stage===3?1:s.tier>=4?3:2;
 if(s.shield>0){s.shield=Math.max(0,s.shield-dt);return;}
 if(s.stage<3&&s.doneZones>=n)return;
 if(s.tier===10&&s.stage>=2){
  s.dualZones??=[{x:440,y:520,r:36,charge:0,age:0},{x:535,y:520,r:36,charge:0,age:0}];
  for(const z of s.dualZones){
   if(dist(z,run.hero)<=z.r){z.age=0;z.charge=Math.min(100,z.charge+25*dt);}
   else {z.age+=dt;if(z.age>5)z.charge=Math.max(0,z.charge-20*dt);}
  }
  s.zone=s.dualZones.reduce((a,b)=>a.charge<=b.charge?a:b);
  s.charge=s.zone.charge;
  if(s.dualZones.every(z=>z.charge>=100)){s.dualZones=null;s.zone=null;s.charge=100;s.doneZones=n;if(s.stage===3)s.shield=10;}
  return;
 }
 if(!s.zone){
  const points=[{x:480,y:520},{x:580,y:500},{x:370,y:520}],p=points[s.doneZones%points.length];
  s.zone={...p,r:s.tier>=8?36:45};s.charge=0;s.zoneMoveAt=run.roomTimer+8;
 }
 if(s.tier===9&&run.roomTimer>=s.zoneMoveAt){
  const next=s.zone.x<490?{x:555,y:520}:{x:425,y:520};
  if(!pointBlocked(run,next,32))Object.assign(s.zone,next);
  s.zoneMoveAt=run.roomTimer+8;
 }
 const on=dist(s.zone,run.hero)<=s.zone.r;
 if(s.tier>=6&&on){for(const e of run.enemies.filter(e=>!e.dead&&e.type==='BAT_R2'))if(dist(e,s.zone)>60){const q=movePoint(e,s.zone,18*dt);if(!pointBlocked(run,q,e.radius))Object.assign(e,q);}}
 if(on&&s.stage===2&&s.zoneWave!==s.doneZones){
   s.zoneWave=s.doneZones;
   for(const dx of [-100,100]){const e=spawnEnemy(run,'BAT_R2');if(e){const q={x:clamp(s.zone.x+dx,100,860),y:clamp(s.zone.y-85,100,860)};if(!pointBlocked(run,q,e.radius)){e.x=q.x;e.y=q.y;}}}
 }
 s.charge=clamp(s.charge+(on?100/(s.tier===1?4:5):s.tier>=3?-10:0)*dt,0,100);
 if(s.charge>=100){s.doneZones++;s.charge=100;s.zone=null;if(s.stage===3)s.shield=10;else if(s.stage===1){run.pendingSpawns=[];run.waveSpawnFlags.fill(true);}}
}
function addNest(run,x,y,boss=false){
 const s=run.ar90,t=run.roomTimer,e=spawnEnemy(run,'SKELETON_R2',{room12Position:{x,y}});
 if(!e)return;
 const hp=(s.tier>=2?120:95)*NEST_HP_MULT;
 Object.assign(e,{x,y,hp,maxHp:hp,ar90Nest:true});
 s.nestWaves??=[];
 s.nestWaves.push({e,boss,left:4,next:t+(s.tier>=3?2.5:4)+(s.tier>=6&&!boss&&s.tier<10?s.nestWaves.length*.45:0)});
 return e;
}
function nestTick(run){
 const s=run.ar90,t=run.roomTimer;
 if(!s.nestWaves){
  s.nestWaves=[];
  for(const [x,y] of (s.tier>=6?[[345,395],[610,395],[480,340]]:[[350,470],[600,470],...(s.tier>=4?[[480,360]]:[])])){
   addNest(run,x,y);
  }
 }
 if(s.tier>=9){
  const live=s.nestWaves.filter(w=>!w.e.dead);
  if(s.nestAlive!=null&&live.length<s.nestAlive)for(const w of live)w.next=Math.min(w.next,t+1.4);
  s.nestAlive=live.length;
 }
 for(const w of s.nestWaves){
  if(w.e.dead||w.left<1||w.next>t||run.enemies.filter(e=>e.ar90Summon&&!e.dead).length>=(s.tier>=8?10:8))continue;
  if(w.boss&&(s.extra||run.room12?.phase!=='wait'))continue;
  const e=spawnEnemy(run,'BAT_R2',w.boss?{room12Position:{x:w.e.x+36,y:w.e.y+20}}:{x:w.e.x+36,y:w.e.y+20});if(e)e.ar90Summon=true;
  if(e&&s.tier>=5&&w.left===3)e.ar90Split=true;w.left--;w.next=t+(s.tier>=9&&s.nestWaves.some(a=>a.e.dead)?3.1:4);
 }
}
tick=function(run,dt=CONFIG.tick){
 if(inSeal(run)&&readyForCombat(run)){
  const st=run.ar90;
  if(st.safeHint)st.safeHint.left-=dt;
  if(st.k==='hall'&&st.mode==='dungeon'&&st.tier>=9){
   st.poolTrail??=[];
   if(st.stage===2){
    for(const h of run.hazards)if(h.pattern==='ar90PracticeEruption'&&h.t<=dt&&!h.trailTaken){
     h.trailTaken=true;
     st.poolTrail.push({x:h.x,y:h.y,radius:Math.min(h.radius,50),left:.75,wait:.14});
    }
   }
   for(const h of st.poolTrail){
    h.left-=dt;h.wait-=dt;
    if(h.wait<=0&&h.left>0&&dist(h,run.hero)<=h.radius)hurtHero(run,9*tierMult(run),'ar90LingeringPool');
   }
   st.poolTrail=st.poolTrail.filter(h=>h.left>0);
  }
  if(st.k==='altar'&&st.mode==='dungeon')altarTick(run,dt);
  if(usesNests(run)&&(st.stage===2||st.nestWaves))nestTick(run);
  if(st.k==='hall'&&st.stage===1&&st.blastQueue.length&&!run.hazards.some(h=>h.pattern==='ar90Blast')){
   const p=st.blastQueue.shift();run.hazards.push({type:'circle',pattern:'ar90Blast',x:p.x,y:p.y,radius:69,t:1.1,warn:1.1,damage:15*tierMult(run)*MOB_DAMAGE_MULT});
  }
  if(st.k==='hall'&&st.stage===2&&st.tier===10&&st.followHazard&&run.roomTimer>=st.followHazard.at){
   const side=run.hero.y<490?105:-105;
   run.hazards.push({type:'circle',pattern:'ar90PracticeEruption',x:run.hero.x,y:run.hero.y+side,radius:66,t:1.1,warn:1.1,damage:12*tierMult(run)});
   st.followHazard=null;
  }
  if(st.k==='hall'&&st.stage===2&&run.roomTimer>=st.nextHazard){
   st.drillCount++;st.nextHazard+=7;if(st.tier===10)st.followHazard={at:run.roomTimer+2.35};st.notice='장판 예고 · 안전한 곳으로 이동';
   const warn=st.tier>=8?1.1:st.tier>=3?1.3:1.5;
   const dir=run.hero.x<=480?-1:1;
   for(const [dx,dy] of st.tier>=2?[[0,0],[42*dir,run.hero.y<480?-84:84]]:[[0,0]])
    run.hazards.push({type:'circle',pattern:'ar90PracticeEruption',x:run.hero.x+dx,y:run.hero.y+dy,radius:66,t:warn,warn,damage:12*tierMult(run)});
  }
 }
 nativeTick(run,dt);
};

openDialog=function(which){
 nativeDialog(which);
 if(!inSeal(RUN))return;
 if(which==='quit'){const b=$('dlgConfirmQuit');if(b)b.onclick=()=>{const r=RUN;r.manualPaused=false;r.awaitingResume=false;r.backgroundPaused=false;finish(r,false,'사용자 포기');closeDialog();renderScene(true);};}
 if(which==='pause'||which==='resume'){
  const exit=$('dlgLobbyPause');
  if(exit){exit.textContent='균열 로비로';exit.onclick=()=>openDialog('quit');}
 }
};
const nativeCooldown=weaponCooldownDuration;
const cdrCache=new WeakMap();
function riftSnapshot(run){
 if(run?.mode==='tower')return null;
 let snap=cdrCache.get(run);
 if(snap===undefined){
  if(run?.ar90?.mode==='gate')snap={k:run.ar90.k,level:run.ar90.level??8};
  else if(run?.mode==='campaign'){try{snap=DB.read().campaignSnapshots?.[run.runId]||null;}catch{snap=null;}}
  else snap=null;
  cdrCache.set(run,snap);
 }
 return snap;
}
function riftAutoSkill(run,type){
 if(type==='sword')return {cdr:0,skillDamage:0};
 const snap=riftSnapshot(run);
 if(snap?.k!=='altar')return {cdr:0,skillDamage:0};
 const base=CONFIG.weapons[type].cooldown;
 const current=100*(1-nativeCooldown(run,type)/base);
 const cap=100*(1-.45/base);
 return R.bonus('altar',snap.level,Math.max(0,current),cap);
}
weaponCooldownDuration=function(run,type){
 const normal=nativeCooldown(run,type);
 const b=riftAutoSkill(run,type);return b.cdr>0?Math.max(.45,normal-CONFIG.weapons[type].cooldown*b.cdr/100):normal;
};
globalThis.AR90DamageMultiplier=function(run,tag){
 const snap=riftSnapshot(run);
 if(snap?.k==='nest')return 1+R.levelPower(snap.level)/100;
 if(snap?.k==='altar'&&typeof tag==='string'){
  const weapon=/lightning|thunder/i.test(tag)?'lightning':/flame|firewall|burn/i.test(tag)?'flame':null;
  if(weapon)return 1+riftAutoSkill(run,weapon).skillDamage/100;
 }
 return 1;
};
const nativeBeginNew=beginNew;
beginNew=function(startIndex=0){
 if(!navigator.locks)return nativeBeginNew(startIndex);
 return navigator.locks.request(DB.lock,async()=>{
  let s;try{s=DB.read();}catch{return nativeBeginNew(startIndex);}
  const k=s.equipped,l=s.levels[k]||0;
  if(!l)return nativeBeginNew(startIndex);
  try{return await ar87SaveAction(()=>{
   const notice=$('collectionEarnedNotice');if(notice)notice.hidden=true;
   if(!canStartSelectedChapter(startIndex))return false;
   const source=RUN,prev=SAVED_RUN||source,next=createRun((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0);
   next.settings={...source.settings};next.history=[...(prev.history||[])];next.room12BossCleared=hasRoom12Win(prev);next.maxKills=prev.maxKills||0;
   next.room6BossCleared=!!prev.room6BossCleared||next.history.some(h=>h.win&&h.room===6);
   startExpedition(next,startIndex);
   const b=R.bonus(k,l,0,100);
   if(b.hp){next.collectionBonuses.hp=(next.collectionBonuses.hp||0)+b.hp;next.hero.maxHp+=b.hp;next.hero.hp+=b.hp;}
   DB.captureCampaign(next.runId,k,l);cdrCache.set(next,{k,level:l});
   if(!storeSave(next).ok){flash('새 원정을 저장하지 못했어요. 다시 시도해 주세요.');return false;}
   SAVED_RUN=null;RUN=next;resetMovement();if(next.settings.sound)initializeSound();renderScene(true);return true;
  });}catch{flash('새 원정의 인장 정보를 저장하지 못했어요. 다시 시도해 주세요.');return false;}
 });
};
void initialize();
})();
