/* C20 SPLIT LIGHTNING — approved, visual-only. Split origin is the final chain hit, not the hero. */
const C20_SPLIT_VFX=(()=>{
 const duration=.36, images={};
 const source={
  origin:'./assets/png/6eb5332cff417fa97b2b4739adfd9f888f8e5558b9a94f213fb69ab31072c18e.webp',
  impact:'./assets/png/2405e10af6e7ea746abf7af446832f19d93513524f09340fd3a47ca25ab3264b.webp'
 };
 if(typeof Image!=='undefined')for(const k of Object.keys(source)){
  const im=new Image();im.decoding='async';AR60Assets.register(im, source[k]);images[k]=im;
 }
 function sprite(ctx,key,frame,x,y,size,alpha){
  const im=images[key];if(!im||!im.complete||!im.naturalWidth)return;
  const f=Math.max(0,Math.min(7,frame));
  ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,f*96,0,96,96,x-size/2,y-size/2,size,size);ctx.restore();
 }
 function draw(ctx,fx,lowFx){
  if(fx.type!=='c20Split'||fx.t<=0)return;
  const age=Math.max(0,duration-fx.t);
  const x0=fx.x0,y0=fx.y0,x1=fx.x,y1=fx.y,dx=x1-x0,dy=y1-y0;
  const len=Math.hypot(dx,dy);if(!Number.isFinite(len))return;
  const hasLink=len>=1;
  const nx=hasLink?-dy/len:0,ny=hasLink?dx/len:0;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  // Y split originates only at the last chain target; decorative branches deal no damage.
  if(hasLink&&!lowFx){
   const a=Math.min(1,Math.max(0,(.18-age)/.07));
   ctx.globalAlpha*=Math.max(.12,a);
   const arms=[-.62,.62];
   for(const dir of arms){
    const x2=x0+dx/len*13+nx*dir*15,y2=y0+dy/len*13+ny*dir*15;
    ctx.strokeStyle='#168dff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.strokeStyle='#e2ffff';ctx.lineWidth=1.5;ctx.stroke();
   }
  }
  ctx.restore();
  // One stronger lightning branch connects the last enemy to the new target.
  // Visible almost immediately so that the damage tick never looks unaccompanied.
  if(hasLink&&age<.29){
   const reach=Math.min(1,age/.11),fade=Math.min(1,Math.max(0,(.29-age)/.10));
   const points=[[x0,y0]];
   for(let i=1;i<=6;i++){
    const u=i/6,noise=i===6?0:Math.sin(i*4.7+x0*.09+y0*.07)*Math.min(8,len*.07)*Math.sin(Math.PI*u);
    points.push([x0+dx*u+nx*noise,y0+dy*u+ny*noise]);
   }
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha*=fade;
   const strokes=lowFx?[['#157bb8',5],['#e8ffff',2]]:[['#082d6e',13],['#107fe9',10],['#47dcff',6],['#e7ffff',2.5]];
   for(const [color,width] of strokes){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){
     const u=i/(points.length-1);if(u>reach){
      const a=points[i-1],b=points[i],prev=(i-1)/(points.length-1),k=Math.max(0,(reach-prev)/(u-prev));
      ctx.lineTo(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k);break;
     }
     ctx.lineTo(...points[i]);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
   }
   ctx.restore();
  }
  const of=Math.min(7,Math.floor(Math.min(1,age/.19)*8));
  sprite(ctx,'origin',of,x0,y0,lowFx?26:38,Math.min(1,fx.t/.06));
  if(age>=.08){
   const hitAge=age-.08;
   const f=Math.min(7,Math.floor(Math.min(1,hitAge/.28)*8));
   sprite(ctx,'impact',f,x1,y1,lowFx?28:44,Math.min(1,fx.t/.06));
  }
 }
 return {draw,images,duration};
})();
/* C19 Residual Charge: APPROVED VFX, purely visual. No combat RNG/timers. */
