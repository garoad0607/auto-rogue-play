// AR-98 R16: visible shield on the rift altar boss while it is protected by the seal charge rule.
// Mirrors the real damage gate in rift-preview.js hurtEnemy (sealTrial, or altar dungeon before the shield opens).
// Visual only: no state written to the run.
const AR98_BOSS_SHIELD_FX=(()=>{
 const P=['#F2FFFD','#9FF5EC','#3FC7C0','#1E6E79'];
 const memo=new WeakMap(),SIZE={w:1.18,h:1.1};
 function protectedBoss(run){
  const st=run?.ar90;if(!st||run.scene!=='COMBAT'||typeof ROOM12_BOSS==='undefined')return null;
  const on=st.extra?.kind==='sealTrial'||(st.k==='altar'&&st.mode==='dungeon'&&!(st.shield>0));
  if(!on)return null;
  return run.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead&&e.hp>0)||null;
 }
 function hexDome(ctx,x,y,R,t,low,ry=.92){
  // Faceted pixel dome: 6-sided outline, inner facet lines, slow shimmer band.
  const pts=[];for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;pts.push([Math.round(x+Math.cos(a)*R),Math.round(y+Math.sin(a)*R*ry)]);}
  ctx.save();
  ctx.globalAlpha*=.16;ctx.fillStyle=P[2];ctx.beginPath();pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fill();
  ctx.restore();
  const seg=(a,b,color,w)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3));ctx.fillStyle=color;for(let i=0;i<=n;i++){const u=i/n;ctx.fillRect(Math.round(a[0]+(b[0]-a[0])*u)-w/2,Math.round(a[1]+(b[1]-a[1])*u)-w/2,w,w);}};
  for(let i=0;i<6;i++)seg(pts[i],pts[(i+1)%6],P[3],4);
  for(let i=0;i<6;i++)seg(pts[i],pts[(i+1)%6],P[1],2);
  if(!low)for(let i=0;i<6;i+=2)seg(pts[i],[x,y-R*.15],P[2],2);
  // Shimmer: a bright band sweeping around the rim.
  const k=Math.floor((t*1.6)%6),m=[(pts[k][0]+pts[(k+1)%6][0])/2,(pts[k][1]+pts[(k+1)%6][1])/2];
  ctx.fillStyle=P[0];ctx.fillRect(Math.round(m[0])-2,Math.round(m[1])-2,4,4);
 }
 function shards(ctx,x,y,R,age){
  const u=age/.45;ctx.save();ctx.globalAlpha*=1-u;
  for(let i=0;i<10;i++){const a=i*Math.PI/5+.3,d=R*(.8+u*.9),s=4-Math.floor(u*3);ctx.fillStyle=i%2?P[1]:P[0];ctx.fillRect(Math.round(x+Math.cos(a)*d)-s/2,Math.round(y+Math.sin(a)*d*.92)-s/2,s,s);}
  ctx.restore();
 }
 function draw(ctx,run){
  const boss=protectedBoss(run),m=memo.get(run)||{};const low=!!run?.settings?.lowFx;
  if(boss){
   // Dome wraps the tall sprite: base just under the feet, top above the head.
   const r=boss.radius||34,R=r*SIZE.w,ry=SIZE.h,y=boss.y+6-R*ry;
   const pulse=1+.03*Math.sin(run.playtime*5);
   ctx.save();ctx.imageSmoothingEnabled=false;hexDome(ctx,boss.x,y,R*pulse,run.playtime,low,ry);ctx.restore();
   memo.set(run,{on:true,x:boss.x,y,R,room:run.room});
  }else if(m.on){memo.set(run,{on:false,breakAt:run.playtime,x:m.x,y:m.y,R:m.R,room:m.room});}
  const b=memo.get(run);
  if(b&&!b.on&&b.breakAt!=null&&b.room===run.room){const age=run.playtime-b.breakAt;if(age>=0&&age<.45)shards(ctx,b.x,b.y,b.R,age);}
 }
 if(typeof ar98DrawCombatFx==='function'){
  const native=ar98DrawCombatFx;
  ar98DrawCombatFx=function(ctx,run,...args){const out=native.call(this,ctx,run,...args);try{draw(ctx,run);}catch(e){}return out;};
 }
 return {protectedBoss,draw,SIZE};
})();
