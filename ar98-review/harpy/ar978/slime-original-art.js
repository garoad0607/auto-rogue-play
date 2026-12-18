// Renderer-only. Sample the unmodified legacy sheet; author face visibility and
// slight gel lean in texture space. No new base silhouette, palettes, or combat.
const AR978SlimeOriginal=(()=>{
 const P=48,C=56;
 const profiles=[{face:0,lean:0,side:'front'},{face:3,lean:1,side:'quarter'},{face:8,lean:2,side:'side'},{face:10,lean:2,side:'rear-quarter'},{face:0,lean:0,side:'back'}];
 const frames=[0,1,3,0,2,4];
 const deathFrames=[6,8,9];
 function shape(src,dir,index,state){
  const out=new Uint8ClampedArray(src),p=profiles[dir];
  const get=(x,y)=>4*(y*P+x);
  const alpha=(x,y)=>x>=0&&x<P&&y>=0&&y<P?src[get(x,y)+3]:0;
  const yr=index===2?[27,36]:index===4?[30,39]:[28,38];
  const xr=index===2?[14,36]:[14,37];
  const mix=(l,r,w)=>Math.round(l*(1-w)+r*w);
  const faceMask=new Uint8Array(P*P);
  for(let y=yr[0];y<=yr[1];y++)for(let x=xr[0];x<=xr[1];x++){
   const i=get(x,y),r=src[i],g=src[i+1],b=src[i+2];
   if((r>=g*.99&&(g<115||r>g*1.1))||(g<48&&r>g*.6&&b>g*.35))faceMask[y*P+x]=255;
  }
  const clean=(data,x,y)=>{
   const ai=get(x,y),l=get(13,y),r=get(38,y),rel=(x-13)/25;
   for(let j=0;j<3;j++)data[ai+j]=mix(src[l+j],src[r+j],rel);
  };
  const texture=new Uint8ClampedArray(src);
  if(dir)for(let y=yr[0];y<=yr[1];y++)for(let x=xr[0];x<=xr[1];x++){
   if(faceMask[y*P+x])clean(texture,x,y);
  }
  for(let y=0;y<P;y++)for(let x=0;x<P;x++){
   const i=get(x,y),A=src[i+3];
   if(!A)continue;
   const adjacent=alpha(x-1,y)+alpha(x+1,y)+alpha(x,y-1)+alpha(x,y+1);
   if(A<72&&adjacent===0){out[i+3]=0;continue;}
   const phase=state===1?1:state===2?-1:0;
   const shift=p.lean&&y>9&&y<36?Math.round(p.lean*(35-y)/27)+phase:0;
   const sx=Math.max(0,Math.min(P-1,x-shift)), from=(dir&&alpha(sx,y)>170)?get(sx,y):i;
   const originalFace=faceMask[y*P+x]!==0;
   for(let j=0;j<3;j++)out[i+j]=dir?texture[from+j]:src[i+j];
   if(!dir&&originalFace)continue;
   if(out[i+1]>out[i]*1.06&&A>215&&adjacent>=750){
    // Discrete highlight and reflected light: the original emerald hue stays the same.
    const glow=((x-18-p.lean)**2+(y-19)**2<66)&&out[i+1]>102?7:(y>=40&&y<=43&&out[i+1]>99?3:0);
    out[i]=Math.min(255,out[i]+Math.round(glow*.65));out[i+1]=Math.min(255,out[i+1]+glow);out[i+2]=Math.min(255,out[i+2]+Math.round(glow*.45));
   }
  }
  if(dir&&p.side!=='back')for(let y=yr[0];y<=yr[1];y++)for(let x=xr[0];x<=xr[1];x++){
   if(!faceMask[y*P+x])continue;
   if(p.side==='side'&&x<21)continue;
   if(p.side==='rear-quarter'&&(x<27||y>yr[0]+5))continue;
   const dx=x+p.face;if(dx>=P||alpha(dx,y)<195)continue;
   const i=get(x,y),a=get(dx,y);for(let j=0;j<3;j++)out[a+j]=src[i+j];
  }
  return out;
 }
 function create(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 function build(legacy){
  if(!legacy?.complete||legacy.naturalWidth!==240||legacy.naturalHeight!==96)return null;
  const src=create(P,P),sc=src.getContext('2d',{willReadFrequently:true});
  const atlases=[create(C*5,C*6),create(C*2,C*3)];
  function read(frame){sc.clearRect(0,0,P,P);sc.drawImage(legacy,frame%5*P,Math.floor(frame/5)*P,P,P,0,0,P,P);return sc.getImageData(0,0,P,P);}
  function paste(ctx,x,y,frame,dir,row,flip){
   const raw=read(frame);let result;
   if(row<6)result=shape(raw.data,dir,frame,row);else result=raw.data;
   const log=ctx.createImageData(P,P);
   if(flip){for(let yy=0;yy<P;yy++)for(let xx=0;xx<P;xx++){const src=4*(yy*P+xx),dst=4*(yy*P+P-1-xx);log.data.set(result.subarray(src,src+4),dst);}}
   else log.data.set(result);
   if(row===3){ // preserve the feet while a short, compact windup is drawn
    const scratch=create(P,P);scratch.getContext('2d').putImageData(log,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(scratch,x+4,y+7,P,P-3);
   }else ctx.putImageData(log,x+4,y+4);
  }
  for(let row=0;row<6;row++)for(let col=0;col<5;col++){
   if(row===5){if(col===0||col===2)paste(atlases[0].getContext('2d'),col*C,row*C,frames[row],2,row,col===0);}
   else paste(atlases[0].getContext('2d'),col*C,row*C,frames[row],col,row,false);
  }
  for(let row=0;row<3;row++)for(let col=0;col<2;col++)paste(atlases[1].getContext('2d'),col*C,row*C,deathFrames[row],0,6+row,col===0);
  return atlases;
 }
 let cache=null,original=null;
 function get(legacy,death=false){
  if(!cache){
   // On a direct QA-room entry the stock asset loader can still be idle.
   // Use the same original WebP, loading it only when the first slime is painted.
   if(!(legacy?.complete&&legacy.naturalWidth===240&&legacy.naturalHeight===96)){
    if(!original){original=new Image();original.decoding='async';original.src='./assets/png/2e3734a6a3c3c6878a2059cb0740db813f47c78173ebc70343ad35dadb455ebe.webp';}
    legacy=original;
   }
   cache=build(legacy);
  }
  return cache?.[death?1:0]??null;
 }
 return {get,build,shape};
})();
if(typeof module!=='undefined')module.exports=AR978SlimeOriginal;
