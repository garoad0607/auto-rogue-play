// AR-99 map completeness (isolation only): themed edge decor, dedicated rift/tower floors.
// Render + footprint collision only. Combat numbers, hit rules, spawn logic and saves are untouched.
// Art: Runway stills (prop sheets cropped locally + rift/tower floor bases) under ./ar99-art/. The old procedural drawing stays as the fallback
// while an asset is loading or missing, so a slow/failed download never leaves a black floor. Results are cached in a small offscreen pool.
const AR99_MAP=(()=>{
 const LO=64,HI=896,INSET=80,S=1.5;     // play area; footprints sit >=80px off the wall so edge-spawn lanes (y/x=74..886) stay free; art is drawn at S x
 const RIFT=['hall','nest','altar','gate'];
 const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 // ---- decor kinds: footprint w x h (collision), lift = how far the picture rises above the footprint ----
 const px=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const shade=(c,x,y,w,h)=>{c.fillStyle='rgba(6,8,16,.38)';c.fillRect(x+5,y+h-4,w,8);};
 const KINDS={
  lantern:{w:26,h:22,lift:24,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+2,y+h-8,w-4,8);px(c,p.base,x+5,y+h-14,w-10,6);px(c,p.base,x+9,y-4,8,h-10);px(c,p.light,x+9,y-4,3,h-10);px(c,p.base,x+3,y-12,w-6,8);px(c,p.dark,x+6,y-16,w-12,5);px(c,p.glow,x+9,y-9,8,4);}},
  rubble:{w:34,h:20,lift:10,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+8,w,h-8);px(c,p.base,x+3,y+2,13,h-4);px(c,p.base,x+17,y+5,14,h-7);px(c,p.light,x+5,y+2,8,3);px(c,p.light,x+19,y+5,8,2);}},
  mossStone:{w:30,h:22,lift:14,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+6,w,h-6);px(c,p.base,x+2,y-2,w-4,h-4);px(c,p.light,x+4,y-2,w-14,3);px(c,p.accent,x+2,y-3,w-8,4);px(c,p.accent,x+6,y+4,5,4);}},
  pillarStub:{w:30,h:24,lift:28,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-8,w,8);px(c,p.base,x+3,y-14,w-6,h-2);px(c,p.light,x+4,y-14,5,h-2);px(c,p.dark,x+w-9,y-14,6,h-2);px(c,p.base,x+1,y-18,w-2,5);px(c,p.dark,x+8,y-12,8,3);}},
  chainPost:{w:20,h:18,lift:26,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+2,y+h-6,w-4,6);px(c,p.base,x+7,y-8,6,h);px(c,p.light,x+7,y-8,2,h);px(c,p.base,x+4,y-12,12,5);for(let i=0;i<4;i++)px(c,i%2?p.light:p.dark,x+13+i*3,y-6+i*2,4,3);}},
  crate:{w:30,h:22,lift:14,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y-4,w,h+4);px(c,p.base,x+2,y-2,w-4,h);px(c,p.light,x+2,y-2,w-4,3);px(c,p.dark,x+w/2-1,y-2,3,h);px(c,p.accent,x+w/2-4,y+h/2-3,8,5);}},
  bookStack:{w:28,h:20,lift:16,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-6,w,6);px(c,p.base,x+1,y+h-12,w-2,6);px(c,p.accent,x+3,y+h-18,w-10,6);px(c,p.light,x+5,y+h-18,w-14,2);px(c,p.base,x+8,y+h-24,w-14,6);}},
  shroom:{w:30,h:22,lift:22,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+6,y+4,6,h-4);px(c,p.dark,x+19,y+8,5,h-8);px(c,p.base,x+1,y-8,16,8);px(c,p.light,x+3,y-8,7,3);px(c,p.accent,x+14,y-2,15,7);px(c,p.light,x+17,y-2,6,2);px(c,p.glow,x+6,y-5,2,2);}},
  rootKnot:{w:32,h:20,lift:12,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+8,w,h-8);px(c,p.base,x+2,y+2,10,h-4);px(c,p.base,x+11,y-2,8,h);px(c,p.base,x+19,y+3,11,h-6);px(c,p.light,x+12,y-2,3,8);}},
  banner:{w:20,h:16,lift:34,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+3,y+h-5,w-6,5);px(c,p.base,x+8,y-24,4,h+20);px(c,p.accent,x+12,y-22,10,16);px(c,p.dark,x+12,y-8,10,3);px(c,p.light,x+12,y-22,10,2);}},
  warpStone:{w:30,h:24,lift:22,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-8,w,8);px(c,p.base,x+4,y-10,w-10,h);px(c,p.light,x+5,y-10,6,h);px(c,p.glow,x+13,y-6,2,12);px(c,p.glow,x+15,y+4,2,6);px(c,p.base,x+w-8,y-3,6,h-4);}},
  voidShelf:{w:42,h:18,lift:26,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y-14,w,h+14);px(c,p.base,x+2,y-12,w-4,h+10);for(let i=0;i<5;i++){px(c,i%2?p.accent:p.light,x+4+i*7,y-10,4,8);px(c,i%2?p.light:p.accent,x+6+i*7,y+0,4,8);}px(c,p.dark,x+2,y-2,w-4,2);}},
  eggshell:{w:28,h:20,lift:10,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+2,y+8,w-4,h-8);px(c,p.light,x+3,y+1,11,10);px(c,p.base,x+5,y+3,7,6);px(c,p.light,x+15,y+5,10,8);px(c,p.dark,x+17,y+7,6,4);px(c,p.accent,x+20,y+1,2,6);}},
  feathers:{w:26,h:16,lift:8,draw(c,x,y,w,h,p){shade(c,x,y,w,h);for(let i=0;i<4;i++){px(c,i%2?p.light:p.base,x+2+i*5,y+2+i%2*4,12,3);px(c,p.dark,x+2+i*5,y+5+i%2*4,12,1);}px(c,p.accent,x+8,y+9,10,3);}},
  strawMound:{w:34,h:18,lift:10,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+8,w,h-8);for(let i=0;i<7;i++)px(c,i%2?p.base:p.light,x+2+i*4,y+2+(i%3)*2,9,2);px(c,p.base,x+3,y+7,w-6,4);}},
  altarLamp:{w:24,h:20,lift:26,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+1,y+h-7,w-2,7);px(c,p.base,x+6,y-10,12,h-4);px(c,p.light,x+6,y-10,4,h-4);px(c,p.base,x+2,y-16,w-4,7);px(c,p.dark,x+5,y-20,w-10,5);px(c,p.glow,x+9,y-12,6,5);}},
  offering:{w:40,h:22,lift:14,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x+2,y+8,6,h-8);px(c,p.dark,x+w-8,y+8,6,h-8);px(c,p.base,x,y-4,w,10);px(c,p.light,x,y-4,w,3);px(c,p.accent,x+8,y-9,7,5);px(c,p.glow,x+22,y-10,4,6);px(c,p.dark,x+4,y+6,w-8,3);}},
  sealStone:{w:26,h:24,lift:24,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-8,w,8);px(c,p.base,x+3,y-14,w-6,h+2);px(c,p.light,x+4,y-14,5,h+2);px(c,p.glow,x+9,y-8,8,2);px(c,p.glow,x+12,y-8,2,12);px(c,p.glow,x+9,y+0,8,2);}},
  railing:{w:56,h:14,lift:16,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-5,w,5);px(c,p.base,x,y-8,w,4);px(c,p.light,x,y-8,w,1);for(let i=0;i<5;i++)px(c,p.base,x+2+i*13,y-8,5,h+3);px(c,p.dark,x+4,y-1,w-8,2);}},
  towerPillar:{w:26,h:22,lift:34,draw(c,x,y,w,h,p){shade(c,x,y,w,h);px(c,p.dark,x,y+h-7,w,7);px(c,p.base,x+3,y-24,w-6,h+10);px(c,p.light,x+4,y-24,6,h+10);px(c,p.dark,x+w-9,y-24,6,h+10);px(c,p.base,x,y-28,w,6);px(c,p.light,x,y-28,w,2);}}
 };
 // ---- palettes + per-theme kind lists (muted: never brighter than combat telegraphs) ----
 const PAL={
  shrine:{base:'#4f5b66',light:'#6c7a85',dark:'#2b333d',accent:'#4d6a57',glow:'#c9a864'},
  vault:{base:'#4c4456',light:'#6a6078',dark:'#292431',accent:'#7a5a47',glow:'#a58aca'},
  grove:{base:'#3f5648',light:'#5f7b63',dark:'#25352c',accent:'#6f5a86',glow:'#a6d98a'},
  citadel:{base:'#58505c',light:'#776d7a',dark:'#322d38',accent:'#7d4e44',glow:'#d28a4a'},
  warped:{base:'#4a4863',light:'#6a6788',dark:'#282740',accent:'#5a4a78',glow:'#9d7fe0'},
  void:{base:'#3e3a5e',light:'#5b5784',dark:'#221f3a',accent:'#6f4a86',glow:'#8fb0e8'},
  hall:{base:'#4f5764',light:'#6b7482',dark:'#2a303b',accent:'#5a6475',glow:'#9fb2c9'},
  nest:{base:'#6a5538',light:'#a58f68',dark:'#3c2e21',accent:'#c8bb9d',glow:'#d8c28a'},
  altar:{base:'#4d3d52',light:'#6e5a74',dark:'#2a2030',accent:'#6a3a44',glow:'#e08a5a'},
  gate:{base:'#4a5360',light:'#69747f',dark:'#272d38',accent:'#5a6a82',glow:'#86a7d8'},
  tower:{base:'#4c5266',light:'#6a7290',dark:'#262a3a',accent:'#5a6288',glow:'#b8c4e8'}
 };
 const GROUPS=[
  {n:'shrine',pal:'shrine',kinds:['lantern','mossStone','rubble','mossStone']},
  {n:'vault',pal:'vault',kinds:['bookStack','crate','chainPost','bookStack']},
  {n:'grove',pal:'grove',kinds:['shroom','rootKnot','shroom','mossStone']},
  {n:'citadel',pal:'citadel',kinds:['banner','chainPost','rootKnot','pillarStub']},
  {n:'warped',pal:'warped',kinds:['warpStone','lantern','rubble','warpStone']},
  {n:'void',pal:'void',kinds:['voidShelf','bookStack','warpStone','voidShelf']}
 ];
 const RIFT_KINDS={hall:['pillarStub','chainPost','rubble'],nest:['eggshell','feathers','strawMound','eggshell'],altar:['altarLamp','offering','altarLamp','rubble'],gate:['sealStone','chainPost','sealStone','rubble']};
 const TOWER_KINDS=['railing','towerPillar','railing','towerPillar'];
 // ---- generated art (lazy per theme; ART.ver changes whenever a new image arrives so cached canvases re-render once) ----
 const SHEETS={shrine:['lantern','rubble','mossStone'],vault:['bookStack','crate','chainPost'],grove:['shroom','rootKnot','mossStone'],citadel:['banner','chainPost','rootKnot','pillarStub'],warped:['warpStone','lantern','rubble'],void:['voidShelf','bookStack','warpStone'],hall:['pillarStub','chainPost','rubble'],nest:['eggshell','feathers','strawMound'],altar:['altarLamp','offering','rubble'],gate:['sealStone','chainPost','rubble'],tower:['railing','towerPillar']};
 const ART=(()=>{
  let base='harpy/ar99-art/';
  try{const src=document.currentScript&&document.currentScript.src;if(src)base=src.replace(/[^\/?#]*(\?.*)?$/,'')+'ar99-art/';}catch(e){}
  const imgs={},asked={};let ver=0;
  const get=n=>{if(!imgs[n]){const im=new Image();im.onload=()=>{ver++;};im.onerror=()=>{im._bad=true;};im.src=base+n+'.png';imgs[n]=im;}return imgs[n];};
  const ok=im=>im&&im.complete&&im.naturalWidth>0&&!im._bad;
  return {
   get ver(){return ver;},
   need(sheet,floor){if(asked[sheet+'|'+floor])return;asked[sheet+'|'+floor]=1;(SHEETS[sheet]||[]).forEach(k=>get(sheet+'-'+k));if(floor)get('floor-'+floor);},
   sprite(sheet,kind){const im=imgs[sheet+'-'+kind];return ok(im)?im:null;},
   floor(id){const im=imgs['floor-'+id];return ok(im)?im:null;}
  };
 })();
 // ---- theme + layout ----
 function themeOf(run){
  if(!run)return null;
  const k=run.ar90?.k;
  if(RIFT.includes(k))return {kind:'rift',id:k,room:run.room,stage:run.ar90.stage||1,key:'rift:'+k+':'+(run.ar90.stage||1)};
  if(run.mode==='tower'&&run.towerPlan){const f=run.towerPlan.floor|0;return {kind:'tower',id:'tower',room:run.room,floor:f,key:'tower:'+f+':'+run.room};}
  if(typeof run.room!=='number'||run.room<0||run.room>=18)return null;
  return {kind:'camp',id:'camp'+run.room,room:run.room,key:'camp:'+run.room};
 }
 const KEEP_OUT=[[480,305,150],[480,480,170]]; // fixed boss spawn + hero start lane; edge decor never needs these
 // Rooms whose boss summons adds at room12Point(boss + 160 toward centre, +-0.65rad) without a collision check.
 // Decor is only kept where no reachable boss position can drop an add on it (spawn logic stays untouched).
 const summonRoom=t=>t.kind==='camp'?t.room===11:t.kind==='rift'?t.stage===3:t.room===11;
 function summonSafe(o){
  if(typeof room12Point!=='function')return true;
  const R=(typeof CONFIG!=='undefined'&&CONFIG.foes?.RIFT_WARDEN_R12?.radius)||52,rad=(typeof CONFIG!=='undefined'&&CONFIG.foes?.RIFT_SUMMON_R12?.radius)||17;
  for(let bx=LO+R;bx<=HI-R;bx+=10)for(let by=LO+R;by<=HI-R;by+=10){
   const open=Math.atan2(480-by,480-bx);
   for(const sg of [-1,1]){const pt=room12Point(bx+Math.cos(open+sg*.65)*160,by+Math.sin(open+sg*.65)*160,24);
    const cx=Math.max(o.x,Math.min(pt.x,o.x+o.w)),cy=Math.max(o.y,Math.min(pt.y,o.y+o.h));
    if(Math.hypot(pt.x-cx,pt.y-cy)<rad+6)return false;}
  }
  return true;
 }
 const overlaps=(a,b,g)=>a.x<b.x+b.w+g&&a.x+a.w+g>b.x&&a.y<b.y+b.h+g&&a.y+a.h+g>b.y;
 const layouts=new Map();
 function layout(t){
  if(layouts.has(t.key))return layouts.get(t.key);
  let kinds,pal,count,seed;
  if(t.kind==='camp'){const g=GROUPS[Math.floor(t.room/3)];kinds=g.kinds;pal=PAL[g.pal];count=7+(t.room%3);seed=t.room*131+17;}
  else if(t.kind==='rift'){if(t.id==='hall'&&t.stage===2){layouts.set(t.key,{items:[],pal:PAL.hall});return layouts.get(t.key);}kinds=RIFT_KINDS[t.id];pal=PAL[t.id];count=8;seed=RIFT.indexOf(t.id)*977+t.stage*13+5;}
  else{kinds=TOWER_KINDS;pal=PAL.tower;count=8;seed=7001+(t.floor%5);}
  const rnd=mulberry(seed),items=[],avoid=((typeof ROOM_BLOCKS!=='undefined'&&t.kind!=='rift'&&ROOM_BLOCKS[t.room])||[]).slice();
  for(let tries=0;items.length<count&&tries<900;tries++){
   const side=tries%4,k=kinds[Math.floor(rnd()*kinds.length)],s={w:KINDS[k].w*S,h:KINDS[k].h*S},f=.06+rnd()*.88;
   const o={k,side,w:Math.round(s.w),h:Math.round(s.h),seed:Math.floor(rnd()*1e6)};
   // Along-edge range excludes the 80px corner squares, so no footprint intrudes into the neighbouring side's spawn lane.
   if(side===0){o.x=LO+INSET+f*(HI-LO-2*INSET-s.w);o.y=LO+INSET;}
   else if(side===2){o.x=LO+INSET+f*(HI-LO-2*INSET-s.w);o.y=HI-INSET-s.h;}
   else if(side===1){o.x=HI-INSET-s.w;o.y=LO+INSET+f*(HI-LO-2*INSET-s.h);}
   else{o.x=LO+INSET;o.y=LO+INSET+f*(HI-LO-2*INSET-s.h);}
   o.x=Math.round(o.x);o.y=Math.round(o.y);
   if(items.some(i=>overlaps(o,i,56))||avoid.some(b=>overlaps(o,b,44)))continue;
   if(KEEP_OUT.some(([x,y,r])=>Math.hypot(o.x+o.w/2-x,o.y+o.h/2-y)<r))continue;
   if(summonRoom(t)&&!summonSafe(o))continue;
   items.push(o);
  }
  const res={items,pal};layouts.set(t.key,res);return res;
 }
 // ---- dedicated rift / tower floors ----
 const hash=(x,y)=>((x*73856093)^(y*19349663))>>>0;
 function speckle(c,col,x0,y0,x1,y1,step,chance,seed){c.fillStyle=col;for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step)if((hash(x+seed,y)%100)<chance)c.fillRect(x,y,2,2);}
 function floorHall(c){
  const fa=ART.floor('hall');if(fa){c.drawImage(fa,LO,LO,832,832);return;}
  px(c,'#1f2630',LO,LO,832,832);
  for(let r=0,y=LO;y<HI;r++,y+=104){const off=(r%2)*104;for(let x=LO-off;x<HI;x+=208){const sx=Math.max(LO,x+2),ex=Math.min(HI,x+206);if(ex<=sx)continue;px(c,(r+Math.floor(x/208))%3?'#253041':'#222b39',sx,y+2,ex-sx,100);px(c,'#2d394b',sx,y+2,ex-sx,2);px(c,'#161c25',sx,y+100,ex-sx,2);}}
  for(const x of [100,860])for(let y=LO+80;y<HI;y+=192){px(c,'#171d27',x-22,y-12,44,26);px(c,'#2b3544',x-18,y-14,36,4);} // pillar marks along both walls
  px(c,'#27313f',380,LO,200,832);px(c,'#1c2430',378,LO,2,832);px(c,'#1c2430',580,LO,2,832); // faint nave runner
  speckle(c,'#18202b',LO,LO,HI,HI,12,7,3);
 }
 function floorNest(c){
  const fa=ART.floor('nest');if(fa){c.drawImage(fa,LO,LO,832,832);return;}
  px(c,'#3b3025',LO,LO,832,832);
  speckle(c,'#2f261d',LO,LO,HI,HI,6,16,11);speckle(c,'#4a3d2e',LO,LO,HI,HI,10,10,29);
  for(let i=0;i<150;i++){const a=hash(i,5)%1000/1000,b=hash(i,9)%1000/1000,x=LO+a*832,y=LO+b*832,d=Math.min(x-LO,HI-x,y-LO,HI-y);if(d>150)continue; // straw only near the rim
   px(c,i%2?'#85693a':'#6b5532',x,y,12,2);px(c,'#2a2118',x+1,y+2,12,1);}
  for(let i=0;i<22;i++){const a=hash(i,31)%1000/1000,b=hash(i,37)%1000/1000,x=LO+a*832,y=LO+b*832,d=Math.min(x-LO,HI-x,y-LO,HI-y);if(d>110)continue;px(c,'#b9ad92',x,y,7,4);px(c,'#8e8268',x+1,y+3,6,2);} // small shell shards, flat on the floor
 }
 function floorAltar(c){
  const fa=ART.floor('altar');if(fa){c.drawImage(fa,LO,LO,832,832);return;}
  px(c,'#271f2d',LO,LO,832,832);
  for(let y=LO;y<HI;y+=104)for(let x=LO;x<HI;x+=104){px(c,((x+y)/104)%2?'#2d2434':'#292030',x+2,y+2,100,100);px(c,'#372c3f',x+2,y+2,100,2);px(c,'#18121d',x+2,y+100,100,2);}
  c.save();c.strokeStyle='rgba(176,150,196,.13)';c.lineWidth=3;c.setLineDash([46,22]);c.beginPath();c.arc(480,480,372,0,Math.PI*2);c.stroke(); // broken outer ring only: no filled disc, nothing that reads as an attack zone
  c.setLineDash([]);c.lineWidth=2;for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8,x=480+Math.cos(a)*372,y=480+Math.sin(a)*372;c.beginPath();c.moveTo(x-7,y);c.lineTo(x,y-9);c.lineTo(x+7,y);c.lineTo(x,y+9);c.closePath();c.stroke();}
  c.restore();
 }
 function floorGate(c){
  const fa=ART.floor('gate');if(fa){c.drawImage(fa,LO,LO,832,832);return;}
  px(c,'#232a34',LO,LO,832,832);
  for(let y=LO;y<HI;y+=96)for(let x=LO;x<HI;x+=128){const o=((y-LO)/96)%2?64:0,sx=Math.max(LO,x-o);px(c,'#29313c',sx+2,y+2,Math.min(124,HI-sx-2),92);}
  px(c,'#2d3744',372,LO,216,832);for(let y=LO;y<HI;y+=96){px(c,'#344050',374,y+2,212,90);px(c,'#222a35',374,y+92,212,3);} // approach slabs lead north to the gate
  px(c,'#1a2029',368,LO,4,832);px(c,'#1a2029',588,LO,4,832);
  px(c,'#1d232d',392,LO,176,6);px(c,'#2f3a4a',382,LO+6,196,30); // lintel + threshold under the wall
  for(const x of [382,552])px(c,'#3a4658',x,LO+6,26,30);
  for(const [x,y] of [[96,360],[96,600],[832,360],[832,600]]){px(c,'#1b222c',x-10,y-10,20,20);px(c,'#35465d',x-6,y-1,12,2);px(c,'#35465d',x-1,y-6,2,12);} // seal marks by the walls
 }
 function floorTower(c,t){
  px(c,'#1b1e2b',LO,LO,832,832);
  const fa=ART.floor('tower');
  c.save();c.beginPath();c.arc(480,480,436,0,Math.PI*2);c.clip();px(c,'#272b3b',LO,LO,832,832);
  if(fa)c.drawImage(fa,LO,LO,832,832);
  else for(const [r0,r1,n] of [[0,150,12],[150,270,18],[270,372,24],[372,436,36]]){
   for(let i=0;i<n;i++){const a=i*Math.PI*2/n+(r0%2)*.05;c.strokeStyle='#1a1d29';c.lineWidth=3;c.beginPath();c.moveTo(480+Math.cos(a)*r0,480+Math.sin(a)*r0);c.lineTo(480+Math.cos(a)*r1,480+Math.sin(a)*r1);c.stroke();}
   if(r0){c.strokeStyle='#1a1d29';c.lineWidth=4;c.beginPath();c.arc(480,480,r0,0,Math.PI*2);c.stroke();c.strokeStyle='#343a50';c.lineWidth=1;c.beginPath();c.arc(480,480,r0+4,0,Math.PI*2);c.stroke();}
  }
  if(!fa){c.strokeStyle='#394060';c.lineWidth=6;c.beginPath();c.arc(480,480,424,0,Math.PI*2);c.stroke();} // outer ring
  c.restore();
  if(!fa)speckle(c,'#202433',LO,LO,HI,HI,14,5,17);
  const fl=t.floor|0;if(fl>0){c.save();c.font='bold 46px system-ui';c.textAlign='center';c.fillStyle='rgba(0,0,0,.35)';c.fillText(fl+'층',482,182);c.fillStyle='rgba(150,162,200,.22)';c.fillText(fl+'층',480,180);c.restore();}
 }
 // ---- cached offscreen render (floor overlay + decor) ----
 const pool=[];const MAX_POOL=3;
 // ---- campaign floors (AR-99 follow-up): 5 theme bases, per-room variation key = row of CAMP_FLOOR (flip / retint / edge wear) ----
 // b = ./ar99-art/floor-<b>.png (shrine = approved shrine sample, prop-free slabs; others = Runway theme bases). Rooms 1-3 are the shrine base unmodified.
 const CAMP_FLOOR=[
  {b:'shrine'},{b:'shrine'},{b:'shrine'},
  {b:'vault',dust:'t'},{b:'vault',fx:1,dust:'b'},{b:'vault',fy:1,hue:'rgb(70,84,130)',ha:.3,dark:.12,flat:1},
  {b:'grove',myc:1},{b:'grove',fx:1,fy:1,root:1},{b:'grove',fx:1,hue:'rgb(108,72,62)',ha:.75},
  {b:'citadel',hue:'rgb(52,78,150)',ha:.55},{b:'citadel',fx:1,hue:'rgb(112,100,130)',ha:.6,fault:1},{b:'citadel',fy:1,hue:'rgb(112,100,130)',ha:.6,flat:1},
  {b:'shrine',fx:1,chip:1,dark:.24},{b:'shrine',fy:1,hue:'rgb(110,92,150)',ha:.16,chip:1,vio:1,dark:.24},{b:'shrine',fx:1,fy:1,chip:2,flat:1,dark:.3},
  {b:'void',dust:'lr'},{b:'void',fx:1,dust:'tb',paper:1},{b:'void',fy:1,dark:.18,flat:1}
 ];
 const FLAT={shrine:'74,86,100',vault:'80,78,102',citadel:'64,72,96',void:'40,44,66',grove:'70,84,86'};
 function campFloor(c,room){
  const V=CAMP_FLOOR[room];if(!V)return false;const fa=ART.floor(V.b);if(!fa)return false;
  c.save();c.translate(LO+(V.fx?832:0),LO+(V.fy?832:0));c.scale(V.fx?-1:1,V.fy?-1:1);c.drawImage(fa,0,0,832,832);c.restore();
  if(V.hue){c.save();c.globalCompositeOperation='color';c.globalAlpha=V.ha||.5;c.fillStyle=V.hue;c.fillRect(LO,LO,832,832);c.restore();}
  if(V.dark){c.fillStyle='rgba(6,8,16,'+V.dark+')';c.fillRect(LO,LO,832,832);}
  if(V.flat){const g=c.createRadialGradient(480,480,50,480,480,340);g.addColorStop(0,'rgba('+(FLAT[V.b]||'60,60,80')+',.3)');g.addColorStop(1,'rgba('+(FLAT[V.b]||'60,60,80')+',0)');c.fillStyle=g;c.fillRect(LO,LO,832,832);}
  // edge-only wear: hash-scattered marks, denser toward the wall, never in the middle
  const edge=(sides,col,depth,chance,seed,w,h)=>{c.fillStyle=col;for(const sd of sides)for(let a=LO;a<HI;a+=5)for(let d=0;d<depth;d+=5){const hv=hash(a*7+seed,d*13+sd.charCodeAt(0));if(hv%100<chance*(1-d/depth)){const x=sd==='l'?LO+d:sd==='r'?HI-d-w:a,y=sd==='t'?LO+d:sd==='b'?HI-d-h:a;c.fillRect(x,y,w,h);}}};
  const rm=V.dust||'';
  if(V.dust)edge(rm==='lr'?'lr':rm==='tb'?'tb':rm,V.b==='void'?'rgba(120,122,170,.22)':'rgba(196,186,206,.30)',64,V.b==='void'?13:24,41,3,2);
  if(V.paper)edge('lrtb','rgba(206,196,170,.42)',56,9,77,6,3);
  if(V.myc)edge('lrtb','rgba(150,160,112,.38)',60,15,19,3,2);
  if(V.root){c.fillStyle='rgba(52,40,30,.85)';for(const sd of 'lrtb')for(let a=LO+40;a<HI-40;a+=46){const hv=hash(a,sd.charCodeAt(0)*5);if(hv%100>55)continue;const len=18+hv%34;let u=a,v=0;for(let i=0;i<len;i+=3){const jit=((hash(i,a)%3)-1)*2;u+=jit;const x=sd==='l'?LO+i:sd==='r'?HI-i-3:u,y=sd==='t'?LO+i:sd==='b'?HI-i-3:u;c.fillRect(x,y,3,3);}}}
  if(V.chip){edge('lr','rgba(150,160,172,.62)',80+(V.chip>1?20:0),V.chip>1?20:16,5,5,3);edge('lr','rgba(26,32,42,.60)',80+(V.chip>1?20:0),V.chip>1?16:11,9,4,3);}
  if(V.vio){c.fillStyle='rgba(120,92,172,.5)';for(const sd of 'lr')for(let k=0;k<3;k++){let y=LO+110+k*230,x=sd==='l'?LO+6:HI-6;for(let i=0;i<9;i++){c.fillRect(x,y,2,2);x+=(sd==='l'?1:-1)*(3+(hash(k,i)%3));y+=3+(hash(i,k)%3);}}}
  if(V.fault){for(const sd of 'lrtb')for(let a=LO;a<HI;a+=44){if(hash(a,sd.charCodeAt(0)*3)%100>66)continue;const len=Math.min(44,HI-a),x=sd==='l'?LO+66:sd==='r'?HI-68:a,y=sd==='t'?LO+66:sd==='b'?HI-68:a,hz=sd==='t'||sd==='b';c.fillStyle='rgba(10,12,24,.5)';c.fillRect(x,y,hz?len:2,hz?2:len);c.fillStyle='rgba(150,140,180,.22)';c.fillRect(hz?x:x+(sd==='l'?2:-2),hz?y+(sd==='t'?2:-2):y,hz?len:2,hz?2:len);}}
  return true;
 }
 const sheetOf=t=>t.kind==='camp'?GROUPS[Math.floor(t.room/3)].n:t.kind==='rift'?t.id:'tower';
 // sprite sits inside its collision footprint (never wider), one short contact shadow, bottom edge on the footprint bottom
 function drawItem(c,o,L,sheet){
  const K=KINDS[o.k],img=ART.sprite(sheet,o.k);
  if(!img){c.save();c.translate(o.x,o.y);c.scale(S,S);K.draw(c,0,0,K.w,K.h,L.pal);c.restore();return;}
  let w=o.w,h=w*img.naturalHeight/img.naturalWidth;const maxH=(K.lift+K.h)*S*1.15;
  if(h>maxH){h=maxH;w=h*img.naturalWidth/img.naturalHeight;}
  const cx=o.x+o.w/2,by=o.y+o.h-1;
  c.fillStyle='rgba(6,8,16,.34)';c.beginPath();c.ellipse(cx+2,by-o.h*.14,w*.46,Math.max(3,o.h*.2),0,0,Math.PI*2);c.fill();
  c.imageSmoothingQuality='high';c.drawImage(img,cx-w/2,by-h,w,h);
 }
 // campaign floor layer (own cached canvas; drawn where the original floor art is drawn, so wall details painted after it stay visible)
 const fpool=[];
 const floorReady=t=>t&&t.kind==='camp'&&!!ART.floor((CAMP_FLOOR[t.room]||{}).b);
 function renderFloor(t){
  ART.need(sheetOf(t),(CAMP_FLOOR[t.room]||{}).b);
  const hit=fpool.findIndex(e=>e.key===t.key);let cv;
  if(hit>=0){const e=fpool.splice(hit,1)[0];if(e.av===ART.ver){fpool.push(e);return e.cv;}cv=e.cv;}
  else cv=fpool.length>=MAX_POOL?fpool.shift().cv:document.createElement('canvas');
  const av=ART.ver;cv.width=cv.height=960;const c=cv.getContext('2d');c.clearRect(0,0,960,960);c.save();c.beginPath();c.rect(LO,LO,832,832);c.clip();
  campFloor(c,t.room);rimShade(c);c.restore();fpool.push({key:t.key,cv,av});return cv;
 }
 function rimShade(c){for(const [x0,y0,x1,y1,gx0,gy0,gx1,gy1] of [[LO,LO,HI,LO+150,0,LO,0,LO+150],[LO,HI-150,HI,HI,0,HI,0,HI-150],[LO,LO,LO+150,HI,LO,0,LO+150,0],[HI-150,LO,HI,HI,HI,0,HI-150,0]]){const g=c.createLinearGradient(gx0,gy0,gx1,gy1);g.addColorStop(0,'rgba(6,8,16,.30)');g.addColorStop(1,'rgba(6,8,16,0)');c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);}}
 // original floor pictures (skipped while the campaign floor art is active; wall/decal/window pictures are kept)
 let floorImgs=null;
 function floorSet(){if(floorImgs)return floorImgs;const set=new Set();
  try{for(const im of [AR29_R01_FLOOR,AR29_R02_FLOOR,AR29_R03_FLOOR,AR29_R04_FLOOR,AR29_R05_FLOOR,AR29_R06_FLOOR,AR29_R07_FLOOR,AR29_R08_FLOOR,AR29_R09_FLOOR,AR29_R10_FLOOR,AR29_R12_FLOOR,AR29_R13_FLOOR,AR29_R14_FLOOR,AR29_R17_FLOOR,AR29_R18_FLOOR])if(im)set.add(im);}catch(e){}
  try{for(const [k,v] of Object.entries(AR29_ASSET_REVIEW))if(/^floor\d+$/.test(k))set.add(v);}catch(e){}
  try{for(const [k,v] of Object.entries(AR29_FINISH_IMAGES))if(/^f\d+$/.test(k)||k==='r11Dedicated')set.add(v);}catch(e){}
  return floorImgs=set;}
 const noFloor=ctx=>{const S0=floorSet();return new Proxy(ctx,{get(t,k){const v=t[k];if(typeof v!=='function')return v;if(k==='drawImage')return function(...a){if(S0.has(a[0]))return;return v.apply(t,a);};return v.bind(t);},set(t,k,v){t[k]=v;return true;}});};
 function render(t){
  const sheet=sheetOf(t);ART.need(sheet,t.kind==='camp'?(CAMP_FLOOR[t.room]||{}).b:t.id);
  const hit=pool.findIndex(e=>e.key===t.key);let cv;
  if(hit>=0){const e=pool.splice(hit,1)[0];if(e.av===ART.ver){pool.push(e);return e.cv;}cv=e.cv;}
  else cv=pool.length>=MAX_POOL?pool.shift().cv:document.createElement('canvas');
  const av=ART.ver;cv.width=cv.height=960;
  const c=cv.getContext('2d');c.clearRect(0,0,960,960);c.save();c.beginPath();c.rect(LO,LO,832,832);c.clip();
  if(t.kind==='rift'){({hall:floorHall,nest:floorNest,altar:floorAltar,gate:floorGate})[t.id](c);}
  else if(t.kind==='tower')floorTower(c,t);
  else{ // campaign: dedicated floor when its art is loaded (else the original floor shows through); a soft rim shade keeps the middle brightest
   if(!floorReady(t))rimShade(c);
  }
  const L=layout(t);
  for(const o of [...L.items].sort((a,b)=>a.y-b.y))drawItem(c,o,L,sheet);
  c.restore();pool.push({key:t.key,cv,av});return cv;
 }
 // ---- hooks (wrap, never replace logic) ----
 let current=null;
 const basePaint=paintWorld;
 paintWorld=function(ctx,run){const old=current;current=run;try{return basePaint.apply(this,arguments);}finally{current=old;}};
 const baseReview=ar29PaintReview,baseFinish=ar29PaintFinish;
 // Review draws the per-room floor picture (+ wall/decal pictures); Finish draws the rooms 1/8/10/11/18 pictures. With the new campaign floor ready,
 // the new floor goes where the old one was and only the old *floor* pictures are skipped, so book walls, chests, windows and decals still show.
 ar29PaintReview=function(ctx,room){
  const t=themeOf(current);
  if(floorReady(t)){try{ctx.drawImage(renderFloor(t),0,0);return baseReview.call(this,noFloor(ctx),room);}catch(e){}}
  return baseReview.apply(this,arguments);
 };
 ar29PaintFinish=function(ctx,room){
  const t=themeOf(current),ok=floorReady(t);
  if(ok){try{baseFinish.call(this,noFloor(ctx),room);if(room===17){ctx.save();ctx.beginPath();ctx.rect(555,67,53,25);ctx.clip();ctx.drawImage(renderFloor(t),0,0);ctx.restore();}}catch(e){baseFinish.apply(this,arguments);}}
  else baseFinish.apply(this,arguments);
  if(!t)return;
  try{ctx.drawImage(render(t),0,0);}catch(e){}
 };
 const baseBlocks=movementBlocks;let lastBase=null,lastKey=null,merged=null;
 movementBlocks=function(run){
  const blocks=baseBlocks.apply(this,arguments),t=themeOf(run);
  if(!t)return blocks;
  const items=layout(t).items;if(!items.length)return blocks;
  if(lastBase===blocks&&lastKey===t.key&&merged)return merged;
  merged=[...blocks,...items];lastBase=blocks;lastKey=t.key;return merged;
 };
 return {themeOf,layout,KINDS,render:t=>render(t)};
})();
