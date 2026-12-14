const AR87_RELIC_PLAYER_DAMAGE=new Set(['gale','fireWall','burnBurst','burn','collectionHit','collectionArrowHit','sword',
 'lightning','splitLightning','lightningFinisher','flame','rageFlame']);
function ar87RelicSnapshot(){
 if(!ar87Coordinator.supportsTower())return null;
 try{
  const raw=localStorage.getItem(AR87Storage.AR87_SAVE_KEYS.tower);
  const ledger=JSON.parse(raw);
  return ar87ValidateTowerRuntime(ledger)?AR87TowerLedger.relicSnapshot(ledger):null;
 }catch(_){return null;}
}
function ar87ApplyRunRelic(run){
 const relic=ar87RelicSnapshot();
 run.relicAtStart=relic;
 if(relic?.stat==='maxHp'){run.hero.maxHp+=relic.value;run.hero.hp=run.hero.maxHp;}
 if(relic?.stat==='move')refreshRunStats(run);
}
const ar87Roman=['','I','II','III','IV'];
function ar87RelicEffect(def,tier){
 if(!tier)return '미보유';
 const value=def.effect[tier-1];
 if(def.stat==='maxHp')return '최대 HP +'+value;
 return (def.stat==='move'?'이동속도':'공격 피해')+' +'+Math.round(value*100)+'%';
}
function ar87RelicVault(origin){
 const ledger=ar87TowerData;
 if(!ledger||!ar87CanEnterTower()||!ar87Coordinator.supportsTower())return;
 const gates=AR87TowerLedger.TIER_FLOORS,cost=AR87TowerLedger.COST,depth=AR87TowerLedger.depth(ledger);
 const spec=AR87TowerLedger.RELICS;
 const cards=Object.entries(spec).map(([id,def])=>{
  const k=ledger.relics[id], wearing=ledger.equipped===id;
  const free=k===0&&ledger.free==='available', purchasable=k<4&&depth>=gates[k]&&(free||ledger.shards>=cost[k]);
  const primary=purchasable?free?'무료로 획득':k===0?'제작':'승급':null;
  const choice=(action,title)=>'<button type="button" class="secondary" data-relic-id="'+id+'" data-relic-action="'+action+'" data-relic-tier="'+k+'">'+title+'</button>';
  let details='현재: '+ar87RelicEffect(def,k);
  if(k<4)details+=' · 다음: '+ar87RelicEffect(def,k+1)+' · '+gates[k]+'층 클리어 · 잔해 '+(free?0:cost[k])+'개';
  else details+=' · 최대 단계';
  const reason=k<4&&depth<gates[k]?'아직 필요한 층을 클리어하지 않았어요.':k<4&&!free&&ledger.shards<cost[k]?'탑 잔해가 부족해요.':'';
  const gear=k?choice(wearing?'unequip':'equip',wearing?'해제':'장착'):'';
  return '<section class="buildline"><div><h2>'+def.label+' '+ar87Roman[k]+'</h2><p>'+details+'</p><p>'+(wearing?'장착 중':k?'보유 중':'미보유')+(reason?' · '+reason:'')+'</p>'+
    (primary?choice(free?'free':'buy',primary):'')+gear+'</div></section>';
 }).join('');
 $('screen').innerHTML='<main class="center-view"><section class="result-panel" style="max-height:90dvh;overflow:auto"><h1>유물고</h1><p>탑 잔해 '+ledger.shards+'개 · '+(ledger.free==='available'?'무료 선택 1회 남음':'한 번에 1종 장착')+'</p><p>장착 효과는 다음 새 원정부터 적용돼요.</p>'+cards+
 '<button id="ar87RelicBack" class="ghost mainbtn">뒤로</button></section></main>';
 $('ar87RelicBack').onclick=()=>{if(origin==='clear')ar87TowerClearView();else ar87TowerEntryView();};
 $('screen').querySelectorAll('[data-relic-action]').forEach(button=>{
  button.onclick=()=>{
   const {relicId:id,relicAction:action,relicTier}=button.dataset;
   const from=Number(relicTier), label=button.textContent;
   $('app').insertAdjacentHTML('beforeend',overlayHtml(spec[id].label+' '+label,'<p>'+(action==='buy'?'탑 잔해 '+cost[from]+'개를 사용해요. ':action==='free'?'무료 선택권 1회를 사용해요. ':'')+'현재 도전 스펙은 바뀌지 않아요.</p><p id="ar87RelicError" role="status"></p>',
    '<button type="button" id="ar87RelicConfirm" class="accent">확인</button><button type="button" id="ar87RelicCancel" class="ghost">취소</button>'));
   $('ar87RelicCancel').onclick=()=>$('overlay')?.remove();
   $('ar87RelicConfirm').onclick=async()=>{
    const confirm=$('ar87RelicConfirm');confirm.disabled=true;
    const cancel=$('ar87RelicCancel');cancel.disabled=true;
    const ok=await ar87TowerAct(()=>{
     const out=AR87TowerLedger.changeRelic(ar87TowerData,{action,id,from});
     return out.ok&&ar87TowerWrite(out.value).ok;
    },{quiet:true});
    if(ok){$('overlay')?.remove();ar87RelicVault(origin);return;}
    if(!confirm.isConnected)return;
    $('ar87RelicError').textContent='저장하지 못했어요. 다시 시도해 주세요.';
    confirm.textContent='다시 시도';confirm.disabled=false;cancel.disabled=false;
   };
  };
 });
}
