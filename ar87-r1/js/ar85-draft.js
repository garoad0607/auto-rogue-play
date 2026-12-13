/* AR-85: evaluate draft choices without calling combat, rewards, or persistence. */
const AR85Draft=(()=>{
 const reasons={tier1:'상급 선택을 먼저 취소하세요',tier2:'필살 선택을 먼저 취소하세요',points:'보너스 SP로 고른 선택을 먼저 취소하세요',order:'나중에 고른 레벨을 먼저 취소하세요'};
 function replay(base, choices){
  const run={...base,cards:[...base.cards],weapons:{...base.weapons},
    acquiredCardIds:[...(base.acquiredCardIds||[])],fallbackCardRanks:{...base.fallbackCardRanks}};
  let bonus=0;
  for(const id of choices){
   const row=AR83V2.rows(run).find(r=>r.ids.includes(id));
   if(row?.locked)return {ok:false,why:row.tier===2?'tier2':'tier1',id};
   if(run.pendingLevelUps<1)return {ok:false,why:'points',id};
   if(!AR83V2.legal(run).includes(id))return {ok:false,why:'order'};
   const before=AR83V2.masteryCount(run);
   run.pendingLevelUps--;
   run.acquiredCardIds.push(id);
   if(id[0]==='C')run.cards.push(id);
   else run.fallbackCardRanks[id]=(run.fallbackCardRanks[id]||0)+1;
   if(id==='C04')run.weapons.lightning=true;
   if(id==='C07')run.weapons.flame=true;
   if(AR83_MASTER_BONUS&&!before&&AR83V2.masteryCount(run)>0){
    const prev=run.pendingLevelUps;
    run.pendingLevelUps=Math.min(15,prev+2);bonus+=run.pendingLevelUps-prev;
   }
  }
  const legal=AR83V2.legal(run);
  return {ok:true,preview:run,legal,bonus,confirmable:(run.pendingLevelUps===0&&choices.length>0)||(run.pendingLevelUps>0&&!legal.length)};
 }
 function remove(base,choices,ids){
  let index=-1;
  for(let i=choices.length-1;i>=0;i--)if(ids.includes(choices[i])){index=i;break;}
  if(index<0)return null;
  const remaining=choices.filter((_,i)=>i!==index);
  const result=replay(base,remaining);
  return {...result,remaining,message:result.ok?'':reasons[result.why]};
 }
 return {replay,remove};
})();


// Run the existing selection/refund path against private clones. Only one durable save
// can publish the finished run and its rewards; no live mutation on rejection.
function ar85CommitDraft(run,choices){
 if(RUN!==run||!AR83V2.direct(run)||run.selectionLocked)return false;
 const check=AR85Draft.replay(run,choices);
 if(!check.ok||!check.confirmable)return false;
 let next, meta;
 try{
  next=structuredClone(run);meta=structuredClone(PROFILE_META);
  ar85RewardContexts.set(next,meta);
  for(const id of choices)if(!selectCard(next,id))return false;
  if(next.scene==='CARD'){
   if(AR83V2.legal(next).length)return false;
   next.pendingLevelUps=0;settleCardSpend(next);
  }
  if(!storeSave(next,null,meta).ok)return false;
 }catch(_){return false;}finally{if(next)ar85RewardContexts.delete(next);}
 PROFILE_META=meta;RUN=next;ar61QueueWeapons(run,next);return true;
}

