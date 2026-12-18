// Artwork layer only; the combat state owns direction, timing and damage.
const HALL_DIVE_ART=(()=>{
 const enabled=HALL_EAGLE&&!HALL_PREVIEW_STILL&&new URLSearchParams(location.search).get('diveArt')!=='previous';
 const pose=new Image(),burst=new Image();
 if(enabled){pose.src='./harpy/eagle-dive-poses.png?v=ar97-dive-art1';burst.src='./harpy/eagle-landing-burst.png?v=ar97-dive-art1';}
 const poseReady=()=>pose.naturalWidth===480&&pose.naturalHeight===1152;
 const burstReady=()=>burst.naturalWidth===512&&burst.naturalHeight===128;
 async function prepare(){
  if(!enabled)return;
  await Promise.all([pose.decode(),burst.decode()]);
  if(!poseReady()||!burstReady())throw Error('하피 급습·착지 아틀라스 규격 오류');
 }
 const poseColumn=d=>d?.stage==='warn'?0:d?.stage==='flight'?1:d?.stage==='land'&&d.age<.35?2:-1;
 const burstColumn=t=>t<.085?0:t<.17?1:2;
 function drawPose(ctx,row,d,size){
  if(!enabled||!poseReady())return false;
  const col=poseColumn(d);
  if(col<0||row<0||row>=8)return false;
  // Every frame shares the original artwork's scale and marked foot line.
  const dim=size*(87/102),px=dim/128;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(pose,col*160,row*144,160,144,(size-dim)/2-16*px,112*(size-dim)/128,160*px,144*px);
  ctx.restore();return true;
 }
 function drawBurst(ctx,d,r,lowFx){
  if(!enabled||!burstReady()||d?.stage!=='land'||d.age>=.26)return false;
  const cell=128,i=burstColumn(d.age);
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Feather motes cannot imply a larger damage field than the warning circle.
  ctx.beginPath();ctx.arc(d.end.x,d.end.y,r,0,Math.PI*2);ctx.clip();
  const alpha=(lowFx?.58:.91)*(1-.60*(d.age/.26));
  const paint=(col,opacity)=>{
   ctx.globalAlpha=opacity;
   ctx.drawImage(burst,col*cell,0,cell,cell,d.end.x-r,d.end.y-r,r*2,r*2);
  };
  if(i===2){
   // Blend the ring out into sparse motes within the same impact window.
   // This prevents the tiny final texture from disappearing between renders.
   const blend=.12+.78*Math.min(1,(d.age-.17)/.09);
   paint(2,alpha*(1-blend));paint(3,alpha*blend);
  }else paint(i,alpha);
  ctx.restore();return true;
 }
 return Object.freeze({enabled,prepare,poseColumn,burstColumn,drawPose,drawBurst});
})();
