/* Isolated renderer. Simulation is the source of truth; never advances timers or moves the entity. */
const HALL_HARPY_MOTION=(()=>{
 const cell=128, bounds=Object.freeze([8,24,109,89]);
 // Left wing, right wing, central lift (in native sprite pixels).
 // Outer feathers move most; roots and claws stay planted.
 const poses=Object.freeze({
  idle0:[0,0,0],idle1:[-2,-2,-1],idle2:[-4,-4,-2],idle3:[-2,-2,-1],
  walk0:[-3,-2,-1],walk1:[-10,-8,-4],walk2:[-6,-7,-3],walk3:[4,5,0],walk4:[10,9,-1],walk5:[4,5,-2],
  sweep0:[-5,3,-1],sweep1:[-9,7,-3],sweep2:[-13,10,-4],sweep3:[12,-9,0],sweep4:[7,-6,0],sweep5:[3,-2,-1],
  swingWind:[-16,8,0],swingContact:[18,-14,0],swingFollow:[8,-6,0],
  dash0:[4,4,-1],dash1:[11,11,-4],dash2:[-8,12,-2],dash3:[-12,15,-3],dash4:[3,-6,0],dash5:[1,-3,-1],
  cast0:[-4,-4,-1],cast1:[-8,-8,-3],cast2:[-13,-13,-5],cast3:[12,12,-2],cast4:[6,6,0],cast5:[2,2,0]
 });
 const cache=new Map();
 const featherAtlas=new Image();
 const sweepAtlas=new Image();
 const directionAtlas=new Image(),walkAtlas=new Image();
 const silver=new Image();
 if(HALL_SILVER&&!HALL_PREVIEW_STILL)silver.src=hallSkinFile('actions.png');
 const silverFrames=['idle0','idle1','idle2','idle3','cast0','cast1','cast2','cast3','cast4','cast5','swingWind','swingContact','swingFollow'];
 async function ready(){
  if(!HALL_SILVER||HALL_PREVIEW_STILL)return;
  await Promise.all([silver,walkAtlas,directionAtlas].filter(v=>v.src).map(v=>v.decode()));
  if(silver.naturalWidth!==silverFrames.length*cell||silver.naturalHeight!==8*cell||
    (walkAtlas.src&&!walkReady())||(directionAtlas.src&&directionAtlas.naturalWidth!==5*cell))throw Error('백은 하피 시트 규격 오류');
 }
 const silverCache=new Map();
 function silverFrame(row,key){
  const col=silverFrames.indexOf(key);
  if(col<0||row<0||row>7)throw Error('백은 하피 프레임 오류 '+key);
  const id=row+':'+key;
  if(!silverCache.has(id)){
   const f=document.createElement('canvas');f.width=f.height=cell;f.dataset.harpySweep=key;
   f.getContext('2d').drawImage(silver,col*cell,row*cell,cell,cell,0,0,cell,cell);
   silverCache.set(id,f);
  }
  return silverCache.get(id);
 }
 const drift=new WeakMap();
 const sector=angle=>(Math.round(angle/(Math.PI/4))+8)%8;
 function recordWalk(run,e,dx,dy){
  let rows=drift.get(run);
  if(!rows){rows=new Map();drift.set(run,rows);}
  if(Math.hypot(dx,dy)>1e-5){
   const angle=Math.atan2(dy,dx);
   rows.set(e.id,{angle,row:sector(angle)});
  }
  else rows.delete(e.id);
 }
 const walkReady=()=>walkAtlas.naturalWidth===6*cell&&walkAtlas.naturalHeight===8*cell;
 if(!HALL_EAGLE&&HALL_WALK48&&HALL_DIRECTIONS&&HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL)
  walkAtlas.src=hallSkinFile('harpy-walk-8d.png?v=48');
 if(!HALL_EAGLE&&HALL_DIRECTIONS&&HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL)
  directionAtlas.src=hallSkinFile('harpy-directions.png?v=5');
 // Canvas y grows down. Atlas order: S, SE, E, NE, N; mirror the three west headings.
 const sectors=[[2,false,'E'],[1,false,'SE'],[0,false,'S'],[1,true,'SW'],[2,true,'W'],[3,true,'NW'],[4,false,'N'],[3,false,'NE']];
 const directionCells=new Map();
 const delta=(e,q)=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&Math.hypot(q.x-e.x,q.y-e.y)>1e-5?Math.atan2(q.y-e.y,q.x-e.x):null;
 function directionAngle(run,e){
  const state=run.room12, feather=run.ar90?.feathers?.lanes?.[0];
  const cast=['warn','dash','recover'].includes(state?.phase)&&['sweep','dash'].includes(state?.kind)&&Number.isFinite(state?.angle)?state.angle:null;
  const target=['warn','erupt'].includes(state?.phase)&&state?.kind==='eruption'?state.points?.[state.index||0]:null;
  return feather?.angle??cast??delta(e,target)??delta(e,run.hero);
 }
 function direction(run,e){
  return sectors[sector(directionAngle(run,e)??Math.PI/2)];
 }
 function directionCell([column,mirror,key]){
  if(directionCells.has(key))return directionCells.get(key);
  const c=document.createElement('canvas');c.width=c.height=cell;
  const b=c.getContext('2d');b.imageSmoothingEnabled=false;
  if(mirror){b.translate(125,0);b.scale(-1,1);}
  b.drawImage(directionAtlas,column*cell,0,cell,cell,0,0,cell,cell);
  directionCells.set(key,c);return c;
 }
 if(!HALL_EAGLE&&!HALL_SILVER&&HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL&&HALL_POLISH_FX) sweepAtlas.src='./harpy/wing-sweep-poses.png?v=4';
 if(!HALL_EAGLE&&!HALL_SILVER&&HALL_FEATHER_TEST)featherAtlas.src='./harpy/feather-poses.png?v=3';
 const facing=s=>Number.isFinite(s?.angle)&&Math.cos(s.angle)<0;
 function pose(run,e,helpers){
  const s=run.room12, st=run.ar90, still=run.settings?.lowFx;
  const pick=(name,mirror=false)=>({name,mirror});
  if(st?.feathers){
   const phase=HALL_FEATHERS.phase(st.feathers.elapsed);
   return pick(({warn:'cast2',out:'cast3',turn:'cast1',back:'cast1',recover:'cast5'})[phase]);
  }
  const extra=st?.extra;
  if(extra?.kind==='chase'){
   const elapsed=extra.elapsed||0;
   const recent=run.hazards?.some(h=>h.pattern==='ar90Chase'&&h.unitId===e.id&&h.t>0&&h.t<.2);
   return pick(recent?'cast2':elapsed<.25?'cast0':elapsed<2.41?'cast1':'cast4');
  }
  if(st?.pulse){
   const t=st.pulse.elapsed||0;
   return pick(t<.55?'cast0':t<1.18?'cast1':t<1.65?'cast2':t<2.13?'cast3':'cast5');
  }
  const kind=s?.kind;
  const frame=kind==='dash'?helpers.dash(s,e):kind==='sweep'?helpers.sweep(s):
   kind==='summon'?helpers.summon(s):kind==='eruption'?helpers.eruption(s):null;
  if(frame!==null){
   const motion=kind==='dash'||kind==='sweep'?kind:'cast';
   return pick(motion+frame,motion!=='cast'&&facing(s));
  }
  const walk=helpers.walk(s);
  if(walk!==null)return pick(still?'walk2':'walk'+walk);
  return pick(still?'idle0':'idle'+Math.floor((run.playtime||0)*5)%4);
 }
 function tile(img,p,heading='legacy'){
  if(p.name==='idle0')return img;
  const key=heading+':'+p.name+(p.mirror?'-left':'');
  if(cache.has(key))return cache.get(key);
  const [a,b,lift]=poses[p.name]||poses.idle0;
  const [left,right]=p.mirror?[b,a]:[a,b];
  const frame=document.createElement('canvas');frame.width=frame.height=cell;
  const ctx=frame.getContext('2d');if(!ctx)return img;
  ctx.imageSmoothingEnabled=false;
  if(p.name.startsWith('swing'))frame.dataset.harpySweep=p.name;
  ctx.beginPath();ctx.rect(...bounds);ctx.clip();
  for(let x=8;x<117;x++){
   const influence=x<44?Math.min(1,(44-x)/29):x>81?Math.min(1,(x-81)/29):0;
   const feather=x<44?left:right;
   const offset=Math.round(feather*influence*influence);
   // Upper body stretch fades to zero at the ankles; feet and floor shadow stay fixed.
   const upper=24+Math.round(lift*(1-influence))+offset;
   const waist=86+Math.round(offset*.60);
   ctx.drawImage(img,x,24,1,62,x,upper,1,waist-upper);
   ctx.drawImage(img,x,86,1,27,x,waist,1,113-waist);
  }
  cache.set(key,frame);return frame;
 }
 function draw(ctx,img,e,size,run,helpers){
  const p=pose(run,e,helpers);
  const hasDir=HALL_DIRECTIONS&&directionAtlas.naturalWidth===5*cell;
  const heading=hasDir?direction(run,e):[0,false,'S'];
  const base=hasDir?directionCell(heading):img;
  const frame=HALL_SILVER?base:tile(base,p,hasDir?heading[2]:'legacy');
  const featherPhase=run.ar90?.feathers&&HALL_FEATHERS.phase(run.ar90.feathers.elapsed);
  const frameCol=({warn:0,out:1,turn:0,back:0,recover:2})[featherPhase];
  const state=run.room12;
  const sweepProgress=state?.kind==='sweep'?room12EffectProgress(state,.30):null;
  const sweepCol=state?.kind!=='sweep'?null:state.phase==='warn'?0:state.phase==='recover'?
   (sweepProgress!==null&&sweepProgress<.63?1:2):null;
  const sweepMirror=facing(state);
  ctx.save();ctx.imageSmoothingEnabled=false;
  const resting=HALL_DIRECTIONS&&(featherPhase==='recover'||state?.phase==='recover'&&sweepCol===null);
  const walking=HALL_WALK48&&walkReady()&&state?.phase==='wait'&&state.walking&&/^walk[0-5]$/.test(p.name);
  AR98_BREATH.mark(e,!walking&&(resting||/^idle[0-3]$/.test(p.name)&&sweepCol===null&&frameCol==null));
  if(walking){
   const row=drift.get(run)?.get(e.id)?.row??sectors.indexOf(heading);
   const col=Number(p.name.at(-1));
   ctx.drawImage(walkAtlas,cell*col,cell*(row<0?2:row),cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  }else if(resting){
   // Keep the full directional idle silhouette during the punish window, never a narrow folded frame.
   ctx.drawImage(base,0,0,cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  }else if(HALL_SILVER){
   const row=hasDir?sectors.indexOf(heading):2;
   const action=sweepCol!==null?['swingWind','swingContact','swingFollow'][sweepCol]:
     p.name.replace(/^(dash|sweep)/,'cast').replace(/^walk[0-5]$/,'idle0');
   const selected=action!=='idle0'&&silver.naturalWidth?silverFrame(row,action):base;
   ctx.drawImage(selected,0,0,cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  }else if(sweepCol!==null&&sweepAtlas.naturalWidth===384&&(!hasDir||heading[2]==='S')){
   // Sprite-cell mirror around the original opaque footprint, not around the hitbox.
   const offset=(HALL_SILVER?1.5:-13)*size/cell;
   if(sweepMirror){ctx.translate(offset+125*size/cell,0);ctx.scale(-1,1);}
   ctx.drawImage(sweepAtlas,sweepCol*cell,0,cell,cell,sweepMirror?0:offset,0,size,size);
  }else if(sweepCol!==null&&HALL_POLISH_FX){
   // Only animate the wing columns. Keep the direction artwork, torso and foot anchor.
   const aim=Number.isFinite(state.angle)?state.angle:Math.PI/2;
   const mirror=Math.cos(aim)<-0.001;
   const name=['swingWind','swingContact','swingFollow'][sweepCol];
   const wing=tile(base,{name,mirror},heading[2]);
   ctx.drawImage(wing,0,0,cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  }else if(frameCol!=null&&featherAtlas.naturalWidth===384&&(!hasDir||heading[2]==='S'))
   ctx.drawImage(featherAtlas,frameCol*cell,0,cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  else ctx.drawImage(frame,0,0,cell,cell,(HALL_SILVER?1.5:-13)*size/cell,0,size,size);
  ctx.restore();return p.name;
 }
 const attacks=new WeakMap(),lastFacing=new WeakMap();
 const sectorWidth=Math.PI/4, turnMargin=6*Math.PI/180;
 function attackActive(run,e){
  const s=run.room12,st=run.ar90;
  return !HALL_PREVIEW_STILL&&!e.dead&&e.hp>0&&!!(st?.feathers||st?.pulse||st?.extra||['warn','dash','erupt','recover'].includes(s?.phase));
 }
 function eagleSelection(run,e){
  const col=HALL_EAGLE_ATLAS.col(run,e);
  let target=HALL_DIRECTIONS?sectors.indexOf(direction(run,e)):2;
  const st=run.ar90, active=attackActive(run,e);
  if(active){
   const key=st?.casts?.length??0;
   let lock=attacks.get(run);
   if(!lock||lock.id!==e.id||lock.key!==key){lock={id:e.id,key,row:target};attacks.set(run,lock);}
   target=lock.row;
  }else attacks.delete(run);
  const motion=col>=1&&col<=3&&HALL_DIRECTIONS?drift.get(run)?.get(e.id):null;
  let row=motion?.row??target;
  if(HALL_DIRECTIONS&&HALL_EAGLE_ATLAS.stableMotion){
   const last=lastFacing.get(run);
   if(!active&&last?.id===e.id){
    const angle=motion?.angle??directionAngle(run,e);
    const diff=Number.isFinite(angle)?angle-last.row*sectorWidth:0;
    // Hold the painted direction in the overlap band; simulation aim never changes.
    if(Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))<=sectorWidth/2+turnMargin)row=last.row;
   }
   lastFacing.set(run,{id:e.id,row});
  }
  return {row:row<0?2:row,col};
 }
 function drawEagle(ctx,e,size,run){
  const {row,col}=eagleSelection(run,e);
  AR98_BREATH.mark(e,false);
  if(typeof HALL_DIVE_ART!=='undefined'&&HALL_DIVE_ART.drawPose(ctx,row,run.ar90?.dive,size))return true;
  const pose=HALL_PREVIEW_STILL?null:HALL_EAGLE_ATLAS.sweepPose(run.room12);
  // R16h: boss melee reuses the wing-sweep poses (windup 1, impact 2, recover 3).
  const melee=!HALL_PREVIEW_STILL&&typeof AR98_BOSS_MELEE_GROGGY!=='undefined'?AR98_BOSS_MELEE_GROGGY.pose?.(run,e):null;
  if(melee){
   const mrow=((Math.round(melee.angle/sectorWidth)%8)+8)%8;
   if(HALL_EAGLE_ATLAS.paintSweep(ctx,mrow,{windup:1,impact:2,recover:3}[melee.phase],size)){lastFacing.set(run,{id:e.id,row:mrow});return true;}
  }
  AR98_BREATH.mark(e,col===0&&pose===null);
  if(HALL_EAGLE_ATLAS.stableMotion&&pose===null&&e.hitFlash>0&&!attackActive(run,e)&&!HALL_PREVIEW_STILL){
   // Brief, fading tint on the existing pose instead of a different hit silhouette.
   const strength=.24*Math.min(1,e.hitFlash/.08);
   ctx.save();ctx.filter='brightness('+(1+strength).toFixed(3)+')';
   const drawn=HALL_EAGLE_ATLAS.paint(ctx,row,col,size);
   ctx.restore();return drawn;
  }
  return HALL_EAGLE_ATLAS.paintSweep(ctx,row,pose,size)||HALL_EAGLE_ATLAS.paint(ctx,row,col,size);
 }
 function deathDirection(run,e){
  const last=lastFacing.get(run);return last?.id===e.id?last.row:eagleSelection(run,e).row;
 }
 function drawEagleDeath(ctx,fx,run){
  const e=run.enemies.find(e=>e.type===ROOM12_BOSS&&e.dead)??{id:-1,x:fx.x,y:fx.y};
  const {row}=eagleSelection(run,e);
  const size=unitDrawSize({type:ROOM12_BOSS})*1.5;
  ctx.save();ctx.translate(Math.round(fx.x)-size/2,Math.round(fx.y)-size*108/128);
  ctx.globalAlpha=Math.min(1,Math.max(0,fx.t/.16));
  const drawn=HALL_EAGLE_ATLAS.paint(ctx,row,15,size);
  ctx.restore();return drawn;
 }
 return Object.freeze({draw,pose,direction,recordWalk,ready,eagleSelection,attackActive,drawEagle,drawEagleDeath,deathDirection});
})();
