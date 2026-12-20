function unitDrawSize(e){
 return e.type===ROOM12_BOSS?156:e.type===ROOM12_ADD?65:e.type==='RIFT_RUSHER_R11'?100:e.type==='RIFT_ARCANIST_R11'?110:e.type==='RIFT_BULWARK_R11'?132:e.type==='ABYSS_STALKER_R10'?72:e.type==='VOID_WATCHER_R10'?96:e.type==='RIFT_EXECUTIONER_R10'?126:e.type==='SPORELING_R7'?44:e.type==='FUNGAL_GUARD_R7'?60:e.type==='ROOT_HUNTER_R8'?48:e.type==='FUNGAL_SENTRY_R8'?64:e.type==='RIFT_BREAKER_R8'?84:e.type==='MYCO_WEAVER_R9'?148:e.type==='VOID_LORD'?132:e.type==='BOSS_WATCHER'?104:e.type.startsWith('ELITE_OGRE')?70:e.type.startsWith('SKELETON')?44:e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'?52:e.type.startsWith('BAT')?36:34;
}
function drawChapter3Aura(ctx,run,enemy,size,originY){
 if(enemy.hero||enemy.hp<=0||!isChapter3Room(run.room))return;
 const boss=enemy.type==='BOSS_WATCHER'||enemy.type==='VOID_LORD';
 const elite=enemy.type.startsWith('ELITE_');
 const reduced=run.settings.lowFx;
 const radius=size*(boss?.86:elite?.88:.91);
 const seed=(enemy.id??0)*.618034;
 const time=reduced?0:run.playtime;
 ctx.save();
 ctx.translate(0,-size*originY*.47);
 ctx.scale(1,.85);

 // Smoke starts near the feet and disperses as it rises along the flanks.
 const wisps=reduced?4:boss?8:elite?7:6;
 const feet=size*originY*.47/.85;
 for(let i=0;i<wisps;i++){
  const side=i%2?-1:1;
  const phase=(time*.57+i*.173+seed)%1;
  const fade=Math.sin(phase*Math.PI)**.7;
  const drift=Math.sin(phase*5.3+seed+i*.82);
  const x=side*radius*(.31+.29*Math.sin(phase*2.3)+.10*drift);
  const y=feet+radius*(.06-phase*(boss?1.54:1.37));
  const width=radius*(.15+.19*phase);
  const height=radius*(.22+.18*phase);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(side*(.21+drift*.24));
  ctx.scale(width,height);
  const smoke=ctx.createRadialGradient(-side*.14,.22,.05,0,0,1);
  smoke.addColorStop(0,'rgba(32,16,48,.84)');
  smoke.addColorStop(.49,'rgba(68,38,91,.73)');
  smoke.addColorStop(.74,'rgba(106,69,135,.42)');
  smoke.addColorStop(1,'rgba(106,69,135,0)');
  ctx.globalAlpha*=fade*(boss?.83:.74);
  ctx.beginPath();
  ctx.moveTo(-.83,.24);
  ctx.bezierCurveTo(-1.03,-.14,-.67,-.5,-.51,-.55);
  ctx.bezierCurveTo(-.52,-.88,.12,-1.06,.33,-.69);
  ctx.bezierCurveTo(.69,-.71,1.04,-.43,.75,-.06);
  ctx.bezierCurveTo(1.09,.16,.71,.78,.30,.72);
  ctx.bezierCurveTo(-.02,1.02,-.67,.76,-.83,.24);
  ctx.fillStyle=smoke;
  ctx.fill();
  ctx.restore();
 }

 if(!reduced){
  const slots=boss?6:elite?4:3;
  for(let i=0;i<slots;i++){
   const cycle=time*(boss?1.96:1.63)+seed+i/slots;
   const phase=((cycle%1)+1)%1;
   if(phase>=.39)continue;
   const beat=Math.floor(cycle);
   const angle=i*Math.PI*2/slots+seed+beat*2.39996;
   const edge=.62+phase*.59;
   const length=radius*(boss?.32:.39);
   const bend=(i%2?1:-1)*length;
   ctx.save();
   ctx.rotate(angle);
   ctx.translate(radius*edge,0);
   ctx.globalAlpha=Math.sin(phase/.39*Math.PI)*.96;
   ctx.lineCap='round';
   ctx.lineJoin='round';
   ctx.beginPath();
   ctx.moveTo(-length*.22,0);
   ctx.lineTo(length*.18,bend*.19);
   ctx.lineTo(length*.35,-bend*.15);
   ctx.lineTo(length*.82,bend*.11);
   ctx.moveTo(length*.35,-bend*.15);
   ctx.lineTo(length*.59,-bend*.4);
   ctx.strokeStyle='#b277ea';
   ctx.lineWidth=Math.max(2.4,size*.051);
   ctx.stroke();
   ctx.strokeStyle='#08040d';
   ctx.lineWidth=Math.max(1.3,size*.031);
   ctx.stroke();

   const shard=Math.max(2,size*.055);
   ctx.translate(length*(.76+phase),bend*.39);
   ctx.rotate(phase*5+i);
   ctx.beginPath();
   ctx.moveTo(-shard,0);
   ctx.lineTo(0,-shard*.47);
   ctx.lineTo(shard,0);
   ctx.lineTo(0,shard*.47);
   ctx.closePath();
   ctx.fillStyle='#10071a';
   ctx.fill();
   ctx.strokeStyle='#9761c7';
   ctx.lineWidth=Math.max(1,size*.013);
   ctx.stroke();
   ctx.restore();
  }
 }
 ctx.restore();
}
const AR14_CRIT_LOOK=Object.freeze({spark:.15,pop:.10,peak:1.35,normalStroke:4,critStroke:6});
function drawAr14CritSpark(ctx,number,run,zoom,age){
 const q=age/AR14_CRIT_LOOK.spark;if(q<0||q>=1)return;
 const reduced=run.settings.lowFx||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dots=reduced?[[.05,-1,11],[-.84,-.48,10]]:[[.05,-1,15],[-.88,-.46,13],[.88,.06,12]];
 ctx.save();
 ctx.translate(number.x,number.y-Math.min(17,number.head*.24));
 ctx.scale(1/zoom,1/zoom);
 ctx.globalAlpha=(1-q)*(reduced?.55:1);
 ctx.lineCap='round';
 for(const [vx,vy,r] of dots){
  const x=vx*(r+q*11),y=vy*(r+q*11),a=(1-q*.65)*(vx===.05?8:5);
  ctx.beginPath();ctx.moveTo(x-a,y);ctx.lineTo(x+a,y);ctx.moveTo(x,y-a);ctx.lineTo(x,y+a);
  ctx.lineWidth=3;ctx.strokeStyle='#ff8f3a';ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-a*.65,y);ctx.lineTo(x+a*.65,y);ctx.moveTo(x,y-a*.65);ctx.lineTo(x,y+a*.65);
  ctx.lineWidth=1.5;ctx.strokeStyle='#fff1a3';ctx.stroke();
 }
 ctx.restore();
}
function drawEnemyDamageNumbers(ctx,run,camX,camY,w,h,zoom){
 ar98TrimDamageNumbers(run,camX,camY,w,h,zoom);
 const numbers=damageNumbersByRun.get(run);
 if(!numbers?.length)return;
 const living=new Map(run.enemies.filter(enemy=>!enemy.dead&&enemy.hp>0).map(enemy=>[enemy.id,enemy]));
 ctx.save();
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.lineJoin='round';
 ctx.strokeStyle='#101321';
 for(const number of numbers){
  const enemy=living.get(number.id);
  const x=enemy?.x??number.x,y=enemy?.y??number.y;
  if(x<camX-16||x>camX+w/zoom+16||y<camY||y>camY+h/zoom+16)continue;
  const age=1-number.t/DAMAGE_NUMBER_LIFE;
  const elapsed=age*DAMAGE_NUMBER_LIFE;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(number.critical)drawAr14CritSpark(ctx,number,run,zoom,elapsed);
  const pop=!FX.original&&(number.critical||number.strong)?1+.35*Math.max(0,1-elapsed/.1):number.critical&&!reduced?1+(AR14_CRIT_LOOK.peak-1)*Math.max(0,1-elapsed/AR14_CRIT_LOOK.pop):1;
  const size=number.critical?30*pop:number.centerImpact?28*pop:22*pop;
  const label=number.critical?number.damage+'!':String(number.damage);
  ctx.font='900 '+size/zoom+'px system-ui';
  const margin=ctx.measureText(label).width/2+5/zoom;
  const drawX=clamp(x+number.lane*24/zoom,camX+margin,camX+w/zoom-margin);
  const drawY=Math.max(camY+(size/2+7)/zoom,y-number.head-(age*37+Math.abs(number.lane)*10)/zoom);
  ctx.globalAlpha=Math.min(1,number.t/.22)*(ar98WarningAt(run,drawX,drawY)?.7:1);
  ctx.lineWidth=(number.critical?AR14_CRIT_LOOK.critStroke:AR14_CRIT_LOOK.normalStroke)/zoom;
  ctx.strokeStyle=number.critical?'#0d0806':'#101321';
  ctx.fillStyle=number.critical?'#ffb84d':number.centerImpact?'#ffffff':'#fff4d8';
  ctx.strokeText(label,drawX,drawY);
  ctx.fillText(label,drawX,drawY);
 }
 ctx.restore();
}
/* AR-10 visual-only renderer. Existing windup, frozen aim and cooldown are read-only. */
const AR10_R10_VISUAL=(()=>{
  function aim(ctx,run,z){
    if(run.room!==9)return;
    for(const e of run.enemies){
      if(e.dead||e.hp<=0||e.type!=='VOID_WATCHER_R10'||!e.sentryAim||e.windup<=0||e.windup>.45+1e-8)continue;
      const dx=e.sentryAim.x-e.x,dy=e.sentryAim.y-e.y,len=Math.hypot(dx,dy);
      if(len<1)continue;
      const ux=dx/len,uy=dy/len,limits=[ux>0?(895-e.x)/ux:ux<0?(65-e.x)/ux:Infinity,uy>0?(895-e.y)/uy:uy<0?(65-e.y)/uy:Infinity];
      const n=Math.max(0,Math.min(...limits,221*3.5)),close=e.windup<=.15+1e-8;
      if(n<4)continue;
      ctx.save();ctx.lineCap='round';ctx.setLineDash(close?[]:[4/z,8/z]);ctx.lineWidth=(close?6:3)/z;ctx.strokeStyle=close?'#29112c':'#27172b';
      ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+ux*n,e.y+uy*n);ctx.stroke();
      ctx.lineWidth=(close?3:1.5)/z;ctx.strokeStyle=close?'#ffe096':'#f2bdd59c';ctx.stroke();ctx.restore();
    }
  }
  // AR-09 R10 visual experiment: read authoritative warning + path; never write game state.
  function executioner(ctx,run,z){
    if(run.room!==9||run.scene!=='COMBAT')return;
    const c=CONFIG.foes.RIFT_EXECUTIONER_R10, lateEnabled=false;
    for(const e of run.enemies){
      if(e.type!=='RIFT_EXECUTIONER_R10'||e.dead||e.hp<=0||e.r8State!=='warn'||!(e.windup>0)||!e.dashVector)continue;
      // Match existing movement's step, vector, arena clamp and obstacle predicate.
      const dx=e.dashVector.x||1,dy=e.dashVector.y||0,lo=64+c.radius,hi=896-c.radius;
      let px=e.x,py=e.y, remaining=c.dashDistance;
      for(let i=0;i<128&&remaining>1e-5;i++){
        const step=Math.min(c.dashSpeed*CONFIG.tick,remaining);
        const dest={x:clamp(px+dx*step,lo,hi),y:clamp(py+dy*step,lo,hi)};
        if(pointBlocked(run,dest,c.radius))break;
        remaining-=Math.hypot(dest.x-px,dest.y-py); px=dest.x;py=dest.y;
        if(px===lo||px===hi||py===lo||py===hi)break;
      }
      const len=Math.hypot(px-e.x,py-e.y);
      if(len*z<5)continue;
      const ux=(px-e.x)/len,uy=(py-e.y)/len,late=lateEnabled&&e.windup<=.25+1e-8&&
        !(run.settings?.lowFx||window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const accent=late&&Math.floor((.25-e.windup)/.085)%2===0;
      const from=Math.min(5/z,len*.13),tip=len*.88;
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(uy,ux));
      ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
      ctx.beginPath();ctx.moveTo(from,0);ctx.lineTo(len,0);
      ctx.lineWidth=9/z;ctx.strokeStyle='#150a20';ctx.stroke();
      ctx.lineWidth=6/z;ctx.strokeStyle='#f7445e';ctx.stroke();
      ctx.lineWidth=2/z;ctx.strokeStyle=accent?'#fff2ae':'#ffc1a0';ctx.stroke();
      if(len*z>=22){
        const wing=Math.min(12/z,tip*.33),side=Math.min(9/z,wing*.75);
        ctx.beginPath();ctx.moveTo(tip-wing,-side);ctx.lineTo(tip,0);ctx.lineTo(tip-wing,side);
        ctx.lineWidth=10/z;ctx.strokeStyle='#150a20';ctx.stroke();
        ctx.lineWidth=5/z;ctx.strokeStyle=accent?'#fff4b1':'#ffd56e';ctx.stroke();
      }
      ctx.restore();
    }
  }

  function core(ctx,e,run,size){
    if(run.room!==9||e.type!=='VOID_WATCHER_R10')return;
    const imminent=e.windup>0&&e.windup<=.15+1e-8, c=CONFIG.foes[e.type],after=e.windup<=0&&e.attackCd>0&&e.attackCd<=c.interval-c.windup+.04;
    if(!imminent&&!after)return;
    const x=size/2,y=size*.42;
    ctx.save();ctx.beginPath();ctx.arc(x,y,imminent?7:4.5,0,Math.PI*2);
    ctx.fillStyle=imminent?'#fff1c1':'#334c64';
    ctx.globalAlpha=imminent&&(Math.floor(e.windup/.04)%2===0)?.68:1;
    ctx.fill();
    ctx.strokeStyle=imminent?'#fc8c86':'#9bc1cf';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();
  }
  function bolt(ctx,p,run){
    if(run.room!==9||p.type!=='r10WatcherBolt')return;
    const scale=Math.abs(ctx.getTransform().a)||1;
    ctx.save();ctx.strokeStyle='#fff2aa';ctx.lineWidth=1/scale;ctx.beginPath();
    ctx.arc(p.x,p.y,p.radius+.65,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  return Object.freeze({aim,core,bolt,executioner});
})();

/* AR-08, visual only: a short reminder at the final R8 wave. */
const AR08_CUE_SECONDS=4;
function ar08CueState(run){
 if(run.room!==7||run.scene!=='COMBAT')return null;
 const waves=roomConfigForRun(run).waves,idx=waves.length-1;
 if(idx<0||!run.waveSpawnFlags[idx])return null;
 const age=run.roomTimer-waves[idx].at;
 if(age<0||age>=AR08_CUE_SECONDS)return null;
 const live=run.enemies.filter(e=>e.type==='FUNGAL_SENTRY_R8'&&!e.dead&&e.hp>0);
 if(!live.length)return null;
 return {live,opacity:Math.min(1,(AR08_CUE_SECONDS-age)/.4)};
}
function drawAr08Cue(c,run,camX,camY,w,h,z){
 const state=ar08CueState(run);if(!state||w<160||h<180)return;
 const cx=w/2,cy=h/2,off=new Map(),color='#ffe294';
 c.save();c.globalAlpha=state.opacity;
 c.lineJoin='round';c.lineCap='round';
 for(const e of state.live){
  const x=(e.x-camX)*z,y=(e.y-camY)*z;
  if(x>=27&&x<=w-27&&y>=83&&y<=h-52){
   const r=Math.min(33,Math.max(15,e.radius*z+5));
   c.lineWidth=5;c.strokeStyle='#18131a';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   c.lineWidth=2;c.strokeStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   c.fillStyle=color;c.beginPath();c.moveTo(x,y-r-1);c.lineTo(x-5,y-r-7);c.lineTo(x+5,y-r-7);c.closePath();c.fill();
  }else{
   const ang=Math.atan2(y-cy,x-cx),sector=(Math.round(ang/(Math.PI/4))+8)%8;
   if(!off.has(sector))off.set(sector,{ang,count:0});
   off.get(sector).count++;
  }
 }
 for(const {ang,count} of off.values()){
  const dx=Math.cos(ang),dy=Math.sin(ang),b=dy<0?cy-88:h-60-cy;
  const t=Math.max(0,Math.min((cx-23)/(Math.abs(dx)||.001),b/(Math.abs(dy)||.001)));
  const x=cx+dx*t,y=cy+dy*t;
  c.save();c.translate(x,y);c.rotate(ang);c.beginPath();c.moveTo(9,0);c.lineTo(-5,-7);c.lineTo(-2,0);c.lineTo(-5,7);c.closePath();c.strokeStyle='#211821';c.lineWidth=4;c.stroke();c.fillStyle=color;c.fill();c.restore();
  if(count>1){c.font='bold 12px system-ui';c.textAlign='center';c.strokeStyle='#211821';c.lineWidth=4;c.strokeText(String(count),x-dx*14,y-dy*14+4);c.fillStyle=color;c.fillText(String(count),x-dx*14,y-dy*14+4);}
 }
 const bw=148,y=46; c.fillStyle='#231c27ed';c.strokeStyle='#9c7849';c.lineWidth=1;c.beginPath();c.roundRect(cx-bw/2,y,bw,28,9);c.fill();c.stroke();
 c.textAlign='center';c.textBaseline='middle';c.font='bold 13px system-ui';c.fillStyle=color;c.fillText('남은 균사 포탑 '+state.live.length+'기',cx,y+14);
 c.restore();
}



// Read-only warning geometry shared by both world renderers. No combat RNG.
function ar98WarningRegions(run){
 const regions=run.hazards.filter(h=>h.t>0&&!(typeof ar98DeadOwner==='function'&&ar98DeadOwner(run,h)));
 const s=run.room12,e=run.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead&&e.hp>0);
 const out=regions.slice();
 if(e&&s?.phase==='warn'){
  if(s.kind==='sweep')out.push({type:'fan',x:e.x,y:e.y,radius:ROOM12_LIMIT.sweep,angle:s.angle,arc:ROOM12_SWEEP_HALF_ANGLE*2});
  if(s.kind==='dash'&&s.origin&&s.end)out.push({type:'line',x:s.origin.x,y:s.origin.y,x1:s.end.x,y1:s.end.y,width:ROOM12_LIMIT.dashWidth*2});
  if(['eruption','summon'].includes(s.kind))for(const p of s.points||[])out.push({type:'circle',...p,radius:s.kind==='summon'?28:ROOM12_LIMIT.eruption});
 }
 // Harpy corridor only: after the first strike (phase 'erupt') the circles that have not struck yet keep their border.
 if(e&&s?.phase==='erupt'&&s.kind==='eruption'&&run.ar90?.k==='hall')for(const p of (s.points||[]).slice(s.index||0))out.push({type:'circle',...p,radius:ROOM12_LIMIT.eruption});
 const st=run.ar90,p=st?.pulse;
 if(p&&p.elapsed<1.65)out.push({type:'circle',x:p.x,y:p.y,radius:133});
 if(!FX.original)for(const q of r7bCollect(run))if(!run.hazards.includes(q.key))out.push(q);
 for(const e of run.enemies)if(!e.dead&&e.hp>0&&e.windup>0&&(FX.original||!r7bEligible(run,{})||(!Room08Telegraphs.ENEMIES.includes(e.type)&&!ROOM11_COMPOSITE.TYPES.includes(e.type))))out.push({type:'circle',x:e.x,y:e.y,radius:20});
 return out.filter(q=>['circle','ring','line','fan'].includes(q.type));
}
function ar98RegionPath(ctx,q){
 const r=q.radius;
 if(q.type==='line'){
  const a=Math.atan2(q.y1-q.y,q.x1-q.x),dx=Math.sin(a)*q.width/2,dy=-Math.cos(a)*q.width/2;
  ctx.moveTo(q.x+dx,q.y+dy);ctx.lineTo(q.x1+dx,q.y1+dy);ctx.lineTo(q.x1-dx,q.y1-dy);ctx.lineTo(q.x-dx,q.y-dy);ctx.closePath();
 }else if(q.type==='fan'){ctx.moveTo(q.x,q.y);ctx.arc(q.x,q.y,r,q.angle-q.arc/2,q.angle+q.arc/2);ctx.closePath();}
 else {ctx.moveTo(q.x+r,q.y);ctx.arc(q.x,q.y,r,0,Math.PI*2);if(q.type==='ring'){ctx.moveTo(q.x+q.inner,q.y);ctx.arc(q.x,q.y,q.inner,0,Math.PI*2,true);}}
}
// Per-frame cache so per-particle callers (hero fx dim) do not rebuild the warning list every call.
let ar98WarnCache=null;
function ar98WarningRegionsCached(run){
 const s=run.room12,c=ar98WarnCache;
 if(c&&c.run===run&&c.t===run.playtime&&c.n===run.hazards.length&&c.ph===s?.phase&&c.ix===s?.index&&c.k===s?.kind)return c.v;
 const v=ar98WarningRegions(run);ar98WarnCache={run,t:run.playtime,n:run.hazards.length,ph:s?.phase,ix:s?.index,k:s?.kind,v};return v;
}
function ar98WarningAt(run,x,y,pad=0){
 return ar98WarningRegionsCached(run).some(q=>{
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
  if(q.type==='line'){const vx=q.x1-q.x,vy=q.y1-q.y,l=vx*vx+vy*vy,t=Math.max(0,Math.min(1,(dx*vx+dy*vy)/(l||1)));return Math.hypot(dx-t*vx,dy-t*vy)<=q.width/2+pad;}
  if(q.type==='fan')return d<=q.radius+pad&&Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-q.angle),Math.cos(Math.atan2(dy,dx)-q.angle)))<=q.arc/2+(d>0?pad/d:0);
  return d<=q.radius+pad&&(q.type!=='ring'||d>=q.inner-pad);
 });
}
function ar98DrawWarningEdges(ctx,run){
 const c6=q=>typeof AR97_CAMPAIGN_POLISH!=='undefined'&&AR97_CAMPAIGN_POLISH.c6Band?.(run,q.key&&q.key.pattern?q.key:q);
 if(typeof AR97_CAMPAIGN_POLISH!=='undefined')AR97_CAMPAIGN_POLISH.c6Edges?.(ctx,run);
 if(!FX.original)for(const q of r7bCollect(run))if(!c6(q))r7bDraw(ctx,q,run.settings.lowFx,true);
 for(const q of ar98WarningRegions(run)){if(c6(q))continue;if(!FX.original&&r7bEligible(run,q)&&(run.hazards.includes(q)||q.key!=null))continue;ctx.save();ctx.globalAlpha=1;ctx.setLineDash([]);ctx.beginPath();ar98RegionPath(ctx,q);ctx.lineWidth=6;ctx.strokeStyle='#29121b';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle='#ffe2bd';ctx.stroke();ctx.restore();}
}
// Two clipped draws, no offscreen canvas/compositing. Each exclusion clip keeps
// overlapping warnings from multiplying attenuation more than once.
function ar98DrawBelowWarnings(ctx,run,draw){
 const regions=ar98WarningRegions(run);
 if(!regions.length){draw(ctx);return;}
 ctx.save();
 for(const q of regions){ctx.beginPath();ctx.rect(-4096,-4096,8192,8192);ar98RegionPath(ctx,q);ctx.clip('evenodd');}
 draw(ctx);ctx.restore();
 ctx.save();ctx.beginPath();for(const q of regions)ar98RegionPath(ctx,q);ctx.clip();
 const proxy=new Proxy(ctx,{get(o,k){const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=k==='globalAlpha'?v*.6:v;return true;}});
 ctx.globalAlpha*=.6;draw(proxy);ctx.restore();
}

// Apply spatial attenuation to player skill renderers only.
for(const name of ['drawCollectionAttacks','drawFinishers','drawC21FireZone','drawC17Wave','drawC17Impact','drawC22BurstVfx','drawC21FireContact']){
 const original=globalThis[name];
 globalThis[name]=function(ctx,run,...args){return ar98DrawBelowWarnings(ctx,run,c=>original(c,run,...args));};
}

function ar98TrimDamageNumbers(run,camX,camY,w,h,zoom){
 const living=new Map(run.enemies.map(e=>[e.id,e]));
 const enemies=(damageNumbersByRun.get(run)||[]).filter(n=>{const e=living.get(n.id);const x=e?.x??n.x,y=e?.y??n.y;return x>=camX-16&&x<=camX+w/zoom+16&&y>=camY&&y<=camY+h/zoom+16;});
 const heroes=run.effects.filter(f=>f.type==='heroDamageNumber'&&f.t>0);
 const oldest=[...enemies.map(n=>({n,age:DAMAGE_NUMBER_LIFE-n.t})),...heroes.map(n=>({n,age:HERO_DAMAGE_NUMBER_LIFE-n.t}))].sort((a,b)=>b.age-a.age);
 const remove=new Set(oldest.slice(0,Math.max(0,oldest.length-14)).map(x=>x.n));
 if(remove.size){damageNumbersByRun.set(run,(damageNumbersByRun.get(run)||[]).filter(n=>!remove.has(n)));run.effects=run.effects.filter(n=>!remove.has(n));}
}

// Small reusable sprite masks, allocated only when combat is rendered. These
// observe drawing, not collision radii or simulation state.
const AR98_HERO_OCCLUSION=(()=>{
 let mask,edge;
 function begin(ctx,run,z){
  const base=ctx.getTransform(),det=base.a*base.d-base.b*base.c;
  const scale=Math.max(.1,z),side=Math.ceil(128*scale),left=Math.round(run.hero.x)-64,top=Math.round(run.hero.y)-96;
  if(!mask){mask=document.createElement('canvas');edge=document.createElement('canvas');}
  if(mask.width!==side){mask.width=edge.width=side;mask.height=edge.height=side;}
  const m=mask.getContext('2d'),o=edge.getContext('2d');
  m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,side,side);
  return {ctx,run,scale,side,left,top,m,o,hero:null,covered:false,base,det};
 }
 function relative(s,t){
  const b=s.base,d=s.det||1;
  return {a:(b.d*t.a-b.c*t.b)/d,b:(b.a*t.b-b.b*t.a)/d,c:(b.d*t.c-b.c*t.d)/d,d:(b.a*t.d-b.b*t.c)/d,e:(b.d*(t.e-b.e)-b.c*(t.f-b.f))/d,f:(b.a*(t.f-b.f)-b.b*(t.e-b.e))/d};
 }
 function intersects(a,b){return a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
 function unit(s,isHero){
  const ctx=s.ctx,drawImage=ctx.drawImage,fillRect=ctx.fillRect;let bounds=null;
  function record(kind,args){
   const t=relative(s,ctx.getTransform());
   let x,y,w,h;
   if(kind==='fillRect')[x,y,w,h]=args;
   else if(args.length===9)[x,y,w,h]=args.slice(5);
   else if(args.length===5)[x,y,w,h]=args.slice(1);
   else {x=args[1];y=args[2];w=args[0].width;h=args[0].height;}
   if(!Number.isFinite(x+y+w+h))return;
   const points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([px,py])=>({x:t.a*px+t.c*py+t.e,y:t.b*px+t.d*py+t.f}));
   const b={left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
   bounds=bounds?{left:Math.min(bounds.left,b.left),right:Math.max(bounds.right,b.right),top:Math.min(bounds.top,b.top),bottom:Math.max(bounds.bottom,b.bottom)}:b;
   if(isHero&&s.m!==ctx){
    const k=s.scale;s.m.setTransform(t.a*k,t.b*k,t.c*k,t.d*k,(t.e-s.left)*k,(t.f-s.top)*k);
    s.m.globalAlpha=1;s.m.fillStyle='#fff';s.m[kind](...args);
   }
  }
  ctx.drawImage=function(...args){record('drawImage',args);return drawImage.apply(this,args);};
  ctx.fillRect=function(...args){record('fillRect',args);return fillRect.apply(this,args);};
  return ()=>{ctx.drawImage=drawImage;ctx.fillRect=fillRect;if(isHero)s.hero=bounds;else if(intersects(s.hero,bounds))s.covered=true;};
 }
 function draw(s){
  if(!s.covered||s.run.hero.hp<=0)return false;
  const {ctx,m,o,scale:k,side}=s;
  // Dilate the current pose's alpha by 1.5 screen pixels, then remove its
  // interior. Composite only these tiny masks, never the world canvas.
  m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#fff';m.fillRect(0,0,side,side);m.globalCompositeOperation='source-over';
  o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,side,side);o.globalCompositeOperation='source-over';
  for(let i=0;i<16;i++){const a=i*Math.PI/8;o.drawImage(mask,Math.cos(a)*1.5,Math.sin(a)*1.5);}
  o.globalCompositeOperation='destination-out';o.drawImage(mask,0,0);o.globalCompositeOperation='source-over';
  ctx.save();ctx.globalAlpha=.7;ctx.drawImage(edge,s.left,s.top,side/k,side/k);
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5/k;ctx.setLineDash([]);ctx.beginPath();ctx.arc(s.run.hero.x,s.run.hero.y,15,0,Math.PI*2);ctx.stroke();ctx.restore();return true;
 }
 return {begin,unit,draw,intersects};
})();
