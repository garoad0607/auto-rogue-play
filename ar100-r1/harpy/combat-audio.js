/* AR-100: presentation-only audio. All materials are original procedural synthesis.
 * No timers queue combat sounds, no persistent state, no simulation writes.
 * audio=previous retains the old log tones for comparison.
 * ar100assets=candidate (URL only, never stored) plays the REV2 recorded files from
 * audio/ar100/manifest.json instead; the default (absent or =previous) is this procedural set. */
window.AR100_AUDIO=(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('audio')==='previous')return null;
 const debug=new URLSearchParams(location.search).get('ar100audio')==='1',events=[];
 const cand=new URLSearchParams(location.search).get('ar100assets')==='candidate';
 const tones={warning:[880,.16,3],hurt:[145,.19,4],death:[85,.34,5],kill:[380,.07,0],
  featherOut:[720,.12,2],featherTurn:[1100,.13,3],featherBack:[520,.13,2],
  rainStart:[950,.16,3],rainEnd:[420,.09,1],pulse:[190,.25,3],sweep:[240,.18,3],
  enemyShot:[470,.09,1],enemyWarn:[740,.12,2],shot0:[620,.07,1],shot1:[540,.13,1],shot2:[210,.16,1],shot3:[340,.10,1],
  hit0:[300,.07,1],hit1:[760,.10,1],hit2:[120,.13,1],hit3:[460,.09,1],
  enhanced:[1300,.10,2],select:[560,.06,0],equip:[740,.12,1],upgrade:[990,.17,2],reward:[1180,.19,2],failure:[175,.15,2]};
 // These three aliases share the old warning's timing, envelope, priority and throttle.
 // harpyAudio=a is the same graph with its former triangle timbre for controlled A/B.
 const harpyWarnings=new Set(['featherWarn','pulseWarn','sweepWarn']);
 for(const name of harpyWarnings)tones[name]=tones.warning;
 if(cand)Object.assign(tones,{enemyDash:[300,.14,2],lightningCast:[1500,.18,1],flameCast:[260,.28,1],bossSummon:[200,.48,2],bossPull:[160,.40,3],groggy:[330,.30,2]});
 const harpyWarningGain=10**(6/20); // +6 dB for the three harpy telegraphs only.
 const timbreA=new URLSearchParams(location.search).get('harpyAudio')==='a',waves=new Map();
 function warningWave(name){
  if(waves.has(name))return waves.get(name);
  // Equal harmonic energy (RMS 1/sqrt(3), as the former triangle), mono, no reverb.
  const partials={featherWarn:[0,.28,.12,.24,.18,.22,.12,.16,.10,.12],pulseWarn:[0,1,.12,.03],sweepWarn:[0,.65,0,.70,0,.45,0,.30]}[name];
  const energy=partials.reduce((sum,x)=>sum+x*x,0),scale=Math.sqrt((2/3)/energy);
  const wave=ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials,x=>x*scale),{disableNormalization:true});
  waves.set(name,wave);return wave;
 }
 const voices=new Set(),last=new Map(),buffers=new Map(),seenHazards=new WeakSet(),rainActive=new WeakMap();
 let ctx=null,master=null,musicGain=null,music=null,musicKey='',epoch='',epochRun=null,epochRoom=-1,blocked=false,duckUntil=0,focusPaused=false;
 const log=(type,data={})=>{if(debug){events.push({type,wall:performance.now(),t:typeof RUN==='undefined'?0:RUN.playtime,...data});if(events.length>4096)events.shift();}};
 const paused=()=>blocked||focusPaused||document.hidden||RUN.backgroundPaused||RUN.manualPaused||RUN.awaitingResume||(RUN.scene==='COMBAT'&&!!currentDialog);
 const ready=()=>!!ctx&&ctx.state==='running'&&RUN.settings.sound&&!paused();
 function release(v,immediate=false){if(!voices.delete(v))return;try{const t=ctx.currentTime;const level=Math.max(.0001,Math.min(v.peak,v.gain.gain.value));v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(level,t);const ramp=v.pcm?.012:.006;v.gain.gain.linearRampToValueAtTime(.0001,t+ramp);v.osc.stop(t+(immediate?0:v.pcm?.016:.015));}catch{}log('stop',{name:v.name});}
 function stopMusic(immediate=false){if(!music)return;try{const t=ctx.currentTime;const level=music.gain.gain.value;music.gain.gain.cancelScheduledValues(t);music.gain.gain.setValueAtTime(level,t);music.gain.gain.linearRampToValueAtTime(.0001,t+.02);music.source.stop(t+(immediate?0:.025));}catch{}const old=music;old.source.onended=()=>{old.source.disconnect();old.gain.disconnect();};music=null;musicKey='';log('bgm-stop');}
 function stop(immediate=false){for(const v of [...voices])release(v,immediate);stopMusic(immediate);last.clear();duckUntil=0;}
 // Candidate files: decoded asynchronously, never queued. A cue plays a file only if it is decoded at
 // the cue moment; otherwise it uses the procedural tone and logs the fallback once per asset.
 const assets={ctx:null,state:'idle',sfx:new Map(),bgm:new Map(),logged:new Set(),results:new Set(),seen:new WeakMap(),casts:new WeakMap(),played:new WeakSet()};
 function loadAssets(){
  if(!cand||!ctx||assets.ctx===ctx)return;
  const token=ctx;assets.ctx=token;assets.state='loading';assets.sfx.clear();assets.bgm.clear();
  const url=p=>new URL(p,document.baseURI).href;
  fetch(url('audio/ar100/manifest.json?v=ar100-rev2-1')).then(r=>{if(!r.ok)throw Error('manifest '+r.status);return r.json();}).then(doc=>{
   if(assets.ctx!==token)return;assets.state='ready';
   for(const a of doc.assets){
    if(!a.runtime||!a.cue)continue;
    const bgm=a.cue.startsWith('bgm_'),entry={cue:a.cue,path:a.path,gain:a.gain,loop:!!a.loop,buffer:null,state:'loading'};
    (bgm?assets.bgm:assets.sfx).set(bgm?a.cue.slice(4):a.cue,entry);
    fetch(url(a.path+'?v='+doc.version)).then(r=>{if(!r.ok)throw Error(a.path+' '+r.status);return r.arrayBuffer();})
     .then(b=>new Promise((ok,fail)=>token.decodeAudioData(b,ok,fail)))
     .then(buf=>{if(assets.ctx!==token)return;entry.buffer=buf;entry.state='ready';log('asset-ready',{cue:a.cue,seconds:buf.duration});},
           err=>{if(assets.ctx!==token)return;entry.state='failed';log('asset-failed',{cue:a.cue,error:String(err)});});
   }
  }).catch(err=>{if(assets.ctx===token){assets.state='failed';log('manifest-failed',{error:String(err)});}});
 }
 function asset(map,key){
  const a=map.get(key);if(a?.state==='ready')return a;
  if(!assets.logged.has(key)){assets.logged.add(key);log('fallback',{asset:key,state:a?.state??assets.state});}
  return null;
 }
 // The approved 0.720 s file belongs to a boss main actor's real attack cast only; other
 // warning-key callers (elite, practice, environment, objective) use the enemy warning file.
 const sfxKey=(name,meta)=>name==='warning'?(meta?.boss?'bossWarning':'enemyWarn'):name;
 function cue(name,r=RUN,combat=false,meta=null){
  if(r!==RUN||!ready()||combat&&r.scene!=='COMBAT')return false;
  const def=tones[name];if(!def)return false;
  log('event',{name,boss:cand&&name==='warning'?!!meta?.boss:undefined});
  let startDelay=0;
  const [hz,duration,priority]=def,now=performance.now(),gap=priority>=3||name==='enemyWarn'?65:name.startsWith('hit')?90:110;
  const peak=(priority>=3?.09:name==='enemyWarn'?.06:.025)*(harpyWarnings.has(name)?harpyWarningGain:name==='warning'?10**(3/20):1);
  const throttle=harpyWarnings.has(name)?'warning':name;
  if(now-(last.get(throttle)??-Infinity)<gap)return false;
  if(priority<3&&now<duckUntil){log('suppress',{name,reason:'priority'});return false;}
  const protectedForHurt=v=>name==='hurt'&&v.name==='warning'&&ctx.currentTime<v.protectUntil;
  if(priority>=3){duckUntil=now+240;for(const v of [...voices])if(v.priority<priority&&!protectedForHurt(v)){release(v);startDelay=.016;}}
  if(voices.size>=8){const victim=[...voices].filter(v=>!protectedForHurt(v)).sort((a,b)=>a.priority-b.priority)[0];if(!victim||victim.priority>=priority){log('suppress',{name,reason:'cap'});return false;}release(victim);startDelay=.016;}
  const file=cand?asset(assets.sfx,sfxKey(name,meta)):null;
  if(file)try{
   const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime+startDelay,offset=Math.max(0,Math.min(meta?.offset||0,file.buffer.duration-.02)),duration=file.buffer.duration-offset;
   src.buffer=file.buffer;gain.gain.setValueAtTime(file.gain,t);src.connect(gain);gain.connect(master);
   const v={osc:src,gain,name,priority,peak:file.gain,pcm:true,watch:meta?.watch??null,run:r,protectUntil:name==='warning'?t+Math.min(.12,duration):0};voices.add(v);
   src.onended=()=>{voices.delete(v);src.disconnect();gain.disconnect();};src.start(t,offset);last.set(throttle,now);
   if(priority>=3&&musicGain){musicGain.gain.cancelScheduledValues(t);musicGain.gain.setTargetAtTime(.18,t,.01);musicGain.gain.setTargetAtTime(1,t+.24,.09);}
   log('cue',{name,priority,voices:voices.size,contextStart:t,duration,offset,source:'pcm',asset:file.path});return true;
  }catch{return false;}
  try{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+startDelay;
   gain.gain.value=.0001;
   osc.type=priority>=3?'triangle':name.startsWith('shot')?'sine':'triangle';
   if(harpyWarnings.has(name)&&!timbreA)osc.setPeriodicWave(warningWave(name));
   osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*(name==='featherTurn'||name==='upgrade'?1.5:.58),t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(peak,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain);gain.connect(master);const v={osc,gain,name,priority,peak,watch:cand?meta?.watch??null:null,run:r,protectUntil:name==='warning'?t+Math.min(.12,duration):0};voices.add(v);
   osc.onended=()=>{voices.delete(v);osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+duration+.01);last.set(throttle,now);
   if(priority>=3&&musicGain){musicGain.gain.cancelScheduledValues(t);musicGain.gain.setTargetAtTime(.18,t,.01);musicGain.gain.setTargetAtTime(1,t+.24,.09);}
   log('cue',{name,priority,voices:voices.size,contextStart:t,duration,attack:.006,timbre:harpyWarnings.has(name)&&!timbreA?name:'legacy',source:cand?'osc-fallback':undefined});return true;
  }catch{return false;}
 }
 function buffer(key){
  if(buffers.has(key))return buffers.get(key);
  const notes={lobby:[220,277.18,329.63,277.18,246.94,293.66,329.63,293.66],combat:[146.83,174.61,220,174.61,164.81,196,246.94,196],boss:[110,116.54,146.83,130.81,110,146.83,155.56,116.54],result:[261.63,329.63,392,523.25,392,329.63,293.66,261.63]}[key];
  const b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++){const time=i/ctx.sampleRate,cell=time%.5,env=Math.sin(Math.PI*cell/.5)**2,f=notes[Math.floor(time/.5)];data[i]=env*(Math.sin(2*Math.PI*f*cell)+.25*Math.sin(4*Math.PI*f*cell))*.018;}
  buffers.set(key,b);return b;
 }
 function sync(){
  if(!ready()){stop();return;}
  const nextEpoch=RUN.runId+':'+RUN.room+':'+RUN.scene;
  if(epoch!==nextEpoch||epochRun!==RUN){const deathTail=epochRun?.runId===RUN.runId&&epochRoom===RUN.room&&RUN.scene==='RESULT';for(const v of [...voices])if(v.name!=='death'||!deathTail)release(v);last.clear();epoch=nextEpoch;epochRun=RUN;epochRoom=RUN.room;if(cand)assets.seen.set(RUN,new Set(RUN.enemies??[]));}
  if(cand){
   // ALS: a cast-scoped voice ends 10-20 ms after its cast resolves, is cancelled, or the run changes.
   for(const v of [...voices])if(v.run!==RUN||v.watch&&!(()=>{try{return v.watch();}catch{return false;}})()){release(v);log('als-stop',{name:v.name});}
   // Instant boss summons (rift nest/hatch waves, room-9 minions): arrival layer once per frame, 290 ms into the file.
   const seen=assets.seen.get(RUN)??new Set();assets.seen.set(RUN,seen);let summoned=false;
   for(const e of RUN.enemies??[])if(!seen.has(e)){seen.add(e);if(e.ar90Summon||e.room09Minion)summoned=true;}
   if(summoned&&RUN.scene==='COMBAT')cue('bossSummon',RUN,true,{offset:.29});
  }
  const boss=RUN.enemies?.some(e=>!e.dead&&(e.type===ROOM12_BOSS||AR98_BOSS_MELEE_GROGGY.isMain(RUN,e)));
  const key=RUN.scene==='CARD'?(musicKey||'combat'):RUN.scene==='COMBAT'?(boss?'boss':'combat'):RUN.scene==='TITLE'?'lobby':'result';
  if(cand&&(key!==musicKey||key==='result'&&assets.resultEpoch!==epoch)){
   const file=assets.bgm.get(key);if(key==='result')assets.resultEpoch=epoch;
   // The 6 s result piece plays once per result epoch: frame sync, pause or focus return never restart it.
   if(key==='result'&&assets.results.has(epoch)){stopMusic();musicKey=key;return;}
   if(assets.state==='loading'||file?.state==='loading'){stopMusic();return;}
   if(file?.state==='ready'){stopMusic();try{const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;source.buffer=file.buffer;source.loop=file.loop;gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(file.gain,t+.04);source.connect(gain);gain.connect(musicGain);source.start(t+.026);music={source,gain};musicKey=key;if(!file.loop)source.onended=()=>{if(music?.source===source){music=null;source.disconnect();gain.disconnect();log('bgm-ended',{key});}};if(key==='result'){if(assets.results.size>32)assets.results.clear();assets.results.add(epoch);}log('bgm-start',{key,source:'pcm',loop:file.loop});}catch{stopMusic();}return;}
   asset(assets.bgm,key);
  }
  if(key!==musicKey){stopMusic();try{const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;source.buffer=buffer(key);source.loop=true;gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(1,t+.04);source.connect(gain);gain.connect(musicGain);source.start(t+.026);music={source,gain};musicKey=key;log('bgm-start',{key});}catch{stopMusic();}}
 }
 function unlock(e){
  if(!e?.isTrusted||document.hidden)return;
  blocked=false;focusPaused=false;
  try{
   if(!ctx||ctx.state==='closed'){buffers.clear();waves.clear();ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.7;
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=4;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.12;
    musicGain=ctx.createGain();musicGain.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
    ctx.onstatechange=()=>{if(ctx.state!=='running')stop(true);};}
   loadAssets();
   if(ctx.state!=='running')ctx.resume().then(sync).catch(()=>{});else sync();
  }catch{stop();}
 }
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);
 const suspend=()=>{blocked=true;stop(true);if(ctx?.state==='running')ctx.suspend().catch(()=>{});};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else{blocked=false;sync();}});
 window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',()=>{blocked=false;sync();});
 window.addEventListener('blur',()=>{focusPaused=true;suspend();});
 window.addEventListener('focus',()=>{focusPaused=false;blocked=false;sync();});
 function wrap(name,fn){const native=window[name];if(typeof native!=='function')return;window[name]=function(...args){return fn(native,this,args);};}
 const family=r=>conversionDevSpec(r)?.index??3;
 wrap('hurtHero',(fn,self,a)=>{const r=a[0],hp=r.hero.hp,out=fn.apply(self,a);if(r.hero.hp<hp)cue(r.hero.hp<=0?'death':'hurt',r,true);return out;});
 let hitCount=0;
 wrap('hurtEnemy',(fn,self,a)=>{const r=a[0],e=a[1],hp=e?.hp,groggy=e?.bmgGroggyUntil,out=fn.apply(self,a);if(e?.bmgGroggyUntil>r.playtime&&groggy!==e.bmgGroggyUntil)rainActive.delete(r);if(e?.bmgGroggyUntil>r.playtime&&groggy!==e.bmgGroggyUntil){for(const v of [...voices])if(['warning','featherWarn','pulseWarn','sweepWarn','featherOut','featherTurn','featherBack','rainStart','pulse','sweep',...(cand?['bossSummon','bossPull']:[])].includes(v.name))release(v);if(cand){duckUntil=0;cue('groggy',r,true);}}if(out&&e.hp<hp){hitCount++;cue('hit'+family(r),r,true);if(e.dead)cue('kill',r,true);}return out;});
 wrap('launchRangedArrow',(fn,self,a)=>{const r=a[0],before=new Set(r.pendingStrikes),out=fn.apply(self,a);if(r.pendingStrikes.some(p=>!before.has(p)&&['collectionArrow','collectionBolt'].includes(p.type))){cue('shot0',r,true);if(a[1].kind==='burst')cue('enhanced',r,true);}return out;});
 wrap('basicAttack',(fn,self,a)=>{const r=a[0],out=fn.apply(self,a);if(out&&family(r)!==0){cue('shot'+family(r),r,true);if(r.cards.includes('C01'))cue('enhanced',r,true);}return out;});
 wrap('swordAttack',(fn,self,a)=>{const out=fn.apply(self,a);if(out)cue('shot3',a[0],true);return out;});
 wrap('resolveFinisherStrike',(fn,self,a)=>{const out=fn.apply(self,a);cue('enhanced',a[0],true);return out;});
 // Candidate cast ownership. Boss patterns and tower deck beats are a boss main actor's attack;
 // elite ogre, practice and environment hazards never take the approved siren.
 const bossPatterns=new Set(['bossCharge','bossVolley','bossAOE','voidPierce','voidVolley','voidRing','bossMelee','ar90Chase']);
 const nonBossPatterns=new Set(['ogreShock','ogreCharge','ar90Blast','ar90PracticeEruption','ar90LingeringPool']);
 const isMainBoss=(r,e)=>typeof AR98_BOSS_MELEE_GROGGY!=='undefined'&&AR98_BOSS_MELEE_GROGGY.isMain(r,e);
 function hazardMeta(r,h){
  if(!cand)return null;
  const boss=!nonBossPatterns.has(h.pattern)&&(bossPatterns.has(h.pattern)||String(h.pattern).startsWith('ar97Tower_')||isMainBoss(r,r.enemies.find(x=>x.id===(h.owner??h.unitId))));
  return {boss,watch:()=>r.hazards.includes(h)&&h.t>1e-9};
 }
 // Execution layer for completed boss/elite hazards (CSV NEW_CALLSITE_REQUIRED rows only).
 const execByPattern={ogreShock:'pulse',ogreCharge:'sweep',bossCharge:'sweep',bossVolley:'enemyShot',bossAOE:'pulse',voidPierce:'sweep',voidVolley:'enemyShot',voidRing:'pulse',bossMelee:'sweep'};
 const castVoice=(r,watch)=>({boss:true,watch});
 wrap('room12BossAI',(fn,self,a)=>{
  const r=a[0],st=r.ar90,s=r.room12,beforeFeather=st?.feathers&&HALL_FEATHERS.phase(st.feathers.elapsed),beforePulse=st?.pulse?.elapsed,phase=s?.phase,kind=s?.kind,beforeExtra=st?.extra,beforeDive=st?.dive;
  const beforeUsed=st?.extra?.used,beforeNests=st?.nestWaves?.length??0,beforePortals=s?.portals;
  const out=fn.apply(self,a);
  const p=st?.pulse,x=st?.extra,d=st?.dive;
  // AR-100: casts that never pass through room12Cast or a warned hazard. One cue per cast start; blocked pulls never create st.extra.
  if(st&&st.k!=='hall'){
   if(st.pulse&&beforePulse==null)cue('warning',r,true,castVoice(r,()=>r.ar90?.pulse===p&&p.elapsed<1.65));
   else if(st.extra&&st.extra!==beforeExtra&&((st.k==='nest'&&st.extra.kind==='raiseNest')||(st.k==='altar'&&st.extra.kind==='pull')||(st.k==='gate'&&(st.extra.kind==='raiseNest'||st.extra.kind==='sealTrial'))))
    cue('warning',r,true,x.kind==='sealTrial'?{boss:false}:castVoice(r,()=>r.ar90?.extra===x&&!x.used));
  }
  if(st?.k==='hall'&&st.dive&&!beforeDive)cue('warning',r,true,castVoice(r,()=>r.ar90?.dive===d&&d.stage==='warn'));
  if(cand&&st){
   // Pull execution: x.used false->true at elapsed>=PULL.warn (shielded casts never get here). Ends with the cast.
   if(x&&x===beforeExtra&&x.kind==='pull'&&!beforeUsed&&x.used)cue('bossPull',r,true,{watch:()=>r.ar90?.extra===x});
   // raiseNest: only a nest that addNest really created (spot found, not capped).
   if(x&&x===beforeExtra&&x.kind==='raiseNest'&&!beforeUsed&&x.used&&(st.nestWaves?.length??0)>beforeNests)cue('bossSummon',r,true,{offset:.29});
  }
  if(cand&&s){
   // Native summon: the spawn moment is the end of the warn clock, so the arrival layer starts
   // 290 ms before it; a cancel/groggy ends it via ALS. Spawn without that pre-roll plays from 0.29 s.
   const token=assets.casts.get(s);
   if(s.kind==='summon'&&s.phase==='warn'&&token&&!assets.played.has(token)){
    const remaining=s.left/(s.castClock||1);
    if(remaining<=.29){assets.played.add(token);const portals=s.portals;cue('bossSummon',r,true,{offset:Math.max(0,.29-remaining),watch:()=>r.room12===s&&(s.portals!==portals||s.kind==='summon'&&s.phase==='warn'&&assets.casts.get(s)===token)});}
   }
   if(s.portals!==beforePortals&&s.portals?.length&&!(token&&assets.played.has(token))){if(token)assets.played.add(token);cue('bossSummon',r,true,{offset:.29});}
  }
  if(st?.k!=='hall')return out;
  const feather=st.feathers&&HALL_FEATHERS.phase(st.feathers.elapsed);
  if(feather!==beforeFeather&&feather)cue(({warn:'featherWarn',out:'featherOut',turn:'featherTurn',back:'featherBack'})[feather],r,true);
  if(st.pulse&&beforePulse==null)cue(st.pulse.push?'warning':'pulseWarn',r,true,st.pulse.push?castVoice(r,()=>r.ar90?.pulse===p&&p.elapsed<1.65):null);
  if(st.pulse&&beforePulse<1.65&&st.pulse.elapsed>=1.65)cue('pulse',r,true);
  if(kind==='sweep'&&phase==='warn'&&r.room12?.phase==='recover'&&!r.room12.cancelled)cue('sweep',r,true);
  return out;
 });
 const chaseCued=new WeakMap(),hzClock=new WeakMap();// candidate: one common warning per chase cast (event map RIFT.chase: 유효상태 생성 1회)
 wrap('updateHazards',(fn,self,a)=>{const r=a[0],dt=a[1];hzClock.set(r,(hzClock.get(r)||0)+(dt||0));const rain=r.hazards.filter(h=>h.pattern==='ar90Chase');for(const h of r.hazards)if(!seenHazards.has(h)){seenHazards.add(h);if(h.warn>0){if(cand&&h.pattern==='ar90Chase'){const clk=hzClock.get(r)||0,last=chaseCued.get(r);if(last!=null&&clk-last<2.2)continue;chaseCued.set(r,clk);}cue('warning',r,true,hazardMeta(r,h));}}const before=cand?[...r.hazards]:null;const out=fn.apply(self,a);
  if(cand){const done=new Set();for(const h of before){const exec=execByPattern[h.pattern];if(!exec||r.hazards.includes(h)||h.t>1e-9)continue;const e=r.enemies.find(x=>x.id===(h.owner??h.unitId));const key=(h.owner??h.unitId)+':'+h.pattern;
   if(e&&!e.dead&&e.hp>0&&!((e.bmgGroggyUntil??0)>r.playtime)&&!done.has(key)){done.add(key);cue(exec,r,true);}}}
  if(rain.some(h=>h.t<=dt&&!r.hazards.includes(h))&&!rainActive.get(r)){rainActive.set(r,true);cue('rainStart',r,true);}if(rainActive.get(r)&&!r.hazards.some(h=>h.pattern==='ar90Chase')&&r.ar90?.extra?.kind!=='chase'&&!r.ar90?.extra?.chain){rainActive.delete(r);cue('rainEnd',r,true);}return out;});
 // AR-100: normal-enemy telegraph (warning on windup start) and fire (enemyShot only when a projectile is really created).
 let aiDepth=0;
 const teleStates=new Set(['dash_warn','charge_warn']);
 for(const name of ['impAI','room08EnemyAI','room10AI','arcanistAI','bulwarkAI'])wrap(name,(fn,self,a)=>{
  if(aiDepth>0)return fn.apply(self,a);
  const r=a[0],e=a[1],w=e?.windup,n=r.projectiles.length,s8=e?.r8State,s11=e?.r11State;let out;aiDepth++;try{out=fn.apply(self,a);}finally{aiDepth--;}
  if(cand&&e&&!e.dead&&(s8==='warn'&&e.r8State==='dash'||s11==='dash_warn'&&e.r11State==='dash'||s11==='charge_warn'&&e.r11State==='charge'))cue('enemyDash',r,true);
  if(e&&!(w>0)&&e.windup>0){const c=typeof enemyConfig==='function'?enemyConfig(r,e.type):null;
   if((c&&c.projectileSpeed)||teleStates.has(e.r11State)||e.r8State==='warn')cue('enemyWarn',r,true);}
  if(r.projectiles.length>n)cue('enemyShot',r,true);
  return out;});
 wrap('createRoom07Spore',(fn,self,a)=>{const out=fn.apply(self,a);if(out)cue('enemyWarn',a[0],true);return out;});
 wrap('room09StartCast',(fn,self,a)=>{const r=a[0],before=r.room09State?.cast,out=fn.apply(self,a);const cast=r.room09State?.cast;if(cast&&cast!==before)cue('warning',r,true,castVoice(r,()=>r.room09State?.cast===cast&&cast.elapsed<(typeof ROOM09_RULES!=='undefined'?ROOM09_RULES.warn:1.1)));return out;});
 wrap('room12Cast',(fn,self,a)=>{const out=fn.apply(self,a),r=a[0],s=a[2],kind=a[3];
  if(!cand){cue(r.ar90?.k==='hall'&&kind==='sweep'?'sweepWarn':'warning',r,true);return out;}
  // Candidate: summon is a summon (arrival layer in room12BossAI), not the common attack siren; sweep keeps its own warning.
  const token={};assets.casts.set(s,token);const watch=()=>r.room12===s&&s.phase==='warn'&&assets.casts.get(s)===token;
  if(kind==='summon')return out;
  const harpySweep=kind==='sweep'&&r.ar90?.k==='hall';cue(harpySweep?'sweepWarn':'warning',r,true,harpySweep?{watch}:castVoice(r,watch));return out;});
 if(cand){
  // Separate skills: one cast cue after the native cast really happened (0 = nothing cast). C21 wall stays silent here.
  wrap('lightningAttack',(fn,self,a)=>{const out=fn.apply(self,a);if(out>0)cue('lightningCast',a[0],true);return out;});
  wrap('flameAttack',(fn,self,a)=>{const out=fn.apply(self,a);if(out>0)cue('flameCast',a[0],true);return out;});
  wrap('emitC17Wave',(fn,self,a)=>{const r=a[0],n=r.cardSkillProjectiles?.length??0,out=fn.apply(self,a);if((r.cardSkillProjectiles?.length??0)>n)cue('shot3',r,true);return out;});
  wrap('onCardKill',(fn,self,a)=>{const r=a[0],fx=r.effects.filter(x=>x.type==='burnBurstFx').length,hits=hitCount,out=fn.apply(self,a);if(r.effects.filter(x=>x.type==='burnBurstFx').length>fx&&hitCount>hits)cue('enhanced',r,true);return out;});
 }
 wrap('buyPermanentStat',(fn,self,a)=>{const out=fn.apply(self,a);cue(out.ok?'upgrade':'failure');return out;});
 // Frame sync handles pause/settings immediately; semantic callbacks never replay logs.
 return {sync,cue,stop,events,snapshot:()=>({context:ctx?.state??'locked',music:musicKey,bgm:music?1:0,voices:voices.size,names:[...voices].map(v=>v.name),muted:!RUN.settings.sound,paused:paused()})};
})();
