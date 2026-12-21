// Private AR-97 drawing only. Existing rage detection and all combat state stay authoritative.
const HALL_EAGLE_RAGE=(()=>{
 const query=new URLSearchParams(location.search).get('rage');
 const enabled=query!=='original';
 const previous=new URLSearchParams(location.search).get('tune')==='previous';
 const wrapping=!previous&&query!=='amber'&&query!=='v56'&&query!=='original';
 const DURATION=1.10;
 const clamp01=x=>Math.max(0,Math.min(1,x));
 function applies(run,e){return HALL_PREVIEW_ART==='harpy'&&e?.type===ROOM12_BOSS&&run.ar90?.k==='hall'&&run.ar90.stage===3;}
 const age=AR97_BOSS_RAGE.age;
 function active(run,e){return enabled&&HALL_EAGLE&&!HALL_PREVIEW_STILL&&applies(run,e);}
 function quiet(run){const s=run.room12,st=run.ar90;return s?.phase==='warn'||s?.phase==='erupt'||s?.phase==='dash'||!!st.feathers||!!st.extra||!!st.pulse;}
 function feather(ctx,x,y,L,W,lean,a,warm=false){
  // Crisp stepped tail, long sharp tip. Lean changes with the rising arc.
  const f=(u,v)=>[Math.round(x+u+lean*v),Math.round(y+v)];
  const poly=(color,m,points)=>{
   ctx.globalAlpha=a*m;ctx.fillStyle=color;ctx.beginPath();
   for(let i=0;i<points.length;i++){const v=f(...points[i]);if(i===0)ctx.moveTo(...v);else ctx.lineTo(...v);}
   ctx.closePath();ctx.fill();
  };
  poly(warm?'#964126':'#6587ab',.85,[[0,-L],[-W*.66,-L*.36],[-W*.96,-L*.19],[-W*.43,-L*.18],[-W*.5,L*.12],[0,L*.28],[W*.31,L*.07],[W*.57,-L*.28]]);
  poly(warm?'#ffac5d':'#c3d4ec',.95,[[0,-L],[-W*.59,-L*.39],[-W*.17,-L*.42],[-W*.54,-L*.08],[0,L*.13],[W*.33,-L*.16],[W*.65,-L*.48]]);
  poly(warm?'#fff3c6':'#fbfcff',1,[[0,-L],[-W*.19,-L*.34],[-W*.08,0],[W*.19,-L*.32]]);
 }
 function drawAmber(ctx,size,run,e){
  const t=age(run,e);
  if(t<0||!Number.isFinite(t)||e.hp<=0)return;
  const low=!!run.settings?.lowFx||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const inAttack=quiet(run),emphasis=inAttack?.73:1;
  ctx.save();ctx.translate(size/2,size*108/128);ctx.scale(size/128,size/128);
  if(t<DURATION){
   const p=t/DURATION;
   // A vertical burst on both wings, not a ground ring or an attack telegraph.
   for(const side of [-1,1]){
    const strength=clamp01((1-p)*2.3)*emphasis;
    feather(ctx,side*(35+p*17),-12-p*26,32-p*9,7,-side*.34,strength,true);
    feather(ctx,side*(51+p*19),-18-p*18,22,5,-side*.47,strength*.86,true);
   }
   for(const side of [-1,1])for(let i=0;i<(low?4:9);i++){
    const delay=i*.019+(side<0?.004:.015),u=(p-delay)/(.79+i%3*.026);
    if(u<=0||u>=1)continue;
    const h=1-(1-u)*(1-u);
    const x=side*(27+39*Math.sin(Math.PI*h*.77)+(i%4)*6),y=-11-(94+i%4*10)*h;
    const a=clamp01(u*11)*clamp01((1-u)*6)*emphasis;
    feather(ctx,x,y,12+i%3*4+7*(1-u),3.6+i%3*1.3,-side*(.20+.25*h),a,i%3!==0);
   }
  }
  // A broad amber shoulder feather each side remains visible after the burst.
  // Keep the face and the floor clear, especially while an attack is telegraphed.
  for(const side of [-1,1]){
   const wave=low?0:Math.sin(t*5+side*.48);
   feather(ctx,side*(45+wave*2),-31-wave*3,19,5.4,-side*.37,emphasis*.86,true);
   feather(ctx,side*(56+wave*2),-19-wave*2,14,4.3,-side*.55,emphasis*.75,true);
   if(!low&&!inAttack){
    for(let i=0;i<3;i++){
     const ph=(t*(.82+i*.09)+i*.32+(side>0?.19:0))%1;
     feather(ctx,side*(54+i*6+ph*8),-21-i*7-ph*24,7+i*2,2.2,-side*.25,Math.sin(ph*Math.PI)*.80,i%2===0);
    }
   }
  }
  ctx.restore();
 }
 // Silver updraft. Tall, torn light paths, not loose feathers or a floor hazard.
 function polygon(ctx,points,tint,alpha){
  ctx.globalAlpha=alpha;ctx.fillStyle=tint;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));
  ctx.closePath();ctx.fill();
 }
 function streak(ctx,path,width,alpha){
  const rows=path.map(([x,y],i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,p=i/(path.length-1);
   const edge=i===0||i===path.length-1?0:Math.pow(Math.sin(Math.PI*p),.69)*(i%3===1?1:.60);
   return [x,y,-dy/m*edge*width,dx/m*edge*width];
  });
  const band=(scale,offset)=>rows.map(([x,y,u,v])=>[x+u*scale+u*offset,y+v*scale+v*offset])
   .concat(rows.map(([x,y,u,v])=>[x-u*scale+u*offset,y-v*scale+v*offset]).reverse());
  polygon(ctx,band(1.6,0),'#8998b0',alpha*.34);
  polygon(ctx,band(1,0),'#bfc9d9',alpha*.80);
  polygon(ctx,band(.47,.13),'#f6f9ff',alpha);
  polygon(ctx,band(.17,.22),'#ffffff',alpha);
 }
 function drawSilver(ctx,size,run,e){
  const t=age(run,e);
  if(t<0||!Number.isFinite(t))return;
  const low=!!run.settings?.lowFx||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const burst=1-clamp01(t/.92);
  const alpha=(quiet(run)?.64:.91)*(low?.83:1)*(wrapping?.73:1);
  const pow=low?.25:burst;
  ctx.save();ctx.translate(size/2,size*108/128);ctx.scale(size/128,size/128);
  for(const side of [-1,1]){
   // Roots curl outward from the claws, then hook back toward the shoulders.
   for(let i=0;i<(low?2:4);i++){
    const phase=low?.39+i*.35:((t*(.58+i*.053)+i*.31+(side===1?.12:0))%1);
    const end=Math.min(1.02,phase+.43-i*.032+pow*.12);
    const start=Math.max(0,phase-.22-i*.025);
    const path=Array.from({length:previous?12:17},(_,j)=>{
     const u=start+(end-start)*j/(previous?11:16);
     const wave=Math.sin(u*Math.PI*(1.35+i*.14)+i*.66+side*.24);
     const x=26+Math.sin(u*Math.PI*.78)*22+wave*(10+i*2+pow*2)+u*(7+i*3)+(i%2)*4;
     const y=-u*((previous?95:115)+i*4+pow*7)-3;
     if(!previous&&!low){
      const theta=u*Math.PI*3.1-t*5.4+i*.58+side*.49;
      const sweep=Math.sin(theta)*(9+u*5);
      return [side*Math.max(17,x+sweep),y+Math.cos(theta)*4];
     }
     return [side*Math.max(14,x),y];
    });
    const fade=low?1:(.55+.45*Math.sin(phase*Math.PI));
    streak(ctx,path,(i<2?4.6:2.0)+pow*(i<2?3.3:1.1),alpha*fade*(i<2?1:.78));
   }
   // Brief luminous fork along the ground. No closed circle and no screen flash.
   if(pow>.03&&!low){
    const a=alpha*pow*.9;
    streak(ctx,[[side*8,-1],[side*19,-5],[side*35,-8],[side*54,-18],[side*68,-31]],3.0,a);
    streak(ctx,[[side*12,0],[side*25,-1],[side*37,-4],[side*56,-9],[side*66,-12]],1.7,a*.85);
   }
   if(!low){
    for(let i=0;i<4;i++){
     const h=(t*(1.36+i*.08)+i*.27+(side===1?.15:0))%1;
     const curl=previous?0:Math.sin(h*10.8-t*6+i)*15;
     const x=side*(33+Math.sin(h*Math.PI)*23+i*4+curl),y=-5-h*(previous?108:129);
     const bend=previous?1:Math.cos(h*10.8-t*6+i);
     streak(ctx,[[x-side*bend*8,y+12],[x,y],[x+side*bend*8,y-11-i*2]],previous?.78:1.10,alpha*Math.sin(h*Math.PI)*.78);
    }
   }
  }
  ctx.restore();
 }
 function wrap(ctx,size,run,e,front,shared=false){
  const t=age(run,e);
  if((!shared&&(!wrapping||!active(run,e)))||t<0)return;
  const low=!!run.settings?.lowFx||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const warn=quiet(run);
  ctx.save();ctx.translate(size/2,size*108/128);ctx.scale(size/128,size/128);
  // Each strand is advected from the feet to above the wings, following the same helix.
  // Back halves go behind the actor, and thin front halves cross below its face.
  for(let i=0;i<(low?2:4);i++){
   const speed=.74+i*.041,cycle=(t*speed+i*.245)%1;
   const head=low?.33+i*.41:cycle*1.29;
   const from=Math.max(0,head-(low?.44:.52)),to=Math.min(1,head);
   if(from>=to)continue;
   const enter=low?1:clamp01(cycle*11)*clamp01((1-cycle)*12);
   let path=[];
   function flush(){
    if(path.length>1)streak(ctx,path,front?1.9:2.9,enter*(front?.31:.46)*(warn?.69:1)*(i%2?.81:1));
    path=[];
   }
   for(let j=0;j<=32;j++){
    const h=from+(to-from)*j/32,theta=h*Math.PI*4.72+i*.36;
    const depth=Math.sin(theta);
    // Never pass a front strand across eyes or the attack label.
    if((depth>=0)!==front||(front&&h>.64)){flush();continue;}
    const radius=29+Math.sin(h*Math.PI)*20+i*.7;
    path.push([Math.cos(theta)*radius,-7-h*102+depth*(7+h*3)]);
   }
   flush();
  }
  ctx.restore();
 }
 // Runway artwork, black keyed into a two-depth atlas. No gameplay hooks.
 const runwayAura=new Image();
 runwayAura.src='./harpy/runway-rage-atlas.png?v=ar97-rage7';
 const useRunway=wrapping&&query!=='v57';
 function drawRunway(ctx,size,run,e,fore,shared=false){
  if((!shared&&!useRunway)||!runwayAura.complete||runwayAura.naturalWidth!==640)return false;
  const t=age(run,e);
  if(t<0)return true;
  const reduced=!!run.settings?.lowFx||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const phase=reduced?4:t*11;
  const cell=Math.floor(phase)%8,next=(cell+1)%8,mix=Math.min(1,(phase-Math.floor(phase))*1.18);
  const hit=quiet(run),boost=1-clamp01(t/.56);
  const alpha=fore?(hit?.35:.52):(hit?.70:.91);
  const w=size*(1.41+boost*.11),h=size*(1.25+boost*.09);
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.filter='none';
  function frame(i,weight){
   if(weight<=0)return;
   ctx.globalAlpha=alpha*.32*(reduced?.77:1)*weight;
   ctx.drawImage(runwayAura,(i%4)*160,(Math.floor(i/4)+(fore?2:0))*160,160,160,
     size/2-w/2,size*.85-h*.9375,w,h);
  }
  frame(cell,1-mix);frame(next,mix);
  ctx.restore();
  return true;
 }
 function draw(ctx,size,run,e){
  if(drawRunway(ctx,size,run,e,false))return;
  (query==='amber'?drawAmber:drawSilver)(ctx,size,run,e);
  wrap(ctx,size,run,e,false);
 }
 function front(ctx,size,run,e){
  if(!drawRunway(ctx,size,run,e,true))wrap(ctx,size,run,e,true);
 }
 function shared(ctx,size,run,e,fore=false){
  if(age(run,e)<0)return;
  if(!drawRunway(ctx,size,run,e,fore,true))wrap(ctx,size,run,e,fore,true);
 }
 return Object.freeze({applies,active,draw,age,front,shared});
})();
