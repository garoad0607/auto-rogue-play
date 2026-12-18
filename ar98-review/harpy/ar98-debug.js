/* Query-only inspection. No persistence, simulation randomness, or damage changes. */
const AR98_DEBUG=(()=>{
 const enabled=new URLSearchParams(location.search).get('ar98debug')==='1';
 let sceneOpened=false;
 let slow=false,paused=false,pending=0,state=null,matrix=null;
 const dots=[];
 // Capture the renderer's actual world transform, including camera shake.
 if(enabled){
  const forced=new URLSearchParams(location.search).get('ar98skill');
  if(forced&&Object.hasOwn(CONVERSION_DEV_GRADES,forced)){const attack=basicAttack;basicAttack=function(run,...args){run.collectionConversion=forced;return attack(run,...args);};}
  const original=paintWorld;
  paintWorld=function(ctx,...args){
   const save=ctx.save,restore=ctx.restore;let depth=0,captured=false;
   ctx.save=function(){depth++;return save.call(this);};
   ctx.restore=function(){if(depth===1&&!captured){matrix=this.getTransform();captured=true;}depth--;return restore.call(this);};
   try{return original(ctx,...args);}finally{ctx.save=save;ctx.restore=restore;}
  };
 }
 if(enabled)window.addEventListener('keydown',e=>{
  if(e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
  if(e.key===']'){slow=!slow;paused=false;pending=0;e.preventDefault();e.stopImmediatePropagation();}
  if(e.key==='.'){paused=true;pending++;e.preventDefault();e.stopImmediatePropagation();}
 },true);
 function delta(d,tick,speed){
  if(!enabled)return d;
  if(!sceneOpened&&window.ar98OpenScene){sceneOpened=true;window.ar98OpenScene(new URLSearchParams(location.search).get('ar98scene')||'');}
  if(paused){if(pending){pending--;accumulator=0;return tick/speed;}return 0;}
  return d*(slow?.25:1);
 }
 function capture(ctx,s){if(!enabled)return;state=s;matrix=ctx.getTransform();}
 function step(original,s,h,dt,hit){
  if(!enabled)return original(s,h,dt,hit);
  state=s;
  return original(s,h,dt,damage=>{dots.push({s,time:s.elapsed,x:h.x,y:h.y});hit(damage);});
 }
 function draw(ctx,run){
  if(!enabled)return;
  if(!ctx||run.scene!=='COMBAT')return;
  state=run.ar90?.feathers||null;
  ctx.save();
  if(matrix){ctx.setTransform(matrix);ctx.strokeStyle='#3dff7a';ctx.fillStyle='#3dff7a';ctx.lineWidth=2;ctx.setLineDash([]);ctx.globalAlpha=1;
   const circle=(x,y,r,fill=false)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);fill?ctx.fill():ctx.stroke();};
   circle(run.hero.x,run.hero.y,15);
   if(state&&['out','turn','back'].includes(HALL_FEATHERS.phase(state.elapsed)))for(const l of state.lanes){const q=HALL_FEATHERS.debugPosition(state,l);circle(q.x,q.y,9);}
   for(let i=dots.length-1;i>=0;i--){const d=dots[i];if(d.s!==state||state.elapsed-d.time>=.2)dots.splice(i,1);else circle(d.x,d.y,3,true);}
  }
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#3dff7a';ctx.font='12px monospace';ctx.fillText('AR98 DEBUG '+(slow?'0.25x':'1x')+' / '+(paused?'step':'running'),6,16);ctx.restore();
 }
 return {enabled,delta,capture,step,draw};
})();
