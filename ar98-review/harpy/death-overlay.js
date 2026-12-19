// Wall-clock presentation survives staged save clones and a failed settlement.
// No settlement, retry, persistence, reward, or simulation values are changed.
const AR98_DEATH_OVERLAY=(()=>{
 const style=document.createElement('style');
 style.textContent='.ar98-death-hold #overlay,.ar98-death-hold #screen{visibility:hidden!important}';document.head.appendChild(style);
 const failed=new WeakSet(),shown=new WeakSet();
 const disposable=r=>AR98_DEBUG.enabled&&r.mode==='tower'&&/^tower-/.test(String(r.ar97BossReview));
 const active=(r,now=performance.now())=>(typeof AR97_BOSS_DEATH!=='undefined'&&!!AR97_BOSS_DEATH.visual?.(r,now))||(typeof AR98_DEATH_REVIEW!=='undefined'&&!!AR98_DEATH_REVIEW.heroVisual?.(r,now));
 let layer=null;
 function keepArena(){
  if(layer)return;
  const screen=$('screen'),source=appEls.canvas||screen?.querySelector('canvas');
  if(!screen?.cloneNode||!source)return;
  const box=screen.getBoundingClientRect(),canvasBox=source.getBoundingClientRect();
  const copy=screen.cloneNode(true),canvas=copy.querySelector('canvas');if(!canvas)return;
  if(RUN?.ar90?.k==='nest'&&RUN.ar90.stage===3)queenHud(screen,copy);
  else if(copy.querySelector('.ar97-bh'))bossHud(screen,copy); // AR-97 unified boss HUD: the copy loses #screen/#s37-health styles
  copy.removeAttribute('id');for(const el of copy.querySelectorAll('[id]'))el.removeAttribute('id');
  copy.setAttribute('aria-hidden','true');copy.inert=true;
  Object.assign(copy.style,{position:'fixed',left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',zIndex:'2147483000',background:'#080f20',pointerEvents:'none',overflow:'hidden'});
  const w=canvasBox.width||source.clientWidth,h=canvasBox.height||source.clientHeight;
  if(!(w>0&&h>0))return;
  canvas.width=source.width;canvas.height=source.height;canvas.style.width=w+'px';canvas.style.height=h+'px';
  const ctx=canvas.getContext('2d');ctx.drawImage(source,0,0);
  document.body.appendChild(copy);layer={copy,ctx,w,h,dpr:source.width/w};
 }
 // Queen death copy only: id-keyed HUD rules stop matching once ids are stripped, so
 // freeze the live computed layout onto the copy and show the boss at 0 HP.
 function hudStyles(screen,copy){
  const src=[screen,...screen.querySelectorAll('*')],dst=[copy,...copy.querySelectorAll('*')];
  for(let i=0;i<src.length&&i<dst.length;i++){
   const o=src[i];if(o.tagName==='CANVAS'||!(o.closest('header.hud')||o.closest('.ar87-combat-meta')))continue;
   const cs=getComputedStyle(o),st=dst[i].style;for(let k=0;k<cs.length;k++){const n=cs[k];st.setProperty(n,cs.getPropertyValue(n));}
  }
 }
 function zeroBoss(copy){
  const bar=copy.querySelector('#s37-health i');if(bar)bar.style.width='0%';
  const hp=copy.querySelector('.ar97-bh-hp');if(hp)hp.textContent=hp.textContent.replace(/^[\d,]+/,'0');const trail=copy.querySelector('.ar97-bh-trail');if(trail)trail.style.width='0%';
  const gg=copy.querySelector('.ar97-bh-gg');if(gg)gg.style.display='none';
  const info=copy.querySelector('#arenaInfo');if(info)info.textContent=info.textContent.replace(/보스 HP\s*[\d,]+\s*\//,'보스 HP 0 /');
 }
 function queenHud(screen,copy){
  hudStyles(screen,copy);
  const name=copy.querySelector('.s37-name')?.firstChild;
  if(name?.nodeType===3&&RUN.ar90.visualPreview&&typeof AR97_NEST_QUEEN!=='undefined'&&AR97_NEST_QUEEN.enabled&&AR97_NEST_QUEEN.ready?.())name.nodeValue='딱정벌레 여왕 ';
  if(!s37Boss(RUN))zeroBoss(copy); // a living queen (hero death) keeps her HP
 }
 function bossHud(screen,copy){hudStyles(screen,copy);if(!s37Boss(RUN))zeroBoss(copy);}
 function visibility(on){
  if(on)keepArena();
  document.documentElement.classList.toggle('ar98-death-hold',on);
  if(!on&&layer){layer.copy.remove();layer=null;}
 }
 function beforePanel(){if(active(RUN))visibility(true);}
 function paintArena(){
  if(!layer)return;
  layer.ctx.setTransform(layer.dpr,0,0,layer.dpr,0,0);paintWorld(layer.ctx,RUN,layer.w,layer.h);
 }
 // Entry guards cover direct calls as well as renderScene. Execute each view
 // immediately so its settlement/bindings run at their original time; only its
 // DOM is visually covered by the independently painted combat layer.
 for(const [get,set] of [
  [()=>resultView,f=>resultView=f],[()=>roomClearView,f=>roomClearView=f],
  [()=>cardView,f=>cardView=f],[()=>room12ResultView,f=>room12ResultView=f],[()=>ar87TowerClearView,f=>ar87TowerClearView=f],
  [()=>ar87TowerResultView,f=>ar87TowerResultView=f]
 ]){const view=get();set(function(...args){beforePanel();return view.apply(this,args);});}
 const terminal=ar87SaveTerminal;
 ar87SaveTerminal=async function(next){
  visibility(active(RUN));
  const out=await terminal(next);
  if(disposable(next.run)&&ar87FrameSettlement===next)failed.add(next.run);
  visibility(active(RUN));return out;
 };
 const render=renderScene;
 renderScene=function(...args){if(active(RUN)){visibility(true);return;}return render(...args);};
 const advance=advanceEndSceneTransition;
 advanceEndSceneTransition=function(now){
  const held=active(RUN,now),native=advance(now);
  visibility(held);
  if(held){if(appEls.arena?.isConnected)updateCombatHUD();paintArena();return true;}
  // Disposable address previews have no tower ledger to retry. Show only their
  // existing review result view; retain the failed settlement object untouched.
  if(disposable(RUN)&&(failed.has(RUN)||currentDialog==='ar87TerminalSave')){
   $('overlay')?.remove();
   if(!shown.has(RUN)){shown.add(RUN);resultView();return true;}
  }
  return native;
 };
 return {active,disposable,beforePanel};
})();
