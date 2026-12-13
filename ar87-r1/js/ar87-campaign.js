// AR-87 v2.3.3 campaign: 1–9 and 10–18 are separate expeditions.
const AR87_CAMPAIGN_REV='AR87-CAMPAIGN-1';
const ar87VictoryTransactions=new WeakMap();
function ar87CanStartChapter2(meta=PROFILE_META){return !!(meta.campaign?.chapter1Cleared||meta.campaign?.campaignCleared);}
function ar87CampaignRules(run){return run?.rulesetVersion==='REV2'&&!run.r12Prototype&&!run.r11DevMode&&run.mode!=='tower';}
function ar87LegacyClear(run){
 if(run?.scene!=='RESULT'||run.result?.win!==true||run.result.room!==run.room+1||run.r12Prototype||run.r11DevMode)return false;
 return (run.room===5&&run.finalResult==='WIN')||
  (run.room===9&&run.finalResult==='ROOM10_DEVELOPMENT_COMPLETE')||
  (run.room===10&&run.finalResult==='ROOM11_COMPLETE')||run.room===11;
}
function ar87ClearAvailable(run){return run?.room<17&&(run.scene==='ROOM_CLEAR'||ar87LegacyClear(run));}
function ar87DeferredOldRecovery(run){
 return !run.ar87Settlement&&(ar87LegacyClear(run)||(run.room===10&&run.scene==='ROOM_CLEAR'));
}
function ar87SettleCampaignVictory(run,meta){
 const room=run.room+1;
 if(run.ar87Settlement?.status==='complete')return false;
 run.pendingRoomClear=false;
 run.lastRoomCrystal=0;
 if(room===12){run.enemies=[];run.hazards=[];run.projectiles=[];run.room12=null;}
 processLevelThresholds(run);
 if(run.pendingLevelUps>0)throw Error('AR87_UNALLOCATED_POINTS');
 const drop=run.ar87BossDrop;
 if(drop?.room===room){
  meta.collection=drop.collection;
  meta.abyssCrystal=Math.min(Number.MAX_SAFE_INTEGER,meta.abyssCrystal+drop.reward.crystals);
  (run.collectionRewards??={})[room]=drop.reward;
  delete run.ar87BossDrop;
 }
 roomCrystalReward(run);
 run.ar87Settlement={status:'complete',room};
 if(room===9||room===18){
  meta.campaign??=ar87DefaultCampaign();
  if(room===9)meta.campaign.chapter1Cleared=true;else meta.campaign.campaignCleared=true;
  run.finalResult=room===9?'CH2_PUBLIC_COMPLETE':'CHAPTER3_COMPLETE';
  finish(run,true,room===9?'챕터 1 클리어':'캠페인 클리어');
  if(!run.history.some(x=>x.runId===run.runId&&x.room===room&&x.win===true))run.history.push({runId:run.runId,...run.result});
  return true;
 }
 if(room===3)run.room3BossCleared=true;
 if(room===6)run.room6BossCleared=true;
 run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);
 run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];run.offeredCardIds=[];
 run.finalResult=null;run.result=null;
 logRun(run,room+'룸 클리어 · 심연 결정 +'+run.lastRoomCrystal);
 return true;
}
const ar87OldClearRoom=clearRoom;
clearRoom=function(run){
 if(!ar87CampaignRules(run))return ar87OldClearRoom(run);
 if(run.scene!=='COMBAT')return;
 const meta=ar85RewardContexts.get(run);
 if(meta)return ar87SettleCampaignVictory(run,meta);
 if(run!==RUN){
  // Detached simulation must not change the active profile.
  const testMeta=structuredClone(PROFILE_META);
  ar85RewardContexts.set(run,testMeta);
  try{return ar87SettleCampaignVictory(run,testMeta);}
  finally{ar85RewardContexts.delete(run);}
 }
 if(ar87VictoryTransactions.has(run))return;
 const settled=structuredClone(run),settledMeta=structuredClone(PROFILE_META);
 ar85RewardContexts.set(settled,settledMeta);
 try{ar87SettleCampaignVictory(settled,settledMeta);}
 finally{ar85RewardContexts.delete(settled);}
 ar87VictoryTransactions.set(run,{settled,settledMeta});
};
