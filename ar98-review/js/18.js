
/* AUTO ROGUE ROOM08 REV3 — red attack telegraph visual adapter (no damage logic).
 * UMD: window.Room08Telegraphs or Node require().
 * Engine must provide locked direction and actual hit geometry; defaults are NOT balance policy.
 */
(function(root, factory){
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Room08Telegraphs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(){
  'use strict';
  const ENEMIES = ['ROOT_HUNTER_R8', 'FUNGAL_SENTRY_R8', 'RIFT_BREAKER_R8'];
  const TYPES = {ROOT_HUNTER_R8:'sector', FUNGAL_SENTRY_R8:'line', RIFT_BREAKER_R8:'corridor'};
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const number = (o,k,min=0) => {if(!finite(o[k]) || o[k]<min)throw new Error('room08 telegraph requires '+k);return o[k];};
  const point = p => {if(!p||!finite(p.x)||!finite(p.y))throw new Error('room08 telegraph requires world-space origin');return {x:p.x,y:p.y};};
  function makeWarning(spec){
    if (!spec || !ENEMIES.includes(spec.enemyType)) throw new Error('unsupported R8 enemy type');
    if (typeof spec.id!=='string' || !spec.id) throw new Error('warning id required');
    const angle=number(spec,'angle',-Infinity);
    const duration=number(spec,'durationSeconds',0.000001);
    const w={id:spec.id,enemyType:spec.enemyType,type:TYPES[spec.enemyType],origin:point(spec.origin),angle,durationSeconds:duration,elapsedSeconds:clamp(spec.elapsedSeconds||0,0,duration)};
    if(w.type==='sector'){
      w.rangePx=number(spec,'rangePx',0.01);
      // Actual arc angle is engine owned. Demo uses 45° half-angle only when explicitly provided.
      w.halfAngleRadians=number(spec,'halfAngleRadians',0.000001);
      if(w.halfAngleRadians>Math.PI)throw new Error('sector angle out of range');
    } else if(w.type==='line'){
      w.rangePx=number(spec,'rangePx',0.01); // actual projectile display path up to engine clipping
    } else {
      w.lengthPx=number(spec,'lengthPx',0.01); // supplied after wall/arena clipping, never infer visually
      w.widthPx=number(spec,'widthPx',0.01); // actual collision corridor width, not concept width
    }
    return w;
  }
  function newManager(){
    const active=new Map();
    return {
      start: spec=>{const w=makeWarning(spec);active.set(w.id,w);return w;},
      get: id=>active.get(id)||null,
      advance: dt=>{if(!finite(dt)||dt<0)throw new Error('invalid sim delta');for(const w of active.values())w.elapsedSeconds=Math.min(w.durationSeconds,w.elapsedSeconds+dt);},
      release: id=>active.delete(id),cancel:id=>active.delete(id),onDeath:id=>active.delete(id),
      clear:()=>active.clear(),size:()=>active.size,
      list:()=>Array.from(active.values()),
      snapshot:()=>Array.from(active.values()).map(v=>JSON.parse(JSON.stringify(v))),
      // Restore from authoritative enemy windup state; never invent saved warnings or persist twice.
      restore: items=>{active.clear();for(const i of items){const w=makeWarning(i);active.set(w.id,w);}},
    };
  }
  function polygonSector(ctx,w){
    const a=w.angle, h=w.halfAngleRadians, r=w.rangePx, {x,y}=w.origin;
    ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a-h,a+h,false);ctx.closePath();
  }
  function drawWarning(ctx,w,opts={}){
    if(typeof FX!=='undefined'&&!FX.original&&!opts.original){r7bDraw(ctx,r7bFromR8(w),!!opts.lowFx);return;}
    const progress=clamp(w.elapsedSeconds/w.durationSeconds,0,1), pulse=Math.floor(progress*7)%2===0;
    const lowFx=!!opts.lowFx;
    ctx.save();ctx.lineJoin='round';ctx.lineCap='square';
    ctx.strokeStyle=pulse?'#ff4654':'#f63342';ctx.lineWidth=lowFx?3:3.5;
    ctx.setLineDash([9,6]);ctx.lineDashOffset=-Math.floor(progress*10);
    if(w.type==='sector'){
      polygonSector(ctx,w);ctx.fillStyle=lowFx?'rgba(255,39,52,.075)':'rgba(220,27,48,.25)';ctx.fill();ctx.stroke();
      const {x,y}=w.origin,rad=w.rangePx,a=w.angle;
      ctx.setLineDash([]);ctx.strokeStyle='#ffc1b4';ctx.lineWidth=2;
      const tipX=x+rad*.72*Math.cos(a),tipY=y+rad*.72*Math.sin(a);
      ctx.beginPath();ctx.moveTo(tipX-5*Math.cos(a-.5),tipY-5*Math.sin(a-.5));ctx.lineTo(tipX,tipY);ctx.lineTo(tipX-5*Math.cos(a+.5),tipY-5*Math.sin(a+.5));ctx.stroke();
    } else if(w.type==='line'){
      const {x,y}=w.origin, a=w.angle, ex=x+w.rangePx*Math.cos(a), ey=y+w.rangePx*Math.sin(a);
      if(!lowFx){ctx.strokeStyle='rgba(200,25,40,.34)';ctx.lineWidth=10;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();}
      ctx.strokeStyle='#ff5461';ctx.lineWidth=lowFx?3:3;ctx.setLineDash([10,5]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
      ctx.setLineDash([]);ctx.strokeStyle='#ffc4b5';ctx.lineWidth=2;
      const s=8;ctx.beginPath();ctx.moveTo(ex-s*Math.cos(a-.52),ey-s*Math.sin(a-.52));ctx.lineTo(ex,ey);ctx.lineTo(ex-s*Math.cos(a+.52),ey-s*Math.sin(a+.52));ctx.stroke();
    } else {
      const {x,y}=w.origin,a=w.angle,L=w.lengthPx,hh=w.widthPx/2;
      ctx.translate(x,y);ctx.rotate(a);
      ctx.fillStyle=lowFx?'rgba(255,39,52,.065)':'rgba(217,30,45,.25)';ctx.fillRect(0,-hh,L,w.widthPx);
      ctx.strokeStyle='#ff4758';ctx.lineWidth=3;ctx.setLineDash([10,6]);ctx.lineDashOffset=-progress*18;
      ctx.beginPath();ctx.moveTo(0,-hh);ctx.lineTo(L,-hh);ctx.moveTo(0,hh);ctx.lineTo(L,hh);ctx.stroke();
      ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(0,-hh);ctx.lineTo(0,hh);ctx.moveTo(L,-hh);ctx.lineTo(L,hh);ctx.stroke();
      ctx.strokeStyle='#ffbbb6';ctx.lineWidth=2;
      for(let d=20;d<L-4;d+=32){ctx.beginPath();ctx.moveTo(d-8,-7);ctx.lineTo(d,0);ctx.lineTo(d-8,7);ctx.stroke();}
    }
    ctx.restore();
  }
  function drawAll(ctx,warnings,opts){for(const w of warnings)drawWarning(ctx,w,opts);}
  return {ENEMIES,TYPES,makeWarning,newManager,drawWarning,drawAll};
});


// R7b: presentation state stays outside run/save objects. No combat clock or RNG.
const r7bState=new WeakMap();
function r7bDead(run,q){const id=q.owner??q.unitId;if(id==null)return false;const e=run.enemies.find(e=>e.id===id);return !e||e.dead||e.hp<=0;}
function r7bEligible(run,q){return !run.ar90?.visualPreview&&run.ar90?.k!=='hall'&&!/harpy/i.test(q.pattern||'');}
function r7bFromR8(w){const q={key:'r8:'+w.id,owner:Number(w.id),x:w.origin.x,y:w.origin.y,angle:w.angle,warn:w.durationSeconds,t:w.durationSeconds-w.elapsedSeconds,color:'#ff4654'};if(w.type==='sector')Object.assign(q,{type:'fan',radius:w.rangePx,arc:w.halfAngleRadians*2});else Object.assign(q,{type:'line',x1:q.x+Math.cos(q.angle)*(w.lengthPx||w.rangePx),y1:q.y+Math.sin(q.angle)*(w.lengthPx||w.rangePx),width:w.widthPx||10});return q;}
function r7bCollect(run){
 if(!r7bEligible(run,{}))return [];
 const out=run.hazards.filter(h=>h.t>0&&r7bEligible(run,h)&&!r7bDead(run,h)).map(h=>({...h,key:h}));
 if(typeof ROOM08_REV3_WARNINGS!=='undefined')for(const w of ROOM08_REV3_WARNINGS.warnings(run))out.push(r7bFromR8(w));
 if(typeof ROOM11_COMPOSITE!=='undefined')out.push(...ROOM11_COMPOSITE.visual.r7bWarnings(run));
 return out;
}
function r7bBegin(run,dt){
 let s=r7bState.get(run);if(!s){s={after:[]};r7bState.set(run,s);}
 s.after=s.after.filter(f=>(f.age+=dt)<(f.cancel?.1:.2));s.before=r7bCollect(run);
}
function r7bEnd(run){
 const s=r7bState.get(run);if(!s)return;
 const now=new Set(r7bCollect(run).map(q=>q.key));
 for(const q of s.before||[])if(!now.has(q.key)){
  const cancel=r7bDead(run,q);
  // Release uses the authoritative timer crossing zero, never a visual estimate.
  const owner=run.enemies.find(e=>e.id===(q.owner??q.unitId));
  if(!cancel&&q.key?.t>0)continue;
  if(!cancel&&typeof q.key==='string'&&owner?.windup>0)continue;
  s.after.push({q,age:0,cancel});
 }
 if(s.after.length>60)s.after.splice(0,s.after.length-60);
}
function r7bPath(ctx,q,p=1){
 if(q.type==='line'||q.type==='capsule'){
  const a=Math.atan2(q.y1-q.y,q.x1-q.x),l=Math.hypot(q.x1-q.x,q.y1-q.y),r=q.width/2;
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);
  if(q.type==='capsule')ctx.roundRect(-r,-r,l*p+2*r,2*r,r);else ctx.rect(0,-r,l*p,2*r);
  ctx.restore();
 }else if(q.type==='fan'){ctx.moveTo(q.x,q.y);ctx.arc(q.x,q.y,q.radius*p,q.angle-q.arc/2,q.angle+q.arc/2);ctx.closePath();}
 else {const r=q.type==='ring'?q.inner+(q.radius-q.inner)*p:q.radius*p;ctx.moveTo(q.x+r,q.y);ctx.arc(q.x,q.y,r,0,Math.PI*2);if(q.type==='ring'){ctx.moveTo(q.x+q.inner,q.y);ctx.arc(q.x,q.y,q.inner,0,Math.PI*2,true);}}
}
function r7bDraw(ctx,q,low,edgeOnly=false){
 const p=Math.max(0,Math.min(1,1-q.t/q.warn)),age=Math.max(0,q.warn-q.t),appear=FX.easeOutCubic(Math.min(1,age/.08)),late=Math.max(0,(p-.75)/.25);
 // Integrated 2->8Hz frequency through final quarter; continuous at the join.
 const u=Math.max(0,age-q.warn*.75),phase=2*age+3*u*u/(q.warn*.25),pulse=.65+.35*(.5+.5*Math.cos(phase*Math.PI*2));
 ctx.save();ctx.globalAlpha*=appear;ctx.fillStyle=q.color||'#ff7385';ctx.strokeStyle=q.color||'#ff7385';
 if(!edgeOnly){ctx.save();ctx.globalAlpha*=.10+.20*p;ctx.beginPath();r7bPath(ctx,q,p*(.9+.1*appear));ctx.fill('evenodd');ctx.restore();}
 ctx.globalAlpha*=p>=.75?pulse:1;ctx.lineWidth=2.5+late;ctx.setLineDash([10,6]);ctx.beginPath();r7bPath(ctx,q);ctx.stroke();
 if(late){ctx.save();ctx.globalAlpha*=late*.65;ctx.strokeStyle='#fff0e8';ctx.setLineDash([]);ctx.lineWidth=1;ctx.stroke();ctx.restore();}
 if(!edgeOnly){ctx.setLineDash([]);ctx.lineWidth=2;
 if(q.type==='line'||q.type==='capsule'){
  const a=Math.atan2(q.y1-q.y,q.x1-q.x),l=Math.hypot(q.x1-q.x,q.y1-q.y);ctx.translate(q.x,q.y);ctx.rotate(a);
  for(let d=12+(age*55)%32;d<l;d+=32){ctx.beginPath();ctx.moveTo(d-7,-5);ctx.lineTo(d,0);ctx.lineTo(d-7,5);ctx.stroke();}
 }else if(q.type==='fan'){const a=q.angle,r=q.radius*.72,x=q.x+r*Math.cos(a),y=q.y+r*Math.sin(a);ctx.beginPath();ctx.moveTo(x-6*Math.cos(a-.5),y-6*Math.sin(a-.5));ctx.lineTo(x,y);ctx.lineTo(x-6*Math.cos(a+.5),y-6*Math.sin(a+.5));ctx.stroke();}
 else if(q.type==='ring'){ctx.beginPath();ctx.setLineDash([4,5]);ctx.arc(q.x,q.y,q.inner+(q.radius-q.inner)*p,0,Math.PI*2);ctx.stroke();}
 else if(q.tracking){ctx.beginPath();ctx.arc(q.x,q.y,8+3*Math.sin(age*12),0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(q.x-5,q.y-18);ctx.lineTo(q.x,q.y-13);ctx.lineTo(q.x+5,q.y-18);ctx.stroke();}
 }ctx.restore();
}
function r7bDrawAfter(ctx,run){
 if(FX.original)return;
 for(const f of r7bState.get(run)?.after||[]){
  const q=f.q;if(typeof AR98_RIFT_FX!=='undefined'&&AR98_RIFT_FX.handles(run,q))continue;if(typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.handles(run,q))continue;if(typeof AR98_TOWER_FX!=='undefined'&&AR98_TOWER_FX.handles(run,q))continue;ctx.save();ctx.setLineDash([]);
  if(f.cancel){ctx.globalAlpha*=Math.max(0,1-f.age/.1)*.35;ctx.strokeStyle=q.color||'#ff7385';ctx.lineWidth=2;ctx.beginPath();r7bPath(ctx,q);ctx.stroke();}
  else if(f.age<.06){ctx.globalAlpha*=.5*(1-f.age/.06)*(run.settings.lowFx?.5:1);ctx.fillStyle='#ffffff';ctx.beginPath();r7bPath(ctx,q);ctx.fill('evenodd');}
  else if(!run.settings.lowFx){const phase=FX.phase({t:.2-f.age},.2, .25,.3);ctx.globalAlpha*=phase.alpha*.45;ctx.strokeStyle='#aeb4bb';ctx.lineWidth=1;ctx.beginPath();r7bPath(ctx,q);ctx.clip('evenodd');for(let i=0;i<3;i++){const a=i*2.1,x=q.x+Math.cos(a)*12,y=q.y+Math.sin(a)*12;ctx.moveTo(q.x,q.y);ctx.lineTo(x,y);ctx.lineTo(x+Math.cos(a+.6)*14,y+Math.sin(a+.6)*14);}ctx.stroke();}
  ctx.restore();
 }
}
