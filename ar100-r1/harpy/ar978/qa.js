(()=>{
 const q=new URLSearchParams(location.search);
 const playRoom=Number(q.get('ar978play')),reviewer=[1,4].includes(playRoom)&&q.get('ar978')==='library-sample';
 if(!reviewer&&!q.has('ar978qa'))return;
 const matrix=q.get('matrix')==='1', crowd=q.get('crowd')==='1', spread=q.get('spread')==='1';
 const desired=reviewer?playRoom:Number(q.get('ar978qa'));const room=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].includes(desired)?desired-1:3, ruins=[0,12].includes(room), corridor=[1,13].includes(room), group=q.get('target')||(ruins?'slime':'bat');
 const prison=[4,16].includes(room),fungal=room===6,myco=room===8,trialKinds={
  7:['ROOT_HUNTER_R8','FUNGAL_SENTRY_R8','RIFT_BREAKER_R8'],
  9:['ABYSS_STALKER_R10','VOID_WATCHER_R10','RIFT_EXECUTIONER_R10'],
  10:['RIFT_RUSHER_R11','RIFT_ARCANIST_R11','RIFT_BULWARK_R11'],
  11:['RIFT_SUMMON_R12']
 }[room];
 const wardenRoom=room===11;
 const slimeRoom=[2,14].includes(room),impRoom=[5,17].includes(room),summon=slimeRoom||impRoom;
 const summonId=slimeRoom?'SUMMON_SLIME':'SUMMON_IMP',bossId=slimeRoom?'BOSS_WATCHER':'VOID_LORD';
 const prisonKinds=['BAT_R5','SKELETON_R5','IMP_R5'];
 const target={bat:ruins?'BAT_R1':corridor?'BAT_R2':'BAT_R4',wraith:corridor?'SKELETON_R2':'SKELETON_R4',imp:'IMP_R4',slime:'SLIME_R1'}[group]??'BAT_R4';
 const panel=document.createElement('aside');panel.style.cssText='position:fixed;top:0;right:0;z-index:99999;padding:3px;background:#142334;color:white;max-width:260px;font:11px monospace;';
 const start=document.createElement('button');start.id='ar978Start';start.textContent=reviewer?(ruins?'폐허 입구 1룸 플레이':'망각의 서고 4룸 플레이'):(room+1)+'룸 '+({bat:'박쥐',wraith:'망령 전사',imp:'임프',slime:'슬라임'}[group]||'박쥐')+' 전투 검수 시작';
 const report=document.createElement('pre');report.id='ar978Report';report.style.cssText='white-space:pre-wrap;margin:2px';report.textContent='대기';
 document.body.append(panel);panel.append(start,report);if(matrix)panel.hidden=true;if(reviewer){report.remove();document.title='AUTO ROGUE | AR-97-8 '+(ruins?'폐허 입구':'망각의 서고')+' 검수본';}
 const seen=new Map(), death=new Map(), issues=[],aimChecks=[],perGroup=new Map();let bars=null;window.ar978BarRecord=x=>{bars=x;};const flightStates=new Map();const gaps=[],hitGaps=[],seenHits=new Set(),seenStrikes=new Set();let first, firstHit, fromBat=0, origHurt=hurtHero, running=null;
 window.addEventListener('error',e=>issues.push(e.message||e.target?.src||'error'),true);
 hurtHero=function(run,raw,type,...args){
  const hp=run.hero.hp;
  const real=origHurt(run,raw,type,...args);
  if(run===running&&type==='room07Spore'&&run.qaMyco&&hp>run.hero.hp)run.qaMyco.sporeDamage++;
  if(run===running&&type===target&&hp>run.hero.hp){fromBat++;firstHit??=run.playtime;}
  return real;
 };
 window.ar978Record=(data)=>{
  if(RUN!==running||(!matrix&&data.species!==group))return;
  if(!perGroup.has(data.species))perGroup.set(data.species,{poses:{},deaths:{},aims:0,aimErrors:0});
  const stats=perGroup.get(data.species);
  if(data.species==='bat'&&Number.isFinite(data.flightY)){
   const x=flightStates.get(data.state)??[Infinity,-Infinity,0];
   flightStates.set(data.state,[Math.min(x[0],data.flightY),Math.max(x[1],data.flightY),x[2]+1]);
  }
  stats.poses[data.state]=(stats.poses[data.state]||0)+1;
  if(/^death/.test(data.state)){(stats.deaths[data.id]??=new Set()).add(data.state);}
  if(matrix&&data.state==='strike'&&data.realAim!=null){
    const expected=['E','SE','S','SW','W','NW','N','NE'][((Math.round(data.realAim/(Math.PI/4))%8)+8)%8];
    stats.aims++;if(expected!==data.dir)stats.aimErrors++;
  }
  if(!Number.isFinite(data.x+data.y)||data.dir==='undefined')issues.push('invalid source');
  if(/^death/.test(data.state)){
   if(!death.has(data.id))death.set(data.id,{rows:new Set(),x:data.x,y:data.y,side:data.side});
   const d=death.get(data.id);d.rows.add(data.state);if(d.x!==data.x||d.y!==data.y)issues.push('death anchor shifted');
  }else{
   if(data.state==='hit'&&data.hitTime!=null){const k=data.id+':'+data.hitTime;if(!seenHits.has(k)){seenHits.add(k);hitGaps.push(+(data.t-data.hitTime).toFixed(3));}}
   if(data.state==='strike'&&data.realAim!=null&&aimChecks.length<64){
    const expected=['E','SE','S','SW','W','NW','N','NE'][((Math.round(data.realAim/(Math.PI/4))%8)+8)%8];
    if(data.dir!==expected)issues.push('strike sprite octant mismatch');
    aimChecks.push([data.id,expected,data.dir]);
   }
   seen.set(data.state,(seen.get(data.state)||0)+1);
   if(data.state==='strike'){first??=data.t;const k=data.id+':'+data.strikeTime;if(!seenStrikes.has(k)){seenStrikes.add(k);gaps.push(+(data.t-data.strikeTime).toFixed(3));}}
  }
 };
 function tick(){
  if(running&&!reviewer){
   const r=running,a=r.enemies.find(e=>e.type===target&&!e.dead);
   // Controlled proximity only: no forced enemy state or direct damage calls.
   if(!matrix&&a&&r.playtime>1.4&&r.playtime<4&&!firstHit&&group!=='imp'){
    r.hero.x=a.x+17;r.hero.y=a.y+4;
   }
   if(!matrix&&a&&group==='imp'&&r.playtime>0.35&&r.playtime<3.4){r.hero.x=a.x+(a.windup>.3?104:-110);r.hero.y=a.y+8;}
   if(!matrix&&a&&r.playtime>=4&&r.playtime<13&&room===3){r.weapons.sword=true;r.hero.x=a.x-25;r.hero.y=a.y+5;}
   if(!matrix&&a&&room===15&&r.playtime>=2.8&&!r.qa16Hit&&(group==='bat'||(a.windup<=0&&a.attackCd<(group==='imp'?1.2:1.0)&&a.attackCd>.27))){r.qa16Hit=true;hurtEnemy(r,a,1,'sword',true);}
   if(!matrix&&a&&room===15&&r.playtime>=(group==='bat'?4:5)&&!r.qa16Kill){r.qa16Kill=true;hurtEnemy(r,a,999,'sword',true);}
   if(r.scene==='CARD'&&r.cardOffers?.length){const card=document.querySelector('.card-choice:not([disabled])');if(card)card.click();}
   if(matrix){
    // Deliberate QA input: get the live enemies within reach, trigger their real attacks,
    // and apply nonlethal/lethal diagnostic hits through the game damage function.
    if(myco){
     // Force only the HP threshold. The game's unchanged AI creates and repeats the wave.
     if(r.playtime>=.30&&!r.qaMyco){
      const boss=r.enemies.find(e=>e.type==='MYCO_WEAVER_R9'&&!e.dead);
      if(boss){r.qaMyco={waves:[],spores:[],sporeDamage:0,kills:0};boss.hp=Math.floor(boss.maxHp*.5);}
     }
     if(r.qaMyco){
      const work=r.qaMyco, wave=r.room09State?.summons?.wave??0;
      if(wave>work.waves.length&&wave<=2){
       const spawned=r.enemies.filter(e=>e.room09Minion&&!e.dead);
       work.waves.push({wave,at:r.playtime,phase:r.room09State.phase,counts:spawned.reduce((a,e)=>(a[e.type]=(a[e.type]??0)+1,a),{}),enemies:spawned});
       const spores=spawned.filter(e=>e.type==='SPORELING_R7');
       r.qaSamples=[...(r.qaSamples??[]),...spores];
       // Match the same scripted inputs in original and candidate: keep player away
       // until the first diagnostic kill, then stand on the spore for one known tick.
      }
      for(const entry of work.waves){
       if(entry.done||r.playtime-entry.at<.64)continue;
       entry.done=true;
       const before=r.roomKills;
       for(const e of entry.enemies)hurtEnemy(r,e,2000,'sword',true);
       work.kills+=r.roomKills-before;
       const zones=(r.room7Spores??[]).filter(z=>z.phase==='warn'||z.phase==='active');
       work.spores.push(zones.length);
       if(entry.wave===1&&zones[0]){r.hero.x=zones[0].x;r.hero.y=zones[0].y;}
      }
     }
    }
    if(wardenRoom){
     if(r.playtime>=.36&&!r.qaWarden){
      const boss=r.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead);
      if(boss){boss.hp=Math.floor(boss.maxHp*.59);r.qaWarden={entered:r.playtime,spawned:0,damage:0,killed:0};}
     }
     const spawned=r.enemies.filter(e=>e.type===ROOM12_ADD&&!e.dead);
     if(r.qaWarden&&!r.qaset&&spawned.length===2){
      r.qaset=true;r.qaWarden.spawned=2;r.qaWarden.when=+r.playtime.toFixed(3);
      r.qaSamples=spawned;
      r.hero.x=480;r.hero.y=545;
      for(const [i,e] of spawned.entries()){e.x=480+(i===0?52:-62);e.y=545+(i===0?-20:23);}
     }
     if(r.qaWarden&&r.qaset&&!r.qaHitR12&&r.playtime-r.qaWarden.when>=1.75){
      r.qaHitR12=true;
      for(const e of r.qaSamples){if(hurtEnemy(r,e,1,'sword',true))r.qaWarden.damage++;}
     }
     if(r.qaWarden&&r.qaset&&!r.qakill&&r.playtime-r.qaWarden.when>=2.75){
      r.qakill=true;const before=r.roomKills;
      for(const e of r.qaSamples)hurtEnemy(r,e,2000,'sword',true);
      r.qaWarden.killed=r.roomKills-before;
     }
    }
    if(summon&&r.playtime>=.35&&!r.qaPhaseSet){
     const boss=r.enemies.find(e=>e.type===bossId&&!e.dead);
     if(boss){r.qaPhaseSet=true;boss.hp=Math.max(1,Math.floor(boss.maxHp*.30));}
    }
    if(summon&&!r.qaset){
     const emitted=r.enemies.filter(e=>e.type===summonId);
     if(emitted.length===(slimeRoom?3:4)){
      r.qaset=true;r.qaSamples=emitted;r.qaSpawnPhase=r.bossPhase;
      const h=r.hero;emitted.forEach((e,i)=>{e.x=h.x+(impRoom?140:19)+i*4;e.y=h.y+12*i;});
     }
    }
    if(!summon&&!myco&&!wardenRoom&&r.playtime>=.4&&!r.qaset){
     r.qaset=true;const [bat,wraith,imp]=[corridor?'BAT_R2':'BAT_R4',corridor?'SKELETON_R2':'SKELETON_R4','IMP_R4'].map((k,i)=>r.enemies.find(e=>e.type===(prison?prisonKinds[i]:k)));
     r.qaSamples=trialKinds?r.enemies.filter(e=>trialKinds.includes(e.type)):fungal?r.enemies.filter(e=>['SPORELING_R7','FUNGAL_GUARD_R7'].includes(e.type)):ruins?['BAT_R1','SLIME_R1','SUMMON_SLIME'].map(k=>r.enemies.find(e=>e.type===k)??(k==='SUMMON_SLIME'?spawnEnemy(r,k):null)).filter(Boolean):[bat,wraith,imp].filter(Boolean);
     // Sample actors beyond the opening wave through native spawns, identical in both variants.
     if(trialKinds)for(const id of trialKinds){
      if(!r.qaSamples.some(e=>e.type===id)){
       const actor=spawnEnemy(r,id);if(actor)r.qaSamples.push(actor);
      }
     }
     if(crowd&&fungal){
      const pack=r.qaSamples.filter(e=>e.type==='SPORELING_R7');
      while(pack.length<5)pack.push(spawnEnemy(r,'SPORELING_R7'));
      pack.forEach((e,i)=>{e.x=453+i*13;e.y=524+Math.abs(2-i)*6;});
      r.qaSamples.filter(e=>e.type==='FUNGAL_GUARD_R7').forEach((e,i)=>{e.x=470+i*30;e.y=495;});
     }else if(crowd&&!ruins){
      const targets=[...r.enemies.filter(e=>e.type==='BAT_R4')];
      while(targets.length<5)targets.push(spawnEnemy(r,'BAT_R4'));
      for(let i=0;i<targets.length;i++){targets[i].x=432+i*17;targets[i].y=520+Math.abs(2-i)*9;}
      if(wraith){wraith.x=504;wraith.y=499;}
      if(imp){imp.x=580;imp.y=510;}
     }
     for(let i=0;!crowd&&i<r.qaSamples.length;i++){const e=r.qaSamples[i];e.x=485+(i-1)*10;e.y=515+i*4;}
     r.hero.x=485;r.hero.y=510;
     if(trialKinds)for(const [i,e] of r.qaSamples.entries()){
      const c=enemyConfig(r,e.type);e.x=r.hero.x+(c.dashMin!=null?(c.dashMin+c.dashMax)/2:18);e.y=r.hero.y+(i%3-1)*12;
     }
     if(spread&&ruins){r.qaSamples.forEach((e,i)=>{e.x=[427,550,578][i];e.y=[487,514,441][i]});}
     if(spread){if(bat){bat.x=414;bat.y=479;} if(wraith){wraith.x=559;wraith.y=540;} if(imp){imp.x=580;imp.y=449;}}

    }
    if(crowd&&r.qaset&&(fungal?r.playtime>=1&&r.enemies.some(e=>e.windup>0):spread?r.playtime>=.9:r.playtime>=1&&r.enemies.some(e=>e.type==='IMP_R4'&&e.windup>.1)&&r.enemies.some(e=>e.type==='BAT_R4'&&e.windup>0))&&!r.qafreeze){
      r.qafreeze=true;r.manualPaused=true;
      report.dataset.crowd='frozen';
      report.textContent=JSON.stringify({batCount:r.enemies.filter(e=>e.type===(fungal?'SPORELING_R7':ruins?'BAT_R1':'BAT_R4')&&e.hp>0).length,kinds:[...new Set(r.enemies.map(e=>e.type))],warning:r.enemies.filter(e=>e.windup>0).map(e=>e.type),bars,hero:[r.hero.x,r.hero.y,r.hero.hp],placements:r.enemies.map(e=>[e.id,e.type,e.x,e.y,e.hp]),runtimeIssues:[...new Set(issues)]});
      window.parent.postMessage({type:'ar978-crowd',result:JSON.parse(report.textContent)},location.origin);
    }
    if(!crowd&&!myco&&!wardenRoom&&r.playtime>=2.8){
      r.qahit??=new Set();
      for(const e of r.qaSamples??[]){
       const c=enemyConfig(r,e.type);
       if(r.qahit.has(e.id)||e.dead||e.windup>0||e.attackCd>c.interval-.18||e.attackCd<.24)continue;
       r.qahit.add(e.id);hurtEnemy(r,e,1,'sword',true);
      }
    }
    if(!crowd&&!myco&&!wardenRoom&&r.playtime>=5.3&&!r.qakill){r.qakill=true;for(const e of r.qaSamples??[])hurtEnemy(r,e,999,'sword',true);}
    if(!crowd&&r.playtime>=(wardenRoom?7.25:room===10?6.7:6.1)&&!r.qareported){
     r.qareported=true;const canvas=document.querySelector('#arenaCanvas');const rect=canvas?.getBoundingClientRect();
     const byMob=[...perGroup.entries()].map(([k,v])=>{const samples=r.qaSamples?.filter(e=>AR978Atlas.group(e.type)?.key===k)??[];return [k,{sampled:samples.map(e=>[e.type,v.deaths[e.id]?.size??0]),states:Object.keys(v.poses).filter(s=>!/^death/.test(s)),deaths:Object.values(v.deaths).map(n=>n.size),sampleDeath:v.deaths[samples[0]?.id]?.size??0,aims:v.aims,aimErrors:v.aimErrors}];});
     const assets=performance.getEntriesByType('resource').filter(x=>/ar978\/.*\.webp/.test(x.name));
     const controls=[...document.querySelectorAll('#speed,#build,#pause')].map(e=>e.getBoundingClientRect());
     const body=document.documentElement;
     const result={room:room+1,width:innerWidth,height:innerHeight,
      warden:wardenRoom?r.qaWarden:null,myco:myco?{phaseForced:!!r.qaMyco,waves:r.qaMyco?.waves.map(({wave,phase,counts})=>({wave,phase,counts})),sporeZones:r.qaMyco?.spores,sporeDamageEvents:r.qaMyco?.sporeDamage,kills:r.qaMyco?.kills}:null,
      summon:summon?{id:summonId,expected:slimeRoom?3:4,observed:r.qaSamples?.length??0,phase:r.qaSpawnPhase??null,phaseForced:!!r.qaPhaseSet}:null,canvas:rect?[Math.round(rect.width),Math.round(rect.height)]:null,
      controls:controls.length,controlsFit:controls.every(b=>b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1),
      overflow:body.scrollWidth>innerWidth,diagHits:r.qahit?.size??0,
      combat:{hp:+r.hero.hp.toFixed(3),kills:r.roomKills,enemyCount:r.enemies.length,seed:r.rngState},mobs:Object.fromEntries(byMob),flightStates:Object.fromEntries(flightStates),assets:assets.length,
      assetBytes:assets.reduce((a,e)=>a+e.encodedBodySize,0),
      lastAssetMs:Math.round(Math.max(0,...assets.map(a=>a.responseEnd-r.qaStart))),
      issues:[...new Set(issues)]};
     window.parent.postMessage({type:'ar978-mobile-matrix',result},location.origin);
    }
    requestAnimationFrame(tick);return;
   }
   const rows=[...death.values()].map(d=>d.rows.size);
   if(r.playtime>=6)report.dataset.ready='yes';
   report.textContent=JSON.stringify({room:room+1,scene:r.scene,seconds:+r.playtime.toFixed(2),states:Object.fromEntries(seen),receivedDamage:fromBat,aimChecks,strikeRenderGaps:gaps,hitRenderGaps:hitGaps,deaths:rows,roomKills:r.roomKills,issues:[...new Set(issues)]},null,1);
  }
  requestAnimationFrame(tick);
 }
 start.addEventListener('click',()=>{
  if(running)return;
  const r=createRun(174978+room);r.mode='campaign';r.r12Prototype=true;r.ar97BossReview=room+1;
  r.settings={...r.settings,sound:false,shake:false};r.metaAtRunStart={attack:3,hp:8,defense:4,move:3,cooldown:2};
  r.hero.maxHp=AutoRogueRules.growthStats(r.metaAtRunStart).maxHp;r.hero.hp=r.hero.maxHp;
  r.cards=['C01','C02','C03','C04'];r.weapons={sword:reviewer,lightning:false,flame:false};
  refreshRunStats(r);startRoom(r,room);if(matrix)r.combatXp=-1000;
  r.qaStart=performance.now();
  if(reviewer)panel.remove();
  RUN=running=r;accumulator=0;lastFrame=0;endSceneTransition=null;renderScene(true);
 });
 if(matrix){
  // initialize restores the profile asynchronously. Start after its title view
  // has mounted so the restore cannot replace the diagnostic run.
  const begin=()=>{
   if(document.getElementById('harpyBossEntry')&&RUN.scene==='TITLE')start.click();
   else requestAnimationFrame(begin);
  };
  requestAnimationFrame(begin);
 }
 requestAnimationFrame(tick);
})();
