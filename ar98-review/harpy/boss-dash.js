// R12 visual memory only; combat entities and RNG are never written.
const AR98_BOSS_DASH=(()=>{
 const q=new URLSearchParams(location.search),enabled=q.get('bossDash')!=='previous'&&q.get('fx')!=='original'&&q.get('look')!=='original';
 const atlas=new Image();if(enabled)atlas.src='./harpy/boss-dash-ar98.png?v=ar98-dash1';
 const prepare=()=>enabled?Promise.allSettled([atlas.decode()]):Promise.resolve();
 prepare();
 const memory=new WeakMap(),trails=new WeakMap(),tints=new Map();
 function column(r,e){
  if(r.ar90)return r.ar90.stage===3&&e.type===ROOM12_BOSS?({nest:3,altar:4,gate:5}[r.ar90.k]??-1):-1;
  return r.mode==='campaign'&&e.type===G37_ROOMS[r.room]?({2:0,11:1,14:2}[r.room]??-1):-1;
 }
 // `side` is the diagonal chosen for a straight up/down dash. It is decided once when the dash direction is fixed and then
 // carried by every later remember() call of the same dash (same run, same angle, not yet ended), so the cell cannot flip
 // when the hero crosses the boss.
 function remember(r,e,a,end){
  const m=memory.get(e),same=m&&m.run===r&&m.encounter===r.ar90&&m.angle===a&&m.end===Infinity;
  memory.set(e,{run:r,room:r.room,encounter:r.ar90,angle:a,end,side:same?m.side:undefined});
 }
 function pose(r,copy){
  const e=r.enemies.find(x=>x.id===copy.id)??copy,col=column(r,e);
  // R12e: C3/C15 snap at the hit tick, so their dash cell keeps through hit flashes and holds longer around the snap (render-only).
  const snap=col===0||col===2;
  if(e.dead||e.hp<=0){memory.delete(e);return null;}
  if(!enabled||col<0||r.scene!=='COMBAT'||e.dead||e.hp<=0)return null; // every dash cell keeps through a hit flash (the flash is a filter on the cell); dropping it flickered to the native pose for ~4 frames
  const s=r.room12;
  let a,arrival=null;
  if(col===0||col===2){
   const h=r.hazards.find(h=>h.pattern==='bossCharge'&&(h.owner??h.unitId)===e.id&&h.t<=(snap?.25:.08)&&h.t>=0);
   if(h)a=Math.atan2(h.y1-h.y,h.x1-h.x);
  }else if(s?.kind==='dash'&&s.origin&&s.end&&(s.phase==='dash'||s.phase==='warn'&&s.left/(s.castClock||1)<=.08))a=Math.atan2(s.end.y-s.origin.y,s.end.x-s.origin.x);
  if(a!==undefined)remember(r,e,a,Infinity);
  const m=memory.get(e);
  if(a===undefined&&m?.run===r&&m.room===r.room&&m.encounter===r.ar90&&r.playtime>=m.end&&r.playtime-m.end<=(snap?.24:.12)){a=m.angle;arrival=r.playtime-m.end;}
  if(a===undefined)return null;
  let dir=(Math.round((Math.PI/2-a)/(Math.PI/4))+8)%8;
  // R12d: straight up/down front/back dash cells read as standing; show the diagonal running cell toward the hero side.
  if(dir===0||dir===4){
   const mm=memory.get(e);
   if(mm&&mm.side===undefined)mm.side=(r.hero?.x??e.x)>=e.x;
   const right=mm?mm.side:(r.hero?.x??e.x)>=e.x;
   dir=dir===0?(right?1:7):(right?3:5);
  }
  return {col,dir,view:dir>4?8-dir:dir,flip:dir>4,angle:a,amount:arrival===null?1:snap?Math.max(0,1-Math.max(0,arrival-.12)/.1):Math.max(0,1-arrival/.1)};
 }
 const update=updateHazards;
 updateHazards=function(r){
  const candidates=enabled?r.hazards.filter(h=>h.pattern==='bossCharge').map(h=>({h,e:r.enemies.find(e=>e.id===(h.owner??h.unitId))})).filter(x=>x.e&&!x.e.dead&&x.e.hp>0&&r.scene==='COMBAT'&&[0,2].includes(column(r,x.e))).map(x=>({...x,x:x.e.x,y:x.e.y})):[];
  const out=update.apply(this,arguments);
  for(const v of candidates)if(r.scene==='COMBAT'&&!v.e.dead&&v.e.hp>0&&!r.hazards.includes(v.h)&&(v.e.x!==v.x||v.e.y!==v.y)){
   const angle=Math.atan2(v.e.y-v.y,v.e.x-v.x);
   remember(r,v.e,angle,r.playtime);
   const list=(trails.get(r)||[]).filter(f=>r.playtime-f.at<.14&&f.room===r.room&&!f.e.dead&&f.e.hp>0);
   list.push({e:v.e,room:r.room,at:r.playtime,x:v.x,y:v.y,x1:v.e.x,y1:v.e.y,angle,col:column(r,v.e)});
   trails.set(r,list);
  }
  return out;
 };
 const native=room12BossAI;
 room12BossAI=function(r,e){
  const s=r.room12,active=s?.kind==='dash'&&s.phase==='dash',a=active&&s.origin&&s.end?Math.atan2(s.end.y-s.origin.y,s.end.x-s.origin.x):0;
  const out=native.apply(this,arguments);
  if(enabled&&!e.dead&&e.hp>0&&column(r,e)>=0&&active)remember(r,e,a,s.phase==='recover'?r.playtime:Infinity);
  return out;
 };
 function draw(ctx,r,e,x,y,w,h){
  const p=pose(r,e);if(!p||!atlas.complete||atlas.naturalWidth!==768||atlas.naturalHeight!==640)return false;
  AR98_BREATH.mark(e,false);
  const queen=p.col===3,k=p.amount,angle=(queen||p.col===2?8:6)*Math.PI/180*Math.cos(p.angle)*k;
  ctx.save();ctx.translate(x+w/2,y+108*h/128);
  if(!queen){
   // R12c: render-only running gait so straight up/down dashes (no lean) still read as running.
   const step=r.playtime*2*Math.PI*7,vertical=Math.abs(Math.sin(p.angle));
   ctx.translate(0,-Math.round(Math.abs(Math.sin(step))*(2+2*vertical)*h/128*k));
   // A5: the +-(2..4)deg gait rotation swayed the body left/right every 7Hz; keep only the vertical hop.
  }
  ctx.rotate(angle);ctx.rotate(p.angle);ctx.scale(1+(queen?.10:.06)*k,1-(queen?.06:.04)*k);ctx.rotate(-p.angle);
  if(p.flip)ctx.scale(-1,1);
  if(queen){
   // Opposed one-pixel bands make the legs tremble without shifting the abdomen.
   const jitter=(Math.floor(r.playtime*30)%2?1:-1)*k;
   ctx.drawImage(atlas,p.col*128,p.view*128,128,88,-w/2,-108*h/128,w,88*h/128);
   for(let i=0;i<2;i++){ctx.save();ctx.beginPath();ctx.rect(-w/2+i*w/2,-20*h/128,w/2,42*h/128);ctx.clip();ctx.drawImage(atlas,p.col*128,p.view*128+88,128,40,-w/2,-20*h/128+(i?jitter:-jitter),w,40*h/128);ctx.restore();}
  }else ctx.drawImage(atlas,p.col*128,p.view*128,128,128,-w/2,-108*h/128,w,h);
  ctx.restore();return true;
 }
 function samples(r){
  const list=(trails.get(r)||[]).filter(f=>enabled&&r.scene==='COMBAT'&&r.room===f.room&&!r.ar90&&r.enemies.includes(f.e)&&!f.e.dead&&f.e.hp>0&&r.playtime-f.at>=0&&r.playtime-f.at<.14);
  trails.set(r,list);
  const result=[],n=r.settings?.lowFx?2:5;
  for(const f of list){
   const dir=(Math.round((Math.PI/2-f.angle)/(Math.PI/4))+8)%8;
   for(let i=0;i<n;i++){
    const start=i/(n-1)*.056,age=r.playtime-f.at-start;
    if(age<0||age>=.084)continue;
    const t=(i+1)/(n+1),peak=.15+.4*i/(n-1);
    result.push({col:f.col,dir,view:dir>4?8-dir:dir,flip:dir>4,x:Math.round(f.x+(f.x1-f.x)*t),y:Math.round(f.y+(f.y1-f.y)*t),alpha:peak+( .15-peak)*age/.084});
   }
  }
  return result;
 }
 function tinted(col){
  if(tints.has(col))return tints.get(col);
  const c=document.createElement('canvas');c.width=768;c.height=640;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(atlas,0,0);
  g.globalCompositeOperation='source-atop';g.globalAlpha=.14;g.fillStyle=col===0?'#F5D098':'#F3CD74';g.fillRect(0,0,768,640);
  tints.set(col,c);return c;
 }
 function drawTrails(ctx,r){
  const poses=samples(r);
  if(!atlas.complete||atlas.naturalWidth!==768||atlas.naturalHeight!==640)return;
  for(const p of poses){
   const i=p.col===0?0:4,w=Math.round(AR97_CAMPAIGN_ART.heights[r.room]*128/AR97_CAMPAIGN_ART_METRICS[i][p.dir][0]);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=p.alpha;
   ctx.translate(p.x,p.y);if(p.flip)ctx.scale(-1,1);
   ctx.drawImage(tinted(p.col),p.col*128,p.view*128,128,128,-Math.round(w/2),-Math.round(108*w/128),w,w);
   ctx.restore();
  }
 }
 return {pose,column,draw,prepare,enabled,atlas,samples,drawTrails};
})();
