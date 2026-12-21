// Owner-only AR-97 art pilot. All visual positions use the combat ground point.
const AR97_NEST_QUEEN=(()=>{
 const params=new URLSearchParams(location.search),enabled=params.get('nestArt')!=='previous';
 const gait82=params.get('nestGait')!=='previous';
 const atlas=new Image(),stride=new Image(),bite=new Image();
 atlas.decoding='async';
 if(enabled){
  atlas.src='./harpy/nest-queen-walk8.png?v=81';
  bite.src='./harpy/nest-queen-bite-r16h.png?v=ar98-r16h';
  if(gait82)stride.src='./harpy/nest-queen-gait82.png';
 }
 const ready=()=>atlas.complete&&atlas.naturalWidth===1024&&atlas.naturalHeight===512&&(!gait82||stride.complete&&stride.naturalWidth===1024&&stride.naturalHeight===2048);
 const applies=(run,e)=>enabled&&run.ar90?.visualPreview===true&&run.ar90.k==='nest'&&run.ar90.stage===3&&e.type===ROOM12_BOSS;
 const memory=new WeakMap();
 const PI=Math.PI,TURN=PI*2,STEP=PI/4,DEADBAND=6*PI/180;
 const cycle=[1,0,2,0];
 function visual(run){let p=memory.get(run);if(!p){p={dir:null,distance:0};memory.set(run,p);}return p;}
 function bearing(p,x,y,locked=false){
  if(Math.hypot(x,y)<1e-4)return;
  const a=Math.atan2(y,x);
  if(p.dir!==null&&!locked){
   const d=Math.atan2(Math.sin(a-p.dir*STEP),Math.cos(a-p.dir*STEP));
   if(Math.abs(d)<=STEP*.5+DEADBAND)return;
  }
  p.dir=((Math.round(a/STEP)%8)+8)%8; // E, SE, S, SW, W, NW, N, NE
 }
 function trackWalk(run,e,dx,dy,walking){
  if(!applies(run,e))return;
  const p=visual(run),distance=Math.hypot(dx,dy);
  if(walking&&distance>1e-4){bearing(p,dx,dy);p.distance+=distance;}
 }
 function frame(run,e){
  const s=run.room12,extra=run.ar90.extra,p=visual(run);
  const moving=s?.phase==='wait'&&s.walking;
  const brood=extra?.kind==='raiseNest'||(s?.kind==='summon'&&s.phase==='warn');
  if(extra?.kind==='raiseNest')bearing(p,extra.x-e.x,extra.y-e.y,true);
  else if(['warn','dash','erupt'].includes(s?.phase)&&Number.isFinite(s.angle))bearing(p,Math.cos(s.angle),Math.sin(s.angle),true);
  // The target initializes the heading only once. An idle sprite holds its last
  // visible heading; attacks still use their locked aim rather than locomotion.
  if(p.dir===null){bearing(p,run.hero.x-e.x,run.hero.y-e.y);p.dir??=2;}
  const idle=s?.phase==='wait'&&!moving&&!brood&&!extra&&!e.dead&&e.hp>0;
  return {row:brood?3:moving?cycle[Math.floor(p.distance/10)%cycle.length]:s?.phase==='dash'?1:0,col:p.dir??2,idle,moving:!!moving&&!brood,distance:p.distance};
 }
 const FLOOR=86;
 function strideIndex(distance,size){return Math.floor(distance/(24*size/128)*16)%16;}
 function contact(col,index,leg){
  const a=col*STEP, phase=index<0?0:((index+8*(leg%2))%16)/16;
  const planted=index<0||phase<.5;
  const slide=index<0?0:6*(planted?1-4*phase:-Math.cos((phase-.5)*TURN));
  const [x,y]=NEST_QUEEN_FEET[col][leg];
  return {x:x-64+slide*Math.cos(a),y:y-FLOOR+slide*Math.sin(a),planted};
 }
 function ground(ctx,e,size,run){
  if(!applies(run,e)||!ready())return false;
  const {col,row,moving,distance}=frame(run,e),p=size/128;
  if(gait82){
   const step=moving?strideIndex(distance,size):-1;
   ctx.save();
   // Paint beneath the abdomen, not several pixels in front of every toe.
   ctx.fillStyle='#0b080f72';ctx.beginPath();ctx.ellipse(0,-4*p,36*p,18*p,0,0,TURN);ctx.fill();
   ctx.fillStyle='#08070c80';ctx.beginPath();ctx.ellipse(0,-2*p,25*p,12*p,0,0,TURN);ctx.fill();
   for(let i=0;i<NEST_QUEEN_FEET[col].length;i++){
    const foot=contact(col,step,i);
    if(!foot.planted)continue;
    ctx.fillStyle='#07050d9c';ctx.beginPath();ctx.ellipse(foot.x*p,foot.y*p,5.5*p,2.4*p,0,0,TURN);ctx.fill();
   }
   ctx.restore();return true;
  }
  // Compact shape under the feet, not a large separate ring behind the body.
  ctx.save();
  ctx.fillStyle='#06070c5e';ctx.beginPath();ctx.ellipse(0,-7*p,size*.30,size*.087,0,0,TURN);ctx.fill();
  ctx.fillStyle='#03040966';
  for(const x of [-29,26]){
   const toe=col===2||col===6?x*.84:x;
   ctx.beginPath();ctx.ellipse(toe*p,(-3+(row===1&&x<0||row===2&&x>0?2:0))*p,8*p,2.5*p,0,0,TURN);ctx.fill();
  }
  ctx.restore();
  return true;
 }
 function draw(ctx,e,size,run){
  if(!applies(run,e)||!ready())return false;
  if(AR98_BOSS_DASH.draw(ctx,run,e,0,gait82?(108-FLOOR)*size/128:0,size,size))return true;
  // R16h: pincer-bite melee sheet (cols windup/impact/recover, rows S,SE,E,NE,N,NW,W,SW).
  const melee=typeof AR98_BOSS_MELEE_GROGGY!=='undefined'?AR98_BOSS_MELEE_GROGGY.pose?.(run,e):null;
  if(melee&&bite.complete&&bite.naturalWidth===384&&bite.naturalHeight===1024){
   const v=visual(run);v.dir=((Math.round(melee.angle/STEP)%8)+8)%8;
   AR98_BREATH.mark(e,false);ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(bite,{windup:0,impact:1,recover:2}[melee.phase]*128,((Math.round((Math.PI/2-melee.angle)/(Math.PI/4))+8)%8)*128,128,128,0,gait82?(108-FLOOR)*size/128:0,size,size);
   ctx.restore();return true;
  }
  const f=frame(run,e);
  ctx.save();ctx.imageSmoothingEnabled=false;
  const animate=gait82&&f.moving;
  const row=animate?strideIndex(f.distance,size):gait82&&f.row!==3?0:f.row;
  AR98_BREATH.mark(e,!animate&&row===0);
  if(AR98_BREATH.original&&f.idle&&!run.settings?.lowFx){
   const footY=(gait82?108:FLOOR)*size/128;
   const breath=(1-Math.cos(run.playtime*Math.PI*2/2.4))/2;
   ctx.translate(0,footY);
   ctx.scale(1,1+breath*.02);
   ctx.translate(0,-footY);
  }
  ctx.drawImage(animate?stride:atlas,f.col*128,row*128,128,128,0,gait82?(108-FLOOR)*size/128:0,size,size);
  ctx.restore();return true;
 }
 return Object.freeze({enabled,gait82,ready,applies,frame,ground,trackWalk,draw,contact,strideIndex,prepare:()=>enabled?Promise.all(gait82?[atlas.decode(),stride.decode()]:[atlas.decode()]):Promise.resolve()});
})();
