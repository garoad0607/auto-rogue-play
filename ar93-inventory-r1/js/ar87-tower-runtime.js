// Selected templates and the active tower run never touch the campaign save slot.
// R04 and R04a blocked the non-invulnerable first-relic trial; apply the specified warmup fallback and omit R04 from later candidates.
const ar87TowerCatalog=AR87TowerFloor.createCatalog(CONFIG.rooms,{rev:'ar87-catalog-2',warmup:'fallback',excludeR04:true});
let ar87TowerExpected=null, ar87TowerData=null, ar87TowerTx=null, ar87TowerBlocked=false, ar87NoLocksNoticeShown=false;
function ar87ValidateTowerRuntime(value){
 if(!AR87TowerLedger.validate(value))return false;
 const r=value.run;if(!r)return true;
 const b=r.battle,p=r.plan;
 return !!b&&b.runId===r.id&&b.mode==='tower'&&b.room===p.room&&b.towerPlan?.floor===r.floor&&b.towerPlan?.templateId===p.templateId
  &&Array.isArray(p.waves)&&p.waves.length>0&&Array.isArray(b.waveSpawnFlags)&&b.waveSpawnFlags.length===p.waves.length
  &&Array.isArray(b.towerWaveStarts)&&b.towerWaveStarts.length===p.waves.length&&Array.isArray(b.pendingSpawns)&&Array.isArray(b.enemies)
  &&Number.isFinite(b.hero?.hp)&&Number.isFinite(b.hero?.maxHp)&&b.hero.maxHp>0&&Number.isFinite(b.roomTimer)
  &&Number.isFinite(p.timerLimit)&&p.timerLimit>0&&Number.isFinite(p.scale?.hp)&&Number.isFinite(p.scale?.damage)
  &&['COMBAT','CARD','ROOM_CLEAR','RESULT'].includes(b.scene);
}
function ar87CanEnterTower(){return PROFILE_META.campaign?.campaignCleared===true;}
function ar87TowerWrite(value){
 const stored=ar87TowerTx?.write(value);
 if(!stored?.ok)return {ok:false,error:stored?.reason||'TOWER_SAVE_LOCK_REQUIRED'};
 ar87TowerData=stored.value;
 return {ok:true};
}
async function ar87TowerAct(action,{immediate=false,quiet=false}={}){
 if(!ar87TowerExpected||ar87TowerBlocked||ar87WritePending)return false;
 ar87WritePending=true;
 try{
  const out=await ar87Coordinator.towerAction({expected:ar87TowerExpected,immediate,action:tx=>{
   ar87TowerTx=tx;
   try{return action();}finally{ar87TowerTx=null;}
  }});
  if(out.ok){ar87TowerExpected=out.entry;return out.value;}
  if(['stale-save','blocked-damaged','blocked-unsupported'].includes(out.reason)){
   ar87TowerBlocked=true;
   $('overlay')?.remove();currentDialog='ar87TowerStorage';
   $('app').insertAdjacentHTML('beforeend',overlayHtml('무한 탑 저장 상태가 바뀌었어요','<p>다른 창에서 무한 탑 진행이 바뀌었어요.</p>','<button id="ar87TowerRefresh" class="accent">새로고침</button>'));
   $('ar87TowerRefresh').onclick=()=>location.reload();$('ar87TowerRefresh').focus();
  }else if(!quiet&&out.reason!=='lock-busy')flash('탑 진행을 저장하지 못했어요. 다시 시도해 주세요.');
  return false;
 }finally{ar87WritePending=false;}
}
function ar87EnterTowerFloor(battle,plan){
 startRoom(battle,plan.room);
 battle.mode='tower';delete battle.ar91ConversionLevel;battle.towerPlan=structuredClone(plan);
 battle.towerWaveStarts=Array(plan.waves.length).fill(null);
 battle.waveSpawnFlags=plan.waves.map(()=>false);battle.pendingRoomClear=false;
 battle.awaitingResume=false;battle.manualPaused=false;battle.backgroundPaused=false;
 delete battle.towerWin;delete battle.roomPlan;delete battle.ar87Lobby;
 battle.room11RusherState=null;battle.r11State=null;
 battle.specialAreaResult=null;battle.finalResult=null;battle.result=null;
 if(plan.room===11)battle.room12=null;
}
function ar87TowerBattleFromStored(saved){
 const run=structuredClone(saved);
 if(run.scene==='CARD'&&run.offeredCardIds?.length===0)run.cardOffers=[];
 run.controls={x:0,y:0};run.awaitingResume=false;run.backgroundPaused=false;run.manualPaused=false;
 return run;
}
function ar87StoreTowerCombat(run){
 if(!ar87TowerTx||!ar87TowerData?.run)return {ok:false,error:'TOWER_TX_UNAVAILABLE'};
 const current=ar87TowerData.run;
 if(current.id!==run.runId||current.floor!==run.towerPlan?.floor)return {ok:false,error:'TOWER_RUN_MISMATCH'};
 try{
  const data=structuredClone(ar87TowerData), d=data.run;
  const battle=structuredClone(AR83V2.cloneForStore(run));
  if(run.towerWin&&current.status!=='settled'){
   d.status='pending';
   const out=AR87TowerLedger.settlement(data,{id:d.id,floor:d.floor,battle});
   if(!out.ok)return {ok:false,error:out.reason};
   const committed=ar87TowerWrite(out.value);
   if(committed.ok)run.hero.hp=out.value.run.battle.hero.hp;
   return committed;
  }
  d.battle=battle;
  d.status=run.scene==='RESULT'?'ended':run.scene==='ROOM_CLEAR'?'settled':run.scene==='CARD'?(run.pendingRoomClear?'pending':'levelup'):'combat';
  return ar87TowerWrite(data);
 }catch(e){return {ok:false,error:String(e?.message??e)};}
}
const ar87CampaignClearForTower=clearRoom;
clearRoom=function(run){
 if(run.mode!=='tower')return ar87CampaignClearForTower(run);
 if(run.scene!=='COMBAT'||run.towerWin)return;
 const stage=draft=>{
  draft.pendingRoomClear=false;draft.towerWin=true;
  draft.scene='ROOM_CLEAR';draft.selectionStatus='none';draft.cardOffers=[];draft.offeredCardIds=[];
  if(draft.room===11){draft.enemies=[];draft.hazards=[];draft.projectiles=[];draft.room12=null;}
 };
 if(ar85RewardContexts.has(run)||run!==RUN){stage(run);return;}
 if(!ar87VictoryTransactions.has(run)){
  const settled=structuredClone(run);stage(settled);
  ar87VictoryTransactions.set(run,{settled,settledMeta:PROFILE_META});
 }
};
async function ar87OpenTower(){
 if(!ar87CanEnterTower()){flash('챕터 2 클리어 후 해금돼요.');return;}
 if(!ar87Coordinator.supportsTower()){if(!ar87NoLocksNoticeShown){ar87NoLocksNoticeShown=true;flash('이 브라우저에서는 무한 탑을 이용할 수 없어요.');}return;}
 if(ar87WritePending)return;
 ar87WritePending=true;
 try{
  const loaded=await ar87Coordinator.loadTower();
  if(!loaded.ok){flash('탑 기록 확인 필요 · 캠페인 기록은 그대로예요.');return;}
  ar87TowerExpected=loaded.data;ar87TowerData=loaded.data.value??AR87TowerLedger.empty();
  ar87TowerBlocked=false;
  ar87TowerEntryView();
 }finally{ar87WritePending=false;}
}
function ar87TowerGoal(ledger){
 const next=[3,5,10,20,30,35,50,100].find(f=>!ledger.first[f]);
 return ledger.free==='available'?'유물고에서 무료 유물 선택':next?'다음 목표: '+next+'층 클리어':'다음 목표: 제약 도전과 개인 기록 경신';
}
function ar87TowerEntryView(){
 const ledger=ar87TowerData,r=ledger.run,canResume=r&&r.status!=='ended';
 const profile=PROFILE_META.statLevels;
 const summary=Object.entries(profile).map(([id,lv])=>esc(AutoRogueRules.STATS[id].label)+' Lv '+lv).join(' · ');
 const goalText=ar87TowerGoal(ledger);
 const current=ar87TowerData.equipped?AR87TowerLedger.RELICS[ar87TowerData.equipped].label:'미장착';
 const active=r?.account?.relic?.id?AR87TowerLedger.RELICS[r.account.relic.id].label:'미장착';
 $('screen').innerHTML='<main class="center-view"><section class="result-panel"><h1>무한 탑</h1><p>'+summary+'</p><p>다음 도전 장착 유물: '+esc(current)+'</p>'+
  (canResume?'<p>이번 도전 장착 유물: '+esc(active)+'</p>':'')+'<p>탑 잔해 '+ledger.shards+'개</p><p>일반 최고 도달 '+ledger.records.normal.reached+'층 · 클리어 '+ledger.records.normal.cleared+'층</p>'+
  '<p>제약 최고 도달 '+ledger.records.challenge.reached+'층 · 클리어 '+ledger.records.challenge.cleared+'층</p><p>'+esc(goalText)+'</p>'+
  (ledger.first[30]?'<label><input id="towerChallenge" type="checkbox"> 제약: 보스층 회복 없음</label>':'')+
  (canResume?'<button id="ar87TowerResume" class="accent mainbtn">이어하기 · '+r.floor+'층</button>':'')+
  '<button id="ar87TowerNew" class="accent mainbtn">새 도전</button><button id="ar87RelicOpen" class="secondary mainbtn">유물고</button><button id="ar87TowerBack" class="ghost mainbtn">로비로</button></section></main>';
 $('ar87TowerNew').onclick=()=>{
  const mode=$('towerChallenge')?.checked?'challenge':'normal';
  if(!canResume)return ar87TowerStart(mode);
  $('app').insertAdjacentHTML('beforeend',overlayHtml('새 탑 도전을 시작할까요?','<p>기존 도전만 교체되고 확정 잔해와 기록은 유지돼요.</p>','<button id="ar87TowerReplace" class="accent">새 도전</button><button id="ar87TowerCancel" class="ghost">취소</button>'));
  $('ar87TowerCancel').onclick=()=>$('overlay')?.remove();
  $('ar87TowerReplace').onclick=()=>{$('overlay')?.remove();void ar87TowerStart(mode);};
 };
 if(canResume)$('ar87TowerResume').onclick=ar87TowerResume;
 $('ar87RelicOpen').onclick=()=>ar87RelicVault('entry');
 $('ar87TowerBack').onclick=()=>{ar87LobbyTab='main';renderScene(true);};
}
function ar87TowerStart(mode='normal'){
 return ar87TowerAct(()=>{
  if(!ar87CanEnterTower())return false;
  if(localStorage.getItem(PROFILE_SAVE_KEY)!==ar87Expected?.raw){ar87StaleSave();return false;}
  const seed=((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0)||1;
  const battle=createRun(seed),source=RUN;
  battle.settings={...source.settings};startExpedition(battle,0);
  const plan=AR87TowerFloor.floorPlan(1,seed,ar87TowerCatalog);
  ar87EnterTowerFloor(battle,plan);
  const account={stats:{...battle.metaAtRunStart},collectionBonuses:{...battle.collectionBonuses},
   conversion:battle.collectionConversion,relic:battle.relicAtStart};
  const out=AR87TowerLedger.start(ar87TowerData,{id:battle.runId,seed,mode,plan,battle,account});
  if(!out.ok)return false;
  out.value.lastCampaignRevision=ar87Expected?.revision??0;
  if(!ar87TowerWrite(out.value).ok){flash('새 도전을 저장하지 못했어요.');return false;}
  RUN=battle;resetMovement();renderScene(true);return true;
 });
}
function ar87TowerResume(){
 return ar87TowerAct(()=>{
  const base=ar87TowerData.run;
  if(!base||base.status==='ended')return false;
  if(base.plan.catalogRev!==ar87TowerCatalog.rev||!AR87TowerFloor.supportsRule(base.plan.ruleVersion)){
   flash('이 버전에서는 이 도전을 이어갈 수 없어요. 저장은 유지돼요.');return false;
  }
  const battle=ar87TowerBattleFromStored(base.battle);
  const next=structuredClone(ar87TowerData);
  if(base.status==='lobby'){next.run.status=next.run.pausedAt;delete next.run.pausedAt;}
  next.run.battle=AR83V2.cloneForStore(battle);
  if(!ar87TowerWrite(next).ok){flash('이어하기를 저장하지 못했어요.');return false;}
  RUN=battle;resetMovement();renderScene(true);return true;
 });
}
function ar87TowerReturn(){
 return ar87TowerAct(()=>{
  const next=structuredClone(ar87TowerData);
  if(next.run.status!=='ended'){
   if(next.run.status==='pending')return false;
   next.run.pausedAt=next.run.status;next.run.status='lobby';next.run.battle=AR83V2.cloneForStore(RUN);
   if(!ar87TowerWrite(next).ok){flash('탑 진행을 저장하지 못했어요.');return false;}
  }
  const oldSettings={...RUN.settings};RUN=createRun();RUN.settings=oldSettings;
  ar87LobbyTab='main';resetMovement();renderScene(true);return true;
 });
}
function ar87TowerClearView(){
 const r=ar87TowerData.run,a=r.lastAward||{};
 $('screen').innerHTML='<main class="center-view"><section class="result-panel clear-panel"><h1>'+r.floor+'층 클리어</h1><p>탑 잔해 +'+(a.credited||0)+' · 보유 '+ar87TowerData.shards+'</p>'+
  ((a.first||a.repeats)?'<p>최초 '+(a.first||0)+' · 반복 '+(a.repeats||0)+'</p>':'')+
  (a.overflow?'<p>보유 한도 9,999로 잔해 '+a.overflow+'개 미지급</p>':'')+
  (ar87TowerData.free==='available'?'<p>첫 유물 무료 선택권을 얻었어요.</p><button id="ar87FloorRelic" class="secondary mainbtn">무료 유물 선택</button>':'')+
  (a.challengeUnlocked?'<p>제약 도전 해금</p>':'')+
  (a.milestone&&[50,100].includes(r.floor)?'<p>'+r.floor+'층 이정표 달성</p>':'')+
  '<button id="ar87TowerNext" class="accent mainbtn">다음 층</button><button id="ar87TowerLeave" class="ghost mainbtn">로비로</button></section></main>';
 if($('ar87FloorRelic'))$('ar87FloorRelic').onclick=()=>ar87RelicVault('clear');
 $('ar87TowerNext').onclick=ar87TowerNext;
 $('ar87TowerLeave').onclick=ar87TowerReturn;
}
function ar87TowerNext(){
 return ar87TowerAct(()=>{
  const r=ar87TowerData.run;
  if(!r||RUN.mode!=='tower'||RUN.scene!=='ROOM_CLEAR'||r.status!=='settled')return false;
  const plan=AR87TowerFloor.floorPlan(r.floor+1,r.seed,ar87TowerCatalog,r.lastGeneral,r.plan.ruleVersion);
  const next=structuredClone(RUN);ar87EnterTowerFloor(next,plan);
  const out=AR87TowerLedger.advance(ar87TowerData,plan,next);
  if(!out.ok||!ar87TowerWrite(out.value).ok){flash('다음 층을 저장하지 못했어요.');return false;}
  RUN=next;resetMovement();renderScene(true);return true;
 });
}
function ar87TowerResultView(){
 const r=ar87TowerData.run;
 const prior=r.recordAtStart,newRecord=prior&&(r.floor>prior.reached||r.lastCleared>prior.cleared);
 $('screen').innerHTML='<main class="center-view"><section class="result-panel"><h1>무한 탑 도전 종료</h1><p>'+esc(RUN.result?.reason||'')+'</p><p>도달 '+r.floor+'층 · 클리어 '+r.lastCleared+'층</p>'+(newRecord?'<p id="ar87NewRecord">신기록</p>':'')+'<p>'+esc(ar87TowerGoal(ar87TowerData))+'</p><p>확정 잔해 '+r.shardsEarned+'개 · 최종 레벨 '+(RUN.combatLevel>=16?'MAX':RUN.combatLevel)+'</p>'+
 '<button id="ar87TowerAgain" class="accent mainbtn">같은 모드 새 도전</button><button id="ar87TowerDone" class="ghost mainbtn">로비로</button></section></main>';
 $('ar87TowerDone').onclick=ar87TowerReturn;
 $('ar87TowerAgain').onclick=()=>ar87TowerStart(r.mode);
}
