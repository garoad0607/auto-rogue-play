// Isolated render observer. All presentation state lives outside the simulation.
window.AR98_HERO_FX=(()=>{
 const q=new URLSearchParams(location.search),isolated=/\/harpy\//.test(location.pathname||''),states=new WeakMap(),owned=new WeakSet(),listeners=[];
 const hitTags=new Set(['sword','gale']),particleRenderers=new Map();
 let serial=0,finisherScope=null;
 let previous=q.get('fx')==='original'||q.get('heroFx')==='previous';
 const palettes={sword:['#FFFFFF','#C7F1FF','#75C7ED','#305B89'],lightning:['#F5FFFF','#76E9FF','#4998FF','#344298'],flame:['#FFF4B0','#FFD044','#FF792E','#B93324']};
 Object.assign(palettes,{kunai:['#FFFFFF','#D8E9F4','#8CA9BC','#344455'],shockKunai:['#FFFFFF','#63CCFF','#4998FF','#344298'],legendKunai:['#FFFFFF','#FFD761','#C18C38','#62432D'],arcane:['#FFFFFF','#B88AFF','#7754BC','#392C65'],crystal:['#FFFFFF','#61DFFF','#359AC5','#294E80'],starlight:['#FFFFFF','#FFD36A','#BF873C','#614138'],enchantCommon:['#FFFFFF','#FFE364','#BA9334','#68502C'],enchantRare:['#FFF4B0','#FF5B38','#BA352C','#642638'],enchantLegend:['#FFFFFF','#B881FF','#665092','#251D39'],blackFlame:['#DDFBFF','#61DFFF','#36568B','#191D35']});
 const log=window.AR98_HEROFX_LOG=[];
 const enabled=()=>isolated&&!previous;
 function state(r){let s=states.get(r);if(!s||s.room!==r.room){s={room:r.room,events:[],bits:[],free:[],quotas:new Map()};states.set(r,s);}if(!enabled()||r.scene!=='COMBAT'||r.hero.hp<=0){s.events=[];s.quotas.clear();while(s.bits.length)s.free.push(s.bits.pop());}const low=r.settings?.lowFx,groups=new Map();for(let i=s.bits.length-1;i>=0;i--){const p=s.bits[i],key=p.attackId??p.t,n=(groups.get(key)||0)+1;groups.set(key,n);if(p.rageOnly&&!rageActive(r)||n>(low?[3,5,10]:[8,14,28])[p.level??0])s.free.push(...s.bits.splice(i,1));}const cap=low?35:100;while(s.bits.length>cap)s.free.push(s.bits.pop());return s;}
 function rng(seed){let n=seed>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
 function slim(e){const prim=v=>v==null||typeof v!=='object'&&typeof v!=='function',flat=h=>{if(prim(h))return h;const q={};for(const k in h)if(prim(h[k]))q[k]=h[k];return q;},o={};for(const k in e){const v=e[k];if(prim(v))o[k]=v;else if(Array.isArray(v))o[k]=v.map(flat);}o.hits=(e.hits||[]).map(flat);return o;}
 function emit(r,e){if(!enabled()||r.scene!=='COMBAT'||r.hero.hp<=0)return;const s=state(r);e={attackId:++serial,t:r.playtime,grade:conversionDevSpec(r)?.grade??0,hits:[],...e};if(finisherScope)e={...e,finisher:true,attackId:finisherScope};if(e.attackId==null)e.attackId=serial;s.events.push(e);if(s.events.length>80)s.events.shift();if(q.get('ar98debug')==='1'){log.push(slim(e));if(log.length>2048)log.shift();}for(const fn of listeners)fn(r,e);return e;}
 function debris(r,e,level=0,kind='gravity',options={}){
  if(e.finisher&&level<2)return;
  const s=state(r),low=r.settings?.lowFx,budget=(low?[3,5,10]:[8,14,28])[level],cap=low?35:100;
  const random=rng(Math.round(e.t*1000)+Math.round(e.x*17+e.y)),key=e.attackId??e.t,used=s.quotas.get(key)||0;
  const n=Math.max(0,Math.min(budget-used-(options.reserve||0),options.count??budget));
  for(let i=0;i<n&&s.bits.length<cap;i++){
   const p=s.free.pop()||{},a=random()*Math.PI*2,v=55+random()*90,shard=options.shape==='shard';
   const b=(options.angle||0)+(random()-.5)*(options.arc||0),d=shard?options.radius*(.5+random()*.3):options.scatter?options.radius*(.55+random()*.3):0;
   Object.assign(p,{x:e.x+Math.cos(b)*d,y:e.y+Math.sin(b)*d,vx:kind==='rising'?Math.cos(a)*v*.35:shard?Math.cos(b)*v*.45:Math.cos(a)*v,vy:kind==='rising'?-(25+random()*60):shard?Math.sin(b)*v*.45:Math.sin(a)*v,t:e.t+(options.delay||0),life:options.life??(shard?.14:.22+random()*.08),kind,color:i%3,shape:options.shape||'bit',palette:options.palette||palettes.sword,attackId:key,level,unitId:options.unitId,rotation:a,rageOnly:!!options.rageOnly,toX:options.toX,toY:options.toY});
   s.bits.push(p);s.quotas.set(key,used+i+1);
  }
  if(s.quotas.size>256)s.quotas.delete(s.quotas.keys().next().value);
 }
 function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
 function polygon(c,pts,color){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
 function pixelPolygon(c,points,color){
  const snap=x=>Math.round(x/2)*2,source=points.map(([x,y])=>[snap(x),snap(y)]),pixels=[];
  for(let i=0;i<source.length;i++){
   const a=source[i],b=source[(i+1)%source.length],n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/2));let y=a[1];pixels.push(a);
   for(let j=1;j<=n;j++){const x=snap(a[0]+(b[0]-a[0])*j/n),yy=snap(a[1]+(b[1]-a[1])*j/n);pixels.push([x,y],[x,yy]);y=yy;}
  }
  // R13e perf: drop duplicate and axis-collinear staircase vertices (identical fill, far fewer path ops).
  const out=[];for(const q of pixels){const n=out.length;if(n&&out[n-1][0]===q[0]&&out[n-1][1]===q[1])continue;if(n>1){const p0=out[n-2],p1=out[n-1];if((p0[0]===p1[0]&&p1[0]===q[0])||(p0[1]===p1[1]&&p1[1]===q[1])){out[n-1]=q;continue;}}out.push(q);}
  polygon(c,out,color);
 }
 function bolt(c,x,y,x1,y1,seed,p=palettes.lightning){const random=rng(seed),dx=x1-x,dy=y1-y,len=Math.hypot(dx,dy)||1;let last=[x,y];for(let i=1;i<=9;i++){const t=i/9,off=i===9?0:(random()-.5)*18,next=[x+dx*t-dy/len*off,y+dy*t+dx/len*off],w=2+random()*4;for(let k=3;k>=0;k--)polygon(c,[[last[0],last[1]-w*(k+1)/3],[next[0],next[1]-1],[next[0],next[1]+1],[last[0],last[1]+w*(k+1)/3]],p[k]);if(i%3===0)polygon(c,[next,[next[0]+dy/len*12,next[1]-dx/len*12],[next[0]+2,next[1]+2]],p[2]);last=next;}}
 function dim(r,x,y,pad=0){return r.hazards?.some(h=>h.t>0&&isInHazard({x,y},h,pad))||(typeof ar98WarningAt==='function'&&ar98WarningAt(r,x,y,pad))?.3:1;}
 function draw(c,r){
  const s=state(r);s.events=s.events.filter(e=>r.playtime-e.t<(e.life??.4));c.save();
  for(let i=s.bits.length-1;i>=0;i--){
   const p=s.bits[i],a=r.playtime-p.t;if(p.unitId!==undefined&&!r.enemies.some(e=>e.id===p.unitId&&!e.dead&&e.hp>0)){s.free.push(...s.bits.splice(i,1));continue;}if(a<0)continue;
   if(a>p.life){s.free.push(...s.bits.splice(i,1));continue;}if(p.shape==='electric')continue;
   const x=p.x+p.vx*a,y=p.y+p.vy*a+(p.kind==='rising'?-160:p.kind==='rotating'?0:340)*a*a,k=1-a/p.life;
   c.globalAlpha=Math.min(1,k*2)*dim(r,x,y);
   if(particleRenderers.has(p.shape)){particleRenderers.get(p.shape)(c,p,{x,y,age:a,k},r);continue;}
   if(['spark','plate','shard'].includes(p.shape)){
    const size=(p.shape==='plate'?7:p.shape==='shard'?9:4)*k,angle=p.rotation+a*(p.shape==='spark'?6:10),dx=Math.cos(angle),dy=Math.sin(angle);
    const shape=(scale,color)=>polygon(c,[[x-dx*size*scale,y-dy*size*scale],[x-dy*size*.5*scale,y+dx*size*.5*scale],[x+dx*size*scale,y+dy*size*scale],[x+dy*size*.25*scale,y-dx*size*.25*scale]],color);
    shape(1,p.shape==='plate'?'#25394F':'#305B89');shape(.72,p.shape==='plate'?'#607A91':'#75C7ED');shape(.38,p.shape==='plate'?'#C7F1FF':'#FFFFFF');
   }else if(p.shape==='emberBlob'){const size=4*k;pixelPolygon(c,[[x-size,y],[x-size*.6,y-size],[x+1,y-size*1.4],[x+size,y-1],[x+size*.5,y+size],[x-1,y+size*.6]],p.palette[1]);rect(c,x-1,y-2,2,3,p.palette[0]);}else if(p.shape==='shell'){const size=7*k;pixelPolygon(c,[[x-size,y-2],[x-2,y-size],[x+size,y-1],[x+2,y+size*.5],[x-size*.6,y+3]],p.palette[p.color]);}else if(p.shape==='electric'){if(Math.floor(a*60)%3!==1){polygon(c,[[x-4,y-3],[x,y-1],[x-1,y+2],[x+4,y+3],[x+1,y],[x+2,y-2]],p.palette[p.color]);}}else rect(c,x+(p.kind==='rotating'?Math.sin(a*30)*8:0),y,3,2,p.palette[p.color]);
  }
  c.restore();
 }
 function handlesOwned(f){return owned.has(f);}
 function frontBits(c,r){
  if(!enabled()||r.scene!=='COMBAT'||r.hero.hp<=0)return;
  c.save();for(const p of state(r).bits){const age=r.playtime-p.t;if(p.shape!=='electric'||age<0||age>p.life||Math.floor(age*60)%3===1)continue;
   const x=p.x+p.vx*age,y=p.y+p.vy*age,dx=Math.cos(p.rotation),dy=Math.sin(p.rotation),length=7*(1-age/p.life);
   c.globalAlpha=dim(r,x,y)*(1-age/p.life);
   for(const [a,b] of [[-1,-.25],[.2,.8]])pixelPolygon(c,[[x+dx*length*a-dy,y+dy*length*a+dx],[x+dx*length*b-dy,y+dy*length*b+dx],[x+dx*length*b+dy,y+dy*length*b-dx],[x+dx*length*a+dy,y+dy*length*a-dx]],p.palette[1]);
  }c.restore();
 }
 const nativeCombat=ar98DrawCombatFx;ar98DrawCombatFx=function(c,r){if(!enabled())return nativeCombat(c,r);return nativeCombat(c,new Proxy(r,{get(o,k){return k==='effects'?o.effects.filter(f=>!(handlesOwned(f)||(f.type==='ar98Hit'&&hitTags.has(f.tag)))):o[k];}}));};
 let context=null;
 const nativeRage=updateRageFx;updateRageFx=function(r,...args){const before=r.rageVisualActive,result=nativeRage.call(this,r,...args);if(before!==r.rageVisualActive)emit(r,{kind:'rage',variant:r.rageVisualActive?'enter':'exit',x:r.hero.x,y:r.hero.y,angle:r.hero.facing});return result;};
 const nativeRecord=recordEnemyDamage;recordEnemyDamage=function(r,e,...args){const result=nativeRecord.call(this,r,e,...args);if(context&&context.r===r)context.crit=!!args[1];return result;};
 const nativeHurt=hurtEnemy;hurtEnemy=function(r,e,value,tag,...args){const parent=context,hit={r,crit:false,id:parent?.id??++serial};context=hit;const before=e?.hp,result=nativeHurt.call(this,r,e,value,tag,...args);context=parent;if(result&&before>e.hp){const data={id:e.id,x:e.x,y:e.y,crit:hit.crit,killed:e.dead,tag,centerImpact:!!args[0],armor:r.cards.includes('C18')&&['sword','gale'].includes(tag)&&isEliteBossCardTarget(e)};if(parent?.hits)parent.hits.push(data);if(data.crit)emit(r,{kind:'crit',variant:tag,x:e.x,y:e.y,hits:[data]});if(data.killed)emit(r,{kind:'kill',variant:tag,x:e.x,y:e.y,hits:[data]});emit(r,{attackId:parent?.id??++serial,kind:'hit',variant:tag,x:e.x,y:e.y,angle:parent?.angle??r.hero.attackFacing??r.hero.facing,hits:[data]});}return result;};
 function wrap(name,describe){const native=window[name];if(typeof native!=='function')return;window[name]=function(r,...args){if(!enabled())return native.call(this,r,...args);const parent=context,frame={r,id:parent?.id??++serial,hits:[],angle:args[0]?.angle},before=new Set(r.effects);context=frame;let result;try{result=native.call(this,r,...args);}finally{context=parent;}const e=describe(r,args,result,frame.hits);if(e){emit(r,{...e,attackId:frame.id,hits:frame.hits});if(e.kind==='sword')for(const f of r.effects)if(!before.has(f)&&(f.type==='arc'||f.name==='hero_sword_front'))owned.add(f);}return result;};}
 wrap('consumeLightningMark',(r,a,n)=>n?{kind:'charge',variant:'consume',unitId:a[0].id,x:a[0].x,y:a[0].y}:null);
 wrap('emitC17Wave',(r,a)=>({kind:'wind',variant:'release',x:r.hero.x,y:r.hero.y,angle:a[0].angle}));
 wrap('swordAttack',(r,a,n,h)=>h.length?{kind:'sword',variant:a[0]===.6?'reverse':'base',x:r.hero.x,y:r.hero.y,angle:r.hero.attackFacing,radius:swordRadius(r),arc:SWORD_ARC_RAD,enhanced:r.cards.includes('C01'),life:Math.min(r.cards.includes('C13')?.20:r.cards.includes('C03')?.23:.28,weaponCooldownDuration(r,'sword')*.7)}:null);
 for(const name of ['lightningAttack','flameAttack','resolveCollectionStrike','resolveFinisherStrike','advanceRangedBolt'])wrap(name,(r,a,n,h)=>h.length?{kind:name,variant:a[0]?.kind||a[0]?.type||r.collectionConversion||name,x:a[0]?.x??r.hero.x,y:a[0]?.y??r.hero.y,angle:a[0]?.angle??r.hero.attackFacing,radius:a[0]?.radius,arc:a[0]?.halfArc?2*a[0].halfArc:undefined}:null);
 return {get enabled(){return enabled();},set previous(v){previous=!!v;},get previous(){return previous;},get attackId(){return context?.id;},claim:f=>owned.add(f),group:name=>wrap(name,()=>null),registerParticle:(name,fn)=>particleRenderers.set(name,fn),replaceHits:tags=>tags.forEach(t=>hitTags.add(t)),state,emit,finisher:(id,fn)=>{const parent=finisherScope;finisherScope=id;try{return fn();}finally{finisherScope=parent;}},on:fn=>listeners.push(fn),debris,rect,polygon,pixelPolygon,bolt,dim,draw,drawFront:frontBits,palettes,rng,handles:f=>enabled()&&owned.has(f)};
})();
