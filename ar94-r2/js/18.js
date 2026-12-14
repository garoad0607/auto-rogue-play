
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

