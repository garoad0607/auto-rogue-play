// Render state lives outside simulation entities. No random draws or clock writes.
const AR98_NEST_ART=(()=>{
 const waves=new WeakMap(),deaths=new WeakMap();
 const variant=r=>r.ar90?.k==='gate'?'gate':r.ar90?.stage===3&&r.ar90?.k==='nest'?'queen':'brood';
 // R16d: authored nest sprite (beetle-queen palette); gate variant tinted in a cached copy. Code shell stays as load fallback.
 const art=typeof Image!=='undefined'?Object.assign(new Image(),{src:'./harpy/nest-r16d.png?v=ar98-r16d'}):null,tinted=new Map();
 function sprite(v){
  if(!art?.complete||!art.naturalWidth)return null;if(v!=='gate')return art;
  if(!tinted.has(v)){const o=document.createElement('canvas');o.width=art.naturalWidth;o.height=art.naturalHeight;const t=o.getContext('2d');
   t.drawImage(art,0,0);t.globalCompositeOperation='color';t.globalAlpha=.75;t.fillStyle='#8a5fd0';t.fillRect(0,0,o.width,o.height);
   t.globalCompositeOperation='destination-in';t.globalAlpha=1;t.drawImage(art,0,0);tinted.set(v,o);}
  return tinted.get(v);
 }
 function shell(c,v,flash=0){
  const im=sprite(v);
  if(im){const w=66,h=w*im.height/im.width,s=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;c.drawImage(im,-w/2,10-h,w,h);c.imageSmoothingEnabled=s;
   if(flash>0){c.save();c.globalAlpha*=flash*.8;c.globalCompositeOperation='lighter';c.fillStyle='#ffcf6a';c.beginPath();c.ellipse(0,-30,15,8,0,0,Math.PI*2);c.fill();c.restore();}
   return;}
  const gate=v==='gate',queen=v==='queen';
  c.fillStyle='#080b16aa';c.beginPath();c.ellipse(0,3,25,8,0,0,Math.PI*2);c.fill();
  const colors=gate?['#392455','#9565c5','#95e7ef']:queen?['#374624','#8b9e45','#dfed98']:['#4e293b','#a5627e','#ecc3ad'];
  for(const [x,y,rx,ry] of [[-14,-12,10,15],[13,-14,11,17],[0,-22,15,23]]){
   c.fillStyle=colors[0];c.beginPath();c.ellipse(x,y,rx+2,ry+2,0,0,Math.PI*2);c.fill();
   c.fillStyle=colors[1];c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
   c.strokeStyle=colors[2];c.lineWidth=2;c.beginPath();c.moveTo(x-4,y-ry+5);c.lineTo(x+2,y-4);c.lineTo(x-3,y+6);c.stroke();
   if(queen){c.fillStyle=colors[0];c.beginPath();c.moveTo(x-rx,y);c.lineTo(x,y-8);c.lineTo(x+rx,y);c.lineTo(x,y+6);c.closePath();c.fill();}
   if(gate){c.strokeRect(x-4,y-5,8,8);}
  }
  if(flash>0){c.globalAlpha*=flash;c.strokeStyle='#fff3d0';c.lineWidth=3;c.beginPath();c.moveTo(-8,-40);c.lineTo(3,-27);c.lineTo(-5,-18);c.lineTo(8,-5);c.stroke();}
 }
 function draw(c,r,e){
  const wave=r.ar90?.nestWaves?.find(w=>w.e.id===e.id);let state=waves.get(wave||e);
  if(!state){state={left:wave?.left,next:wave?.next,at:-100};waves.set(wave||e,state);}
  if(wave&&(wave.left<state.left||wave.next>state.next)){state.at=r.playtime;state.left=wave.left;state.next=wave.next;}
  const hatch=Math.max(0,1-(r.playtime-state.at)/.55),pulse=1+.025*Math.sin(r.playtime*2);
  c.save();c.translate(e.x,e.y);c.scale(pulse+hatch*.12,pulse+hatch*.08);shell(c,variant(r),hatch);c.restore();
 }
 function capture(r,e,fx){deaths.set(fx,variant(r));}
 function death(c,fx,r){
  const v=deaths.get(fx);if(!v)return false;
  const progress=Math.max(0,Math.min(1,1-fx.t/(fx.life||.7)));
  for(let i=0;i<4;i++){c.save();c.globalAlpha*=1-progress;c.translate(fx.x+(i%2?1:-1)*progress*24,fx.y+progress*14);c.rotate((i%2?1:-1)*progress*.45);c.beginPath();c.rect(i%2?0:-32,i<2?-52:-22,32,30);c.clip();shell(c,v);c.restore();}return true;
 }
 function demo(c,r){
  if(typeof AR98_DEBUG==='undefined'||!AR98_DEBUG.enabled)return;
  const mode=new URLSearchParams(location.search).get('ar98nestdemo');if(!mode)return;
  const phase=r.playtime%3;
  const list=mode==='queen'?['brood','queen','gate']: [variant(r)];
  list.forEach((v,i)=>{const e={x:r.hero.x+(i-(list.length-1)/2)*80,y:r.hero.y-85};
   if(phase<2){c.save();c.translate(e.x,e.y);shell(c,v,Math.max(0,1-(phase-1.3)/.5)*(phase>1.3));c.restore();}
   else {const fx={...e,t:3-phase,life:1};deaths.set(fx,v);death(c,fx,r);}
  });
 }
 return {draw,capture,death,variant,demo};
})();
