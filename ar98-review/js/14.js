
// IMP-ART-01 REV2. User-approved publisher PNG, graphics only: no RNG, collision or combat timers.
const IMP_REV2_VISUAL=(()=>{
 const specs={
  ground:{file:'imp_cast.png',width:128,height:128,count:6,fps:6/.7},
  bolt:{file:'imp_bolt.png',width:32,height:32,count:6,fps:12},
  impact:{file:'imp_impact.png',width:96,height:96,count:6,fps:12}
 };
 const images={};
 if(typeof Image!=='undefined')for(const [key,s] of Object.entries(specs)){
  const img=new Image();img.decoding='async';
  const path='assets/sprites/'+s.file;
  AR60Assets.register(img, (window.__EMBED_ASSETS?.[path]||'./'+path));images[key]=img;
 }
 const impType=t=>t==='IMP_R4'||t==='IMP_R5'||t==='SUMMON_IMP';
 function ready(key){return !!images[key]?.complete&&images[key].naturalWidth>0;}
 function frame(ctx,key,index,x,y,w,h,rot=0,opacity=1){
  if(!ready(key))return false;
  const s=specs[key],img=images[key],n=Math.max(0,Math.min(s.count-1,Math.floor(index)));
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=opacity;
  ctx.translate(x,y);if(rot)ctx.rotate(rot);
  ctx.drawImage(img,n*s.width,0,s.width,s.height,-w/2,-h/2,w,h);
  ctx.restore();return true;
 }
 function ground(ctx,e,run){
  if(!impType(e.type)||e.windup<=0)return false;
  AR100Ranged.drawImpAim(ctx,run,e);
  const n=Math.min(5,Math.floor(Math.max(0,.7-e.windup)*specs.ground.fps));
  // Image's magic circle resides at the bottom of the source frame.
  // Align source bottom with unchanged enemy world feet; draw before entities.
  const sz=104;
  return frame(ctx,'ground',n,e.x,e.y-sz*(.82-.5),sz,sz,0,run.settings.lowFx?.76:1);
 }
 function bolt(ctx,p){
  if(p.type!=='impBolt'||!ready('bolt'))return false;
  const n=Math.floor(Math.max(0,(p.life??3.5)-p.t)*specs.bolt.fps)%specs.bolt.count;
  return frame(ctx,'bolt',n,p.x,p.y,32,32,Math.atan2(p.vy,p.vx),1);
 }
 function impact(ctx,e,run){
  if(e.type!=='impImpact'||!ready('impact'))return false;
  const age=Math.max(0,(e.life||.5)-e.t),i=Math.min(5,Math.floor(age*specs.impact.fps));
  return frame(ctx,'impact',i,e.x,e.y,76,76,0,run.settings.lowFx?.80:1);
 }
 function release(ctx,e,run){
  if(e.type!=='impCastRelease'||!ready('ground'))return false;
  return frame(ctx,'ground',5,e.x,e.y-104*(.82-.5),104,104,0,run.settings.lowFx?.6:1);
 }
 return Object.freeze({impType,ready,ground,bolt,impact,release,specs});
})();

