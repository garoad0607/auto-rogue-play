// AR-97 only: pocket preview route. Production and the previous review save slots are untouched.
const AR97_TOWER_REVIEW=(()=>{
 const params=new URLSearchParams(location.search);
 const enabled=params.get('tower')==='bosses'||/^tower-(3|6|9|12)$/.test(params.get('ar98scene')||'');
 // AR-97: boss art is no longer tied to the launcher's ?tower=bosses (lobby/review UI/patterns stay tied to it),
 // so direct /harpy/ entry draws the same tower boss sprites. ?tower=previous compares the old art.
 const art=enabled||params.get('tower')!=='previous';
 const wardenGait=art&&params.get('wardenGait')!=='previous';
 const roster={
  R03:{room:2,type:'BOSS_WATCHER',name:'분광의 눈',cell:0,height:91,color:'#c486f9'},
  R06:{room:5,type:'VOID_LORD',name:'공허의 사령',cell:1,height:112.921875,color:'#6fcbf9'},
  R09:{room:8,type:'MYCO_WEAVER_R9',name:'독균의 모체',cell:2,height:84.984375,color:'#acdf84'},
  R12:{room:11,type:'RIFT_WARDEN_R12',name:'파열의 파수장',cell:3,height:107.25,color:'#ffc486'}
 };
 const pose=new WeakMap();
 const atlas=new Image();if(art)atlas.src='./harpy/tower-boss-runway.png?v=87';
 const walkAtlas=new Image();
 if(wardenGait)walkAtlas.src='./harpy/warden-walk-final.png?v=ar98-r12f';
 const newWalk=art&&params.get('bossWalk')!=='previous'&&!AR98_BREATH.original;
 const pairAtlas=new Image();if(newWalk)pairAtlas.src='./harpy/tower-walk-ar98.png?v=ar98-walk2';
 const pairReady=()=>newWalk&&pairAtlas.complete&&pairAtlas.naturalWidth===1024&&pairAtlas.naturalHeight===640;
 const prepare=()=>newWalk?Promise.allSettled([pairAtlas.decode()]):Promise.resolve();
 const walkReady=()=>wardenGait&&walkAtlas.complete&&walkAtlas.naturalWidth===512&&walkAtlas.naturalHeight===640;
 const ready=()=>atlas.complete&&atlas.naturalWidth===1536&&atlas.naturalHeight===1024;
 const known=run=>art&&run?.mode==='tower'&&run.towerPlan?.boss?roster[run.towerPlan.templateId]:null;
 const spec=(run,e)=>{const s=known(run);return s?.type===e?.type?s:null;};
 // All cells use a common foot pivot, plus per-boss visible body heights from the asset.
 const metrics=()=>AR97_TOWER_ART_METRICS;
 function ground(ctx,e,size,run){
  const s=spec(run,e);if(!s||!ready())return false;
  const groundRx=s.height*.28;
  ctx.save();ctx.fillStyle='#04071398';ctx.beginPath();ctx.ellipse(0,3,groundRx,7,0,0,Math.PI*2);ctx.fill();ctx.restore();return true;
 }
 // Screen y grows downward; these are the actual angles in the 8-row atlas.
 const sectorWidth=Math.PI/4,turnMargin=6*Math.PI/180;
 const sector=a=>(Math.round((Math.PI/2-a)/sectorWidth)+8)%8;
 const turnDistance=(a,dir)=>{
  const diff=a-(Math.PI/2-dir*sectorWidth);
  return Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)));
 };
 function frameFor(run,e){
  const data=AR97_TOWER_BOSS.phase(run,e),freshImpact=AR97_TOWER_BOSS.recent(run)
   .filter(x=>x.owner===e.id&&run.playtime-x.at<=.15).at(-1);
  const o=pose.get(e)??{x:e.x,y:e.y,dir:sector(Math.atan2(run.hero.y-e.y,run.hero.x-e.x)),distance:0};
  const phaseKey=[data?.kind,data?.face,data?.rage,freshImpact?.at,freshImpact?.face].join('|');
  if(o.at===run.playtime&&o.x===e.x&&o.y===e.y&&o.phaseKey===phaseKey&&o.state)return o.state;
  const dx=e.x-o.x,dy=e.y-o.y,delta=Math.hypot(dx,dy);
  o.x=e.x;o.y=e.y;
  const lock=freshImpact?.face??data?.face;
  if(Number.isFinite(lock))o.dir=sector(lock);
  else if(delta>.015&&delta<40){
   const angle=Math.atan2(dy,dx);
   // Same six-degree overlap as the harpy. Retain the painted row while stopped.
   if(turnDistance(angle,o.dir)>sectorWidth/2+turnMargin)o.dir=sector(angle);

  }
  if(delta>.015&&delta<40)o.distance+=delta;
  pose.set(e,o);
  const moving=delta>.015&&delta<40&&!freshImpact&&!(e.windup>0)&&!(e.charge>0);
  const column=freshImpact?2:moving?(AR98_BREATH.motion&&run.towerPlan?.templateId!=='R03'&&!(e.hitFlash>0)&&!e.dead&&e.hp>0?[0,1,1,1,1,0][Math.floor(o.distance/8)%6]:Math.floor(o.distance/10)%2):0;
  const idle=!freshImpact&&!moving;
  o.at=run.playtime;
  o.phaseKey=phaseKey;
  o.state={direction:o.dir,column,idle,moving,distance:o.distance,impact:!!freshImpact,warn:data?.kind==='warn'&&!freshImpact,rage:!!data?.rage};
  return o.state;
 }
 function draw(ctx,e,size,run,oy){
  const s=spec(run,e);if(!s||!ready())return false;
  const unit=run.enemies.find(x=>x.id===e.id&&x.type===e.type)??e;
  const state=frameFor(run,unit),measure=AR97_TOWER_ART_METRICS[s.cell];
  // A cast with the wrong viewpoint must not turn the body away from the target.
  const blocked=measure.castFallback??[];
  const col=state.column===2&&blocked.includes(state.direction)?0:state.column;
  const d=s.height/(measure.heightByFrame?.[state.direction]?.[col]??measure.height)*128;
  const paired=(s.cell===1||s.cell===2)&&pairReady();
  const walking=paired&&state.moving&&!state.impact&&!e.dead&&e.hp>0&&!(e.hitFlash>0)&&!(e.windup>0)&&!(e.charge>0);
  if(s.cell===1||s.cell===2)AR98_BREATH.bounceFlags[run.towerPlan.templateId]=!paired;
  AR98_BREATH.mark(e,!walking&&col===0);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(size/2,oy*size);
  AR98_BREATH.bounce(ctx,run,unit,state.moving,state.distance,s.height,state.direction,run.towerPlan.templateId);
  if(state.rage&&!run.settings?.lowFx){ctx.shadowColor=s.color;ctx.shadowBlur=7;}
  if(state.warn&&!run.settings?.lowFx){ctx.shadowColor=s.color;ctx.shadowBlur=4;}
  if(state.impact&&!run.settings?.lowFx){ctx.shadowColor=s.color;ctx.shadowBlur=9;}
  if((AR98_BREATH.original||s.cell===0)&&state.idle&&!run.settings?.lowFx){
   const breath=(1-Math.cos(run.playtime*Math.PI*2/2.4))/2;
   ctx.scale(1,1+breath*.02);
  }
  if(walking){
   const width=s.height/(measure.heightByFrame?.[state.direction]?.[0]??measure.height)*128;
   const frame=AR98_BREATH.walkFrame(state.distance,width),view=Math.min(state.direction,8-state.direction);
   if(state.direction>4)ctx.scale(-1,1);
   ctx.drawImage(pairAtlas,(s.cell-1)*512+frame*128,view*128,128,128,-width/2,-108/128*width,width,width);
  }else if(s.cell===3&&walkReady()&&(state.moving||state.idle)){
   const frame=state.moving?AR98_BREATH.motion?[0,1,2,3,2,1][Math.floor(state.distance/8)%6]:Math.floor(state.distance/10)%4:0;
   const view=Math.min(state.direction,8-state.direction),width=s.height/98*128;
   if(state.direction>4)ctx.scale(-1,1);
   const shift=AR98_BREATH.motion?AR98_BREATH.shift(walkAtlas,frame*128,view*128,0,width):0;
   ctx.drawImage(walkAtlas,frame*128,view*128,128,128,-width/2+shift,-108/128*width,width,width);
  }else{
   const idleD=s.height/(measure.heightByFrame?.[state.direction]?.[0]??measure.height)*128;
   const shift=AR98_BREATH.motion&&state.moving&&s.cell!==0?AR98_BREATH.shift(atlas,(s.cell*3+col)*128,state.direction*128,s.cell*3*128,d,idleD):0;
   ctx.drawImage(atlas,(s.cell*3+col)*128,state.direction*128,128,128,-d/2+shift,-108/128*d,d,d);
  }
  ctx.restore();return true;
 }
 function impactFX(ctx,run){
  const boss=known(run);if(!boss||typeof AR97_TOWER_BOSS==='undefined')return;
  if(typeof AR98_TOWER_FX!=='undefined')AR98_TOWER_FX.draw(ctx,run);
  for(const h of AR97_TOWER_BOSS.recent(run)){
   if(typeof AR98_TOWER_FX!=='undefined'&&AR98_TOWER_FX.handles(run,h))continue;
   const fade=1-(run.playtime-h.at)/.28;if(fade<=0||fade>1)continue;
   ctx.save();ctx.globalAlpha=fade*.83;ctx.strokeStyle=boss.color;ctx.lineWidth=h.type==='line'?Math.min(12,h.width*.24):4;ctx.lineCap='round';
   ctx.beginPath();
   if(h.type==='line'){ctx.moveTo(h.x,h.y);ctx.lineTo(h.x1,h.y1);}
   if(h.type==='circle'||h.type==='ring'){ctx.arc(h.x,h.y,h.radius,0,Math.PI*2);if(h.inner){ctx.moveTo(h.x+h.inner,h.y);ctx.arc(h.x,h.y,h.inner,0,Math.PI*2);}}
   if(h.type==='fan'){ctx.arc(h.x,h.y,h.radius,h.angle-h.arc/2,h.angle+h.arc/2);}
   ctx.stroke();ctx.restore();
  }
 }
 async function startAt(floor){
  return ar87TowerAct(()=>{
   if(!enabled||!Number.isInteger(floor)||floor<5||floor>100||floor%5!==0)return false;
   if(localStorage.getItem(PROFILE_SAVE_KEY)!==ar87Expected?.raw){ar87StaleSave();return false;}
   const seed=1797487213+floor,b=createRun(seed);b.settings={...RUN.settings};startExpedition(b,0);
   const t=Math.floor((floor-5)/20), level=Math.min(16,7+Math.floor(floor/10));
   b.metaAtRunStart={attack:5+t,hp:7+t,defense:5+t,move:4,cooldown:4};
   b.weapons={sword:true,lightning:floor>=10,flame:floor>=20};
   b.combatLevel=level;b.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'].slice(0,level-1);
   b.hero.maxHp=AutoRogueRules.growthStats(b.metaAtRunStart).maxHp+b.collectionBonuses.hp;b.hero.hp=b.hero.maxHp;refreshRunStats(b);
   const first=AR87TowerFloor.floorPlan(1,seed,ar87TowerCatalog);
   const plan=AR87TowerFloor.floorPlan(floor,seed,ar87TowerCatalog);
   ar87EnterTowerFloor(b,first);
   const account={stats:{...b.metaAtRunStart},collectionBonuses:{...b.collectionBonuses},conversion:b.collectionConversion,relic:b.relicAtStart};
   const out=AR87TowerLedger.start(ar87TowerData,{id:b.runId,seed,mode:'normal',plan:first,battle:b,account});
   if(!out.ok)return false;
   ar87EnterTowerFloor(b,plan);
   Object.assign(out.value.run,{floor,lastCleared:floor-1,plan:structuredClone(plan),battle:structuredClone(b),lastGeneral:null});
   out.value.records.normal.reached=Math.max(floor,out.value.records.normal.reached);
   out.value.lastCampaignRevision=ar87Expected?.revision??0;
   if(!ar87ValidateTowerRuntime(out.value)||!ar87TowerWrite(out.value).ok){flash('검수 도전을 저장하지 못했어요.');return false;}
   RUN=b;resetMovement();renderScene(true);return true;
  });
 }
 function attachUI(){
  const oldTitle=titleView,oldEntry=ar87TowerEntryView,oldCfg=roomConfigForRun,oldCombat=combatView;
  ar87CanEnterTower=()=>true;
  titleView=function(){
   oldTitle();const enter=$('ar87TowerOpen');
   if(enter){enter.textContent='무한 탑 · 바로 입장';enter.classList.remove('ar88-locked');enter.onclick=ar87OpenTower;}
   const badge=document.querySelector('[aria-label="검수본 버전"]');
   if(badge)badge.textContent='AR-97 통합 · 무한 탑·균열·챕터 검수본';
   if(enter)document.title='AUTO ROGUE | AR-97 무한 탑·균열 검수';
  };
  const navigate=async button=>{
   if(button.disabled)return;button.disabled=true;
   const pick=$('ar97TowerFloor'),floor=Number(pick.value);pick.disabled=true;
   try{
    const plan=AR87TowerFloor.floorPlan(floor,1797487213+floor,ar87TowerCatalog);
    const gaitAssets=wardenGait?[walkAtlas.decode()]:[];
    await Promise.all([atlas.decode(),prepare(),AR97_PLAYER_MOTION.prepareRunway(),Promise.allSettled(gaitAssets)]);
    if(!button.isConnected||RUN.scene!=='TITLE')return;
    button.disabled=false;
    AR60Assets.enter(button,plan.room,null,()=>{void startAt(floor);});
   }
   catch{flash('검수용 그림을 불러오지 못했어요. 새로고침해 주세요.');}
   finally{if(!button.hasAttribute('aria-busy'))button.disabled=false;pick.disabled=false;}
  };
  ar87TowerEntryView=function(){
   oldEntry();
   const box=document.createElement('section');box.className='harpy-review-controls ar97-boss-picker';
   const title=Object.assign(document.createElement('strong'),{textContent:'무한 탑 보스 검수'});
   const note=Object.assign(document.createElement('small'),{textContent:'검수 전용 저장을 씁니다. 바로 시작은 진행 중인 검수 도전만 교체합니다.'});
   const floors=document.createElement('select');floors.id='ar97TowerFloor';floors.setAttribute('aria-label','검수할 보스층');
   const ids=Object.keys(roster);
   for(let n=5;n<=100;n+=5)floors.append(new Option(n+'층 · '+roster[ids[(n/5-1)%4]].name,String(n)));
   const start=Object.assign(document.createElement('button'),{id:'ar97TowerReviewStart',type:'button',className:'accent',textContent:'선택한 보스층 바로 시작'});
   start.onclick=()=>void navigate(start);
   box.append(title,floors,start,note);
   $('ar87TowerNew').before(box);
  };
  roomConfigForRun=function(run){
   const orig=oldCfg(run),s=known(run);return s?{...orig,name:s.name,subtitle:'붉은 예고를 피한 뒤 반격하세요.'}:orig;
  };
  combatView=function(){
   oldCombat();const s=known(RUN);
   if(!s)return;
   const label=document.querySelector('.s37-name')?.firstChild;
   if(label?.nodeType===3)label.nodeValue=s.name+' ';
  };
  const previousS37Update=s37Update;
  s37Update=function(run){
   previousS37Update(run);const s=known(run),e=s37Boss(run);
   if(!s||!e||typeof AR97_TOWER_BOSS==='undefined')return;
   const state=AR97_TOWER_BOSS.phase(run,e);
   const phase=$('s37-phase');if(phase)phase.textContent=e.hp/e.maxHp<=.5?'· 2페이즈':'· 1페이즈';
   const status=$('s37-effect');if(status)status.textContent=[state?.rage?'◆ 분노':'',state?.label||''].filter(Boolean).join(' · ')||'상태 없음';
  };
 }
 if(enabled)attachUI();
 return {enabled,prepare,pairReady,roster,known,spec,ground,draw,frameFor,impactFX,actorSize:run=>known(run)?.height??null,startAt};
})();
