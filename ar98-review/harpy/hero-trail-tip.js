// AR-97: finish two truncated gold trails in the display layer.
// Only empty pixels left of the source effect are touched; all authored pixels remain intact.
const AR97_HERO_TRAIL_TIP=(()=>{
 const seams=[{row:2,x:5,start:42,end:57,point:49},{row:3,x:6,start:21,end:37,point:28}];
 function complete(data,width,height){
  if(width!==384||height!==512)return false;
  for(const {row,x,start,end,point} of seams){
   const left=3*64,top=row*64;
   const at=(u,v)=>((top+v)*width+left+u)*4;
   for(let y=start;y<end;y++){
    const src=at(x,y), a=data[src+3];
    if(!a)continue;
    const half=y<point?point-start:end-point-1;
    const distance=Math.abs(y-point)/Math.max(half,1);
    const reach=(x-1)*Math.sqrt(Math.max(0,1-distance*distance));
    for(let d=1;d<=Math.ceil(reach);d++){
     const p=at(x-d,y);
     if(data[p+3])continue;
     const coverage=Math.max(0,Math.min(1,reach-d+.18));
     // A muted gold wash at the tip, not an extension of the white weapon.
     const fade=Math.round(a*coverage*(1-d/(x+.7)*.9));
     if(!fade)continue;
     data[p]=Math.max(169,data[src]); data[p+1]=Math.max(98,Math.min(215,data[src+1]));
     data[p+2]=Math.min(158,data[src+2]);data[p+3]=fade;
    }
   }
  }
  return true;
 }
 function compose(image){
  const sheet=document.createElement('canvas');
  sheet.width=image.naturalWidth;sheet.height=image.naturalHeight;
  const ctx=sheet.getContext('2d');ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,sheet.width,sheet.height);
  if(!complete(pixels.data,pixels.width,pixels.height))return image;
  ctx.putImageData(pixels,0,0);return sheet;
 }
 return Object.freeze({compose,complete});
})();
