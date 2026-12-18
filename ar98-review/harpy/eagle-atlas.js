// Display only. The combat simulation owns state, collision, damage and time.
const HALL_EAGLE_ATLAS=(()=>{
 const cell=128, scale=87/102, feet=112;
 const walkFrames=Object.freeze([1,2,3,3,2,1]);
 const atlas=new Image(),wide=new Image();
 const query=new URLSearchParams(location.search);
 const old=query.get('wing')==='previous';
 const stableMotion=query.get('harpyMotion')!=='previous';
 if(HALL_EAGLE&&!old)wide.src=query.get('wing')==='ar97'?'./harpy/eagle-wide-sweep.png?v=ar97-wing1':'./harpy/eagle-wide-sweep-ar98.png?v=ar98-wing2';
 if(HALL_EAGLE)atlas.src='./harpy/eagle-atlas.png?v=ar97-eagle1';
 const ready=()=>atlas.naturalWidth===16*cell&&atlas.naturalHeight===8*cell;
 async function prepare(){
  if(!HALL_EAGLE)return;
  await atlas.decode();
  if(!ready())throw Error('수리 하피 아틀라스 크기 오류');
 }
 function sweepPose(s){
  if(old||s?.kind!=='sweep')return null;
  if(s.phase==='warn')return s.left>.26?0:1;
  if(s.phase!=='recover')return null;
  const t=ROOM12_TIMING.sweep.recover-s.left;
  return t<.14?2:t<.30?3:4;
 }
 function paintSweep(ctx,row,pose,size){
  if(pose===null||wide.naturalWidth!==840||wide.naturalHeight!==1024)return false;
  const dim=size*scale,px=dim/cell;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(wide,pose*168,row*cell,168,cell,(size-dim)/2-20*px,feet*(size-dim)/cell,168*px,dim);
  ctx.restore();return true;
 }
 function col(run,e){
  if(HALL_PREVIEW_STILL)return 0;
  const s=run.room12,st=run.ar90;
  if(st?.feathers)return ({warn:8,out:9,turn:10,back:10,recover:4})[HALL_FEATHERS.phase(st.feathers.elapsed)]??0;
  if(st?.pulse){
   const p=st.pulse,w=st.pulse.warn??1.65,t=st.pulse.travel??.48;
   return p.elapsed<w?12:p.elapsed<w+t?13:4;
  }
  if(st?.extra?.kind==='chase')return 11;
  if(s?.kind==='eruption'&&(s.phase==='warn'||s.phase==='erupt'))return 11;
  if(s?.kind==='sweep'){
   if(s.phase==='warn')return 5;
   const sweep=room12EffectProgress(s,.30);
   if(sweep!==null)return sweep<.63?6:7;
   if(s.phase==='recover')return 7;
  }
  if(s?.kind==='dash'){
   if(s.phase==='warn')return 8;
   if(s.phase==='dash')return 9;
  }
  if(s?.phase==='recover')return 4;
  if(!stableMotion&&e.hitFlash>.045)return 14;
  if(HALL_WALK48&&s?.phase==='wait'&&s.walking)return walkFrames[Math.floor(s.walkDistance/8)%6]??1;
  return 0;
 }
 function paint(ctx,row,col,size){
  if(!HALL_EAGLE||!ready())return false;
  const dim=size*scale;
  ctx.save();ctx.imageSmoothingEnabled=false;
  // At size 234, match the v50 art height; both position claws at y=112.
  // AR-98: walk cells (1-3) are drawn off-centre in the atlas; align their body centre to the idle cell.
  const dx=stableMotion&&col>=1&&col<=3?walkShift(row,col)*dim/cell:0;
  ctx.drawImage(atlas,col*cell,row*cell,cell,cell,(size-dim)/2+dx,feet*(size-dim)/cell,dim,dim);
  ctx.restore();return true;
 }
 let centres=null;
 function walkShift(row,col){
  if(!centres){
   centres=[];
   try{
    const c=document.createElement('canvas');c.width=4*cell;c.height=8*cell;
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(atlas,0,0,4*cell,8*cell,0,0,4*cell,8*cell);
    const d=g.getImageData(0,0,4*cell,8*cell).data;
    for(let r=0;r<8;r++){centres[r]=[];for(let k=0;k<4;k++){let sx=0,n=0;
     for(let y=r*cell;y<(r+1)*cell;y++)for(let x=k*cell;x<(k+1)*cell;x++)if(d[(y*4*cell+x)*4+3]>0){sx+=x-k*cell;n++;}
     centres[r][k]=n?sx/n:cell/2;}}
   }catch(err){centres=[];}
  }
  const r=centres[row];return r?Math.round(r[0]-r[col]):0;
 }
 return Object.freeze({prepare,ready,stableMotion,col,paint,sweepPose,paintSweep,bodyHeight:size=>size*(102/cell)*scale});
})();
