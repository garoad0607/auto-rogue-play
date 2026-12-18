// AR-98 R16: ranged-family attack range ring on the floor (visual only).
// Shows the hero's real targeting reach while a ranged / ranged-magic swing is recent, then fades.
(()=>{
 if(typeof ar23DrawGuide!=='function'||new URLSearchParams(location.search).get('rangeRing')==='off')return;
 const HOLD=.55,FADE=.35;
 function reachOf(run,spec){
  if(spec.index===0)return typeof rangedReach==='function'?rangedReach(run,spec):spec.reach;
  return spec.reach;
 }
 function draw(ctx,run){
  if(run?.scene!=='COMBAT'||!run.hero||run.hero.hp<=0)return;
  const spec=typeof conversionDevSpec==='function'?conversionDevSpec(run):null;
  if(!spec||(spec.index!==0&&spec.index!==1))return;
  const age=run.playtime-(run.hero.offhandSwing?.at??-Infinity);
  if(!(age>=0&&age<HOLD+FADE))return;
  const a=age<HOLD?1:1-(age-HOLD)/FADE,R=reachOf(run,spec),{x,y}=run.hero;
  const color=spec.index===0?'#FFD54A':'#B07AF0',low=!!run.settings?.lowFx;
  ctx.save();
  ctx.globalAlpha=.10*a;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.fill();
  // Pixel dashes: square marks along the circle, no anti-aliased stroke.
  ctx.globalAlpha=.75*a;
  const n=low?28:48,w=low?3:2;
  for(let i=0;i<n;i++){const t=i/n*Math.PI*2+run.playtime*.25,px=Math.round(x+Math.cos(t)*R),py=Math.round(y+Math.sin(t)*R);
   ctx.fillStyle=i%2?color:'#FFF6D8';ctx.fillRect(px-w,py-w,w*2,w*2);}
  ctx.restore();
 }
 const native=ar23DrawGuide;
 ar23DrawGuide=function(ctx,run,...args){const out=native.call(this,ctx,run,...args);try{draw(ctx,run);}catch(e){}return out;};
 window.AR98_RANGE_RING={draw};
})();
