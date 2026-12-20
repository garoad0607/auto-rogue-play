// Only decorate the active part of the native sweep. Keep its original red telegraph.
const HALL_NATIVE_IMPACT=drawRoom12Impact;
drawRoom12Impact=function(ctx,run,e,s){
 if(typeof AR98_RIFT_FX!=='undefined'&&AR98_RIFT_FX.scope(run))return;
 if(typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.scope(run)&&run.room===11&&['sweep','dash'].includes(s.kind))return;
 if(HALL_FEATHER_RAIN.isHarpy(run)&&HALL_FEATHER_RAIN.modern()&&s.kind!=='sweep')return;
 if(!HALL_POLISH_FX||HALL_PREVIEW_ART!=='harpy'||HALL_PREVIEW_STILL||run.ar90?.k!=='hall'||run.ar90.stage!==3||s.kind!=='sweep')
  return HALL_NATIVE_IMPACT(ctx,run,e,s);
 if(HALL_FEATHER_RAIN.modern()){
  const p=room12EffectProgress(s,.30);if(p===null)return;
  const lo=s.angle-ROOM12_SWEEP_HALF_ANGLE,hi=s.angle+ROOM12_SWEEP_HALF_ANGLE;
  ctx.save();ctx.globalAlpha=(1-p)*(run.settings?.lowFx?.5:1);ctx.strokeStyle='#f7fbff';ctx.lineWidth=14;ctx.lineCap='butt';
  ctx.beginPath();ctx.arc(e.x,e.y,ROOM12_LIMIT.sweep-7,lo,hi);ctx.stroke();
  for(let i=0,n=run.settings?.lowFx?3:6;i<n;i++){
   const a=lo+(hi-lo)*(i+.5)/n,r=ROOM12_LIMIT.sweep-10;
   ctx.save();ctx.translate(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r);ctx.rotate(a+Math.PI/2);
   ctx.fillStyle='#f7fbff';ctx.strokeStyle='#9aa6bf';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(0,-3);ctx.lineTo(7,0);ctx.lineTo(-3,3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.restore();return;
 }
 const p=room12EffectProgress(s,.30);if(p===null)return;
 const low=run.settings?.lowFx,limit=ROOM12_LIMIT.sweep,lo=s.angle-ROOM12_SWEEP_HALF_ANGLE,hi=s.angle+ROOM12_SWEEP_HALF_ANGLE;
 const front=lo+(hi-lo)*Math.min(1,.33+p*3.3);
 ctx.save();
 for(const [inset,width,color,alpha] of [[14,14,'#613562',.75],[11,10,'#b86dcc',.85],[4,4,'#f4caeb',.95]]){
  ctx.globalAlpha=alpha*(1-p)*(low?.50:1);
  ctx.strokeStyle=color;ctx.lineWidth=low?Math.min(width,5):width;
  ctx.beginPath();ctx.arc(e.x,e.y,limit-inset,lo,front);ctx.stroke();
 }
 if(!low){
  for(let i=0;i<6;i++){
   const angle=lo+(front-lo)*(i+1)/7,radius=limit-(i%2?20:9);
   const x=Math.round(e.x+Math.cos(angle)*radius),y=Math.round(e.y+Math.sin(angle)*radius);
   ctx.fillStyle=i%2?'#e1a7d7':'#fff1ea';ctx.globalAlpha=(1-p)*.8;
   ctx.fillRect(x-2,y-1,4,2);ctx.fillRect(x-1,y-2,2,4);
  }
 }
 ctx.restore();
};
function drawRoom12SkillEffects(ctx,run,ground=false){
 if(typeof AR98_RIFT_FX!=='undefined'&&AR98_RIFT_FX.scope(run))return;
 const s=run.room12;
 if(!s)return;
 const low=run.settings?.lowFx;
 ctx.save();
 if(ground&&s.slamAt){
  const {x,y,at}=s.slamAt,age=run.playtime-at;
  if(age<.35){
   const radius=19+age*230;
   ctx.globalAlpha=(1-age/.35)*(low?.48:.8);
   ctx.strokeStyle=HALL_FEATHER_RAIN.isHarpy(run)&&HALL_FEATHER_RAIN.modern()?'#f7fbff':'#c88bf0';ctx.lineWidth=3;
   ctx.setLineDash([16,9,5,12]);
   ctx.beginPath();ctx.ellipse(x,y,radius,radius*.51,0,0,Math.PI*2);ctx.stroke();
   ctx.setLineDash([]);
  }
 }
 for(const {x,y,at} of s.bursts??[]){
  const age=run.playtime-at;
  if(age>=.55)continue;
  if(HALL_FEATHER_RAIN.isHarpy(run)){
   if(HALL_STEEL_FX)continue; // The instantaneous hit ended; no purple burst, ring or residual rain.
   if(ground){
    ctx.globalAlpha=1;
    drawRoom12Rift(ctx,x,y,ROOM12_LIMIT.eruption-4,21);
    if(new URLSearchParams(location.search).get('rain')==='previous')HALL_FEATHER_RAIN.paint(ctx,run,{x,y,r:ROOM12_LIMIT.eruption});
   }
   continue;
  }
  const rise=1-Math.pow(1-Math.min(1,age/.13),3);
  const fall=Math.max(0,(age-.28)/.27);
  ctx.globalAlpha=(1-fall)*(low?.8:1);
  if(ground){
   drawRoom12Rift(ctx,x,y,25+rise*29,9+rise*13);
   continue;
  }
  const height=(19+83*rise)*(1-fall*.76);
  drawRoom12Crystal(ctx,x-22,y+1,27,height*.57,-18);
  drawRoom12Crystal(ctx,x+23,y+2,30,height*.70,16);
  drawRoom12Crystal(ctx,x-2,y+5,38,height,7);
  if(low)continue;
  for(let i=0;i<7;i++){
   const dx=(i-3)*(5+age*17),dy=-age*(210+(i%3)*130)+age*age*510;
   const px=x+dx,py=y+dy;
   room12FxPolygon(ctx,i%2?'#9b63bd':'#d69af7',[[px-3,py],[px+2,py-6],[px+5,py-2],[px+2,py+4]]);
  }
 }
 for(const {x,y,at} of (HALL_FEATHER_RAIN.isHarpy(run)&&HALL_FEATHER_RAIN.modern()?[]:s.portals??[])){
  const age=run.playtime-at;
  if(age>=.8)continue;
  const open=Math.min(1,.40+age*4)*(1-Math.max(0,age-.42)/.38);
  ctx.globalAlpha=(1-Math.max(0,age-.54)/.26)*(low?.82:1);
  if(ground){
   drawRoom12Rift(ctx,x,y,50*open,29*open);
   continue;
  }
  // Draw the front edge and drifting embers without covering the summoned sprite.
  drawRoom12Rift(ctx,x,y+8,47*open,12*open);
  for(let i=0;i<(low?4:8);i++){
   const side=i%2?1:-1, phase=(age*2.1+i*.27)%1;
   const px=x+side*(16+30*phase)*open, py=y-58*phase;
   const size=5*(1-phase)+2;
   room12FxPolygon(ctx,i%3?'#b96de6':'#f0c3ff',[[px-size,py],[px,py-size*1.6],[px+size,py],[px,py+size]]);
  }
 }
 ctx.restore();
}
const ROOM12_WARDEN_IDLE=new Image();
AR60Assets.register(ROOM12_WARDEN_IDLE, './assets/png/0e50a51e90e18fb36efeb2d3d35de67036aa5fb4890190d95a11c35f53227149.png');
const ROOM12_WARDEN_SWEEP=new Image();
AR60Assets.register(ROOM12_WARDEN_SWEEP, './assets/png/788f678ca16a44c4074d9b296b74056842634ae897b07b2eb9481b461e403bcb.webp');
function room12SweepFrame(state){
 if(state?.kind!=='sweep')return null;
 if(state.phase==='warn')return state.left>.75?0:state.left>.42?1:2;
 if(state.phase==='recover')return state.left>.90?3:state.left>.73?4:state.left>.52?5:null;
 return null;
}
const ROOM12_WARDEN_DASH=new Image();
AR60Assets.register(ROOM12_WARDEN_DASH, './assets/png/d08ea36e6ee350055078096759c87e4a0e82a56df10e0f0743abbfb1f6f7667d.webp');
function room12DashFrame(state,unit){
 if(state?.kind!=='dash')return null;
 if(state.phase==='warn')return state.left>.84?0:1;
 if(state.phase==='dash')return dist(state.origin,unit)<42?2:3;
 if(state.phase==='recover')return state.left>1.18?4:state.left>.91?5:null;
 return null;
}
const ROOM12_WARDEN_ERUPTION=new Image();
AR60Assets.register(ROOM12_WARDEN_ERUPTION, './assets/png/ec692781f91ed361a005f3e624bf632849fb07090070253fd0e019294e450485.webp');
function room12EruptionFrame(state){
 if(state?.kind!=='eruption')return null;
 if(state.phase==='warn')return state.left>.90?0:state.left>.50?1:2;
 if(state.phase==='erupt')return state.index===1?3:4;
 if(state.phase==='recover')return state.left>.65?4:state.left>.34?5:null;
 return null;
}
const ROOM12_WARDEN_SUMMON=new Image();
AR60Assets.register(ROOM12_WARDEN_SUMMON, './assets/png/61d02c3992415325f1ebba329b4dfd5a461183f995062061760117b2a5ed6763.webp');
function room12SummonFrame(state){
 if(state?.kind!=='summon')return null;
 if(state.phase==='warn')return state.left>.80?0:state.left>.42?1:2;
 if(state.phase==='recover')return state.left>1.32?3:state.left>1.03?4:state.left>.80?5:null;
 return null;
}
const ROOM12_RUSHER=new Image();
AR60Assets.register(ROOM12_RUSHER, './assets/png/c8aaf6944becb578050c235bf6188d06beb33f4d7fde2a13ecbea145b902758e.webp');
function room12RusherFrame(e,time){
 if(time<e.r12Wake)return 6;
 if(e.windup>0)return 3;
 const sinceStrike=time-(e.r12StrikeAt??-Infinity);
 if(sinceStrike<.10)return 4;
 if(sinceStrike<.22)return 5;
 return e.r12Moving?Math.floor((e.r12WalkDistance??0)/12)%3:6;
}
function drawRoom12RageAura(ctx,size,age,low){
 const flare=Math.max(0,1-age/.45);
 ctx.save();
 ctx.translate(size/2,size*108/128);
 ctx.scale(size/156,size/156);
 const wave=Math.sin(age*11);
 ctx.globalAlpha=(low?.55:.76)+flare*.14;
 room12FxPolygon(ctx,'#54208c',[[-71,0],[-79,-45],[-66,-35],[-83,-100-wave*7],[-60,-82],[-61,-139],[-41,-109],[-21,-160+wave*8],[0,-142],[21,-161-wave*8],[43,-112],[64,-140],[60,-83],[81,-102+wave*7],[68,-36],[78,-45],[70,0]]);
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  room12FxPolygon(ctx,'#c16bff',[[67,0],[76,-47],[64,-34],[72,-96-wave*9],[54,-72],[54,-125+wave*6],[39,-98],[50,-27],[47,3]]);
  room12FxPolygon(ctx,'#f2b7ff',[[65,-12],[67,-60],[57,-47],[58,-89],[49,-54],[55,-15]]);
  for(let i=0;i<(low?2:5);i++){
   const rise=(age*1.8+i*.24)%1;
   const x=54+i%3*9+rise*10, y=-12-rise*155;
   ctx.fillStyle=i%2?'#a650e7':'#efb3ff';
   ctx.fillRect(x,y,3,8-rise*4);
  }
  ctx.restore();
 }
 ctx.restore();
}
const ROOM12_WARDEN_WALK=new Image();
AR60Assets.register(ROOM12_WARDEN_WALK, './assets/png/6704b6604d18c2f2dec7bda0791a22a6f9972b800f9901269e1dca93632032f5.webp');
function room12WalkFrame(state){
 if(state?.phase!=='wait'||!state.walking)return null;
 return Math.floor(state.walkDistance/8)%6;
}
// Owner-only visual comparison; no simulation, collision or canvas-scale changes.
const HALL_HARPY_ART = new Image();
if(HALL_PREVIEW_ART==='harpy'&&!HALL_EAGLE) HALL_HARPY_ART.src=hallSkinFile('hall-harpy.png');
function drawRoom12Unit(ctx,e,size,run){
 const shared=AR97_BOSS_RAGE.applies(run,e)&&!HALL_EAGLE_RAGE.applies(run,e);
 if(shared)HALL_EAGLE_RAGE.shared(ctx,size,run,e);
 drawRoom12UnitBody(ctx,e,size,run);
 if(shared)HALL_EAGLE_RAGE.shared(ctx,size,run,e,true);
}
function drawRoom12UnitBody(ctx,e,size,run){
 // Raise the artwork only. Its ground shadow and collision anchor stay put.
 if(e.type===ROOM12_BOSS&&run.ar90?.dive?.lift)ctx.translate(0,-run.ar90.dive.lift);
 const rageAt=run.room12?.rageAt;
 // Preserve the attack silhouette even on a hit frame; damage numbers and actual HP still update.
 if(HALL_EAGLE&&HALL_EAGLE_RAGE.applies(run,e)&&HALL_HARPY_MOTION.attackActive(run,e))ctx.filter='none';
 if(HALL_EAGLE_RAGE.active(run,e))HALL_EAGLE_RAGE.draw(ctx,size,run,e);
 else if(HALL_EAGLE_RAGE.applies(run,e)){
  const age=HALL_EAGLE_RAGE.age(run,e);
  if(age>=0)drawRoom12RageAura(ctx,size,age,run.settings?.lowFx);
 }else if(!AR97_BOSS_RAGE.applies(run,e)&&e.type===ROOM12_BOSS&&rageAt!=null)
  drawRoom12RageAura(ctx,size,run.playtime-rageAt,run.settings?.lowFx);
 if(typeof AR97_CAMPAIGN_ART!=='undefined'&&AR97_CAMPAIGN_ART.draw(ctx,e,size,run,108/128))return;
 if(AR97_NEST_QUEEN.draw(ctx,e,size,run))return;
 if(typeof AR97_BOSS_PACK!=='undefined'&&AR97_BOSS_PACK.draw(ctx,e,size,run,108/128))return;
 if(HALL_EAGLE&&e.type===ROOM12_BOSS&&run.ar90?.k==='hall'&&run.ar90.stage===3&&HALL_HARPY_MOTION.drawEagle(ctx,e,size,run)){
  HALL_EAGLE_RAGE.front(ctx,size,run,e);return;
 }
 if(HALL_PREVIEW_ART==='harpy' && e.type===ROOM12_BOSS && run.ar90?.k==='hall' && run.ar90.stage===3 && HALL_HARPY_ART.naturalWidth){
  if(HALL_PREVIEW_STILL){
   ctx.save();ctx.imageSmoothingEnabled=false;
   AR98_BREATH.mark(e,true);
   ctx.drawImage(HALL_HARPY_ART,0,0,128,128,(HALL_SILVER?1.5:-13)*size/128,0,size,size);
   ctx.restore();
  }else HALL_HARPY_MOTION.draw(ctx,HALL_HARPY_ART,e,size,run,{
   walk:room12WalkFrame,sweep:room12SweepFrame,dash:room12DashFrame,
   summon:room12SummonFrame,eruption:room12EruptionFrame
  });
  return;
 }
 if(e.type===ROOM12_ADD&&ROOM12_RUSHER.naturalWidth){
  const frame=room12RusherFrame(e,run.playtime), pixel=size/72;
  ctx.save();
  ctx.translate(size/2,0);
  if(e.r12FacingLeft)ctx.scale(-1,1);
  ctx.drawImage(ROOM12_RUSHER,frame*96,0,96,72,-48*pixel,0,96*pixel,size);
  ctx.restore();
  return;
 }
 const summoning=run.room12?.kind==='summon';
 const castAtlas=summoning?ROOM12_WARDEN_SUMMON:ROOM12_WARDEN_ERUPTION;
 if(e.type===ROOM12_BOSS&&castAtlas.naturalWidth){
  const frame=summoning?room12SummonFrame(run.room12):room12EruptionFrame(run.room12);
  if(frame!==null){
   const pixel=size/128;
   ctx.drawImage(castAtlas,frame*160,0,160,160,size/2-80*pixel,-28*pixel,160*pixel,160*pixel);
   return;
  }
 }
 if(e.type===ROOM12_BOSS){
  const dash=run.room12?.kind==='dash';
  const atlas=dash?ROOM12_WARDEN_DASH:ROOM12_WARDEN_SWEEP;
  const frame=dash?room12DashFrame(run.room12,e):room12SweepFrame(run.room12);
  if(frame!==null&&atlas.naturalWidth){
   ctx.save();
   ctx.translate(size/2,0);
   if(Math.cos(run.room12.angle)<0)ctx.scale(-1,1);
   const width=dash?192:160;
   ctx.drawImage(atlas,frame*width,0,width,128,-width*size/256,0,width*size/128,size);
   ctx.restore();
   return;
  }
 }
 if(e.type===ROOM12_BOSS&&ROOM12_WARDEN_WALK.naturalWidth){
  const frame=room12WalkFrame(run.room12);
  if(frame!==null){
   ctx.drawImage(ROOM12_WARDEN_WALK,frame*128,0,128,128,(64-77)*size/128,0,size,size);
   return;
  }
 }
 if(e.type===ROOM12_BOSS&&ROOM12_WARDEN_IDLE.naturalWidth){
  const idle = !run.room12 || run.room12.phase === 'wait' || run.room12.phase === 'recover';
  const frame = idle ? Math.floor(run.playtime * 4) % 4 : 0;
  AR98_BREATH.mark(e,true);
  ctx.drawImage(ROOM12_WARDEN_IDLE,frame*128,0,128,128,(64-77)*size/128,0,size,size);
  return;
 }
 ctx.fillStyle=e.type===ROOM12_BOSS?'#787786':'#788f9a';
 ctx.fillRect(size*.15,size*.14,size*.70,size*.73);
 ctx.fillStyle='#cdd7e8';
 ctx.fillRect(size*.3,size*.24,size*.4,size*.12);
}
function startRoom12Prototype(){
 resetMovement();
 const settings={...RUN.settings};
 RUN=createRun(20261112);RUN.r12Prototype=true;RUN.settings=settings;
 RUN.metaAtRunStart={attack:6,hp:7,defense:6,move:6,cooldown:6};
 RUN.combatLevel=16;RUN.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'];
 RUN.weapons={sword:true,lightning:true,flame:true};
 RUN.hero.maxHp=AutoRogueRules.growthStats(RUN.metaAtRunStart).maxHp;
 RUN.hero.hp=RUN.hero.maxHp;refreshRunStats(RUN);startRoom(RUN,11);renderScene(true);
}
function room12ResultView(){
 const r=RUN.result;
 $('screen').innerHTML=`<main class="center-view"><div class="result-panel">
 <div class="pretitle">12룸 · DEV</div><h1>${r?.win?'보스 처치':'테스트 종료'}</h1>
 <p>${esc(r?.reason||'원정 중단')} · ${mmss(r?.seconds||0)} · 피격 ${RUN.heroHits}회</p>
 <button id="r12Retry" class="accent mainbtn">12룸 다시 테스트</button>
 <button id="r12Back" class="ghost mainbtn">메인으로</button></div></main>`;
 $('r12Retry').onclick=startRoom12Prototype;
 $('r12Back').onclick=()=>{const settings={...RUN.settings};RUN=createRun();RUN.settings=settings;renderScene(true);};
}

// AR-35 v5.2: cosmetic-only, backward-compatible optional profile and expedition fields.
const AR35=(()=>{
 const palette=[['47826E','609684','1B3B30'],['4A8E94','64A2A7','1E484C'],['728C9E','8AA1B2','384C5B'],['8E939A','A4A9AF','4E555F'],['A495BF','B9ACD0','665780'],['A6ABAE','BCC1C4','636F75']];
 const spotSets=[[],[[0,-5],[0,5]],[[0,-5],[0,5],[-5,0],[5,0]],[[0,-5],[0,5],[-5,-3],[5,-3],[-5,3],[5,3]],[[0,-5],[0,5],[-5,0],[5,0],[-4,-4],[-4,4],[4,-4],[4,4]]];
 const xDir=[37,32,30,30,29,33,36,35];
 const stateByRun=new WeakMap();
 const orbStage=total=>Math.max(0,Math.min(6,Number.isSafeInteger(total)?Math.floor(total/10):0));
 const total=collection=>COLLECTION_STATS.reduce((n,id)=>n+collectionProgress(collectionCount(collection?.counts?.[id])).level,0);
 const ringThresholds=[1410,1510,1620,1730,1840,1950];
 const dropTotal=collection=>COLLECTION_STATS.reduce((n,id)=>n+collectionCount(collection?.counts?.[id]),0);
 const stage=(collection,n=total(collection))=>{
  if(n<60)return orbStage(n);
  const drops=dropTotal(collection);
  return 6+ringThresholds.filter(threshold=>drops>=threshold).length;
 };
 const sanitized=v=>({enabled:v?.enabled!==false,seenPopup:Math.max(0,Math.min(12,Number.isInteger(v?.seenPopup)?v.seenPopup:0)),seenCollection:Math.max(0,Math.min(12,Number.isInteger(v?.seenCollection)?v.seenCollection:0))});
 const orb=palette.map((colors,i)=>{
  const c=document.createElement('canvas');c.width=c.height=13;const g=c.getContext('2d');
  const px=(x,y,k)=>{g.fillStyle='#'+colors[k];g.fillRect(x+6,y+6,1,1);};
  const half=y=>[3,3,2,1,0][Math.abs(y)];
  for(let y=-3;y<=3;y++)for(let x=-half(y);x<=half(y);x++){
   const edge=Math.abs(x)===half(y)||Math.abs(x)>half(y-1)||Math.abs(x)>half(y+1);
   px(x,y,edge?2:y<=-2?1:0);
  }
  for(const [x,y] of spotSets[Math.min(i,4)])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)px(x+dx,y+dy,1);
  if(i===5){
   for(const sx of [-1,1])for(const sy of [-1,1]){px(3*sx,2*sy,0);px(2*sx,3*sy,0);}
   for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)px(x,y,2);
  }
  return c;
 });
 const ring=Array.from({length:6},(_,i)=>(t=>{
 const c=document.createElement('canvas'),w=t<4?15:17,h=t<3?5:8;
 c.width=w;c.height=h;const p=c.getContext('2d'),center=(w-1)/2;
 const palette=[[191,158,91],[200,163,88],[204,169,98],[184,178,162],[190,184,177],[199,189,170]],caps=[160,166,172,178,184,190];
 const peak=(rgb)=>.299*rgb[0]+.587*rgb[1]+.114*rgb[2];
 function tune(rgb,max){let shift=max-peak(rgb);return 'rgb('+rgb.map(c=>Math.floor(c+shift)).join(',')+')'}
 const colors=palette.map((c,i)=>tune(c,caps[i]));
 const shade=t<4?'#8c7139':'#74837d';
 function dot(x,y,col){p.fillStyle=col;p.fillRect(x,y,1,1)}
 function ellipse(top,upper){
  for(let row=0;row<5;row++){
   const extent=[center-3,center-1,center,center-1,center-3][row];
   const prev=row?[center-3,center-1,center,center-1,center-3][row-1]:-1;
   const next=row<4?[center-3,center-1,center,center-1,center-3][row+1]:-1;
   for(let xx=-extent;xx<=extent;xx++)if(Math.abs(xx)>=extent||Math.abs(xx)>Math.min(prev,next)){
    let col=row<3?colors[t-1]:shade;
    if(t===3&&!upper&&row<3)col=colors[1];
    if(t===6)col=upper?(row<3?colors[2]:'#8c7139'):(row<3?colors[4]:shade);
    dot(center+xx,row+top,col);
   }
  }
 }
 ellipse(t<3?0:3,false);if(t>=3)ellipse(0,true);
 const gem=tune(t<5?[81,190,158]:[189,156,225],caps[t-1]-3);
 function gems(top,n){
  for(let x of [0,1,w-2,w-1])dot(x,top+2,gem);
  for(let x of [center-1,center,center+1])dot(x,top,gem);
  if(n===5)for(let x of [2,3,w-4,w-3])dot(x,top+1,gem);
 }
 if(t>=2)gems(t<3?0:3,t>=5?5:3);
 if(t===6)gems(0,3);
 return c;
})(i+1));
 const badgesLayout=(ctx,badges,cx,left,right)=>{
  ctx.save();ctx.font='bold 11px system-ui';const widths=badges.map(({text})=>Math.ceil(ctx.measureText(text).width)+10);ctx.restore();
  const band=widths.reduce((sum,width)=>sum+width,0)+Math.max(0,widths.length-1)*3;
  return [clamp(cx-band/2,left,Math.max(left,right-band)),band];
 };
 const damageTop=(hero,top,badgeOffset,fx)=>Math.max(top+10,hero.y-108-badgeOffset-(1-fx.t/HERO_DAMAGE_NUMBER_LIFE)*24);
 const gaugeTop=(hero,top,badges)=>Math.max(top,hero.y-(badges.length?115:96));
 const deathAlpha=p=>Math.max(.64,1-Math.max(0,p-.7)*1.05);
 function draw(ctx,run,frame){
  const t=run.ar35Active;if(!Number.isInteger(t)||t<1||t>12)return;
  const hero=run.hero, death=window.__arEndPresentation;
  const dead=hero.hp<=0;if(dead&&death?.kind!=='hero')return;
  if(run.scene==='COMBAT'&&run.c17Motion&&Math.abs(Math.cos(run.c17Motion.angle))>=Math.SQRT1_2)return;
  const facing=!dead&&hero.attackAnim>0?hero.attackFacing:hero.moveFacing;
  const angle=Number.isFinite(facing)?facing:Number.isFinite(hero.facing)?hero.facing:Math.PI/2;
  const target=xDir[rev2FacingIndex(angle)]-32, now=performance.now();
  let s=stateByRun.get(run);
  if(!s||s.room!==run.room){s={from:target,to:target,at:now,room:run.room};stateByRun.set(run,s);}
  let offset=s.from+(s.to-s.from)*clamp((now-s.at)/120,0,1);
  if(target!==s.to){s.from=offset;s.to=target;s.at=now;}
  const x=Math.round(hero.x)+Math.round(offset)-6,y=Math.round(hero.y)-67;
  const {w,h,z,camX,camY,badges}=frame;
  if((x-camX)*z<0||(y-camY)*z<0||(x+13-camX)*z>w||(y+13-camY)*z>h)return;
  const overlaps=(a,b,c,d)=>x<a+c&&x+13>a&&y<b+d&&y+13>b;
  const top=camY+6/z,nums=run.effects.filter(f=>f.type==='heroDamageNumber'&&f.t>0);
  if(run.scene==='COMBAT'&&!dead){
   const barY=gaugeTop(hero,top+(nums.length?25:0),badges);
   if(overlaps(hero.x-28,barY-2,56,22))return;
   if(badges.length){const [left,width]=badgesLayout(ctx,badges,hero.x,camX+4/z,camX+(w-4)/z);if(overlaps(left,barY+21,width,16))return;}
  }
  if(nums.length){
   ctx.save();ctx.font='900 21px system-ui';
   const overlapsDamage=nums.some(f=>{
    const m=ctx.measureText(f.text), dy=damageTop(hero,top,badges.length?19:0,f);
    const hw=Math.max(m.width/2,1)+3;
    return overlaps(hero.x-hw,dy-16,hw*2,32);
   });ctx.restore();if(overlapsDamage)return;
  }
  ctx.save();ctx.filter='none';ctx.imageSmoothingEnabled=false;
  if(dead)ctx.globalAlpha*=deathAlpha(clamp(death.progress,0,1));
  if(t<=6)ctx.drawImage(orb[t-1],x,y,13,13);
  else{
   const sprite=ring[t-7],center=(sprite.width-1)/2;
   ctx.drawImage(sprite,x+6-center,y+Math.floor((13-sprite.height)/2),sprite.width,sprite.height);
  }
  ctx.restore();
 }
 const label=step=>step>6?'링 '+(step-6)+'단계':'Lv.'+step*10+' 구체';
 const svg=step=>step>6?'<img class="ar35-orb" width="34" height="16" alt="" src="'+ring[step-7].toDataURL()+'">':step?'<img class="ar35-orb" width="26" height="26" alt="" src="'+orb[step-1].toDataURL()+'">':'';
 const ar12NextLabel=(next,n)=>'다음 구체(Lv.'+next+')까지 '+(next-n)+'레벨';
 const locked=(n)=>n>=60?null:(orbStage(n)+1)*10;
 function nextOrbStats(collection,step){
  const defense=collectionBonus('defense',collectionProgress(collectionCount(collection?.counts?.defense)).level);
  const current=orbMilestoneBonus(step,defense), next=orbMilestoneBonus(step+1,defense);
  const pct=delta=>Number((delta*100).toFixed(2));
  const fields=['공격력 보너스 +'+pct(next.attack-current.attack)+'%p','최대 HP +'+(next.hp-current.hp)];
  const reduction=pct(next.defense-current.defense);
  if(reduction>0)fields.push('받는 피해 감소 +'+reduction+'%p');
  return '<small class="ar91-orb-next">해금 후 다음 원정부터<br>'+fields.join(' · ')+'</small>';
 }
 function panel(){
  const collection=PROFILE_META.collection,n=total(collection),t=stage(collection,n),next=locked(n),prev=t*10;
  if(n>=60){
   const ringStep=t-6,drops=dropTotal(collection),threshold=ringThresholds[ringStep];
   const hint=threshold?'다음 링까지 수집품 '+(threshold-drops)+'개':'링 1~6단계 모두 해금';
   return '<section class="ar35-panel" aria-label="수집품 총 레벨"><strong>수집품 총 레벨 '+n+'</strong><small>'+hint+'</small><div class="ar35-preview">'+svg(t)+'<span>'+label(t)+'</span></div></section>';
  }
  return '<section class="ar35-panel" aria-label="수집품 총 레벨"><strong>수집품 총 레벨 '+n+'</strong>'+
   (next?'<progress class="ar61-shared-gauge" aria-label="다음 구체까지 진행" value="'+(n-prev)+'" max="10"></progress><small>'+(ar12P2Unit('c')?ar12NextLabel(next,n):'다음 구체까지 Lv.'+(next-n))+'</small><div class="ar35-preview">'+(ar12P2Unit('c')?'<span class="ar12-locked-icon">'+svg(t+1)+'</span>':svg(t+1))+'<span>Lv.'+next+' 구체 · 잠김</span></div>'+nextOrbStats(collection,t):'<small>이번 구체 6종 모두 해금</small><div class="ar35-preview">'+svg(t)+'<span>Lv.60 구체</span></div>')+'</section>';
 }
 function recap(run){
  if(!Number.isSafeInteger(run.ar35StartTotal))return '';
  const n=total(PROFILE_META.collection), diff=Math.max(0,n-run.ar35StartTotal), next=locked(n);
  return '<p class="ar35-result">수집품 총 레벨 +'+diff+(next&&next-n<=2?' · '+(ar12P2Unit('d')?ar12NextLabel(next,n):'다음 구체까지 Lv.'+(next-n)):'')+'</p>';
 }
 function lobby(){
  const unlock=stage(PROFILE_META.collection), pref=PROFILE_META.ar35;
  const slot=document.getElementById('collectionEquippedStatus');
  if(slot&&pref?.enabled!==false&&unlock)slot.insertAdjacentHTML('beforeend','<span class="ar35-lobby-orb" aria-label="'+label(unlock)+'">'+svg(unlock)+'<span>'+label(unlock)+'</span></span>');
  if(!unlock||unlock<=(pref?.seenPopup||0))return;
  queueMicrotask(()=>{
   if(RUN.scene!=='TITLE'||currentDialog||$('overlay'))return;
   const current=stage(PROFILE_META.collection);
   if(current<=(PROFILE_META.ar35?.seenPopup||0))return;
   currentDialog='ar35Unlock';
   $('app').insertAdjacentHTML('beforeend',overlayHtml(current>6?'새 링 해금':'새 구체 해금','<div class="ar35-preview">'+svg(current)+'<strong>'+(current>6?label(current)+' 보상':'수집품 총 레벨 '+current*10+' 보상')+'</strong></div>'+(ar12P2Unit('e')?'<p class="ar12-unlock-copy">로비에는 바로, <span>전투에는 다음 원정부터 적용돼요.</span></p>':'<p>로비에는 바로 표시되고 전투에는 다음 원정부터 적용돼요.</p>')+'','<button id="ar35Confirm" class="accent" type="button">확인</button>'));
   $('ar35Confirm').focus();
   $('ar35Confirm').onclick=()=>ar87SaveAction(()=>{
    if(currentDialog!=='ar35Unlock')return;
    const old=PROFILE_META.ar35;PROFILE_META.ar35={...sanitized(old),seenPopup:current};
    if(!save().ok){PROFILE_META.ar35=old;return;}
    closeDialog();$('collectionOpen')?.focus();
   });
  });
 }
 const unread=collection=>stage(collection)>(PROFILE_META.ar35?.seenCollection||0);
 function seen(persist=true){
  if(!unread(PROFILE_META.collection))return;
  const old=PROFILE_META.ar35;
  PROFILE_META.ar35={...sanitized(old),seenCollection:stage(PROFILE_META.collection)};
  const undo=()=>{PROFILE_META.ar35=old;};
  if(!persist)return undo;
  if(!save().ok)undo();
 }
 function snapshot(run){
  run.ar35StartTotal=total(PROFILE_META.collection);
  run.ar35Active=PROFILE_META.ar35?.enabled===false?0:stage(PROFILE_META.collection,run.ar35StartTotal);
 }
 return {draw,damageTop,gaugeTop,badgesLayout,deathAlpha,panel,recap,lobby,unread,seen,snapshot,sanitized};
})();

// The final private adapter owns initialization after all script hooks are set.

// AR-40: new entries to rooms 4/13 only; never introduce an obstacle into a run already in the room.
const AR40=(()=>{
 const R=9,EPS=1e-8;
 const SHELF={x:448,y:464,w:64,h:32},PILLARS={x:432,y:464,w:96,h:32};
 const HALVES=[{x:432,y:464,w:32,h:32},{x:496,y:464,w:32,h:32}];
 const active=r=>(r.room===3||r.room===12)&&r.ar40Room===r.room;
 const box=r=>r.room===3?SHELF:PILLARS;
 const halves=()=>HALVES;
  const clip=(o,d,lo,hi)=>Math.abs(d)<EPS?(o>=lo-EPS&&o<=hi+EPS?[-Infinity,Infinity]:null):[(lo-o)/d,(hi-o)/d].sort((a,b)=>a-b);
 function slab(x,y,dx,dy,L,l,t,r,b){
  const u=clip(x,dx,l,r),v=clip(y,dy,t,b);if(!u||!v)return Infinity;
  const a=Math.max(0,u[0],v[0]),z=Math.min(L,u[1],v[1]);return a<=z+EPS?a:Infinity;
 }
 function circle(x,y,dx,dy,L,cx,cy,r){
  const a=cx-x,b=cy-y,d=a*dx+b*dy,k=r*r-(a*dy-b*dx)**2;
  if(k< -EPS)return Infinity;const h=Math.sqrt(Math.max(0,k));
  const g=Math.max(0,d-h);return d+h>=-EPS&&g<=L+EPS?g:Infinity;
 }
 function hitBox(x,y,dx,dy,L,b){
  const a=b.x,c=b.y,z=a+b.w,q=c+b.h;
  const d=Math.min(slab(x,y,dx,dy,L,a-R,c,z+R,q),slab(x,y,dx,dy,L,a,c-R,z,q+R),
    ...[[a,c],[z,c],[a,q],[z,q]].map(([u,v])=>circle(x,y,dx,dy,L,u,v,R)));
  if(!Number.isFinite(d))return null;
  const cx=x+dx*d,cy=y+dy*d;
  return {d,cx,cy,x:clamp(cx,a,z),y:clamp(cy,c,q)};
 }

 function trace(run,x,y,dx,dy,L){
  let best=null;
  for(const b of run.room===3?[SHELF]:HALVES){
   const h=hitBox(x,y,dx,dy,L,b);
   if(h&&(!best||h.d<best.d))best=h;
  }
  return best;
 }
 function impact(run,h){run.effects.push({type:'ar40Impact',x:h.x,y:h.y,t:.1,life:.1});}
 const nativeStart=startRoom;
 startRoom=function(run,idx){
  nativeStart(run,idx);
  delete run.ar40Room;
  if(idx!==3&&idx!==12)return;
  if(run.r11DevMode||run.r12Prototype)return;
  run.ar40Room=idx;
  // The previously fixed arena-center spawn is inside both new obstacles.
  const y=box(run).y+box(run).h+16;
  run.hero.y=run.hero.safeY=run.hero.navY=y;
 };
 const nativeImp=impAI;
 impAI=function(run,e,dt){
  if(!active(run)||!IMP_REV2_VISUAL.impType(e.type))return nativeImp(run,e,dt);
  if(e.windup>0&&e.ar40Aim){
   e.attackCd-=dt;
   e.windup-=dt;
   if(e.windup<=0){
    const a=e.ar40Aim,c=enemyConfig(run,e.type);
    run.projectiles.push({x:a.x,y:a.y,vx:a.dx*c.projectileSpeed,vy:a.dy*c.projectileSpeed,
      radius:9,damage:c.damage,t:3.5,type:'impBolt',ar40Remaining:a.L});
    AR100Ranged.bind(run.projectiles.at(-1),Math.max(0,(a.ex-a.x)*a.dx+(a.ey-a.y)*a.dy));
    run.effects.push({x:e.x,y:e.y,t:.18,life:.18,type:'impCastRelease'});
    delete e.ar40Aim;
   }
   return;
  }
  const ready=e.windup<=0;
  nativeImp(run,e,dt);
  if(!ready||e.windup<=0)return;
  const a=Math.atan2(run.hero.y-e.y,run.hero.x-e.x),dx=Math.cos(a),dy=Math.sin(a);
  const c=enemyConfig(run,e.type);
  const L=Math.min(c.projectileSpeed*3.5,dx>0?(896-e.x)/dx:dx<0?(64-e.x)/dx:Infinity,
      dy>0?(896-e.y)/dy:dy<0?(64-e.y)/dy:Infinity);
  const hit=trace(run,e.x,e.y,dx,dy,L);
  e.ar40Aim={x:e.x,y:e.y,dx,dy,L,ex:hit?.x??e.x+dx*L,ey:hit?.y??e.y+dy*L,blocked:!!hit};
 };
 function stepImp(run,p,dt){
  if(p.type!=='impBolt'||!Number.isFinite(p.ar40Remaining))return false;
  const speed=Math.hypot(p.vx,p.vy),dx=p.vx/speed,dy=p.vy/speed;
  const atEnd=dt>=p.t-1e-7,step=AR100Ranged.step(p,dt),from={x:p.x,y:p.y};
  const L=Math.min(p.ar40Remaining,speed*step),wall=trace(run,p.x,p.y,dx,dy,L);
  const nx=p.x+dx*L,ny=p.y+dy*L;
  const next={...p,x:nx,y:ny,t:p.t-step};
  const hit=AR100Ranged.hit(run,next,from,atEnd);
  if(wall&&(!hit||wall.d<=circle(p.x,p.y,dx,dy,L,run.hero.x,run.hero.y,p.radius+12)+EPS)){
   impact(run,wall);p.t=0;return true;
  }
  p.x=nx;p.y=ny;p.ar40Remaining-=L;p.t-=step;
  if(hit){
   if(hurtHero(run,p.damage,'impBolt'))run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'impImpact'});
   p.t=0;
  }
  if(atEnd||p.ar40Remaining<=EPS){if(!hit)AR100Ranged.fade(run,p);p.t=0;} // render-only: stop at telegraph end and fade (damage boundary unchanged)
  return true;
 }
 const nativeLaunch=launchRangedArrow;
 launchRangedArrow=function(run,p,spec){
  if(!active(run)||spec.index!==0||spec.grade!==2)return nativeLaunch(run,p,spec);
  const first=run.pendingStrikes.length;
  const target=p.kind==='primary'?targetEnemies(run).find(e=>e.id===p.targetId):rangedTarget(run,spec,p.targetId);
  nativeLaunch(run,p,spec);
  if(!target)return;
  const list=run.pendingStrikes.slice(first).filter(b=>b.type==='collectionBolt');
  const aim=Math.atan2(target.y-run.hero.y,target.x-run.hero.x);
  for(const [i,b] of list.entries()){
   const a=aim+([0,-RANGED_SPREAD,RANGED_SPREAD][i]??0);
   Object.assign(b,{x:run.hero.x,y:run.hero.y,vx:Math.cos(a),vy:Math.sin(a),remaining:rangedReach(run,spec)});
  }
 };
 const nativeAdvance=advanceRangedBolt;
 advanceRangedBolt=function(run,p,dt){
  if(!active(run))return nativeAdvance(run,p,dt);
  const L=Math.min(p.remaining,RANGED_BOLT_SPEED*dt),wall=trace(run,p.x,p.y,p.vx,p.vy,L);
  if(!wall)return nativeAdvance(run,p,dt);
  for(const e of targetEnemies(run)){
   const d=circle(p.x,p.y,p.vx,p.vy,L,e.x,e.y,e.radius||8);
   if(d<wall.d-EPS)return nativeAdvance(run,p,dt);
  }
  impact(run,wall);return false;
 };
 const ar42Art=Object.fromEntries(Object.entries({"shelf4":"./assets/png/2a5920b2a0c6611c7f60eb8e6a517a4b45a74d032c910c291136f89c0bec2c69.png","left13":"./assets/png/de61c8d1047ee15886cffd7c5ad8685823b0a0ac09be10fedcda7f26378c54ef.png","right13":"./assets/png/340ab6552257b5ad7d7c22290b34fb0f6f978fd3034f0c330a38659d6153c40a.png","rubble13":"./assets/png/b804f5c712df0be804590b09c543499fa0639794a34f4f4b28b96435e78b43ba.png"}).map(([k,src])=>{const im=new Image();AR60Assets.register(im,src);return[k,im]}));
 function ar42Draw(ctx,k,x,y){const im=ar42Art[k];if(!im?.complete||!im.naturalWidth)return false;ctx.drawImage(im,x,y);return true;}
 function ar89VisibleBlock(ctx,b){
  // Match collision geometry even when the approved sprite cannot be decoded.
  ctx.fillStyle='#30364b';ctx.fillRect(b.x,b.y,b.w,b.h);
  ctx.strokeStyle='#a9b2ce';ctx.lineWidth=2;ctx.strokeRect(b.x+1,b.y+1,b.w-2,b.h-2);
 }
 function draw(ctx,run){
  if(!active(run))return;
  const BOX=box(run),{x,y,w,h}=BOX;
  ctx.save();
  if(run.room===3){
   if(!ar42Draw(ctx,'shelf4',448,448))ar89VisibleBlock(ctx,BOX);
  }else{
   if(!ar42Draw(ctx,'left13',432,448))ar89VisibleBlock(ctx,HALVES[0]);
   if(!ar42Draw(ctx,'right13',496,448))ar89VisibleBlock(ctx,HALVES[1]);
   if(!ar42Draw(ctx,'rubble13',464,456))ar89VisibleBlock(ctx,{x:464,y:464,w:32,h:32});
  }
  for(const e of run.enemies){
   const a=e.ar40Aim;if(!a||e.dead||e.windup<=0)continue;
   ctx.strokeStyle='#ff7f9b';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.ex,a.ey);ctx.stroke();ctx.setLineDash([]);
   if(a.blocked){ctx.fillStyle='#e77d96';ctx.fillRect(a.ex-2,a.ey-2,4,4);}
  }
  for(const f of run.effects)if(f.type==='ar40Impact'&&f.t>0){
   ctx.fillStyle='#bc886f';ctx.fillRect(f.x-3,f.y-1,6,2);ctx.fillRect(f.x-1,f.y-3,2,6);
  }
  ctx.restore();
 }
 return {active,box,trace,stepImp,draw};
})();

