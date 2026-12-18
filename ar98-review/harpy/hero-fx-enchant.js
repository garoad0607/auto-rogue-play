// Visual table is deliberately independent of native ENCHANTED_COLORS.
window.AR98_HERO_ENCHANT=(()=>{
 const C=AR98_HERO_COLLECTION,F=C.F,B=AR98_HERO_FLAME,clamp=x=>Math.max(0,Math.min(1,x));
 const palettes=Object.freeze([Object.freeze(['#FFFFFF','#FFE364','#BA9334','#68502C']),Object.freeze(['#FFF4B0','#FF5B38','#BA352C','#642638']),Object.freeze(['#FFFFFF','#B881FF','#120E1E','#251D39'])]);
 ['thunder','flameChip','rift'].forEach((kind,i)=>C.register('enchant-'+i,palettes[i],kind));
 C.on((r,e)=>{if(e.kind==='collectionSlash')for(const h of e.hits)C.debris(r,{...e,x:h.x,y:h.y},'enchant-'+e.grade,palettes[e.grade],e.grade===1?'rising':'rotating',3);
  if(e.kind==='collectionBrandConsume')C.debris(r,e,'enchant-'+e.grade,palettes[e.grade],e.grade===1?'rising':'rotating',2);
 });
 function clip(c,e){c.beginPath();c.moveTo(e.x,e.y);c.arc(e.x,e.y,e.radius,e.angle-e.arc/2,e.angle+e.arc/2);c.closePath();c.clip();}
 function point(e,a,r){return[e.x+Math.cos(e.angle+a)*r,e.y+Math.sin(e.angle+a)*r];}
 function slash(c,r,e,age){
  const life=e.quick?.20:.26;if(age<0||age>=life)return;
  const P=palettes[e.grade],p=age/life,frame=Math.floor(age*60),base={...e,life,variant:'base',enhanced:e.grade===2?false:e.enhanced};
  const drawPalette=e.grade===2?['#FFFFFF','#251D39','#120E1E','#B881FF']:P;
  c.save();c.globalAlpha=F.dim(r,e.x,e.y,e.radius);clip(c,e);
  // The actual approved Stage-A band: identical radial growth, hand connection and sector sweep.
  F.swordArt.crescent(c,base,age,{palette:drawPalette,core:e.grade===2?'#120E1E':P[0],collapse:e.grade===2});
  const s=F.swordArt.pose(base,age),span=s.lead-s.start,closing=clamp((p-.62)/.38),thin=e.grade===2?s.thin*(1-closing):s.thin;
  const outer=s.outer-(e.grade===2?e.radius*.23*closing:0);
  if(e.grade===2)riftEdges(c,r,e,age,false);
  const low=!!r.settings?.lowFx;
  for(let i=0;i<6;i+=low?2:1){
   const t=(i+.5)/6,a=s.start+span*t,thickness=s.outer*.61*Math.pow(Math.sin(t*Math.PI),.45)*(.74+.26*t)*thin,inside=Math.max(14,outer-thickness),rr=(outer+inside)/2;
   if(e.grade===0){C.zap(c,...point(e,a,rr),...point(e,a+.10,Math.min(e.radius,rr+7)),frame*7919+i,P);}
   if(e.grade===1&&p>.14){const [x,y]=point(e,a,inside+2);B.tongue(c,x,y,e.angle+a-Math.PI/2,12+7*Math.sin(frame+i),6*thin,Math.floor(frame/2),i,.30,P);}
   if(e.grade===2&&p>.08&&p<.91){
    // Crackle runs along BOTH rims of the same filled dark band.
    for(const radius of [inside+2,outer-2])C.zap(c,...point(e,a,radius),...point(e,Math.min(s.lead,a+.11),radius),frame*7919+i+Math.round(radius),P,.65*(1-closing));
   }
  }
  if(e.grade===2&&p>.90){const rr=e.radius*.77,front=[],back=[];for(let i=0;i<=32;i++){const a=-e.arc/2+e.arc*i/32;front.push(point(e,a,rr));back.unshift(point(e,a,rr-1));}F.pixelPolygon(c,front.concat(back),'#FFFFFF');}
  if(e.empowered){const secondary={...base,radius:e.radius*.70,enhanced:false};F.swordArt.crescent(c,secondary,age,{palette:drawPalette,core:e.grade===2?'#120E1E':P[0],collapse:e.grade===2});}
  c.restore();
 }
 function riftEdges(c,r,e,age,foreground){
  const life=e.quick?.20:.26,p=age/life;if(p<.08||p>.91)return;
  const s=F.swordArt.pose({...e,life,variant:'base'},age),closing=clamp((p-.62)/.38),outer=s.outer-e.radius*.23*closing,thin=s.thin*(1-closing),span=s.lead-s.start,frame=Math.floor(age*30);
  c.save();clip(c,e);c.globalAlpha=F.dim(r,e.x,e.y,e.radius);
  for(const edge of [0,1]){
   const CN=r.settings?.lowFx?24:48,contour=[];for(let i=0;i<=CN;i++){const t=i/CN,a=s.start+span*t,w=s.outer*.61*Math.pow(Math.sin(t*Math.PI),.45)*(.74+.26*t)*thin;contour.push({a,radius:edge===0?outer:Math.max(14,outer-w),w});}
   const band=(offset,width,color)=>{const out=[],back=[];for(const q of contour){const direction=edge===0?-1:1,w=Math.min(width,q.w*.3);out.push(point(e,q.a,q.radius+direction*offset));back.unshift(point(e,q.a,q.radius+direction*(offset+w)));}F.polygon(c,out.concat(back),color);};
   if(!foreground){c.save();c.globalAlpha*=.18;band(-3,8,'#B881FF');c.restore();band(0,2,'#B881FF');}
   else {band(0,2,'#B881FF');band(2,1,'#FFFFFF');}
  }
  if(foreground)for(let i=0;i<4;i+=r.settings?.lowFx?2:1){const edge=i%2,t=.13+i*.20,a=s.start+span*t,w=s.outer*.61*Math.pow(Math.sin(t*Math.PI),.45)*(.74+.26*t)*thin,rr=edge?Math.max(14,outer-w)+2:outer-2;
   C.zap(c,...point(e,a,rr),...point(e,Math.min(s.lead,a+.20),rr),frame*7919+i,['#FFFFFF','#E9C9FF','#B881FF','#694193'],.9);
  }
  c.restore();
 }
 function brand(c,x,y,grade,time,amount=1){
  const P=palettes[grade],r=8*amount;
  // Angular elemental glyphs, no orbiting diamonds (C19 uses those).
  if(grade===0){C.zap(c,x-r,y-r,x+r,y+r,Math.floor(time*30),P);F.pixelPolygon(c,[[x-r,y],[x,y-r],[x+2,y-r],[x-r+2,y]],P[1]);}
  else if(grade===1){for(let i=0;i<3;i++)B.tongue(c,x+(i-1)*5,y+5,-Math.PI/2,10*amount,3,Math.floor(time*30),i,.3,P);}
  else {for(const side of [-1,1])F.pixelPolygon(c,[[x+side*r,y-r],[x+side*r*.55,y-r],[x+side*r*.65,y+r],[x+side*r,y+r]],P[1]);C.zap(c,x-3,y-r,x+2,y+r,Math.floor(time*30),P);}
 }
 function brands(r){return C.live(r)&&C.spec(r)?.index===3?r.enemies.filter(e=>!e.dead&&e.hp>0&&e.enchantedMarkUntil>r.playtime):[];}
 const draw=F.draw;F.draw=function(c,r){draw(c,r);if(!C.live(r)||C.spec(r)?.index!==3)return;const s=C.spec(r);
  for(const p of r.pendingStrikes)if(p.type==='collectionEnchantedWindup'){
   const progress=clamp(1-p.in/ENCHANTED_SLASH_WARNING),a=p.angle-(p.halfArc??SWORD_HALF_ARC)+progress*(p.halfArc??SWORD_HALF_ARC)*2,x=r.hero.x+Math.cos(a)*17,y=r.hero.y+Math.sin(a)*17,P=palettes[s.grade];
   for(let i=0;i<4;i++){const b=i*Math.PI/2+progress*4,d=16*(1-progress);C.crystal(c,x+Math.cos(b)*d,y+Math.sin(b)*d,3+(p.targets===5?2:0),b,P);}F.rect(c,x,y,3,3,P[0]);
  }
  for(const e of F.state(r).events)if(e.kind==='collectionSlash')slash(c,r,e,r.playtime-e.t);
 };
 const front=F.drawFront;F.drawFront=function(c,r){front(c,r);if(!C.live(r))return;const s=C.spec(r);if(s?.index!==3)return;
  for(const e of brands(r)){c.save();c.globalAlpha*=F.dim(r,e.x,e.y)*clamp((e.enchantedMarkUntil-r.playtime)/.25);brand(c,e.x,e.y-(e.radius||12)-15,s.grade,r.playtime);c.restore();}
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(e.line!==3||age<0||age>.26||!['collectionSlash','collectionBrandConsume'].includes(e.kind))continue;const P=palettes[e.grade];
   if(e.kind==='collectionSlash'&&e.grade===2)riftEdges(c,r,e,age,true);
   if(age>.18)continue;
   for(const h of e.hits){c.save();c.globalAlpha*=F.dim(r,h.x,h.y);const size=10*(1-age/.2);
    if(e.grade===0)C.zap(c,h.x-10,h.y-6,h.x+10,h.y+3,h.id+Math.floor(age*60),P);
    if(e.grade===1)B.blob(c,h.x,h.y-4,size,size*.8,Math.floor(age*30),h.id,P);
    if(e.grade===2){F.pixelPolygon(c,[[h.x-13,h.y-3],[h.x+2,h.y-1],[h.x+11,h.y+4],[h.x+3,h.y+3],[h.x-12,h.y]],P[1]);C.zap(c,h.x-11,h.y-3,h.x+11,h.y+3,Math.floor(age*60)+h.id,P);}
    if(e.kind==='collectionBrandConsume'){brand(c,h.x,h.y-12,e.grade,age,1+age*3);C.crystal(c,h.x,h.y-8,size,age*10,P);}
    if(h.armor)C.crystal(c,h.x,h.y,size*1.3,Math.PI/4,P);c.restore();
   }
  }
 };
 return {palettes,slash,brand,brands,riftEdges};
})();
