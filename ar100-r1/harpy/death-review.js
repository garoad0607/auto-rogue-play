// R14b: presentation-only hero pose, and explicitly gated disposable QA runs.
const AR98_DEATH_REVIEW=(()=>{
 const heroDraw=drawHeroRev2,heroes=new Map();
 const nativeHurt=hurtHero;
 hurtHero=function(r,...args){
  const h=r.hero,alive=h.hp>0,im=alive?document.createElement('canvas'):null;
  if(im){im.width=im.height=64;const c=im.getContext('2d');c.filter='none';heroDraw(c,{...h,hitFlash:0},r,64);}
  const out=nativeHurt(r,...args);
  if(alive&&h.hp<=0){
   const enemy=r.enemies.find(e=>!e.dead&&e.hp>0),dx=enemy?h.x-enemy.x:Math.cos(h.facing??0);
   heroes.set(r.runId,{im,room:r.room,started:performance.now(),sign:dx===0?1:Math.sign(dx)});
  }
  return out;
 };
 function heroVisual(r,now=performance.now()){
  const d=heroes.get(r.runId);return d?.room===r.room&&now-d.started<AR98_DEATH_MOTION.holdMs?d:null;
 }
 drawHeroRev2=function(c,h,r,size=64){
  if(h.hp>0)return heroDraw(c,h,r,size);
  const d=heroes.get(r.runId);
  const age=d?(performance.now()-d.started)/1000:(window.__arEndPresentation?.progress??0);
  const s=AR98_DEATH_MOTION.sample(age,{sign:d?.sign??-1});
  c.save();c.filter='none';c.globalAlpha*=s.alpha;c.translate(size/2,size*.88);c.rotate(s.angle);c.translate(-size/2,-size*.88);
  let ok=true;
  if(d?.im)c.drawImage(d.im,0,0,size,size);
  else {
   const dir=rev2FacingIndex(Number.isFinite(h.moveFacing)?h.moveFacing:h.facing),sh=SPRITE_MANIFEST.sheets.hero_run;
   ok=sheetDraw(c,'heroWalk','hero_run',sh.animations[SPRITE_MANIFEST.directionOrder[dir]].start,0,0,size);
  }
  c.restore();return ok;
 };
 function place(r,e){
  r.hero.x=clamp(e.x,100,850);r.hero.y=clamp(e.y+120,140,850);
 }
 const reviewed=new WeakSet(),native=tick;
 if(AR98_DEBUG.enabled&&new URLSearchParams(location.search).get('ar98scene')==='campaign-10'&&new URLSearchParams(location.search).has('ar98bossdie'))AR60Assets.enter(document.createElement('button'),9,null,()=>{});
 tick=function(r,...args){
  const out=native(r,...args);
  const mode=new URLSearchParams(location.search).get('ar98bossdie');
  if(!AR98_DEBUG.enabled||!mode||!r.ar97BossReview&&!r.ar90?.visualPreview||r.scene!=='COMBAT'||r.playtime<4||reviewed.has(r))return out;
  if(mode==='hero'){const boss=r.enemies.find(e=>!e.dead&&e.hp>0&&e.type===G37_ROOMS[r.room]);if(boss)place(r,boss);if(r.hero.invuln>0)return out;hurtHero(r,1e12);if(r.hero.hp<=0)reviewed.add(r);return out;}
  const e=r.enemies.find(e=>!e.dead&&e.hp>0&&(e.type===(r.ar90?ROOM12_BOSS:G37_ROOMS[r.room])||r.room===9&&e.type==='RIFT_EXECUTIONER_R10'));
  if(e){place(r,e);e.hp=Math.min(e.hp,1);hurtEnemy(r,e,1e12,'sword');if(e.dead)reviewed.add(r);}
  return out;
 };
 function heroAlpha(r){const d=heroes.get(r.runId);return AR98_DEATH_MOTION.sample(d?(performance.now()-d.started)/1000:(window.__arEndPresentation?.progress??0),{sign:d?.sign??-1}).alpha;}
 return {place,heroVisual,heroAlpha};
})();
