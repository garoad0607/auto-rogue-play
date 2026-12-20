// Render-only boss primitives. Never mutate combat objects or consume combat RNG.
const AR98_BOSS_FX = (() => {
 const states = new WeakMap();
 const TAU = Math.PI * 2;
 const clamp = x => Math.max(0, Math.min(1, x));
 const snap = x => Math.round(x);
 // Eight discrete growth poses; phase transitions still use the exact simulation age.
 const phase = x => Math.round(clamp(x) * 7) / 7;
 function hash(value) {
  let n = 2166136261;
  for (const ch of String(value)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
 }
 function rng(seed) {
  let n = hash(seed);
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
 }
 function state(run) {
  let s = states.get(run);
  if (!s || s.room !== run.room || s.mode !== run.mode || s.rift !== (run.ar90?.k||null) || s.stage !== run.ar90?.stage) {
   s = {room: run.room, mode: run.mode, rift: run.ar90?.k||null, stage: run.ar90?.stage, events: []};
   states.set(run, s);
  }
  s.events = s.events.filter(f => run.scene === 'COMBAT' && run.playtime - f.at < f.life &&
   run.enemies.some(e => e.id === f.owner && !e.dead && e.hp > 0));
  // Settings can change while an effect is alive: enforce the current lowFx cap too.
  if (run.settings?.lowFx) {
   let remaining = 40;
   for (const f of s.events) {
    const count = Math.min(remaining, f.kind === 'ironSlam' ? 10 : 5);
    if (f.bits.length > count) f.bits = f.bits.slice(0, count);
    remaining -= f.bits.length;
   }
  }
  return s;
 }
 function emit(run, boss, h, kind, colors, large = false) {
  if (run.scene !== 'COMBAT' || !run.enemies.some(e => e.id === h.owner && !e.dead && e.hp > 0)) return false;
  const s = state(run), low = run.settings?.lowFx, cap = low ? 40 : 120;
  const count = Math.min(large ? (low ? 10 : 32) : (low ? 5 : 16),
   Math.max(0, cap - s.events.reduce((n, f) => n + f.bits.length, 0)));
  const random = rng([run.seed, run.playtime, boss, h.pattern, h.x, h.y, h.x1, h.y1].join('|'));
  const bits = Array.from({length: count}, () => ({
   u: random(), v: random(), size: 2 + Math.floor(random() * 9), spin: random() * TAU
  }));
  const life = kind === 'ironSlam' ? .45 : kind === 'eyeMirror' ? .20 :
   kind === 'rootSpoke' ? .52 : kind === 'rootWave' ? .35 :
   kind === 'voidPierce' && boss === 'C6' ? .95 : .38; // A1: embers linger on the floor (visual only)
  s.events.push({boss, owner: h.owner, h: {...h}, kind, colors, at: run.playtime, life, bits});
  if (s.events.length > 40) s.events.shift();
  AR98_BOSSFX_DEBUG.event(run, boss, h.pattern, 'impact', h);
  return true;
 }
 function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(snap(x), snap(y), Math.max(1, snap(w)), Math.max(1, snap(h)));
 }
 function polygon(c, points, color) {
  if (points.length < 3) return;
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(snap(x), snap(y)) : c.moveTo(snap(x), snap(y)));
  c.closePath(); c.fill();
 }
 function path(c, h) {
  c.beginPath();
  if (h.type === 'line') {
   const a = Math.atan2(h.y1 - h.y, h.x1 - h.x), nx = -Math.sin(a) * h.width / 2, ny = Math.cos(a) * h.width / 2;
   c.moveTo(h.x + nx, h.y + ny); c.lineTo(h.x1 + nx, h.y1 + ny);
   c.lineTo(h.x1 - nx, h.y1 - ny); c.lineTo(h.x - nx, h.y - ny); c.closePath();
  } else if (h.type === 'fan') {
   c.moveTo(h.x, h.y); c.arc(h.x, h.y, h.radius, h.angle - h.arc / 2, h.angle + h.arc / 2); c.closePath();
  } else {
   c.arc(h.x, h.y, h.radius, 0, TAU);
   if (h.type === 'ring') { c.moveTo(h.x + h.inner, h.y); c.arc(h.x, h.y, h.inner, 0, TAU, true); }
  }
 }
 function clipped(c, h, draw) { c.save(); path(c, h); c.clip('evenodd'); draw(); c.restore(); }
 function sample(h, u, v) {
  if (h.type === 'line') {
   const a = Math.atan2(h.y1 - h.y, h.x1 - h.x), d = (v - .5) * h.width;
   return [h.x + (h.x1 - h.x) * u - Math.sin(a) * d, h.y + (h.y1 - h.y) * u + Math.cos(a) * d];
  }
  const a = h.type === 'fan' ? h.angle + (u - .5) * h.arc : u * TAU;
  const inner = h.type === 'ring' ? h.inner : 0;
  const d = Math.sqrt(inner * inner + v * (h.radius * h.radius - inner * inner));
  return [h.x + Math.cos(a) * d, h.y + Math.sin(a) * d];
 }
 function pixels(c, h, n, fn) {
  for (let i = 0; i < n; i++) { const [x, y] = sample(h, (i * .618034) % 1, (i * .381966 + .3) % 1); fn(snap(x), snap(y), i); }
 }
 // Rounded world coordinates, no rotated canvases: stair edges remain crisp at every heading.
 function lineFrame(h) {
  const dx = h.x1 - h.x, dy = h.y1 - h.y, length = Math.hypot(dx, dy) || 1;
  return {length, point: (u, side) => [h.x + dx * u - dy / length * side, h.y + dy * u + dx / length * side]};
 }
 function ribbon(c, h, start, end, halfWidth, color, jagged = false) {
  const {point} = lineFrame(h), top = [], bottom = [], n = Math.max(2, Math.ceil((end - start) * 18));
  for (let i = 0; i <= n; i++) {
   const u = start + (end - start) * i / n;
   const width = halfWidth * (jagged ? (i % 2 ? .70 : 1) : 1);
   top.push(point(u, width)); bottom.unshift(point(u, -width));
  }
  polygon(c, top.concat(bottom), color);
 }
 // Pixel cloud: filled stair silhouette, offset shadow and small lit cap.
 function cloud(c, x, y, radius, colors) {
  const r = Math.max(2, snap(radius));
  const shape = (dx, dy, s, color) => polygon(c, [
   [x-s*.5+dx,y-s+dy],[x+s*.5+dx,y-s+dy],[x+s*.5+dx,y-s*.65+dy],
   [x+s+dx,y-s*.65+dy],[x+s+dx,y+s*.5+dy],[x+s*.6+dx,y+s*.5+dy],
   [x+s*.6+dx,y+s*.8+dy],[x-s*.6+dx,y+s*.8+dy],[x-s*.6+dx,y+s*.5+dy],
   [x-s+dx,y+s*.5+dy],[x-s+dx,y-s*.65+dy],[x-s*.5+dx,y-s*.65+dy]
  ], color);
  shape(0, 1, r, colors[0]); shape(-1, -1, r*.79, colors[1]); shape(-r*.2, -r*.25, r*.39, colors[2]);
 }
 function crystal(c, x, y, width, height, colors, split = 0) {
  polygon(c, [[x,y-height],[x+width,y-height*.4],[x+width*.6,y],[x-width*.6,y],[x-width,y-height*.4]], colors[0]);
  polygon(c, [[x,y-height+1],[x+width-1,y-height*.4],[x,y-2]], colors[1]);
  polygon(c, [[x-1-split,y-height+2],[x-1-split,y-3],[x-width+1-split,y-height*.4]], colors[2]);
  rect(c, x-1, y-height+2, 1, Math.max(1,height*.18), colors[3] || colors[2]);
 }
 // Filled sector strip; tapered ends give a moving crescent rather than a stroked arc.
 function crescent(c, h, radius, thickness, start, span, colors) {
  for (let layer = 0; layer < 3; layer++) {
   const outer = [], inner = [], n = 28;
   for (let i = 0; i <= n; i++) {
    const u = i/n, a = start + u*span, taper = Math.pow(Math.sin(Math.PI*u), .55);
    const edge = radius - layer*2, depth = Math.max(1, thickness*taper*(1-layer*.25));
    outer.push([h.x+Math.cos(a)*edge,h.y+Math.sin(a)*edge]);
    inner.unshift([h.x+Math.cos(a)*(edge-depth),h.y+Math.sin(a)*(edge-depth)]);
   }
   polygon(c, outer.concat(inner), colors[layer]);
  }
 }
 function shockwave(c, h, p, colors) {
  const inner = h.inner || 0, radius = inner + (h.radius-inner)*clamp(p);
  const n = 32, size = Math.max(7, (h.radius-inner)*.15);
  for (let i = 0; i < n; i++) {
   const a = i/n*TAU;
   cloud(c, h.x+Math.cos(a)*radius, h.y+Math.sin(a)*radius, size*(i%2?.85:1), colors);
  }
 }
 function crack(c, h, progress, colors) {
  if (h.type === 'line') {
   ribbon(c,h,0,clamp(progress),h.width/2,colors[0],true);
   ribbon(c,h,0,clamp(progress),h.width/2-2,colors[1],true);
   ribbon(c,h,0,clamp(progress),h.width*.33,colors[2],true);
  } else {
   for (let i=0;i<8;i++) {
    const a=i*TAU/8, r=h.radius*clamp(progress), d=h.radius*.16;
    const point=(along,side)=>[h.x+Math.cos(a)*along-Math.sin(a)*side,h.y+Math.sin(a)*along+Math.cos(a)*side];
    polygon(c,[point(0,-2),point(r*.5,-d),point(r,0),point(r*.55,d*.6),point(0,2)],colors[0]);
    polygon(c,[point(0,0),point(r*.5,-d*.65),point(r-2,0),point(r*.55,d*.25)],colors[1]);
    polygon(c,[point(0,0),point(r*.52,-d*.38),point(r-4,0),point(r*.55,0)],colors[2]);
   }
  }
 }
 function beam(c,h,age,colors) {
  const end=1-phase((age-.1)/.1);
  ribbon(c,h,0,end,h.width/2,colors[0]);
  ribbon(c,h,0,end,h.width/2-1,colors[3]);
  ribbon(c,h,0,end,Math.max(1,h.width/2-3),colors[1]);
  const frame=lineFrame(h);
  for (const [side,color] of [[-1,colors[3]],[1,colors[4]]]) {
   polygon(c,[frame.point(0,side*(h.width/2-1)),frame.point(end,side*(h.width/2-1)),
    frame.point(end,side*(h.width/2-3)),frame.point(0,side*(h.width/2-3))],color);
  }
  ribbon(c,h,0,end,1,colors[2]);
 }
 function slash(c,h,p,colors) {
  const span=h.arc*(.6+.4*clamp(p*2));
  crescent(c,h,h.radius*(.72+.28*p),h.radius*.24,h.angle-h.arc/2+h.arc*.25*p,span,colors);
 }
 function pillar(c,x,y,p,colors) { crystal(c,x,y,9,30*(1-p),colors); }
 function condense(c,run,e,boss,progress,colors) {
  const offsets={R03:[0,-54],R06:[24,-30],R09:[0,-22],R12:[0,-12]},o=offsets[boss];
  if (!o) return;
  const p=Math.floor(clamp(progress)*8)/8, x=e.x+o[0], y=e.y+o[1];
  const n=run.settings?.lowFx?3:6;
  for(let i=0;i<n;i++) {
   const a=i/n*TAU+Math.floor(run.playtime*24)*.18, d=18*(1-p)+3;
   rect(c,x+Math.cos(a)*d,y+Math.sin(a)*d,3,3,colors[0]);
   rect(c,x+Math.cos(a)*d,y+Math.sin(a)*d,1,1,colors[2]);
  }
  cloud(c,x,y,3+p*4,[colors[1],colors[0],colors[2]]);
 }
 // Flying debris is not a damage body. Floor motion + ballistic height + landing break.
 function particlePose(f,b,age) {
  const h=f.h, a=h.type==='line'?Math.atan2(h.y1-h.y,h.x1-h.x)+(b.v<.5?-1:1)*Math.PI/2:b.u*TAU;
  const [x,y]=sample(h,b.u,h.type==='line'?(b.v<.5?.08:.92):.65);
  const delay=f.kind==='ironSlam'?.08:(f.kind==='ironTrack'||f.kind==='rootSpoke')?b.u*.08:0, t=Math.floor(Math.max(0,age-delay)*32)/32;
  const speed=40+b.v*90, z=Math.max(0,(90+b.u*65)*t-420*t*t);
  return {x:x+Math.cos(a)*speed*t,y:y+Math.sin(a)*speed*t-z,z,t,active:age>=delay};
 }
 function particles(c,f,age) {
  for(const b of f.bits) {
   const q=particlePose(f,b,age); if(!q.active)continue;
   const colors=f.kind==='ironBell'?['#95603C','#FFC486','#FFF0CE','#FFF0CE']:
    f.boss==='R12'?['#5a4636','#8a7158','#FFC486','#FFF0CE']:
    f.boss==='R09'?['#5a3f2a','#8a6a3f','#ACDF84','#E5FF98']:
    [f.colors[1],f.colors[0],f.colors[2],f.colors[2]];
   const s=b.size*(q.z===0&&q.t>.15?.5:1), turn=Math.floor(q.t*24)*.4+b.spin;
   const points=[];
   const corners=f.boss==='R06'?3:4;
   for(let i=0;i<corners;i++){const a=turn+i*TAU/corners;points.push([q.x+Math.cos(a)*s*.6,q.y+Math.sin(a)*s*.6]);}
   polygon(c,points,colors[0]);
   rect(c,q.x-s*.25,q.y-s*.25,s*.5,s*.5,colors[1]);
   rect(c,q.x-s*.25,q.y-s*.25,Math.max(1,s*.5),1,colors[2]);
  }
 }
 function draw(c,run,render,accept=()=>true) {
  for(const f of state(run).events) {
   if(!accept(f))continue;
   const age=run.playtime-f.at;
   // Eight body poses (large slam: twelve); the contact flash still uses actual age.
   const frames=f.kind==='ironSlam'?12:8, pose=Math.min(frames-1,Math.floor(age/f.life*frames));
   const motion=pose/(frames-1);
   c.save(); c.imageSmoothingEnabled=false;
   render(c,f,age,motion);
   // Keep annular safe zones empty, including debris. Other debris may fly above ground.
   if(f.h.type==='ring')clipped(c,f.h,()=>particles(c,f,age));else particles(c,f,age);
   c.restore();
  }
 }
 return Object.freeze({state,hash,rng,emit,clamp,phase,snap,rect,polygon,path,clipped,sample,pixels,lineFrame,
  ribbon,cloud,crystal,crescent,shockwave,crack,beam,slash,pillar,condense,particlePose,particles,draw});
})();
