const ar12P2Unit = unit=>AR12_P2&&new URLSearchParams(location.search).get('p2'+unit)!=='0';
if(AR12_P2){
 const resized=new ResizeObserver(e=>e.forEach(({target})=>target.classList.toggle('ar12-size-notched',target.getBoundingClientRect().height>=28)));
 const seen=new WeakSet();
 const reflect=()=>{
  const screen=document.getElementById('screen'), over=document.getElementById('overlay');
  if(screen){
   const key=screen.querySelector('#start')?'a':screen.querySelector('.pv3-card-view')?'b':screen.querySelector('.result-panel')?'d':null;
   screen.toggleAttribute('data-ar12-disabled',!!key&&!ar12P2Unit(key));
  }
  if(over){
   const key=over.classList.contains('collection-overlay')?'c':over.querySelector('#ar35Confirm')?'e':over.querySelector('.growth-grid')?'a':over.querySelector('#dlgResume,#dlgConfirmQuit')?'f':null;
   over.toggleAttribute('data-ar12-disabled',!!key&&!ar12P2Unit(key));
  }
  for(const el of document.querySelectorAll('#screen:has(#start) .wallet,#screen:has(#start) .options label,.result-panel .wallet,.collection-overlay .ar35-panel,.collection-overlay .collection-card')){
   if(!seen.has(el)){seen.add(el);resized.observe(el);}
  }
 };
 addEventListener('DOMContentLoaded',()=>{new MutationObserver(reflect).observe(document.body,{childList:true,subtree:true});reflect();});
}
