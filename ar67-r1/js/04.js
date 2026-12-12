
addEventListener('DOMContentLoaded',()=>{
 if(!AR12_P2)return;
 const snap=e=>{const r=e.getBoundingClientRect(),d=devicePixelRatio||1,q=v=>Math.round(v*d)/d;
 for(const [side,delta] of Object.entries({left:q(r.left)-r.left,right:r.right-q(r.right),top:q(r.top)-r.top,bottom:r.bottom-q(r.bottom)}))e.style.setProperty('--ar49-'+side,(1+delta)+'px');};
 const watch=new ResizeObserver(entries=>entries.forEach(e=>snap(e.target)));
 const seen=new WeakSet();const all=()=>{for(const e of document.querySelectorAll('#dlgResume,.chapter')){snap(e);if(!seen.has(e)){seen.add(e);watch.observe(e);}}};
 new MutationObserver(all).observe(document.body,{subtree:true,childList:true});addEventListener('resize',all);all();
});
