// Wall-clock presentation survives staged save clones and a failed settlement.
// No settlement, retry, persistence, reward, or simulation values are changed.
const AR98_DEATH_OVERLAY=(()=>{
 const style=document.createElement('style');
 style.textContent='.ar98-death-hold #overlay{visibility:hidden!important}';document.head.appendChild(style);
 const failed=new WeakSet(),shown=new WeakSet();
 const disposable=r=>AR98_DEBUG.enabled&&r.mode==='tower'&&/^tower-/.test(String(r.ar97BossReview));
 const active=(r,now=performance.now())=>(typeof AR97_BOSS_DEATH!=='undefined'&&!!AR97_BOSS_DEATH.visual?.(r,now))||(typeof AR98_DEATH_REVIEW!=='undefined'&&!!AR98_DEATH_REVIEW.heroVisual?.(r,now));
 function visibility(on){document.documentElement.classList.toggle('ar98-death-hold',on);}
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
  if(held){if(appEls.arena?.isConnected)updateCombatHUD();return true;}
  // Disposable address previews have no tower ledger to retry. Show only their
  // existing review result view; retain the failed settlement object untouched.
  if(disposable(RUN)&&(failed.has(RUN)||currentDialog==='ar87TerminalSave')){
   $('overlay')?.remove();
   if(!shown.has(RUN)){shown.add(RUN);resultView();return true;}
  }
  return native;
 };
 return {active,disposable};
})();
