const AR978BatPreview=(()=>{
 const params=new URLSearchParams(location.search),mode=params.get('ar978')??'library-sample'; // AR-97 #8: direct /harpy/ entry uses the same sheets as the launcher
 const opt=mode==='library-sample';
 const nests=new WeakSet(),batDeathOrigins=new WeakMap();
 const group=e=>AR978Atlas.group(e.type??e.unitType);
 const select=(r,e)=>AR978Atlas.selection(r,e,mode,params);
 const prefersWraithSize=params.get('wraithScale')!=='previous';
 const wraithDisplayScale=e=>{const g=group(e);return opt&&prefersWraithSize&&!e.ar90Nest&&!nests.has(e)&&g?.displayWidth?(g.displayWidth/g.baseWidth):1;};
 const barsOn=opt&&params.get('ar978Bars')!=='previous';
 const hoverEnabled=opt&&params.get('batHover')!=='previous';
 // R16d: nest hatchlings (bat v003 beetle) crawl on the ground: no hover lift/shadow.
 const groundHatch=e=>e?.type==='BAT_R2'&&e.ar90Summon&&typeof RUN!=='undefined'&&['nest','gate'].includes(RUN?.ar90?.k);
 const batApplies=e=>hoverEnabled&&group(e)?.airborne===true&&!e.ar90Nest&&!groundHatch(e);
 const batLift=(id,t)=>19+1.5*Math.sin(t*2*Math.PI/1.8+((Number(id)||0)*2.3999632297));
 function batShadow(ctx,x=0,y=0){
  ctx.save();
  ctx.beginPath();ctx.ellipse(x,y+4,11,3.25,0,0,Math.PI*2);
  ctx.fillStyle='#000b';ctx.fill();ctx.restore();
 }
 // The feet/lowest painted pixel on the last death frame lands at the shadow center.
 function batDeathShift(t,life,impactBottom,id,started,last,currentBottom=impactBottom){
  const entry=batLift(id,started), end=impactBottom-4;
  const u=Math.max(0,Math.min(1,(t/life-.4)/.6));
  const descent=last?1:u*u;
  return Math.min(4-currentBottom,-entry+(entry-end)*descent);
 }
 const cache=new WeakMap(),strikes=new WeakMap(),hits=new WeakMap(),dead=new WeakMap(),afterDeaths=new WeakMap();
 const eligible=(r,e)=>!!select(r,e);
 // CH2 sheets carry their own palette: the deep-room hue shift must not recolor a sheet chosen through appearanceByCampaignRoom.
 const ownPalette=(r,e)=>{const c=select(r,e);return !!c&&!r.ar90&&r.mode==='campaign'&&!!c.group.appearanceByCampaignRoom?.[e.type]?.[r.room];};
 function slimeGround(ctx,r,e,size){
  if(!group(e)?.groundShadow||!eligible(r,e))return false;
  ctx.save();ctx.fillStyle='#080c17b0';ctx.beginPath();ctx.ellipse(0,3,size*.43,4.4,0,0,Math.PI*2);ctx.fill();ctx.restore();
  return true;
 }
 const watcherHover=(r,e)=>params.get('watcherHover')!=='previous'&&select(r,e)?.group.hoverProfile==='void-watch';
 const watcherLift=(id,t)=>36+1.55*Math.sin(t*2*Math.PI/2.15+(Number(id)||0)*2.399963);
 function watcherShadow(ctx,x=0,y=0){
  ctx.save();ctx.beginPath();ctx.ellipse(x,y+4,16,4.3,0,0,Math.PI*2);
  ctx.fillStyle='#030508bc';ctx.fill();ctx.restore();
 }
 function watcherGround(ctx,r,e){
  if(!watcherHover(r,e))return false;
  watcherShadow(ctx);return true;
 }
 function forRun(r){let entries=cache.get(r);if(!entries){entries=new Map();cache.set(r,entries);}return entries;}
 const n=(a)=>((Math.round(a/(Math.PI/4))%8)+8)%8;
 const left=(d)=>[3,4,5].includes(d);
 const horizontal=(d,last)=>left(d)?'L':[0,1,7].includes(d)?'R':last??'R';
 // Foot lock: while the body travels, planted feet of the current cell are displaced back by the travelled distance
 // (integer logical px, smooth ramp from the leg into the foot) so they stay fixed in world space. Presentation only.
 const warpCache=new Map();
 function footWarp(path,im,planted,sx,sy,cell,dir,frame,mx,my){
  if(!mx&&!my)return null;
  const key=path+'|'+dir+'|'+frame+'|'+mx+'|'+my;
  if(warpCache.has(key)){const c=warpCache.get(key);warpCache.delete(key);warpCache.set(key,c);return c;}
  try{
   const src=document.createElement('canvas');src.width=src.height=cell;const sctx=src.getContext('2d',{willReadFrequently:true});
   sctx.drawImage(im,sx,sy,cell,cell,0,0,cell,cell);
   const a=sctx.getImageData(0,0,cell,cell).data,out=sctx.createImageData(cell,cell),o=out.data;
   for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
    let ddx=0,ddy=0,wt=0;
    for(const [cx,cy,sg] of planted){
     const t=Math.min(1,Math.max(0,(y-(cy-16))/16));if(t<=0)continue;
     const q=Math.min(1,Math.max(0,1-(Math.abs(x-cx)-sg)/3)),w=q*q*(3-2*q)*t*t*(3-2*t);
     ddx+=w*-mx;ddy+=w*-my;wt+=w;
    }
    if(wt>1){ddx/=wt;ddy/=wt;}
    const px=Math.round(x-ddx),py=Math.round(y-ddy);
    if(px<0||px>=cell||py<0||py>=cell)continue;
    const i=(y*cell+x)*4,j=(py*cell+px)*4;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];o[i+3]=a[j+3];
   }
   sctx.putImageData(out,0,0);
   if(warpCache.size>=160)warpCache.delete(warpCache.keys().next().value);
   warpCache.set(key,src);return src;
  }catch(err){return null;}
 }
 function draw(ctx,r,e,size,origin){
  const chosen=select(r,e),spec=AR978Atlas.spec();
  if(!chosen||!spec)return false;
  const im=AR978Atlas.atlas(chosen.path);if(!im)return false;
  const layout0=AR978Atlas.layout(chosen.path);
  const {cell,logical,pivot,directions,rowsByState}=spec,key=chosen.group.key;
  const entries=forRun(r),o=entries.get(e.id), dx=o?e.x-o.x:0,dy=o?e.y-o.y:0,t=r.playtime;
  const ogreTell=key==='ogre'?r.hazards?.find(h=>h.t>0&&h.owner===e.id&&['ogreCharge','ogreShock'].includes(h.pattern)):null;
  const move=!chosen.group.stationary&&Math.hypot(dx,dy)>.05, warn=e.windup>0||!!ogreTell, began=warn&&!o?.warn;
  const strike=strikes.get(r)?.get(e.id);
  const continuous=(['rift-breaker','rift-executioner'].includes(key)&&e.r8State==='dash')||(key==='rift-rusher'&&e.r11State==='dash')||(key==='rift-bulwark'&&e.r11State==='charge');
  const strikeUntil=strike?(continuous?Infinity:strike.t+.16):0;
  const special=(key==='rift-rusher'&&e.r11State==='dash_warn')?e.r11DashVector:(key==='rift-bulwark'&&e.r11State==='charge_warn')?e.r11Direction:null;
  const fixedAim=ogreTell?.pattern==='ogreCharge'?Math.atan2(ogreTell.y1-ogreTell.y,ogreTell.x1-ogreTell.x):key==='rift-arcanist'&&e.r11Aim?Math.atan2(e.r11Aim.y-e.y,e.r11Aim.x-e.x):special?Math.atan2(special.y,special.x):key==='root-hunter'?e.r8AttackAngle:['fungal-sentry','void-watcher'].includes(key)&&e.sentryAim?Math.atan2(e.sentryAim.y-e.y,e.sentryAim.x-e.x):['rift-breaker','rift-executioner'].includes(key)&&e.dashVector?Math.atan2(e.dashVector.y||0,e.dashVector.x||1):null;
  const vk=(began||(!warn&&chosen.group.stationary))?[r.hero.x-e.x,r.hero.y-e.y]:[dx,dy],theta=Math.atan2(vk[1],vk[0]),step=Math.PI/4;
  let dir=strikeUntil>t&&!warn?strike.dir:o?.dir??2;
  if((began||(!warn&&strikeUntil<=t))&&Math.hypot(...vk)>.05&&Math.abs(Math.atan2(Math.sin(theta-dir*step),Math.cos(theta-dir*step)))>Math.PI/8+.06)dir=n(theta);
  if(warn&&Number.isFinite(fixedAim))dir=n(fixedAim);
  // Post-dash recovery: once, right after a normal dash/charge ends (state 'recover'), in the last dash direction.
  const recState=e.r8State==='recover'||e.r11State==='recover';
  let dashRec=o?.dashRec&&recState&&e.hp>0&&!e.dead&&t-o.dashRec.t<=.24?o.dashRec:null;
  if(!dashRec&&o?.cont&&!continuous&&recState&&e.hp>0&&!e.dead&&layout0?.recoveryRow!=null)dashRec={t,dir:o.dir};
  if(dashRec&&!warn)dir=dashRec.dir;
  // Executioner v006+: dedicated 8-direction dash row, driven only by r8State==='dash' (not by the strike record). Direction is fixed at dash start and held to the end.
  const dashing=key==='rift-executioner'&&e.r8State==='dash'&&layout0?.dashRow!=null&&e.hp>0&&!e.dead&&!warn;
  if(dashing){const v=e.dashVector;dir=o?.dashing?o.dir:v?n(Math.atan2(v.y||0,v.x||1)):o?.dir??dir;} // same vector expression as the r8 dash movement/warn aim
  const side=horizontal(dir,o?.side);
  const hit=hits.get(r)?.get(e.id);
  if(hit&&t-hit.t>.48)hits.get(r).delete(e.id);
  const showHit=hit&&t-hit.t<=.48&&(hit.first==null||t-hit.first<=.16);
  const state=warn?'warn':dashing?'dash':strikeUntil>t?'strike':showHit||e.hitFlash>0?'hit':dashRec?'recover':move||(o?.t===t&&o?.move)?'move':'idle';
  if(state==='hit'&&showHit&&hit.first==null)hit.first=t;
  // Gait-frame start position (10 fps cell clock): planted feet of layouts with footLock stay world-fixed inside each cell.
  const gk=Math.floor(t*10+1e-6),og=o&&o.gk===gk&&o.gx!=null?o:null,gx=og?og.gx:e.x,gy=og?og.gy:e.y;
  entries.set(e.id,{x:e.x,y:e.y,dir,side,t,move,warn,dashing,strikeUntil,cont:continuous,dashRec:state==='recover'?dashRec:null,gk,gx,gy});
  const sx=cell*(state==='hit'?(side==='L'?0:1):dir);
  const layout=AR978Atlas.layout(chosen.path);
  const frame=state==='move'?Math.floor(t*10)%(layout?.moveFrames??2):0;
  // Split only the existing 160 ms visual strike. Sustained dashes hold contact.
  const recovery=state==='strike'&&!continuous&&layout?.recoveryRow!=null&&t-strike.t>=.08;
  const attackPhase=warn?'anticipation':state==='dash'?'dash':state==='recover'?'recovery':state==='strike'?(recovery?'recovery':'contact'):null;
  const row=state==='move'?(frame<2?rowsByState.move[frame]:spec.rows+frame-2):
   recovery||state==='recover'?layout.recoveryRow:state==='dash'?layout.dashRow:rowsByState[state];
  const sy=cell*row;
  const unit=size/logical, extent=unit*cell;
  const watching=watcherHover(r,e);
  const hoverLift=watching?watcherLift(e.id,t)+([110,117,115,115,115,111][row<spec.rows?row:recovery?4:1+frame%2]-110)*unit:0;
  ctx.save();ctx.translate(size/2,size*(origin??.88)-hoverLift);
  const planted=state==='move'?layout?.footLock?.[dir]?.[frame]:null;
  const gait=planted?footWarp(chosen.path,im,planted,sx,sy,cell,dir,frame,Math.round((e.x-gx)/unit),Math.round((e.y-gy)/unit*.6)):null;
  if(gait)ctx.drawImage(gait,0,0,cell,cell,-pivot[0]*unit,-pivot[1]*unit,extent,extent);
  else ctx.drawImage(im,sx,sy,cell,cell,-pivot[0]*unit,-pivot[1]*unit,extent,extent);
  ctx.restore();
  globalThis.ar978Record?.({state,t,attackPhase,atlasRow:row,gaitRow:state==='move'?row:null,species:key,flightY:batApplies(e)?-batLift(e.id,t):watching?-hoverLift:null,strikeTime:state==='strike'?strike.t:null,realAim:state==='strike'?strike.actualAngle:null,hitTime:state==='hit'&&showHit?hit.t:null,id:e.id,dir:directions[dir],hp:e.hp,distance:Math.hypot(r.hero.x-e.x,r.hero.y-e.y),x:e.x,y:e.y});
  return true;
 }
 function captureStrike(r,e,actualAngle=null){
  if(!eligible(r,e))return;
  let map=strikes.get(r);if(!map){map=new Map();strikes.set(r,map);}
  const dir=Number.isFinite(actualAngle)?n(actualAngle):forRun(r).get(e.id)?.dir??n(Math.atan2(r.hero.y-e.y,r.hero.x-e.x));
  map.set(e.id,{t:r.playtime,dir,actualAngle});
 }
 function captureHit(r,e,hpBefore){
  if(!eligible(r,e)||!(e.hp>0&&e.hp<hpBefore))return;
  let map=hits.get(r);if(!map){map=new Map();hits.set(r,map);}
  map.set(e.id,{t:r.playtime,first:null});
 }
 function captureDeath(r,e,fx){
  if(typeof AR97_BOSS_DEATH!=='undefined')AR97_BOSS_DEATH.queenDeath?.(r,e);
  if(typeof AR98_SUMMON_ART!=='undefined')AR98_SUMMON_ART.capture(r,e,fx);
  if(e.ar90Nest){nests.add(fx);AR98_NEST_ART.capture(r,e,fx);}
  if(batApplies(e))batDeathOrigins.set(fx,{id:e.id,started:r.playtime});
  const chosen=select(r,e);if(!chosen)return;
  const entries=forRun(r),o=entries.get(e.id);entries.delete(e.id);hits.get(r)?.delete(e.id);strikes.get(r)?.delete(e.id);let pending=afterDeaths.get(r);if(!pending){pending=new Set();afterDeaths.set(r,pending);}
  pending.add(fx);dead.set(fx,{watching:watcherHover(r,e),ground:groundHatch(e),species:chosen.group.key,chosen,row:-1,lastT:null,started:r.playtime,room:r.room,shadowId:e.id,side:o?.side??horizontal(n(Math.atan2(r.hero.y-e.y,r.hero.x-e.x))),id:e.id});
 }
 function legacyBatDeathShift(fx,r,age,frame,size){
  const q=batDeathOrigins.get(fx),bottom=([45,43,36,33][Math.max(0,Math.min(3,frame-6))]-24)*size/48;
  return batDeathShift(age,fx.life||.7,(33-24)*size/48,q?.id,q?.started??r.playtime-age,frame>=9,bottom);
 }
 function drawDeath(ctx,fx,r,tail=false){
  const p=dead.get(fx);if(!p)return false;
  const {cell,logical,pivot,rowsByState}=AR978Atlas.spec(),im=AR978Atlas.atlas(p.chosen.path);
  if(!im)return false;
  const g=p.chosen.group,deathWidth=g.deathWidth??g.displayWidth??g.baseWidth??34;
  const desired=tail?2:Math.min(2,Math.max(0,Math.floor((1-fx.t/(fx.life||.52))*3)));
  if(p.lastT!==r.playtime){p.row=Math.min(desired,p.row+1);p.lastT=r.playtime;}
  const row=p.row;
  const floating=g.airborne===true&&hoverEnabled&&!p.ground;
  const life=fx.life||.52,age=Math.max(0,r.playtime-p.started);
  const bottom=g.deathBottom??[0,0,0];
  let flightY=floating?batDeathShift(age,life,bottom[2]*deathWidth/logical,p.shadowId,p.started,row===2,bottom[row]*deathWidth/logical):0;
  if(p.watching){
   const unit=deathWidth/logical, paintedBottom=([109,118,116][row]-pivot[1])*unit;
   const startFoot=(110-pivot[1])*unit-watcherLift(p.shadowId,p.started);
   const u=row===2?1:Math.max(0,Math.min(1,age/life));
   flightY=startFoot+(4-startFoot)*u*u-paintedBottom;
   watcherShadow(ctx,fx.x,fx.y);
  }
  if(floating&&row<2)batShadow(ctx,fx.x,fx.y);
  const unit=deathWidth/logical,ext=unit*cell;ctx.save();ctx.globalAlpha*=tail?.36:Math.min(1,fx.t/.18);
  ctx.drawImage(im,p.side==='L'?0:cell,rowsByState.death[row]*cell,cell,cell,fx.x-pivot[0]*unit,fx.y-pivot[1]*unit+flightY,ext,ext);ctx.restore();
  globalThis.ar978Record?.({state:'death'+row,species:p.species,id:p.id,t:r.playtime,x:fx.x,y:fx.y,flightY,side:p.side});
  return true;
 }
 function drawAfterDeaths(ctx,r){
  const pending=afterDeaths.get(r);if(!pending)return;
  // Draw only an unfinished visual tail while the original fight still owns the canvas.
  for(const fx of pending){
   const p=dead.get(fx);
   if(!p||p.room!==r.room||r.scene!=='COMBAT'||r.playtime-p.started>.8){pending.delete(fx);continue;}
   if(r.effects.includes(fx))continue;
   if(p.row<2){const end=typeof AR98_SUMMON_ART!=='undefined'?AR98_SUMMON_ART.death(ctx,r,fx):()=>{};try{drawDeath(ctx,fx,r,true);}finally{end();}}
   if(p.row>=2)pending.delete(fx);
  }
 }
 function drawWarningLayer(ctx,r){
  if(!opt||r.scene!=='COMBAT')return;
  for(const e of r.enemies){
   if(!eligible(r,e)||e.dead||e.hp<=0||!(e.windup>0))continue;
   ctx.save();
   ctx.beginPath();ctx.arc(e.x,e.y,20,0,Math.PI*2);
   ctx.strokeStyle='#210d22';ctx.lineWidth=5;ctx.stroke();
   ctx.setLineDash([6,3]);ctx.strokeStyle='#ffd0dc';ctx.lineWidth=2.5;ctx.stroke();
   ctx.setLineDash([]);
   // A notch at the bottom distinguishes enemy warnings from circular player FX.
   ctx.beginPath();ctx.moveTo(e.x-5,e.y+20);ctx.lineTo(e.x,e.y+24);ctx.lineTo(e.x+5,e.y+20);
   ctx.strokeStyle='#210d22';ctx.lineWidth=4;ctx.stroke();
   ctx.strokeStyle='#ffd0dc';ctx.lineWidth=2;ctx.stroke();
   ctx.restore();
  }
 }
 // Only the newly authored campaign R10 executioner replaces its boss-death
 // snapshot with atlas poses. Keep the last rendered L/R side at the same pivot.
 function executionerDeathSource(r,e){
  if(r.mode!=='campaign'||r.ar90||r.room!==9||e.type!=='RIFT_EXECUTIONER_R10')return null;
  const chosen=select(r,e);
  if(!AR978Atlas.layout(chosen.path)?.authoredDeath)return null;
  const image=AR978Atlas.atlas(chosen.path);if(!image)return null;
  return {image,path:chosen.path,spec:AR978Atlas.spec(),side:forRun(r).get(e.id)?.side??horizontal(n(Math.atan2(r.hero.y-e.y,r.hero.x-e.x)))};
 }
 return {slimeGround,watcherGround,watcherHover,watcherLift,barsOn,wraithDisplayScale,batApplies,batLift,batShadow,batDeathShift,legacyBatDeathShift,draw,captureStrike,captureHit,captureDeath,drawDeath,drawAfterDeaths,drawWarningLayer,eligible,ownPalette,executionerDeathSource};
})();
