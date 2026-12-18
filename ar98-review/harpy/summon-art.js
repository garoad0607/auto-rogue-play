// R14c: derived copies of existing sheets; no entity fields or simulation writes.
const AR98_SUMMON_ART=(()=>{
 const copies=new WeakMap(),deaths=new WeakMap(),contrastImages=new Map();
 const p2=e=>['ABYSS_STALKER_R10','VOID_WATCHER_R10'].includes(e?.type??e?.unitType);
 function contrast(im){
  if(typeof AR98_R14C_CONTRAST==='undefined'||!im?.src)return im;
  const key=im.src.split('/').pop().split('?')[0],ref=AR98_R14C_CONTRAST[key];if(!ref)return im;
  if(!contrastImages.has(ref)){const image=new Image();image.src=ref;contrastImages.set(ref,image);}
  const out=contrastImages.get(ref);return out.complete&&out.naturalWidth?out:im;
 }
 function select(r,e){
  if(!r||!e||e.ar90Nest)return null;
  const type=e.type??e.unitType,k=r.ar90?.k;
  // R16d: nest hatchlings use the authored beetle atlas (bat v003); queen keeps it as-is, gate gets a plain tint.
  if(['nest','gate'].includes(k)&&type==='BAT_R2'&&e.ar90Summon)return k==='nest'?null:'gateHatch';
  if(['nest','gate'].includes(k)&&type==='RIFT_SUMMON_R12'&&r.ar90.stage===3)return null; // R16d: own authored sheet, no recolor
  if(['nest','gate'].includes(k)&&((type==='BAT_R2'&&(e.ar90Summon||e.ar90Split))||(type==='RIFT_SUMMON_R12'&&r.ar90.stage===3)))return k==='nest'?'queen':'gate';
  if(!r.ar90&&r.mode==='campaign'&&r.room===8&&e.room09Minion&&['SPORELING_R7','FUNGAL_SENTRY_R8'].includes(type))return 'spore';
  return null;
 }
 function sheet(im,theme){
  if(!theme||!im||!(im.naturalWidth||im.width)||!(im.naturalHeight||im.height))return im;
  if('complete' in im&&!im.complete)return im;
  if(theme==='gateHatch'){
   let variants=copies.get(im);if(!variants){variants=new Map();copies.set(im,variants);}if(variants.has(theme))return variants.get(theme);
   const out=document.createElement('canvas');out.width=im.naturalWidth||im.width;out.height=im.naturalHeight||im.height;
   const c=out.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,0,0);c.globalCompositeOperation='color';c.globalAlpha=.7;c.fillStyle='#8a5fd0';c.fillRect(0,0,out.width,out.height);
   c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.drawImage(im,0,0);variants.set(theme,out);return out;
  }
  let variants=copies.get(im);if(!variants){variants=new Map();copies.set(im,variants);}if(variants.has(theme))return variants.get(theme);
  const out=document.createElement('canvas');out.width=im.naturalWidth||im.width;out.height=im.naturalHeight||im.height;
  const c=out.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,0,0);
  c.globalCompositeOperation='source-atop';c.globalAlpha=.53;c.fillStyle=theme==='queen'?'#adb44e':theme==='gate'?'#9873cb':'#bb8754';c.fillRect(0,0,out.width,out.height);
  // Source-atop keeps every original silhouette/alpha and every animation cell.
  for(let y=0;y<out.height;y+=16)for(let x=0;x<out.width;x+=16){
   c.globalAlpha=.56;c.lineWidth=1;
   if(theme==='queen'){
    c.fillStyle='#46512a';c.beginPath();c.moveTo(x+2,y+5);c.lineTo(x+8,y+2);c.lineTo(x+14,y+5);c.lineTo(x+12,y+10);c.lineTo(x+4,y+10);c.closePath();c.fill();
    c.strokeStyle='#dce68c';c.beginPath();c.moveTo(x+3,y+5);c.lineTo(x+8,y+3);c.lineTo(x+13,y+5);c.stroke();
   }else if(theme==='gate'){
    c.strokeStyle='#9aeee6';c.strokeRect(x+5,y+4,5,6);c.beginPath();c.moveTo(x+7,y+1);c.lineTo(x+7,y+13);c.moveTo(x+3,y+7);c.lineTo(x+12,y+7);c.stroke();
   }else{
    c.strokeStyle='#e3c696';c.beginPath();c.moveTo(x+3,y+16);c.lineTo(x+8,y+9);c.lineTo(x+6,y+1);c.moveTo(x+8,y+9);c.lineTo(x+14,y+5);c.stroke();
    c.fillStyle='#e6a647';c.fillRect(x+12,y+3,2,2);
   }
  }
  variants.set(theme,out);return out;
 }
 function begin(c,r,e,forced){
  const theme=forced??select(r,e);if(!theme&&!p2(e))return ()=>{};
  const draw=c.drawImage;c.drawImage=function(im,...args){return draw.call(this,theme?sheet(im,theme):contrast(im),...args);};
  const fill=c.fillRect;
  if(theme&&theme!=='gateHatch'&&typeof fill==='function')c.fillRect=function(...args){
   const previous=this.fillStyle,hex=String(previous).replace('#','');
   if(hex.length===6&&previous!=='#f9fff2'){
    const value=parseInt(hex,16),light=(((value>>16)&255)+((value>>8)&255)+(value&255))/3;
    this.fillStyle=(theme==='queen'?['#394329','#8d9c49','#d8df98']:theme==='gate'?['#342840','#8864aa','#a6e4e0']:['#4d3832','#ac7850','#e1c08b'])[light<65?0:light<150?1:2];
   }
   try{return fill.apply(this,args);}finally{this.fillStyle=previous;}
  };
  return ()=>{c.drawImage=draw;if(fill)c.fillRect=fill;};
 }
 function capture(r,e,fx){const theme=select(r,e);if(theme||p2(e))deaths.set(fx,{theme,type:e.type});}
 function death(c,r,fx){const data=deaths.get(fx);return data?begin(c,r,{type:data.type},data.theme):()=>{};}
 const rows=[['queen','bat','여왕 박쥐'],['queen','rift-summon','여왕 소환병'],['gate','bat','관문 박쥐'],['gate','rift-summon','관문 소환병'],['spore','sporeling','포자충'],['spore','fungal-sentry','균사 포탑']];
 function demo(c,r,w,h){
  if(typeof AR98_DEBUG==='undefined'||!AR98_DEBUG.enabled||new URLSearchParams(location.search).get('ar98summondemo')!=='1')return;
  if(typeof AR978Atlas==='undefined')return;
  const spec=AR978Atlas.spec();if(!spec)return;
  const data=AR978Atlas.data(),states=['idle','move','warn','strike','hit','death'],state=states[Math.floor(r.playtime/1.5)%6];
  c.save();c.fillStyle='#111725ee';c.fillRect(8,38,230,440);c.fillStyle='#eee';c.font='12px sans-serif';c.textAlign='center';c.fillText('원형 / 소환자 변형 · '+state,122,56);
  rows.forEach(([theme,key,label],i)=>{
   const g=data.groups.find(g=>g.key===key),version=key==='sporeling'?'v003':key==='bat'&&theme!=='spore'?'v003':key==='rift-summon'?(theme==='queen'?'v004':'v005'):g.active,im=AR978Atlas.atlas(g.versions[version]),shown=key==='bat'?(theme==='gate'?'gateHatch':null):key==='rift-summon'?null:theme;
   const y=105+i*62;c.fillStyle='#eee';c.fillText(label,122,y+23);if(!im)return;
   const row=state==='move'?spec.rowsByState.move[Math.floor(r.playtime*8)%2]:state==='death'?spec.rowsByState.death[Math.floor(r.playtime*3)%3]:spec.rowsByState[state];
   const col=['hit','death'].includes(state)?1:Math.floor(r.playtime/2)%8;
   for(let j=0;j<2;j++)c.drawImage(j&&shown?sheet(im,shown):im,col*128,row*128,128,128,42+j*115-44,y-66,88,88);
  });c.restore();
 }
 return {select,sheet,begin,capture,death,demo};
})();
