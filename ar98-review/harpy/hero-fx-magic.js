window.AR98_HERO_MAGIC=(()=>{
 const C=AR98_HERO_COLLECTION,F=C.F,B=AR98_HERO_FLAME,clamp=x=>Math.max(0,Math.min(1,x));
 const ranged=[F.palettes.arcane,F.palettes.crystal,F.palettes.starlight],blue=['#EFFFFF','#7FE8FF','#268BC7','#16416E'],black=['#EFFFFF','#2A2350','#1A1630','#7FE8FF'];
 const melee=[F.palettes.lightning,F.palettes.flame,black];
 ['orbit','crystal','star'].forEach((kind,i)=>C.register('magic-'+i,ranged[i],kind));
 ['discharge','ember','ash'].forEach((kind,i)=>C.register('wave-'+i,melee[i],kind));
 F.registerParticle('cluster-out',(c,p,q)=>{const t=clamp(q.age/p.life);C.crystal(c,p.x+(p.toX-p.x)*t,p.y+(p.toY-p.y)*t,6*q.k,p.rotation+t*5,p.palette);});
 F.registerParticle('shield-return',(c,p,q,r)=>{const t=clamp(q.age/p.life);C.crystal(c,p.x+(r.hero.x-p.x)*t,p.y+(r.hero.y-p.y)*t,4*q.k,p.rotation,blue);});
 C.on((r,e)=>{
  if(e.kind==='collectionImpact'||e.kind==='collectionWave'){
   const group=e.kind==='collectionImpact'?'magic-':'wave-',P=e.line===1?ranged[e.grade]:melee[e.grade],reserve=Math.max(r.cards.includes('C17')&&e.hits.length>=3?(r.settings.lowFx?1:3):0,e.line===2&&e.grade===2?(r.settings.lowFx?1:2):0);
   for(const h of e.hits)F.debris(r,{...e,x:h.x,y:h.y},e.grade>0||e.enhanced?1:0,e.line===2&&e.grade>0?'rising':'rotating',{count:r.settings.lowFx?1:reserve?1:e.line===1&&e.grade===1?6:3,reserve,shape:group+e.grade,palette:P});
  }
  if(e.kind==='collectionCluster')for(const [i,h] of e.sources.entries()){
   const a=i*2.399;F.debris(r,{...e,x:h.x,y:h.y},e.grade?1:0,'rotating',{count:1,shape:'cluster-out',palette:ranged[e.grade],toX:e.x+Math.cos(a)*e.radius,toY:e.y+Math.sin(a)*e.radius});
  }
  if(e.kind==='collectionWave'&&e.grade===2)F.debris(r,e,1,'rising',{count:r.settings.lowFx?1:2,shape:'wave-2',palette:black,delay:.38,life:.18,scatter:true,radius:e.radius,arc:Math.PI*2});
  if(e.kind==='collectionAbsorb')for(const h of e.hits)F.debris(r,{...e,x:h.x,y:h.y},e.grade?1:0,'rotating',{count:1,shape:'shield-return',palette:blue});
 });
 function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();}
 function wavePhases(e,age){return e.grade===2?[{kind:'blue',age,radius:e.radius*clamp(age/.17),palette:blue},{kind:'black',age:age-.14,radius:e.radius*clamp((age-.14)/.17),palette:black}].filter(p=>p.age>=0):[{kind:e.grade===0?'current':'flame',age,radius:e.radius*clamp(age/.17),palette:melee[e.grade]}];}
 function blackTongue(c,x,y,angle,length,width,frame,seed){
  const dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy,ny=dx;
  for(let layer=0;layer<3;layer++){
   const left=[],right=[];
   for(let i=0;i<=32;i++){const t=i/32,w=Math.max(0,width*Math.pow(Math.sin(Math.PI*t),.60)-(layer===0?0:layer===1?2.2:width*.55));
    const along=length*t,bend=Math.sin(t*4+frame*.35+seed)*width*.50*t+Math.sin(seed)*length*.14*t*t;
    left.push([x+dx*along+nx*(bend+w),y+dy*along+ny*(bend+w)]);right.unshift([x+dx*along+nx*(bend-w),y+dy*along+ny*(bend-w)]);
   }
   F.pixelPolygon(c,left.concat(right),['#7FE8FF','#1A1630','#2A2350'][layer]);
  }
  const bend=Math.sin(4+frame*.35+seed)*width*.5+Math.sin(seed)*length*.14;
  F.rect(c,x+dx*length+nx*bend-1,y+dy*length+ny*bend-1,2,3,'#EFFFFF');
 }
 function rupture(c,e,age){
  if(age<.27||age>.36)return;const phase=wavePhases(e,age),d=(phase[1].radius+e.radius)/2,frame=Math.floor(age*60);
  for(let k=2;k>=0;k--){const out=[],inside=[],w=[2,4,6][k];for(let i=0;i<=72;i++){const a=i*Math.PI/36,r=d+Math.sin(i*2.1+frame)*1.5;out.push([e.x+Math.cos(a)*(r+w/2),e.y+Math.sin(a)*(r+w/2)]);inside.unshift([e.x+Math.cos(a)*(r-w/2),e.y+Math.sin(a)*(r-w/2)]);}F.pixelPolygon(c,out.concat(inside),['#EFFFFF','#7FE8FF','#268BC7'][k]);}
 }
 function wave(c,r,e,age){
  const life=e.grade===2?.52:.38;if(age<0||age>life)return;c.save();
  if(e.grade===2)c.globalAlpha=F.dim(r,e.x,e.y,e.radius);else c.globalAlpha*=F.dim(r,e.x,e.y,e.radius)*(1-clamp((age-.25)/.13));
  circle(c,e.x,e.y,e.radius);
  for(const phase of wavePhases(e,age)){
   c.save();if(e.grade===2)c.globalAlpha*=1-clamp((phase.age-.24)/.14);
   const frame=Math.floor(phase.age*30),d=phase.radius;
   if(phase.kind==='current')for(let i=0;i<7;i++){const a=i*Math.PI*2/7,points=AR98_HERO_LIGHTNING.walk(e.x+Math.cos(a)*12,e.y+Math.sin(a)*12,e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,frame*7919+i);AR98_HERO_LIGHTNING.channel(c,points,.85);}
   else for(let i=0;i<11;i++){const a=i*Math.PI*2/11,rr=Math.max(4,d-20),x=e.x+Math.cos(a)*rr,y=e.y+Math.sin(a)*rr;
    if(phase.kind==='black')blackTongue(c,x,y,a,28+5*Math.sin(i*3+frame*.4),11+2*Math.sin(i),frame,i);
    else B.tongue(c,x,y,a,26+6*Math.sin(i*3+frame),10+2*Math.sin(i+frame),frame,i,.40,phase.palette);
   }
   if(e.enhanced)for(let i=0;i<6;i++){const a=i*Math.PI/3;C.crystal(c,e.x+Math.cos(a)*d*.65,e.y+Math.sin(a)*d*.65,4,a,phase.palette);}c.restore();
  }
  if(e.grade===2)rupture(c,e,age);c.restore();
 }
 function orb(c,x,y,frame){
  const P=ranged[0];for(let k=3;k>=0;k--){const size=[3,6.3,7.1,8][k],points=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,r=size*(1+.06*Math.sin(i*3+frame));points.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}F.pixelPolygon(c,points,P[k]);}
 }
 function arcaneCrystal(c,x,y,size){
  const P=ranged[1],points=[[0,-size],[size*.86,-size*.40],[size*.72,size*.55],[0,size],[-size*.72,size*.55],[-size*.86,-size*.40]];
  F.polygon(c,points.map(([u,v])=>[x+u,y+v]),P[3]);F.polygon(c,points.map(([u,v])=>[x+u*.84,y+v*.84]),P[1]);
  F.polygon(c,[[x,y-size*.82],[x+size*.32,y-size*.2],[x+size*.2,y+size*.60],[x,y+size*.8]],P[0]);F.polygon(c,[[x-size*.65,y-size*.35],[x,y-size*.8],[x,y+size*.8],[x-size*.55,y+size*.45]],P[2]);
 }
 function rune(c,x,y,frame){const P=ranged[1];F.pixelPolygon(c,[[x-4,y-4],[x+3,y-4],[x+4,y-2],[x,y],[x-1,y+4],[x-4,y+2]],P[3]);F.pixelPolygon(c,[[x-2,y-2],[x+3,y-2],[x,y],[x-1,y+3],[x-2,y]],P[1]);F.rect(c,x-2,y-2,2,2,P[0]);}
 function preparation(c,r,p,s){
  const meta=C.metadata.get(p),age=meta?r.playtime-meta.at:(s.index===1?RANGED_MAGIC_IMPACT_DELAY:MELEE_MAGIC_SLAM_DELAY)-p.in,origin=p.energyBall?.origin??C.hand(r,p.energyBall?.direction??meta?.direction),P=s.index===1?ranged[s.grade]:melee[s.grade],frame=Math.floor(r.playtime*30);
  c.save();c.globalAlpha=F.dim(r,origin.x,origin.y);
  if(s.index===1){
   if(r.cards.includes('C01')&&age<RANGED_SWING.windup)for(let i=0;i<3;i++){const a=age*20+i*2.1;F.rect(c,origin.x+Math.cos(a)*16,origin.y+Math.sin(a)*12,2,2,P[0]);}
   if(age<RANGED_SWING.windup){for(let i=0;i<4;i++){const a=i*Math.PI/2+age*6,d=24*(1-clamp(age/RANGED_SWING.windup));C.crystal(c,origin.x+Math.cos(a)*d,origin.y+Math.sin(a)*d,3,a,P);}if(s.grade===1)for(let i=0;i<3;i++){const a=i*2.1+r.playtime;rune(c,origin.x+Math.cos(a)*15,origin.y+Math.sin(a)*15,frame);}}
   const t=clamp((age-RANGED_SWING.windup)/ENERGY_BALL_FLIGHT);
   if(s.grade===0&&p.energyBall?.origin){const ball=p.energyBall,flight=clamp((r.playtime-ball.launchAt)/ENERGY_BALL_FLIGHT),x=ball.origin.x+(p.x-ball.origin.x)*flight,y=ball.origin.y+(p.y-ball.origin.y)*flight-180*flight*(1-flight);
    for(let j=1;j<=3;j++){const u=flight-j*.05;if(u<0)continue;const tx=ball.origin.x+(p.x-ball.origin.x)*u,ty=ball.origin.y+(p.y-ball.origin.y)*u-180*u*(1-u);C.crystal(c,tx,ty,4-j*.7,r.playtime,P);}
    orb(c,x,y,frame);for(let i=0;i<(r.cards.includes('C01')?4:3);i++){const a=r.playtime*9+i*Math.PI*2/3;C.crystal(c,x+Math.cos(a)*13,y+Math.sin(a)*9,3,a,P);}
   }else if(s.grade===1)arcaneCrystal(c,p.x,p.y,6+2*clamp(age/RANGED_MAGIC_IMPACT_DELAY));
   else if(s.grade===2){C.star(c,r.hero.x,r.hero.y-64,7,r.playtime,P);const y=p.y-105*(1-t);for(let i=1;i<=5;i++)C.star(c,p.x+(i%2?2:-2),y-i*9,Math.max(1.2,4-i*.5),r.playtime+i,P);C.star(c,p.x,y,10.5,-Math.PI/2,P,5,[.40,.82,.94,1]);}
  }else{
   if(s.grade===0)for(let i=0;i<4;i++){const a=i*Math.PI/2+r.playtime;C.zap(c,r.hero.x+Math.cos(a)*22,r.hero.y+Math.sin(a)*22,r.hero.x+Math.cos(a)*8,r.hero.y+Math.sin(a)*8,frame+i,P);}
   else B.blob(c,r.hero.x,r.hero.y+3,13,5,frame,8,s.grade===2?blue:P);
  }
  c.restore();
 }
 function impact(c,r,e,age){
  if(age<0||age>.32)return;const P=ranged[e.grade],p=age/.32,frame=Math.floor(age*30);c.save();c.globalAlpha=F.dim(r,e.x,e.y,e.radius)*(1-clamp((p-.65)/.35));circle(c,e.x,e.y,e.radius);
  if(e.grade===0){B.blob(c,e.x,e.y,e.radius*(age<.04?.48:.25+.6*clamp(age/.12)),e.radius*(age<.04?.18:.30),frame,4,P);for(let i=0;i<7;i++){const a=i*2*Math.PI/7,d=e.radius*clamp(age/.13);C.crystal(c,e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,6*(1-p),a+age*8,P);}}
  if(e.grade===1){const size=age<.045?13*(1-age/.05):8+e.radius*.6*clamp((age-.045)/.09);arcaneCrystal(c,e.x,e.y,size);for(let i=0;i<8;i++){const a=i*Math.PI/4;C.crystal(c,e.x+Math.cos(a)*e.radius*clamp(age/.12),e.y+Math.sin(a)*e.radius*clamp(age/.12),6*(1-p),a,P);}}
  if(e.grade===2){C.star(c,e.x,e.y,e.radius*clamp(.35+age/.09),-Math.PI/2,P);for(let i=0;i<5;i++){const a=i*1.257+age*3;C.star(c,e.x+Math.cos(a)*e.radius*.65,e.y+Math.sin(a)*e.radius*.65,5*(1-p),a,P);}}
  c.restore();
 }
 function shield(r){const s=r.hero.meleeShield;return C.live(r)&&s?.points>0&&s.until>r.playtime?s:null;}
 const draw=F.draw;F.draw=function(c,r){draw(c,r);if(!C.live(r))return;const s=C.spec(r);if(!s||![1,2].includes(s.index))return;
  for(const p of r.pendingStrikes)if(s.index===2&&p.type==='collectionSlam')preparation(c,r,p,s);
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(e.kind==='collectionImpact')impact(c,r,e,age);if(e.kind==='collectionWave')wave(c,r,e,age);

  }
 };
 const front=F.drawFront;F.drawFront=function(c,r){front(c,r);if(!C.live(r))return;const caster=C.spec(r);if(caster?.index===1)for(const pending of r.pendingStrikes)if(pending.type==='collectionBurst')preparation(c,r,pending,caster);
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(!['collectionImpact','collectionWave'].includes(e.kind)||age<0||age>.16)continue;const P=e.line===1?ranged[e.grade]:melee[e.grade];
   for(const h of e.hits){c.save();c.globalAlpha*=F.dim(r,h.x,h.y);const focused=h.centerImpact||h.id===e.focused,size=(focused?12:8)*(1-age/.18);
    if(e.line===1&&e.grade===0)C.crystal(c,h.x,h.y,size,e.angle,P);
    else if(e.line===1&&e.grade===1){for(let i=0;i<3;i++)C.crystal(c,h.x+(i-1)*6,h.y,size*.75,i+age*8,P);}
    else if(e.line===1&&e.grade===2)C.star(c,h.x,h.y,size,age*8,P);
    else if(e.grade===0)C.zap(c,h.x-10,h.y-5,h.x+10,h.y+4,h.id+Math.floor(age*60),P);
    else B.blob(c,h.x,h.y-4,size,size*.75,Math.floor(age*60),h.id,P);
    if(focused&&e.line===1)for(let i=0;i<3;i++){const a=i*2.1+age*4;C.crystal(c,h.x+Math.cos(a)*size*.7,h.y+Math.sin(a)*size*.7,size*.55,a,P);}
    if(h.centerImpact&&e.line===2&&age<2/60){F.rect(c,h.x-8,h.y-1,16,2,P[0]);F.rect(c,h.x-1,h.y-8,2,16,P[0]);}
    if(h.armor)C.crystal(c,h.x,h.y,12*(1-age/.18),Math.PI/4,P);c.restore();
   }
  }
  const s=shield(r);if(s){c.save();c.globalAlpha*=.45*F.dim(r,r.hero.x,r.hero.y);const pts=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3-Math.PI/6;return[r.hero.x+Math.cos(a)*25,r.hero.y-12+Math.sin(a)*25];});F.pixelPolygon(c,pts,'#16416E');
   c.globalAlpha=Math.min(1,(s.until-r.playtime)/.15)*F.dim(r,r.hero.x,r.hero.y);for(let i=0;i<6;i++){const a=pts[i],b=pts[(i+1)%6];F.pixelPolygon(c,[a,b,[b[0]+1,b[1]+1],[a[0]+1,a[1]+1]],'#7FE8FF');}
   for(let i=0;i<Math.ceil((MELEE_SHIELD_POINTS-s.points)/2);i++)C.zap(c,r.hero.x+(i-2)*6,r.hero.y-30,r.hero.x+(i-1)*7,r.hero.y+1,i,blue);c.restore();
  }
 };
 return {ranged,melee,blue,black,preparation,impact,wave,wavePhases,shield,orb,arcaneCrystal,rune,blackTongue,rupture};
})();
