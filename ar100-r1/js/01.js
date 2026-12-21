
const AR12_FLAGS=Object.fromEntries('abcde'.split('').map(k=>[k,new URLSearchParams(location.search).get(k)!=='0']));
function ar12SetFlags(){for(const [k,on] of Object.entries(AR12_FLAGS))document.documentElement.classList.toggle('ar12-'+k,on);}
ar12SetFlags();
function ar12Rect(ctx,x,y,w,h,color){
 if(w<=0||h<=0)return;const m=ctx.getTransform();
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=color;
 const left=Math.round(x*m.a+m.e),top=Math.round(y*m.d+m.f);
 ctx.fillRect(left,top,Math.round((x+w)*m.a+m.e)-left,Math.round((y+h)*m.d+m.f)-top);ctx.restore();
}
function ar12LayoutCommon(){
 const hit=document.querySelector('.ar12-common-hit'), hud=hit?.closest('header');
 const first=hit?.parentElement?.querySelector('.common-enhancement'), slot=hud?.querySelector('[data-hud-skill]');
 if(hud?.classList.contains('s37-hud'))return;
 if(!hit||!hud||!first||!slot)return;
 const hr=hud.getBoundingClientRect(), fr=first.getBoundingClientRect(), br=slot.getBoundingClientRect();
 hit.style.width=Math.max(44,hr.right-fr.left)+'px';
 hit.style.height=(br.top-hr.top)+'px';
}
window.addEventListener('resize',ar12LayoutCommon);
const ar12BadgeMasks=new Map();
function ar12BadgeText(ctx,txt,x,y,w,color){
 const key=txt+'|'+w+'|'+color;
 let c=ar12BadgeMasks.get(key);
 if(!c){
  c=document.createElement('canvas');c.width=Math.ceil(w)*3;c.height=48;
  const g=c.getContext('2d');g.scale(3,3);g.font='bold 11px system-ui';
  g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,8);
  g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,w,16);
  if(ar12BadgeMasks.size>=128)ar12BadgeMasks.clear();ar12BadgeMasks.set(key,c);
 }
 ctx.drawImage(c,x,y,w,16);
}
function ar12Frame(ctx,x,y,w,h,bg='#202d3c'){
 ar12Rect(ctx,x,y,w,h,'#536b7b');
 ar12Rect(ctx,x+1,y+1,w-2,h-2,bg);
}
