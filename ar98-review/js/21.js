
/* Approved STAGE5 reference-only PNG integration. Graphics consume state, never apply damage. */
const ROOM09_VISUAL=(()=>{
 function segment(ctx,s,width,color,alpha){ctx.save();ctx.lineCap='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(s.x1,s.y1);ctx.lineTo(s.x2,s.y2);ctx.stroke();ctx.restore();}
 // Attack A only: render the player's *center* danger capsule. Combat still uses
 // room09HeroIntersects(): segment width 64 / 2 + hero radius 15 = radius 47.
 // The rounded caps cover the 15px extension beyond BOTH ends of the 64px line.
 // Keep combat width, damage, timing, slot logic and Attack B completely unchanged.
 function attackAWarnRadius(line){return line.width/2+15;}
 function attackAWarnPath(ctx,line){
  const {x1,y1,x2,y2}=line, radius=attackAWarnRadius(line);
  const angle=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(angle)*radius,ny=Math.cos(angle)*radius;
  ctx.beginPath();ctx.moveTo(x1+nx,y1+ny);ctx.lineTo(x2+nx,y2+ny);
  ctx.arc(x2,y2,radius,angle+Math.PI/2,angle-Math.PI/2,true);
  ctx.lineTo(x1-nx,y1-ny);
  ctx.arc(x1,y1,radius,angle-Math.PI/2,angle+Math.PI/2,true);
  ctx.closePath();
 }
 function drawAttackAWarn(ctx,line,lowFx){
  ctx.save();attackAWarnPath(ctx,line);
  ctx.fillStyle=lowFx?'rgba(255,52,72,0.15)':'rgba(255,52,72,0.24)';ctx.fill();
  // Always draw a clearly readable perimeter, including in Low FX.
  ctx.strokeStyle=lowFx?'#ff7786':'#ff5365';ctx.lineWidth=1.4;ctx.stroke();
  // AR-67 isolated: sparse screen-pixel cores centered on the existing r9A outline.
  const {x1,y1,x2,y2}=line, r=attackAWarnRadius(line);
  const len=Math.hypot(x2-x1,y2-y1), a=Math.atan2(y2-y1,x2-x1);
  const ux=Math.cos(a),uy=Math.sin(a),nx=-uy*r,ny=ux*r,m=ctx.getTransform();
  const total=2*len+2*Math.PI*r;
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#FFEEF0';
  for(let d=28/2;d<total;d+=28){
   let x,y,t=d;
   if(t<len){x=x1+nx+t*ux;y=y1+ny+t*uy;}
   else if((t-=len)<Math.PI*r){const b=a+Math.PI/2-t/r;x=x2+Math.cos(b)*r;y=y2+Math.sin(b)*r;}
   else if((t-=Math.PI*r)<len){x=x2-nx-t*ux;y=y2-ny-t*uy;}
   else {t-=len;const b=a-Math.PI/2-t/r;x=x1+Math.cos(b)*r;y=y1+Math.sin(b)*r;}
   ctx.fillRect(Math.floor(m.a*x+m.c*y+m.e),Math.floor(m.b*x+m.d*y+m.f),1,1);
  }
  ctx.restore();
 }
 function drawGround(ctx,run){const c=run.room09State?.cast;if(!c)return;
  if(c.type==='A'&&c.elapsed<1.1){for(const line of c.lines){drawAttackAWarn(ctx,line,run.settings.lowFx);}}
  if(c.type==='B'&&c.elapsed<.9){const line=c.lines[0];segment(ctx,line,line.width,'#ff3448',.18);segment(ctx,line,3,'#ff6173',.9);
   for(const p of [{x:line.x1,y:line.y1},{x:line.x2,y:line.y2}]){ctx.save();ctx.strokeStyle='#ff6173';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.stroke();ctx.restore();}
   // AR-67: retain the B line and two end rings; add warning-only core dots.
   const m=ctx.getTransform(),len=Math.hypot(line.x2-line.x1,line.y2-line.y1);
   const pos=(x,y)=>ctx.fillRect(Math.floor(m.a*x+m.c*y+m.e),Math.floor(m.b*x+m.d*y+m.f),1,1);
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#FFEEF0';
   for(let d=28/2;d<len;d+=28){const t=d/len;pos(line.x1+(line.x2-line.x1)*t,line.y1+(line.y2-line.y1)*t);}
   const count=Math.round(2*Math.PI*18/28);
   for(const [x,y] of [[line.x1,line.y1],[line.x2,line.y2]])for(let i=0;i<count;i++){
    const a=(i+.5)*2*Math.PI/count;pos(x+18*Math.cos(a),y+18*Math.sin(a));
   }
   ctx.restore();
  }
  if(!(typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.scope(run))&&c.type==='B'&&c.elapsed>=.9&&c.elapsed<1.25)segment(ctx,c.lines[0],c.lines[0].width,'#d9b9ff',run.settings.lowFx?.32:.55);
 }
 // STAGE6: supplied 256×176 cells; render only. Timing/damage remain in room09_logic.js.
 const BOSS_MOTIONS=Object.freeze({idle:{image:'room9Idle',frames:6,fps:6},phase2_idle:{image:'room9Phase2Idle',frames:6,fps:6},attack_a:{image:'room9AttackA',frames:6,fps:9},attack_b:{image:'room9AttackB',frames:6,fps:9},hit:{image:'room9Hit',frames:4,fps:12},death:{image:'room9Death',frames:8,fps:8}});
 function motionFrame(state,age){
  const m=BOSS_MOTIONS[state];if(!m)return 0;
  const n=Math.max(0,Math.floor(Math.max(0,age)*m.fps+1e-8));
  if(state==='phase2_idle'){const period=2*(m.frames-1),step=n%period;return step<m.frames?step:period-step;}
  return state==='idle'?n%m.frames:Math.min(m.frames-1,n);
 }
 // Display-only phase2 animation reset on idle-state entry; run/save/combat data never touched.
 const idlePhaseStarts=new WeakMap();

 function bossVisualState(e,run){
  // Use the already-scheduled combat cast; never create new attack timers.
  const cast=run.room09State?.cast;
  const hits=(run.effects||[]).filter(f=>f.unitId===e.id&&f.targetUnitType==='MYCO_WEAVER_R9'&&f.t>0&&f.life);
  const latest=hits.reduce((a,b)=>!a||b.t>a.t?b:a,null);
  if(latest)return{state:'hit',age:Math.max(0,latest.life-latest.t)};
  if(cast)return{state:cast.type==='A'?'attack_a':'attack_b',age:cast.elapsed};
  // The phase condition uses the actual boss HP, including the exact 50% boundary.
  // Keep existing hit/cast priority and let the combat engine manage phase transitions.
  if((Number.isFinite(e.hp)&&Number.isFinite(e.maxHp)&&e.maxHp>0&&e.hp/e.maxHp<=.5)||run.room09State?.phase===2)
   return{state:'phase2_idle',age:run.playtime};
  return{state:'idle',age:run.playtime};
 }
 function sheetFrame(ctx,state,frame,x,y,width){
  const meta=BOSS_MOTIONS[state],im=ART[meta?.image];
  if(!im?.complete||im.naturalWidth!==256*meta.frames||im.naturalHeight!==176)return false;
  const h=width*176/256;
  // Sprite foot anchor (0.5,0.94). Input point x,y denotes the feet, not image top.
  ctx.drawImage(im,256*frame,0,256,176,x-width/2,y-h*.94,width,h);
  return true;
 }
 function drawBoss(ctx,e,run,size){
  const {state,age}=bossVisualState(e,run);
  let visualAge=age;
  if(state==='phase2_idle'){
   const previous=idlePhaseStarts.get(e);
   if(!previous||previous.state!==state){idlePhaseStarts.set(e,{state,start:age});visualAge=0;}
   else visualAge=Math.max(0,age-previous.start);
  } else idlePhaseStarts.set(e,{state,start:age});
  const fr=motionFrame(state,visualAge);
  // Existing caller translated (-size/2,-size*0.86). Reconstruct world-local anchor.
  const localCenterX=size/2,localFootY=size*.86;
  if(sheetFrame(ctx,state,fr,localCenterX,localFootY,size))return;
  // Compatibility fallback keeps prior STAGE5 still; never invents new sprites.
  const im=ART.room9Boss;
  if(im?.complete&&im.naturalWidth>0){const h=size*.74;ctx.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,(size-h)*.5,size,h);}
 }
 // Existing 9-room victory flow enters RESULT immediately. Overlay death graphics only;
 // crystal settlement/save timestamps remain unchanged.
 function playVictoryDeath(host){
  const im=ART.room9Death;if(!host||!im?.complete||im.naturalWidth!==2048||im.naturalHeight!==176)return false;
  const el=document.createElement('canvas');el.width=256;el.height=176;el.setAttribute('aria-hidden','true');el.className='room09-death-overlay';
  el.style.cssText='position:absolute;width:min(256px,58vw);height:auto;left:50%;top:12%;transform:translateX(-50%);pointer-events:none;z-index:4;image-rendering:pixelated;filter:drop-shadow(0 5px 9px #0009)';
  host.appendChild(el);const c=el.getContext('2d'),start=performance.now();
  function draw(now){if(!el.isConnected)return;const age=Math.min(1,Math.max(0,(now-start)/1000));const fr=motionFrame('death',age);c.clearRect(0,0,256,176);c.drawImage(im,256*fr,0,256,176,0,0,256,176);
   if(age<.99)requestAnimationFrame(draw);else el.remove();}
  requestAnimationFrame(draw);return true;
 }
 function drawWeaves(ctx,run){const c=run.room09State?.cast;if(!c||c.type!=='A')return;const im=ART.room9Weave;
  for(let slot=0;slot<5;slot++){
   const age=c.elapsed-(1.1+slot*.06);if(age<0||age>=.48)continue;
   const frame=Math.min(7,Math.floor(age/.06));
   for(const line of c.lines){const p=room09SlotSegment(line,slot),x=(p.x1+p.x2)*.5,y=(p.y1+p.y2)*.5,angle=Math.atan2(p.y2-p.y1,p.x2-p.x1);
    const len=Math.hypot(p.x2-p.x1,p.y2-p.y1),dw=Math.max(16,Math.min(90,len)),dh=dw*112/210;
    ctx.save();ctx.translate(x,y);/* STAGE5 approved bloom stays upright; no line-angle sprite rotation */
    if(im?.complete&&im.naturalWidth===1680&&im.naturalHeight===112){ctx.globalAlpha=run.settings.lowFx?.65:1;ctx.drawImage(im,frame*210,0,210,112,-dw/2,-dh/2,dw,dh);}
    else {ctx.strokeStyle='#e9a7ef';ctx.lineWidth=2;ctx.strokeRect(-dw/2,-dh/2,dw,dh);}
    ctx.restore();
   }
  }
 }
 return{drawGround,drawBoss,drawWeaves,playVictoryDeath,bossVisualState,motionFrame};
})();

