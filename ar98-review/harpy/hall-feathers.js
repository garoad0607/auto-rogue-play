/* Isolated Corridor boss experiment. Mechanics and art are independent. */
const HALL_FEATHERS=(()=>{
 const slow=new URLSearchParams(location.search).get('speed')==='original';
 const previous=slow||new URLSearchParams(location.search).get('tune')==='previous';
 const t={warn:.96,flight:slow?.48:previous?.32:.20,turn:.42,back:slow?.56:previous?.36:.46,recover:.48};
 const T={out:t.warn,hold:t.warn+t.flight,back:t.warn+t.flight+t.turn,end:t.warn+t.flight+t.turn+t.back};
 const finish=T.end+t.recover;
 const radius=9, heroRadius=15, bounds=[80,880], maxRange=320, startRange=78;
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 // Same eased position for drawing and swept hits; return starts deliberately slower.
 const progress=(elapsed,lo,hi,back)=>{
  const u=clamp((elapsed-lo)/(hi-lo),0,1);
  if(previous)return back?1-u:u;
  return back?1-u*(.74+.26*u):1-Math.pow(1-u,1.30);
 };
 const at=(l,f)=>({x:l.x0+(l.x1-l.x0)*f,y:l.y0+(l.y1-l.y0)*f});
 function distance2(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,v=dx*dx+dy*dy;
  const f=v?clamp(((px-ax)*dx+(py-ay)*dy)/v,0,1):0;
  return (px-ax-f*dx)**2+(py-ay-f*dy)**2;
 }
 function start(e,hero,blocked,damage){
  const x=e.x,y=e.y;
  const a=Math.atan2(hero.y-y,hero.x-x);
  let lanes=[0,-.47,.47].map(a0=>{
   const angle=a+a0,dx=Math.cos(angle),dy=Math.sin(angle);
   const off=(x,n)=>n>1e-8?(bounds[1]-x)/n:n< -1e-8?(bounds[0]-x)/n:Infinity;
   let range=Math.min(maxRange,off(x,dx),off(y,dy));
   for(let d=startRange;d<range;d+=8){
    if(blocked(x+dx*d,y+dy*d)){range=d-8;break;}
   }
   if(range<startRange+20)return null;
   return {x0:x+dx*startRange,y0:y+dy*startRange,x1:x+dx*range,y1:y+dy*range,angle};
  }).filter(Boolean);
  const safe=(x0,y0,bundle)=>!blocked(x0,y0)&&x0>=bounds[0]&&x0<=bounds[1]&&y0>=bounds[0]&&y0<=bounds[1]&&
   bundle.every(l=>distance2(x0,y0,l.x0,l.y0,l.x1,l.y1)>(heroRadius+radius+3)**2);
  const reachable=bundle=>{
   for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    for(const r of [32,54,78]){
     const px=hero.x+r*Math.cos(angle),py=hero.y+r*Math.sin(angle);
     if(safe(px,py,bundle)&&[.33,.66].every(f=>!blocked(hero.x+(px-hero.x)*f,hero.y+(py-hero.y)*f)))return true;
    }
   }
   return false;
  };
  while(lanes.length&&!reachable(lanes))lanes.pop();
  return {kind:'returnFeather',elapsed:0,lanes,damage,hit:false,unitId:e.id,x,y};
 }
 function phase(elapsed){
  return elapsed<T.out?'warn':elapsed<T.hold?'out':elapsed<T.back?'turn':elapsed<T.end?'back':'recover';
 }
 function step(s,hero,dt,hit){
  const from=s.elapsed,to=Math.min(finish,from+dt);
  s.elapsed=to;
  if(!s.hit){
   for(const [lo,hi,invert] of [[T.out,T.hold,false],[T.back,T.end,true]]){
    if(to<=lo||from>=hi)continue;
    const f=x=>progress(x,lo,hi,invert);
    if(s.lanes.some(l=>{
     const a=at(l,f(from)),b=at(l,f(to));
     return distance2(hero.x,hero.y,a.x,a.y,b.x,b.y)<=(heroRadius+radius)**2;
    })){s.hit=true;hit(s.damage);break;}
   }
  }
  return to>=finish-1e-8;
 }
 // Two cached hand-drawn pixel feathers; the quill points backward, the tapered tip faces travel.
 const lines=[
  '.................ooo..',
  '.............ooooHHo..',
  '..........oooMLLHHHo..',
  '.......oooMMLLLHHLoo..',
  '....oooMMLLMLHHLLoo...',
  '.ooSSSSSSSSSSLHoo.....',
  '....ooMMDDDMLHoo......',
  '......ooDDDMLoo.......',
  '........ooDoo.........',
  '..........oo..........'
 ];
 const sprites={};
 function feather(returning){
  const key=returning?'back':'out';if(sprites[key])return sprites[key];
  const image=document.createElement('canvas');image.width=22;image.height=10;
  const c=image.getContext('2d');
  const colors=returning?{o:'#132339',D:'#3b6985',M:'#5497ad',L:'#82d0dd',H:'#c1f5ed',S:'#effcf5'}:
   {o:'#2b163c',D:'#674275',M:'#a65f9c',L:'#d68bc9',H:'#f7c6eb',S:'#fff1d7'};
  const shades=HALL_DIRECTIONS?(returning?
   {o:'#19263c',D:'#7896b2',M:'#aac1d6',L:'#d6ecf3',H:'#f2ffff',S:'#ffffff'}:
   {o:'#2a203d',D:'#8c809f',M:'#bcb2ca',L:'#e6dfe9',H:'#fff8fa',S:'#ffffff'}):colors;
  for(let y=0;y<lines.length;y++)for(let x=0;x<lines[y].length;x++)if(shades[lines[y][x]]){
   c.fillStyle=shades[lines[y][x]];c.fillRect(x,y,1,1);
  }
  return sprites[key]=image;
 }
 function draw(ctx,s,lowFx=false){
  if(typeof AR98_DEBUG!=='undefined')AR98_DEBUG.capture(ctx,s);
  const p=phase(s.elapsed);
  if(p==='recover')return;
  const returning=p==='turn'||p==='back';
  ctx.save();
  for(const l of s.lanes){
   ctx.strokeStyle=returning?'#e8f9fd':'#ffc674';ctx.lineWidth=p==='warn'||p==='turn'?3:1.5;
   ctx.globalAlpha=p==='warn'||p==='turn'?.88:.35;ctx.setLineDash(returning?[5,5]:[12,7]);
   ctx.beginPath();ctx.moveTo(l.x0,l.y0);ctx.lineTo(l.x1,l.y1);ctx.stroke();
   ctx.setLineDash([]);ctx.globalAlpha=.98;
   const dir=l.angle+(returning?Math.PI:0);
   const marker=at(l,.61);
   ctx.save();ctx.translate(marker.x,marker.y);ctx.rotate(dir);ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(-7,-6);ctx.lineTo(1,0);ctx.lineTo(-7,6);ctx.stroke();
   if(returning){ctx.beginPath();ctx.moveTo(-14,-6);ctx.lineTo(-6,0);ctx.lineTo(-14,6);ctx.stroke();}
   ctx.restore();
   if(p==='warn')continue;
   const f=p==='out'?progress(s.elapsed,T.out,T.hold,false):p==='turn'?1:progress(s.elapsed,T.back,T.end,true);
   const q=at(l,f);
   if(HALL_POLISH_FX&&HALL_DIRECTIONS&&HALL_STEEL_FX){
    // Length 44px (AR-98 stage 1) with the source art's proportions; hit radius stays 9.
    const cache=draw.ar98Sprites||(draw.ar98Sprites={});
    const fresh=HALL_FX_ART.ready(),key=String(!!fresh)+returning;
    if(!cache[key]){
     const H=fresh?13:20,base=document.createElement('canvas');base.width=176;base.height=H*4;
     const c=base.getContext('2d');c.scale(4,4);c.imageSmoothingEnabled=false;
     if(fresh)HALL_FX_ART.draw(c,'feather',0,0,44,H);
     else{c.drawImage(feather(returning),0,0,44,H);c.globalCompositeOperation='source-in';c.fillStyle='#f7fbff';c.fillRect(0,0,44,H);}
     // Opaque within +-13px of the centre (radius 9 + 4px); tips beyond that at 0.5.
     // One combined mask: each destination-in fill would otherwise erase everything outside its own rect.
     const mask=document.createElement('canvas');mask.width=44;mask.height=H;const m=mask.getContext('2d');
     m.fillStyle='rgba(0,0,0,.5)';m.fillRect(0,0,9,H);m.fillRect(35,0,9,H);m.fillStyle='#000';m.fillRect(9,0,26,H);
     c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0,44,H);
     const ghost=document.createElement('canvas');ghost.width=176;ghost.height=H*4;
     const g=ghost.getContext('2d');g.drawImage(base,0,0);g.globalCompositeOperation='source-in';g.fillStyle=returning?'#bfe6ff':'#ffffff';g.fillRect(0,0,176,H*4);
     cache[key]={base,ghost,H};
    }
    const H=cache[key].H;
    // Quill end leads in both directions (owner request): art is turned a half turn from l.angle.
    const rotation=time=>l.angle+Math.PI+(returning?Math.PI*(1-Math.pow(1-clamp((time-T.hold)/.08,0,1),3)):0);
    const paint=(point,time,img,alpha)=>{ctx.save();ctx.translate(Math.round(point.x),Math.round(point.y));ctx.rotate(rotation(time));ctx.globalAlpha=alpha;const h=img===cache[key].ghost?H*.6:H;ctx.drawImage(img,-22,-h/2,44,h);ctx.restore();};
    for(let k=lowFx?1:3;k>=1;k--){
     const time=Math.max(returning?T.hold:T.out,s.elapsed-.015*k);
     const f0=returning?(time<T.back?1:progress(time,T.back,T.end,true)):progress(time,T.out,T.hold,false);
     paint(at(l,f0),time,cache[key].ghost,[0,.55,.35,.18][k]);
    }
    paint(q,s.elapsed,cache[key].base,1);
    continue;
   }
   ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y));ctx.rotate(dir);
   if(HALL_POLISH_FX){
    ctx.imageSmoothingEnabled=false;
    const w=HALL_DIRECTIONS?38:22,h=HALL_DIRECTIONS?(HALL_STEEL_FX?26:18):10;
    const fresh=HALL_FX_ART.ready();
    if(fresh&&!lowFx&&p!=='turn'){
     ctx.globalAlpha=returning?.60:.69;
     const long=!previous&&!returning;
     HALL_FX_ART.draw(ctx,'streak',long?-62:-46,-4,long?54:38,8);
     ctx.globalAlpha=.98;
    }
    if(fresh)HALL_FX_ART.draw(ctx,'feather',-w/2,-h/2,w,h);
    else ctx.drawImage(feather(returning),-w/2,-h/2,w,h);
    if(!fresh&&!lowFx&&p!=='turn'){
     ctx.fillStyle=returning?'#a6e3eb':'#e9a2d7';
     ctx.globalAlpha=.55;ctx.fillRect(-w/2-5,1,3,2);
     ctx.globalAlpha=.24;ctx.fillRect(-w/2-11,-2,4,1);
    }
   }else{
    ctx.fillStyle='#221331';ctx.fillRect(-12,-4,20,8);
    ctx.fillStyle=returning?'#a4e2e9':'#c67bdf';ctx.fillRect(-8,-5,13,10);
    ctx.fillStyle='#fff5df';ctx.fillRect(-10,-1,22,2);ctx.fillRect(4,-3,5,6);
   }
   ctx.restore();
  }
  ctx.restore();
 }
 return Object.freeze({start,step:new URLSearchParams(location.search).get('ar98debug')==='1'?(s,hero,dt,hit)=>AR98_DEBUG.step(step,s,hero,dt,hit):step,draw,phase,finish,T,
  debugPosition:(s,l,time=s.elapsed)=>at(l,phase(time)==='out'?progress(time,T.out,T.hold,false):phase(time)==='turn'?1:progress(time,T.back,T.end,true))});
})();
