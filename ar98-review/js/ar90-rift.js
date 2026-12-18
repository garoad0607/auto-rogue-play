(() => {
'use strict';
const AR90_ENABLED=true;
const AR91_TEST=false;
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
const previousBossHp=(base,st)=>(st.mode==='gate'||(st.mode==='dungeon'&&st.k==='altar'))?approvedBossHp(base):base;
const bossHpFor=(base,st)=>Math.round(previousBossHp(base,st)*1.25);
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
const combatMode=r=>r.ar90.mode==='gate'?'관문 · '+gateNumber(r.ar90)+'단계':names[r.ar90.k]+' · '+r.ar90.tier+'단계 · '+r.ar90.stage+'/3';
const G=AR91, DB=AR91Store;
const names={hall:'잠식 회랑',nest:'번식 둥지',altar:'균열 제단',gate:'관문'};
const hints={hall:'장판을 피해 안전한 곳으로 이동하세요.',nest:'둥지 가까이 다가가 먼저 부수세요.',altar:'봉인 지점에 머무르며 충전하세요.',gate:'공격 예고를 보고 피하세요.'};
const familyNames=['원거리','원거리 마법','근거리 마법','하이브리드'];
const sealTypes={hall:'summon',nest:'eruption',altar:'impact',gate:'summon'};
const available=()=>AR91_TEST||ar87CanStartChapter2();
const fmt=m=>m.map((v,i)=>v?G.MAT[i]+' '+v+'개':'').filter(Boolean).join(' · ');
const chanceText=t=>G.EXTRA[t]===undefined?'':' · '+G.MAT[G.EXTRA[t]]+' 1개 25%';
const cardText=t=>t<3?'':t<6?' · 일반 5%':t<9?' · 일반 5% · 희귀 3%':' · 일반 5% · 희귀 3% · 전설 1%';
function refreshOwned(){DB.merge(PROFILE_META.collection.owned);}
let screenRun=null,campaignBefore=null,focusFamily=null,focusTier=null;
const selectedTier=[null,null,null,null];
let ar92KeyTimer=0,ar92ScreenDay=null,ar92RefreshInFlight=false,ar92RefreshAgain=false,ar92UnsafeResult=false;
function ar92PendingExit(e){if(ar92UnsafeResult){e.preventDefault();e.returnValue=true;}}
function ar92ProtectResult(unsafe){
 if(ar92UnsafeResult===unsafe)return;
 ar92UnsafeResult=unsafe;
 if(unsafe)window.addEventListener('beforeunload',ar92PendingExit);else window.removeEventListener('beforeunload',ar92PendingExit);
}
function ar92KeyStatus(state,f){
 const peak=Math.max(0,...Object.keys(state.records[f]).map(Number));
 return '열쇠 '+state.keys[f]+'/6 · 05:00 지급 · 최고 '+peak+'단계';
}
function ar92ScheduleKeys(){
 clearTimeout(ar92KeyTimer);
 if(!$('ar92Chamber'))return;
 const now=Date.now(),next=new Date(now);
 next.setHours(5,0,0,0);if(next.getTime()<=now)next.setDate(next.getDate()+1);
 ar92KeyTimer=setTimeout(()=>void ar92RefreshKeys(),Math.max(20,Math.min(30000,next.getTime()-now+30)));
}
async function ar92RefreshKeys(force=false){
 const panel=$('ar92Chamber');
 if(!panel)return;
 if(ar92RefreshInFlight){ar92RefreshAgain||=force;return;}
 ar92RefreshInFlight=true;
 try{
  const now=Date.now(), day=G.dayAt(now);
  if(!force&&ar92ScreenDay===day)return;
  // Re-read under the existing save lock. Same-day requests are no-ops.
  const r=await DB.tx({type:'daily',now});if(r.reason||$('ar92Chamber')!==panel)return;
  ar92ScreenDay=day;
  const state=DB.read();
  for(const el of panel.querySelectorAll('[data-ar92-key]')){
   const value=ar92KeyStatus(state,Number(el.dataset.ar92Key));if(el.textContent!==value)el.textContent=value;
  }
  updateDungeonControls(panel,state);
 }catch{}finally{
  ar92RefreshInFlight=false;ar92ScheduleKeys();
  if(ar92RefreshAgain){ar92RefreshAgain=false;queueMicrotask(()=>void ar92RefreshKeys(true));}
 }
}
window.addEventListener('focus',()=>void ar92RefreshKeys(true));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void ar92RefreshKeys(true);});
window.addEventListener('storage',e=>{if(e.key===DB.key)void ar92RefreshKeys(true);});
const nativeTitle=titleView;
function page(tag,title,html){
 $('screen').innerHTML='<main class="ar90-page"><section class="ar90-card"><div class="pretitle">'+tag+'</div><h1>'+title+'</h1>'+html+'</section></main>';
}
function showLobby(){
 closeDialog();resetMovement();
 if(campaignBefore){RUN=campaignBefore.run;SAVED_RUN=campaignBefore.saved;campaignBefore=null;}
 screenRun=null;focusFamily=null;focusTier=null;renderScene(true);
}
function act(button,fn){
 if(!button)return;button.onclick=async()=>{if(button.disabled)return;button.disabled=true;button.dataset.ar92Busy='1';try{await fn();}catch{flash('균열 기록을 처리하지 못했습니다.');}finally{button.disabled=false;delete button.dataset.ar92Busy;}};
}
function error(result){
 if(!result?.reason)return false;
 flash(result.reason==='save-failed'?'기록을 저장하지 못했어요. 다시 시도해 주세요.':result.reason==='no-key'?'이 던전의 열쇠가 필요해요.':'아직 조건을 충족하지 않았어요.');return true;
}
function receiptText(v){
 if(!v?.win)return '보상 없음 · 열쇠 유지';
 const material=[...v.mats];
 if(v.duplicate)material[[0,1,3][v.grade]]--;
 const card=v.grade===null?'': v.duplicate?' · 중복 '+G.GRADES[v.grade]+' → '+G.MAT[[0,1,3][v.grade]]+' 1개':' · 새 수집품: '+familyNames[v.f]+' · '+G.GRADES[v.grade];
 return familyNames[v.f]+' 재료 '+fmt(material)+card+(v.used?' · 열쇠 1개 사용':' · 첫 클리어 · 열쇠 미사용');
}
async function enterChamber(f=null,t=null){
 if(!available())return;
 if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
 focusFamily=f;focusTier=t;
 const daily=await DB.tx({type:'daily',now:Date.now()});if(error(daily))return;
 const recovered=await DB.reconcile();
 if(recovered.reason){chamber(true,recovered.reason==='journal-unavailable');return;}
 if(recovered.value){refreshOwned();showRecovered(recovered.value);return;}
 chamber();
}
function showRecovered(v){
 page('AR-92 · 결과','지난 원정 정산', '<p id="riftResultStatus">'+receiptText(v)+'</p><button class="accent" id="riftResultAction">균열 로비</button>');
 act($('riftResultAction'),chamber);
}
function stageInfo(s,f,tier){
 const first=!G.has(s,f,tier),unlocked=G.unlocked(s,f,tier,available());
 const retry=!!s.active&&screenRun?.id===s.active.id&&s.active.f===f&&s.active.tier===tier;
 return {unlocked,allowed:unlocked&&(retry||!s.active&&(first||s.keys[f]>0)),
  status:!unlocked?'잠김':first?'첫 클리어 도전':s.keys[f]>0?'다시 도전':'열쇠 없음'};
}
function updateDungeonControls(panel,s){
 for(const sel of panel.querySelectorAll('[data-rift-stage]')){
  const f=Number(sel.dataset.riftStage),unlock=G.unlocked(s,f,1,available());
  const row=sel.closest('.ar96-dungeon');
  const button=row.querySelector('[data-dungeon]'),note=row.querySelector('[data-rift-stage-info]');
  const busy=button.dataset.ar92Busy==='1'||button.getAttribute('aria-busy')==='true';
  for(const opt of sel.options)opt.disabled=!stageInfo(s,f,Number(opt.value)).unlocked;
  if(!busy&&!stageInfo(s,f,Number(sel.value)).unlocked){
   sel.value=[...sel.options].reverse().find(opt=>!opt.disabled)?.value??'1';
  }
  const tier=Number(sel.value)||1,info=stageInfo(s,f,tier),t=s.records[f][tier];
  sel.disabled=!unlock||button.dataset.ar92Busy==='1';button.disabled=!info.allowed||busy;
  const prerequisite=f===1?names.hall+' 1단계 클리어 후 해금':'챕터 1 완료 후 해금';
  note.textContent=!unlock?prerequisite:info.status+' · '+fmt(G.FIXED[tier])+chanceText(tier)+cardText(tier)+(t?' · 최단 '+(t/1000).toFixed(1)+'초':'');
 }
}
function chamber(recoveryBlocked=false,unreadable=false){
 let s;try{s=DB.read();}catch{page('균열 봉쇄','기록을 확인할 수 없어요','<button id="riftBack">로비</button>');act($('riftBack'),showLobby);return;}
 const html=['<p>던전을 클리어해 해당 계열변환을 강화하세요. 처음 깨는 단계는 열쇠를 쓰지 않습니다.</p><button type="button" id="ar96Inventory" class="secondary" aria-haspopup="dialog">계열변환</button>'];
 if(s.active){
  html.push('<p>'+(s.active.pending||recoveryBlocked?'남은 정산을 확인해 주세요.':'끝나지 않은 도전이 있습니다.')+'</p><button class="secondary" id="riftCancel">'+(s.active.pending||recoveryBlocked?'정산 다시 시도':'이전 도전 포기')+'</button>');
  if(unreadable&&!s.active.pending)html.push('<button class="ghost" id="ar92Discard">복구 기록을 확인할 수 없어요 · 도전 포기</button>');
 }
 for(let f=0;f<4;f++){
  const k=G.IDS[f];
  const requested=focusFamily===f?focusTier:selectedTier[f];
  const initial=G.unlocked(s,f,requested,available())?requested:
   Array.from({length:G.TIER},(_,i)=>G.TIER-i).find(t=>G.unlocked(s,f,t,available()))??1;
  const options=Array.from({length:G.TIER},(_,i)=>{
   const tier=i+1;
   return '<option value="'+tier+'" '+(tier===initial?'selected ':'')+(G.unlocked(s,f,tier,available())?'':'disabled')+'>'+tier+'단계</option>';
  }).join('');
  html.push('<section class="ar96-dungeon" id="ar91Family'+f+'"><h2>'+names[k]+' · '+familyNames[f]+'</h2><p>'+hints[k]+'<br><span data-ar92-key="'+f+'">'+ar92KeyStatus(s,f)+'</span> · 보유: '+(fmt(s.materials[f])||'재료 없음')+'</p>'+
   '<div class="ar96-stage-row"><select data-rift-stage="'+f+'" aria-label="'+names[k]+' 단계 선택">'+options+'</select>'+
   '<button type="button" class="secondary" data-dungeon="'+k+'">입장</button></div>'+
   '<p class="ar96-stage-info" data-rift-stage-info></p></section>');
 }
 html.push('<button class="ghost" id="riftBack">로비로</button>');
 page('AR-92','균열 봉쇄','<div id="ar92Chamber">'+html.join('')+'</div>');
 ar92ScreenDay=s.lastDay;ar92ScheduleKeys();
 if(ar92ScreenDay!==G.dayAt(Date.now()))queueMicrotask(()=>void ar92RefreshKeys(true));
 $('ar96Inventory').onclick=()=>{collectionDemo.tab='convert';openCollection();};
 act($('riftBack'),showLobby);
 act($('riftCancel'),async()=>{
  const r=await DB.reconcile(!s.active.pending&&!recoveryBlocked,s.active.id);
  if(r.reason){error(r);chamber(true,r.reason==='journal-unavailable');return;}
  if(r.value){refreshOwned();showRecovered(r.value);return;}
  screenRun=null;chamber();
 });
 act($('ar92Discard'),async()=>{
  page('AR-92','이전 도전을 포기할까요?','<p>복구 기록을 확인할 수 없어 미정산 보상을 못 받을 수 있어요.</p><button id="ar92CancelDiscard" class="secondary">돌아가기</button><button id="ar92ConfirmDiscard" class="danger">포기 확정</button>');
  act($('ar92CancelDiscard'),()=>chamber(true,true));
  act($('ar92ConfirmDiscard'),async()=>{const r=await DB.reconcile(true,s.active.id,true);if(r.reason){error(r);chamber(true,true);return;}if(r.value){refreshOwned();showRecovered(r.value);}else{screenRun=null;chamber();}});
 });
 const panel=$('ar92Chamber');
 updateDungeonControls(panel,s);
 for(const sel of panel.querySelectorAll('[data-rift-stage]')){
  const f=Number(sel.dataset.riftStage),b=sel.parentElement.querySelector('[data-dungeon]');
  sel.onchange=()=>{if(b.getAttribute('aria-busy')==='true'){sel.value=String(selectedTier[f]);return;}selectedTier[f]=Number(sel.value);try{updateDungeonControls(panel,DB.read());}catch{}};
  b.onclick=async()=>{
   if(b.disabled||panel.querySelector('[data-ar92-busy="1"], [data-dungeon][aria-busy="true"]'))return;
   const tier=Number(sel.value);selectedTier[f]=tier;
   b.dataset.ar92Busy='1';b.disabled=true;sel.disabled=true;
   try{await begin(b.dataset.dungeon,tier,b);}
   catch{flash('균열 기록을 처리하지 못했습니다.');}
   finally{delete b.dataset.ar92Busy;if(panel.isConnected)try{updateDungeonControls(panel,DB.read());}catch{}}
  };
 }
 if(focusFamily!==null){
  const target=panel.querySelector('[data-rift-stage="'+focusFamily+'"]');
  target?.scrollIntoView({block:'center'});if(target&&!target.disabled)target.focus({preventScroll:true});
  focusFamily=null;focusTier=null;
 }
}
async function begin(k,tier,b){
 if(!available())return;
 const f=G.familyOf(k),stage=k==='gate'?3:1;
 const daily=await DB.tx({type:'daily',now:Date.now()});if(error(daily))return;
 if(screenRun&&screenRun.k===k&&screenRun.tier===tier&&DB.read().active?.id===screenRun.id){
  loadStage(stage,b,true);return;
 }
 if(!G.unlocked(DB.read(),f,tier,available()))return;
 const reward=G.roll(tier,()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296);
 const r=await DB.start({type:'start',id:crypto.randomUUID(),f,tier,chapter:available(),reward});
 if(error(r))return;
 screenRun={...r.value,k,mode:k==='gate'?'gate':'dungeon',gate:k==='gate'?tier:0};loadStage(stage,b,true);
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
function installStage(stage,fresh=false){
 const run=fresh?createRun(crypto.getRandomValues(new Uint32Array(1))[0]):RUN;
 if(fresh){
  run.r12Prototype=true;
  // Keep the equipped card and its enhancement fixed throughout this attempt.
  run.collectionConversion=PROFILE_META.collection.equipped;
  if(run.collectionConversion){
   try{
    const [f,g]=run.collectionConversion.split(':').map(Number);
    run.ar91ConversionLevel=DB.read().levels[f]?.[g]||0;
   }catch{}
  }
  run.ar90={...screenRun,tier:screenRun.mode==='gate'?1:screenRun.tier,sealed:sealTypes[screenRun.k],stage:1};
  run.metaAtRunStart={attack:6,hp:7,defense:6,move:6,cooldown:6};
  run.combatLevel=16;run.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'];
  run.weapons={sword:true,lightning:true,flame:true};
  const b={hp:0};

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
 const b=document.createElement('button');b.id='ar90Start';b.className='secondary mainbtn';b.textContent=available()?'균열 봉쇄':'균열 봉쇄 · 챕터 1 완료 후';b.disabled=!available();wrap.append(b);
 act(b,()=>enterChamber());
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
 if(banner)banner.textContent=combatMode(RUN)+(RUN.ar90.mode==='gate'?' · 하이브리드':' · '+route(RUN).remaining+' 공략');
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
 page('AR-92 · '+RUN.ar90.stage+'/3','방 클리어','<p>'+hints[RUN.ar90.k]+'</p><button class="accent" id="riftNext">'+(next===3?'보스 방 입장':'다음 방')+'</button>');
 act($('riftNext'),()=>loadStage(next,$('riftNext')));
};
resultView=function(){
 if(!inSeal(RUN))return nativeResult();
 const finished=RUN,win=finished.result?.win===true,id=finished.ar90.id,elapsed=Math.min(86400000,Math.max(0,Math.round(finished.playtime*1000)));
 page('AR-92 · 결과','전투 종료','<p id="riftResultStatus">결과 저장 중</p><button class="accent" id="riftResultAction" disabled>균열 로비</button>');
 const b=$('riftResultAction'),p=$('riftResultStatus');
 ar92ProtectResult(win);
 const back=()=>{RUN=createRun();RUN.settings={...campaignBefore?.run?.settings};LAST_SCENE='TITLE';screenRun=null;chamber();};
 async function commit(){
  b.disabled=true;
  const tier=finished.ar90.mode==='gate'?gateNumber(finished.ar90):finished.ar90.tier;
  const done=await DB.complete({id,f:finished.ar90.f,tier,win,elapsed});
  if($('riftResultAction')!==b)return;
  b.disabled=false;
  ar92ProtectResult(win&&!!done.reason&&!done.recorded);
  if(done.reason){
   p.textContent=done.recorded&&win?'승리 기록을 보관했어요. 이 화면에서 다시 시도하거나 재접속해 정산할 수 있어요.':win?'승리 기록을 아직 저장하지 못했어요. 새로고침하지 말고 이 화면에서 다시 시도해 주세요.':'결과를 저장하지 못했어요. 다시 시도해 주세요.';
   b.textContent='다시 시도';act(b,commit);return;
  }
  refreshOwned();p.textContent=receiptText(done.value);
  $('screen').querySelector('h1').textContent=win?'균열 봉쇄 성공':'도전 종료';
  b.textContent='균열 로비';act(b,back);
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
 if(st?.k==='altar'&&st.mode==='dungeon'&&st.zone&&!st.dualZones){const z=st.zone;ctx.save();ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.strokeText('충전 '+Math.floor(st.charge||0)+'%',z.x,z.y+z.r+20);ctx.fillText('충전 '+Math.floor(st.charge||0)+'%',z.x,z.y+z.r+20);ctx.restore();}
 if(st?.poolTrail?.length){ctx.save();ctx.fillStyle='rgba(255,70,100,.23)';ctx.strokeStyle='#ff7385';for(const h of st.poolTrail){ctx.beginPath();ctx.arc(h.x,h.y,h.radius,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
 if((st?.dualZones||st?.extra?.kind==='sealTrial')){
  const zones=st.dualZones||[{...st.extra,r:48,charge:st.extra.charge/2.25*100}];
  for(const z of zones){ctx.save();ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.stroke();ctx.font='16px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.strokeText('충전 '+Math.floor(z.charge)+'%',z.x,z.y+z.r+20);ctx.fillText('충전 '+Math.floor(z.charge)+'%',z.x,z.y+z.r+20);ctx.restore();}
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
const nativeCollection=openCollection;
openCollection=function(...args){
 refreshOwned();AR93Inventory.before();nativeCollection(...args);
 const returnTo=$('ar96Inventory'),close=$('collectionClose');
 if(returnTo&&close){close.textContent='균열 봉쇄로';close.onclick=()=>{closeDialog();returnTo.focus({preventScroll:true});};}
 if(collectionDemo.tab!=='convert')return;
 let state=null;try{state=DB.read();}catch{}
 AR93Inventory.render({state,G,names,available,
  go:async(f,t)=>{
   const s=DB.read();if(!G.unlocked(s,f,t,available()))return;
   closeDialog();await enterChamber(f,t);
  },
  upgrade:async(f,g,l)=>error(await DB.tx({type:'upgrade',f,g,from:l}))
 });
};
const nativeChapterSelect91=ar87ChapterSelectView;
ar87ChapterSelectView=function(...args){
 refreshOwned();nativeChapterSelect91(...args);
 const equipped=PROFILE_META.collection.equipped;
 if(!equipped||!$('start'))return;
 try{
  const [f,g]=equipped.split(':').map(Number),l=DB.read().levels[f]?.[g]||0;
  if(l>0){const p=document.createElement('p');p.className='ar90-note';p.textContent='이번 새 원정: '+familyNames[f]+' · '+G.GRADES[g]+' 공격 +'+l*5+'%';$('start').before(p);}
 }catch{}
};
void initialize();
})();
