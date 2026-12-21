
/* Room06 approved handoff adapter — VISUAL ONLY. No gameplay RNG, damage, AI, rewards or save writes. */
/* AUTO ROGUE Room06 · voidPierce visual-only design helper
   Integrate ONLY after explicit visual approval. Game's existing warning/hit logic remains authority. */
(function(global){
'use strict';
const DURATION = 0.28;
function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
function drawSprite(ctx,img,fw,fh,frames,p,cx,cy,w,h,angle=0){
  if (!img || !img.complete || !img.naturalWidth) return false;
  const idx=clamp(Math.floor(p*frames),0,frames-1);
  ctx.save(); ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(cx),Math.round(cy)); ctx.rotate(angle);
  ctx.drawImage(img,idx*fw,0,fw,fh,Math.round(-w/2),Math.round(-h/2),w,h);
  ctx.restore(); return true;
}
function draw(ctx,fx,assets,lowFx=false){
  if(!fx || fx.name!=='boss_void_pierce_trace' || !Number.isFinite(fx.x1)||!Number.isFinite(fx.y1))return false;
  const life=fx.life||DURATION;
  const p=clamp((life-fx.t)/life,0,1), fade=clamp(fx.t/(life*.6),0,1);
  const dx=fx.x1-fx.x,dy=fx.y1-fx.y, length=Math.hypot(dx,dy);
  if(length<1) return true;
  const angle=Math.atan2(dy,dx), outer=lowFx?13:19,mid=lowFx?7:10;
  const colors=assets.colors||['#7334be','#c66aff','#f5d7ff','#d66aff'];
  ctx.save();ctx.translate(fx.x,fx.y);ctx.rotate(angle);
  ctx.globalAlpha*=.85*fade;
  ctx.lineCap='butt';
  // Thin multi-layer lightning/crystal beam, entirely INSIDE the current 70px attack lane.
  ctx.strokeStyle=colors[0];ctx.lineWidth=outer;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();
  ctx.strokeStyle=colors[1];ctx.lineWidth=mid;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();
  ctx.strokeStyle=colors[2];ctx.lineWidth=lowFx?2:4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();
  if(!lowFx){
    ctx.fillStyle=colors[3];
    for(const f of [.12,.31,.53,.75,.91]){
      const x=length*f,dir=Math.sin(f*21)>0?1:-1;
      ctx.beginPath();ctx.moveTo(x-5,0);ctx.lineTo(x+3,dir*15);ctx.lineTo(x+10,0);ctx.closePath();ctx.fill();
    }
  }
  ctx.restore();
  // The existing user-approved projectile sheet moves along the already-resolved lane;
  // it NEVER creates additional collision/damage or changes the original hit tick.
  const headP=clamp(.13+p*1.75,0,1);
  drawSprite(ctx,assets.projectile,96,64,6,p,fx.x+dx*headP,fx.y+dy*headP,lowFx?54:68,lowFx?34:44,angle);
  if(p>=.14){
    ctx.save();ctx.globalAlpha*=clamp((p-.14)*8,0,1)*fade;
    drawSprite(ctx,assets.impact,128,128,6,clamp((p-.14)/.86,0,1),fx.x1,fx.y1,lowFx?62:92,lowFx?62:92);
    ctx.restore();
  }
  return true;
}
// Called ONLY from existing updateHazards resolution for pattern==='voidPierce'.
function makeEffect(h){return {type:'vfx',name:'boss_void_pierce_trace',x:h.x,y:h.y,x1:h.x1,y1:h.y1, width:h.width, t:DURATION,life:DURATION};}
global.Room06PierceVisual = Object.freeze({DURATION,draw,makeEffect});
})(typeof window!=='undefined'?window:globalThis);
const ROOM06 = (() => {
  const SPEC = {"boss_room06_idle":{"path":"assets/boss_room06/boss_room06_idle.png","frameWidth":256,"frameHeight":256,"frames":8,"columns":8,"rows":1,"pivot":[128,235],"previewFps":8,"renderLayer":"actor","notes":"Animation timing is an illustrative default; engine attack/death event timing takes priority"},"boss_room06_attack":{"path":"assets/boss_room06/boss_room06_attack.png","frameWidth":256,"frameHeight":256,"frames":8,"columns":8,"rows":1,"pivot":[128,235],"previewFps":8,"renderLayer":"actor","notes":"Animation timing is an illustrative default; engine attack/death event timing takes priority"},"boss_room06_hit":{"path":"assets/boss_room06/boss_room06_hit.png","frameWidth":256,"frameHeight":256,"frames":6,"columns":6,"rows":1,"pivot":[128,235],"previewFps":8,"renderLayer":"actor","notes":"Animation timing is an illustrative default; engine attack/death event timing takes priority"},"boss_room06_death":{"path":"assets/boss_room06/boss_room06_death.png","frameWidth":256,"frameHeight":256,"frames":10,"columns":10,"rows":1,"pivot":[128,235],"previewFps":10,"renderLayer":"actor","notes":"Animation timing is an illustrative default; engine attack/death event timing takes priority"},"boss_room06_magic_circle":{"path":"assets/boss_room06/boss_room06_magic_circle.png","frameWidth":320,"frameHeight":96,"frames":8,"columns":8,"rows":1,"pivot":[160,75],"previewFps":8,"renderLayer":"ground","notes":"Extracted from approved board; below boss actor"},"vfx_room06_projectile":{"path":"assets/vfx_room06/vfx_room06_projectile.png","frameWidth":96,"frameHeight":64,"frames":6,"columns":6,"rows":1,"pivot":[48,32],"previewFps":12,"renderLayer":"projectile","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_impact":{"path":"assets/vfx_room06/vfx_room06_impact.png","frameWidth":128,"frameHeight":128,"frames":6,"columns":6,"rows":1,"pivot":[64,64],"previewFps":15,"renderLayer":"impact","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_hit":{"path":"assets/vfx_room06/vfx_room06_hit.png","frameWidth":96,"frameHeight":96,"frames":6,"columns":6,"rows":1,"pivot":[48,48],"previewFps":15,"renderLayer":"impact","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_player_hit":{"path":"assets/vfx_room06/vfx_room06_player_hit.png","frameWidth":96,"frameHeight":96,"frames":6,"columns":6,"rows":1,"pivot":[48,48],"previewFps":15,"renderLayer":"impact","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_aoe":{"path":"assets/vfx_room06/vfx_room06_aoe.png","frameWidth":320,"frameHeight":128,"frames":6,"columns":6,"rows":1,"pivot":[160,89],"previewFps":12,"renderLayer":"ground","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_death_burst":{"path":"assets/vfx_room06/vfx_room06_death_burst.png","frameWidth":256,"frameHeight":256,"frames":8,"columns":8,"rows":1,"pivot":[128,128],"previewFps":12,"renderLayer":"impact","notes":"VFX is visual-only; must be started and stopped by existing engine events"},"vfx_room06_ring_impact":{"path":"assets/vfx_room06/vfx_room06_ring_impact.png","frameWidth":320,"frameHeight":320,"frames":6,"columns":6,"rows":1,"pivot":[160,160],"previewFps":12,"renderLayer":"ground","notes":"ROOM06 voidRing only, center safe circle must remain transparent; 150px outer, 65px inner. User design approved; implementation/engine QA pending."}};
  const imageMap = Object.create(null);
  const errors = [];
  for (const [id, m] of Object.entries(SPEC)) {
    if (typeof Image === 'undefined') break;
    const img = new Image();
    img.decoding = 'async';
    AR60Assets.register(img, (window.__EMBED_ASSETS && window.__EMBED_ASSETS[m.path]) || './' + m.path);
    img.addEventListener('load', () => {
      if (img.naturalWidth !== m.frameWidth * m.frames || img.naturalHeight !== m.frameHeight) {
        errors.push(id + ': unexpected sprite dimensions ' + img.naturalWidth + 'x' + img.naturalHeight);
      }
    });
    img.addEventListener('error', () => errors.push(id + ': failed to load'));
    imageMap[id] = img;
  }
  function ready(id) {
    const m = SPEC[id], img = imageMap[id];
    return Boolean(m && img?.complete && img.naturalWidth === m.frameWidth * m.frames && img.naturalHeight === m.frameHeight);
  }
  // Frame geometry and pivots are taken from the approved Word/manifest. Render size remains the original game size.
  function frame(ctx, id, idx, cx, cy, dw, dh, rotate=0) {
    if (!ready(id)) return false;
    const m = SPEC[id];
    const index = Math.min(m.frames-1, Math.max(0, Math.floor(idx)));
    const width = dw || m.frameWidth, height = dh || m.frameHeight;
    const x = (m.pivot?.[0] ?? m.frameWidth/2) / m.frameWidth * width;
    const y = (m.pivot?.[1] ?? m.frameHeight/2) / m.frameHeight * height;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx), Math.round(cy));
    if (rotate) ctx.rotate(rotate);
    ctx.drawImage(imageMap[id], index*m.frameWidth, 0, m.frameWidth, m.frameHeight,
      Math.round(-x), Math.round(-y), width, height);
    ctx.restore();
    return true;
  }
  function isBoss(run, enemy) { return sourceRoomIndex(run?.room) === 5 && enemy?.type === 'VOID_LORD'; }
  function stage(run,enemy) {
    const h = run.hazards.find(h => h.owner === enemy.id &&
      ['voidPierce','voidVolley','voidRing'].includes(h.pattern));
    // Existing authoritative damage confirmation is the only trigger for hit visuals.
    const hit = run.effects.find(f => f.type === 'vfx' && f.name === 'hit_elite_arcane' &&
      Math.hypot(f.x - enemy.x, f.y - enemy.y) < 24 && f.t > 0);
    if (hit) return {id:'boss_room06_hit', t:Math.max(0,(hit.life||.5)-hit.t), duration:hit.life||.5};
    if (h) return {id:'boss_room06_attack', t:Math.max(0,h.warn-h.t), duration:h.warn};
    if (enemy.windup > 0) return {id:'boss_room06_attack', t:Math.max(0,.35-enemy.windup), duration:.35};
    return {id:'boss_room06_idle',t:run.playtime,duration:1};
  }
  function boss(ctx, run,enemy,size) {
    if (!isBoss(run,enemy)) return false;
    const s = stage(run,enemy), m=SPEC[s.id];
    const idx = s.id==='boss_room06_idle'
      ? Math.floor(s.t * 8) % m.frames
      : Math.min(m.frames-1,Math.floor(s.t/Math.max(.001,s.duration)*m.frames));
    return frame(ctx,s.id,idx,enemy.x,enemy.y,size,size);
  }
  function bossRect(ctx,run,enemy,size) {
    const s=stage(run,enemy),m=SPEC[s.id];
    const idx=s.id==='boss_room06_idle'?Math.floor(s.t*8)%m.frames
      :Math.min(m.frames-1,Math.floor(s.t/Math.max(.001,s.duration)*m.frames));
    if (!ready(s.id)) return false;
    ctx.drawImage(imageMap[s.id],idx*m.frameWidth,0,m.frameWidth,m.frameHeight,0,0,size,size);
    return true;
  }
  function magicCircle(ctx,run,enemy) {
    if (!isBoss(run,enemy)) return;
    const m=SPEC.boss_room06_magic_circle;
    // Grounded at the existing boss feet; does not replace the telegraph or hitbox.
    frame(ctx,'boss_room06_magic_circle',Math.floor(run.playtime*8)%m.frames,
          enemy.x,enemy.y+5,164,49);
  }
  function projectile(ctx,run,p) {
    if (sourceRoomIndex(run.room)!==5 || p.type!=='voidBolt') return false;
    const angle=Math.atan2(p.vy,p.vx)+Math.PI/2;
    return frame(ctx,'vfx_room06_projectile',Math.floor(run.playtime*12)%6,
                p.x,p.y,42,28,angle);
  }
  function effect(ctx,run,fx) {
    if (sourceRoomIndex(run.room)!==5) return false;
    if (fx.type==='vfx' && fx.name==='boss_void_pierce_trace') {
      if (run.mode==='tower'&&typeof AR98_TOWER_FX!=='undefined'&&AR98_TOWER_FX.stockThemed(run,'voidPierce')) return true; // themed tower lane replaces the stock trace (no double draw)
      if (run.mode==='campaign'&&!run.ar90&&run.room===5) return true; // A1: campaign ch6 line strike is drawn as floor embers (campaign-boss-fx.js)
      return Room06PierceVisual.draw(ctx,fx,{
        colors:run.mode==='campaign'&&!run.ar90&&run.room===5?['#A52D20','#FF7938','#FFE596','#D85025']:null,
        projectile:imageMap.vfx_room06_projectile,
        impact:imageMap.vfx_room06_impact
      },!!run.settings?.lowFx);
    }
    const id = fx.type==='vfx' && fx.name==='hit_elite_arcane' && fx.targetUnitType==='VOID_LORD'?'vfx_room06_hit'
       : fx.type==='vfx' && fx.name==='hit_player_fire' && ['voidContact','voidPierce','voidRing','voidBolt'].includes(fx.sourceType)?'vfx_room06_player_hit'
       : fx.type==='vfx' && fx.name==='boss_void_orb'?'vfx_room06_projectile'
       : fx.type==='vfx' && fx.name==='boss_void_bolt'?'vfx_room06_projectile'
       : fx.type==='vfx' && fx.name==='boss_abyss_aoe'?'vfx_room06_ring_impact'
       : fx.targetUnitType==='VOID_LORD' && !!fx.text?'vfx_room06_impact'
       : fx.type==='heroHit' && ['voidContact','voidPierce','voidRing','voidBolt'].includes(fx.sourceType)?'vfx_room06_impact'
       : null;
    if (!id) return false;
    const m=SPEC[id], life=fx.life||.5, age=Math.max(0,life-fx.t);
    const idx=Math.min(m.frames-1,Math.floor(age/life*m.frames));
    let width= id==='vfx_room06_ring_impact'?320:id==='vfx_room06_aoe'?290:id==='vfx_room06_impact'?90:id==='vfx_room06_projectile'?74:64;
    let height= id==='vfx_room06_ring_impact'?320:id==='vfx_room06_aoe'?116:id==='vfx_room06_projectile'?52:width;
    if (run.settings?.lowFx && id!=='vfx_room06_ring_impact') {width*=.72;height*=.72;}
    if (run.settings?.lowFx && id==='vfx_room06_ring_impact') {
      ctx.save();ctx.globalAlpha*=.64;
      const ok=frame(ctx,id,idx,fx.x,fx.y,width,height);ctx.restore();return ok;
    }
    return frame(ctx,id,idx,fx.x,fx.y,width,height);
  }
  function playVictoryDeath(screen) {
    if (!screen || !ready('boss_room06_death')) return false;
    // Core gameplay already committed the win and reward. This is a nonblocking overlay only.
    const host=document.createElement('div');
    host.className='room06-death-cinematic';host.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');host.appendChild(canvas);screen.appendChild(host);
    const context=canvas.getContext('2d');
    const start=performance.now(), duration=1250;
    function draw(now) {
      if (!host.isConnected) return;
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
      const dpr=Math.min(2,window.devicePixelRatio||1);
      if (canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      }
      context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
      context.imageSmoothingEnabled=false;
      const age=Math.max(0,now-start), progress=Math.min(1,age/duration);
      const body=Math.min(9,Math.floor(progress*10));
      const size=Math.min(224,h*.43,w*.6);
      const bx=w/2,by=h*.58;
      frame(context,'boss_room06_magic_circle',Math.floor(age/125)%8,bx,by+9,size*1.35,size*.4);
      frame(context,'boss_room06_death',body,bx,by,size,size);
      if (age>400)frame(context,'vfx_room06_death_burst',
                Math.min(7,Math.floor((age-400)/850*8)),bx,by-size*.42,size,size);
      if (age < duration) requestAnimationFrame(draw);
      else host.remove();
    }
    requestAnimationFrame(draw);
    return true;
  }
  return { SPEC, errors, ready, frame, isBoss, boss, bossRect, magicCircle, projectile, effect, playVictoryDeath };
})();

