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
  const pop=number.critical&&!reduced?1+(AR14_CRIT_LOOK.peak-1)*Math.max(0,1-elapsed/AR14_CRIT_LOOK.pop):1;
  const size=number.critical?30*pop:number.centerImpact?28:22;
  const label=number.critical?number.damage+'!':String(number.damage);
  ctx.font='900 '+size/zoom+'px system-ui';
  const margin=ctx.measureText(label).width/2+5/zoom;
  const drawX=clamp(x+number.lane*24/zoom,camX+margin,camX+w/zoom-margin);
  const drawY=Math.max(camY+(size/2+7)/zoom,y-number.head-(age*37+Math.abs(number.lane)*10)/zoom);
  ctx.globalAlpha=Math.min(1,number.t/.22);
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


