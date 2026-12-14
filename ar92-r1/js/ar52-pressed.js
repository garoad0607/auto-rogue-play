
(() => {
 let press=null;
 const palette=new Map([
  ['46,107,99','#285e57'],['40,55,70','#23303e'],['32,45,60','#1c2835'],
  ['32,43,65','#1c2639'],['29,99,94','#195753'],['29,43,57','#192632'],
  ['30,63,59','#1a3734'],['90,42,46','#4f2528'],['36,70,88','#203e4d'],
  ['48,64,86','#2a384c'],['39,55,67','#22303b'],['27,40,52','#18232e'],
  ['24,41,67','#15243b'],['23,73,75','#144042'],['25,62,73','#163640'],
 ]);
 const locked=b=>b.matches(':disabled,[aria-disabled=true],[aria-busy=true],[inert] *,[hidden] *');
 const clear=()=>{
  if(!press)return;
  const {button,suppressIdleTween}=press;press=null;
  if(suppressIdleTween){
   button.setAttribute('data-ar52-restoring','');
   requestAnimationFrame(()=>requestAnimationFrame(()=>button.removeAttribute('data-ar52-restoring')));
  }
  button.removeAttribute('data-ar52-pressed');
  button.style.removeProperty('--ar52-pressed-body');
  button.style.removeProperty('--ar52-pressed-shadow');
  button.style.removeProperty('--ar52-label-pad-top');
  button.style.removeProperty('--ar52-label-pad-bottom');
  button.removeAttribute('data-ar52-text-pad');
 };
 const release=e=>{if(press?.id===e.pointerId)clear();};
 const leave=e=>{
  if(press?.id!==e.pointerId)return;
  const {left,top,right,bottom}=press.rect;
  if(e.clientX<left||e.clientX>=right||e.clientY<top||e.clientY>=bottom)clear();
 };
 document.addEventListener('pointerdown', e=>{
  if(!e.isPrimary||e.button!==0||press||e.defaultPrevented)return;
  const button=e.target.closest?.('button');if(!button||locked(button))return;
  const style=getComputedStyle(button),rect=button.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>=rect.right||e.clientY<rect.top||e.clientY>=rect.bottom)return;
  const rgb=style.backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  if(rgb)button.style.setProperty('--ar52-pressed-body',palette.get(rgb.slice(1).join(','))||'#23303e');
  const shadows=style.boxShadow.split(/,(?![^(]*\))/),bevel=/(-?\d+)px (-?\d+)px (?:0px 0px )?inset/;
  if(shadows.some(s=>bevel.test(s)&&Number(s.match(bevel)[2])!==0)){
   const rest=shadows.filter(s=>!(bevel.test(s)&&Number(s.match(bevel)[2])>0))
    .map(s=>s.replace(bevel,(full,x,y)=>Number(y)<0?(Number(x)<0?-1:Number(x))+'px -1px 0px 0px inset':full));
   button.style.setProperty('--ar52-pressed-shadow',rest.join(',')||'none');
  }
  // A text run stays the same node throughout the entire native gesture.
  const plainText=[...button.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
  const padTop=parseFloat(style.paddingTop), padBottom=parseFloat(style.paddingBottom);
  if(plainText&&Number.isFinite(padTop)&&padBottom>=1){
   button.style.setProperty('--ar52-label-pad-top',(padTop+1)+'px');
   button.style.setProperty('--ar52-label-pad-bottom',(padBottom-1)+'px');
   button.setAttribute('data-ar52-text-pad','');
  }
  press={button,id:e.pointerId,rect,suppressIdleTween:button.classList.contains('pv3-card')&&style.transitionDuration.split(',').some(t=>parseFloat(t)>0)};button.setAttribute('data-ar52-pressed','');
 },{capture:true,passive:true});
 document.addEventListener('pointermove',leave,{capture:true,passive:true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,release,{capture:true,passive:true});
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 new MutationObserver(()=>{if(press&&(!press.button.isConnected||locked(press.button)))clear();})
   .observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-busy','inert','hidden']});
})();
