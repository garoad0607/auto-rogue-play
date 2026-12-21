// AR-97 campaign animation clocks. Pure observer; do not change combat state.
const AR97_CAMPAIGN_BOSS_TIMING=(()=>{
 const tracked=new Set([2,5,8,11,14,17]);
 const stockPatterns=new Set(['bossAOE','bossCharge','voidPierce','voidRing','voidContact','bossVolley','voidVolley']);
 const damageTags=new Set([...stockPatterns,'bossBolt','voidBolt','room09WeaveA','room09LinkB','RIFT_WARDEN_R12']);
 const records=new WeakMap();
 const campaign=r=>!!r&&r.mode==='campaign'&&!r.ar90&&tracked.has(r.room);
 const unit=r=>r.enemies.find(e=>e.type===G37_ROOMS[r.room]&&!e.dead&&e.hp>0);
 const angleTo=(x,y,X,Y)=>Math.atan2(Y-y,X-x);
 const aim=(r,e)=>angleTo(e.x,e.y,r.hero.x,r.hero.y);
 const contactFrames=.15;
 const time=r=>r.playtime;
 const updateRecord=(r,s,p)=>{Object.assign(s,p);return s;};
 function state(r,e){
  let s=records.get(r);
  if(!s||s.room!==r.room||s.id!==e.id||s.unit!==e){
   s={room:r.room,id:e.id,unit:e,phase:'wait',kind:null,angle:aim(r,e),startedAt:null,left:0,strikeAt:null,activationAt:null,landedAt:null};
   records.set(r,s);
  }
  return s;
 }
 function start(r,e,s,key,kind,angle,left,elapsed=0){
  if(s.key!==key)updateRecord(r,s,{key,kind,angle,startedAt:time(r)-Math.max(0,elapsed),strikeAt:null,activationAt:null,landedAt:null,recoverAt:null});
  updateRecord(r,s,{phase:'warn',left:Math.max(0,left)});
 }
 function strike(r,s,phase='active'){
  updateRecord(r,s,{phase,left:0,strikeAt:time(r)});
 }
 function recover(r,s,left=null){
  const impact=s.strikeAt??s.activationAt;
  if(s.recoverAt==null)s.recoverAt=time(r);
  const now=time(r);
  updateRecord(r,s,{phase:impact!=null&&now-impact<=contactFrames?'active':left==null&&now-s.recoverAt>.24?'wait':'recover',left:Math.max(0,left??0)});
 }
 function hazardAngle(h,r,e){
  if(Number.isFinite(h.angle))return h.angle;
  if(Number.isFinite(h.x1)&&Number.isFinite(h.y1))return angleTo(h.x,h.y,h.x1,h.y1);
  if(Number.isFinite(h.x)&&Number.isFinite(h.y)&&(h.x!==e.x||h.y!==e.y))return angleTo(e.x,e.y,h.x,h.y);
  return aim(r,e);
 }
 function mycoAngle(c,r,e){
  const ls=c.lines??[],n=ls.length,m=n>0?ls[Math.floor(n/2)]:null;
  if(!m)return aim(r,e);
  if(c.type==='B')return angleTo(e.x,e.y,(m.x1+m.x2)*.5,(m.y1+m.y2)*.5);
  // Cast B is authored cross-room horizontally; A uses the actual mean line direction.
  const x=ls.reduce((a,l)=>a+l.x2-l.x1,0),y=ls.reduce((a,l)=>a+l.y2-l.y1,0);
  return Math.atan2(y,x);
 }
 function syncBefore(r,e,s){
  const out={hazards:[],wind:e.windup??0,hits:s.landedAt};
  if(r.room===11){
   const z=r.room12;
   if(z){
    out.r12={phase:z.phase,index:z.index??0,used:z.used??0,hit:!!z.hit,x:e.x,y:e.y,kind:z.kind,left:z.left};
    if(z.phase==='warn')start(r,e,s,z,z.kind,z.angle,z.left);
    else if(s.key!==z&&z.kind&&Number.isFinite(z.angle))
     updateRecord(r,s,{key:z,kind:z.kind,angle:z.angle,phase:'active',startedAt:time(r),left:Math.max(0,z.left)});
   }
  }else if(r.room===8){
   const c=r.room09State?.cast;
   if(c){
    out.myco={id:c.id,type:c.type,slots:c.processedSlots?.length??0,elapsed:c.elapsed};
    const warn=c.type==='A'?ROOM09_RULES.warn:ROOM09_RULES.attackBWarn;
    if(s.key!==c.id||c.elapsed<warn)start(r,e,s,c.id,'myco'+c.type,mycoAngle(c,r,e),warn-c.elapsed,c.elapsed);
   }
  }else {
   out.hazards=r.hazards.filter(h=>h.owner===e.id&&stockPatterns.has(h.pattern)).map(h=>({h,t:h.t}));
   if(out.hazards.length){const {h,t}=out.hazards[0];start(r,e,s,h,h.pattern,hazardAngle(h,r,e),t,(h.warn??t)-t);}
   else if(out.wind>0&&s.kind!=='voidContact')start(r,e,s,{},'voidContact',aim(r,e),out.wind);
  }
  return out;
 }
 function syncAfter(r,e,s,old,dt){
  if(e.dead||e.hp<=0||r.scene!=='COMBAT')return;
  if(r.room===11){
   const z=r.room12;if(!z)return;
   if(z.phase==='warn'){
    if(old.r12?.phase!=='warn'||old.r12.kind!==z.kind||z.left>old.r12.left+1e-7)
     s.key=null; // Same state object is reused for separate casts.
    start(r,e,s,z,z.kind,z.angle,z.left);
   }else if(z.phase==='dash'){
    s.phase='active';s.left=0;
    if(old.r12?.phase==='dash'&&s.strikeAt===null&&(old.r12.x!==e.x||old.r12.y!==e.y||z.hit))strike(r,s,'active');
   }else if(z.kind==='eruption'&&(z.index??0)>(old.r12?.index??0)){strike(r,s,z.phase==='erupt'?'active':'active');}
   else if(z.kind==='sweep'&&old.r12?.phase==='warn'&&z.phase==='recover'){strike(r,s);}
   else if(z.kind==='summon'&&(z.used??0)>(old.r12?.used??0)){updateRecord(r,s,{phase:'active',left:0,activationAt:time(r)});}
   else if(z.kind==='dash'&&old.r12?.phase==='dash'&&z.phase==='recover'&&s.strikeAt===null&&(old.r12.x!==e.x||old.r12.y!==e.y||z.hit)){strike(r,s);}
   else if(z.phase==='recover')recover(r,s,z.left);
   else if(z.phase==='erupt')updateRecord(r,s,{phase:'active',left:Math.max(0,z.left)});
   else if(z.phase==='wait')updateRecord(r,s,{phase:'wait',left:Math.max(0,z.left)});
   return;
  }
  if(r.room===8){
   const c=r.room09State?.cast;
   if(!c){if(s.phase!=='wait')recover(r,s);return;}
   const warn=c.type==='A'?ROOM09_RULES.warn:ROOM09_RULES.attackBWarn;
   if(s.key!==c.id||c.elapsed<warn-1e-9){start(r,e,s,c.id,'myco'+c.type,mycoAngle(c,r,e),warn-c.elapsed,c.elapsed);return;}
   if(c.type==='A'){
    if((c.processedSlots?.length??0)>(old.myco?.slots??0))strike(r,s,'active');
    else updateRecord(r,s,{phase:'active',left:0});
   }else if(c.elapsed>=warn&&((old.myco?.elapsed??0)<warn||s.landedAt!==old.hits))strike(r,s,'active');
   else updateRecord(r,s,{phase:'active',left:0});
   return;
  }
  const active=r.hazards.find(h=>h.owner===e.id&&stockPatterns.has(h.pattern));
  if(active){start(r,e,s,active,active.pattern,hazardAngle(active,r,e),active.t,(active.warn??active.t)-active.t);return;}
  const done=old.hazards.find(({h,t})=>t<=dt+1e-9&&!r.hazards.includes(h));
  if(done){
   if(['voidVolley','bossVolley'].includes(done.h.pattern))
    updateRecord(r,s,{phase:'active',left:0,activationAt:time(r)});
   else strike(r,s);
   return;
  }
  if((e.windup??0)>0){
   if(old.wind<=0||s.kind!=='voidContact')start(r,e,s,{},'voidContact',aim(r,e),e.windup);
   else updateRecord(r,s,{phase:'warn',left:e.windup});
  }else if(old.wind>0&&s.kind==='voidContact'){strike(r,s);}
  else if(s.kind!=null)recover(r,s);
 }
 const baseTick=tick,baseHurt=hurtHero;
 tick=function(r,dt=CONFIG.tick){
  if(!campaign(r)||r.scene!=='COMBAT'||r.manualPaused||r.backgroundPaused||r.awaitingResume)return baseTick.call(this,r,dt);
  const e=unit(r),s=e?state(r,e):null;
  const old=e?syncBefore(r,e,s):{hazards:[],wind:0,hits:null};
  const out=baseTick.call(this,r,dt);
  const next=unit(r);
  if(next&&r.scene==='COMBAT')syncAfter(r,next,next===e?s:state(r,next),next===e?old:{hazards:[],wind:0,hits:null},dt);
  return out;
 };
 hurtHero=function(r,raw,type,g37Id,ownerType){
  const did=baseHurt.apply(this,arguments);
  if(did&&campaign(r)&&damageTags.has(type)){
   const e=unit(r);
   if(e)state(r,e).landedAt=time(r);
  }
  return did;
 };
 function visual(r,e){
  if(!campaign(r)||!e)return null;
  const s=records.get(r);
  if(!s||s.id!==e.id||s.room!==r.room)return null; // paintWorld passes a shallow clone of the entity.
  const {kind,phase,angle,startedAt,left,strikeAt,activationAt,landedAt}=s;
  return {kind,phase,angle,startedAt,left,strikeAt,activationAt,landedAt,elapsed:startedAt==null?0:time(r)-startedAt};
 }
 return Object.freeze({visual});
})();
