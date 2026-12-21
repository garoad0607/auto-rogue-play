const AR93Inventory=(()=>{
 'use strict';
 const families=['ranged','ranged-magic','melee-magic','hybrid'];
 const stages=['base','advanced','ultimate'];
 let refreshing=false,scroll=0,upgrading=false,upgradeLockUntil=0; // AR-101: a quick second tap on the refreshed button must not pay for another level
 const art=(f,g,extra='')=>'<img class="ar93-icon '+extra+'" src="'+AR83UI.iconSrc(families[f]+'-'+stages[g])+'" width="64" height="64" alt="" draggable="false">';
 const cardName=(f,g)=>CONVERSION_DEV_GRADES[f+':'+g].label;
 const selected=()=>collectionDemo.family+':'+collectionDemo.grade;
 function before(){
  if(collectionDemo.tab!=='convert')return;
  const prev=$('overlay')?.querySelector('.ar93-grid-scroll');
  if(prev){scroll=prev.scrollTop;return;}
  if(refreshing)return;
  scroll=0;
  const col=PROFILE_META.collection;
  const choice=col.equipped??col.owned.flatMap((row,f)=>row.flatMap((has,g)=>has?[f+':'+g]:[]))[0]??'0:0';
  [collectionDemo.family,collectionDemo.grade]=choice.split(':').map(Number);
 }
 function render({state,G,names,available,go,upgrade}){
  const dialog=$('overlay'),old=dialog?.querySelector('.collection-scroll'),detail=old?.querySelector('.collection-detail');
  if(!detail)return;
  const modal=dialog.querySelector('.modal'), col=PROFILE_META.collection;
  if(!modal)return;
  modal.classList.add('ar93-modal');dialog.classList.add('ar93-overlay');
  const f=collectionDemo.family,g=collectionDemo.grade, key=selected(),owned=col.owned[f][g], equipped=col.equipped===key;
  const dungeon=i=>names[G.IDS[i]];
  const allG=G.GRADES.map(x=>'<span>'+x+'</span>').join('');
  const rows=families.map((_,i)=>'<div class="ar93-grid-row"><span class="ar93-family">'+esc(CONVERSION_DEV_FAMILIES[i].name)+'</span>'+
   G.GRADES.map((_,j)=>{
    const k=i+':'+j,has=col.owned[i][j],active=col.equipped===k,view=k===key,isNew=col.pendingConversions.includes(k);
    const level=state?.levels[i]?.[j]??0;
    return '<button type="button" class="ar93-slot ar93-grade-'+j+(has?'':' ar93-locked')+(view?' ar93-view':'')+'" data-ar93-card="'+k+'" aria-pressed="'+view+'" aria-label="'+esc(cardName(i,j)+(has?' · 강화 Lv.'+level:' · 미보유')+(active?' · 장착 중':'')+(isNew?' · 새 수집품':''))+'">'+
     art(i,j)+(active?'<span class="ar93-worn">장착</span>':'')+(isNew?'<span class="ar93-new" aria-hidden="true"></span>':'')+
     (has?'<small>Lv.'+level+'</small>':'<span class="ar93-lock" aria-hidden="true">🔒</span>')+(view?'<span class="ar93-pointer" aria-hidden="true">▲</span>':'')+'</button>';
   }).join('')+'</div>').join('');
  const equippedLabel=col.equipped?cardName(...col.equipped.split(':').map(Number)):'기본 회전검';
  const oldDescription=[...detail.querySelectorAll('p')].map(p=>p.textContent);
  const toggle=detail.querySelector('#collectionToggle');
  const l=state?.levels[f]?.[g]??0,cost=state&&G.COST[l+1];
  const levelTitle=['투사체 피해','착탄 피해','파동 피해','인챈트 베기 피해'][f];
  const shortages=cost?cost.map((q,i)=>q>state.materials[f][i]?i:-1).filter(i=>i>=0):[];
  function guide(t){
   if(!available())return '챕터 1을 클리어하면 균열 봉쇄가 열립니다.';
   if(!G.unlocked(state,f,1,true))return dungeon(f-1)+' 1단계 첫 클리어 후 해금';
   if(t>1&&!G.has(state,f,t-1))return dungeon(f)+' '+(t-1)+'단계 클리어 후 해금';
   return '';
  }
  function source(t,label){
   const locked=guide(t), text=esc(dungeon(f)+' '+t+'단계 · '+label);
   return locked?'<span class="ar93-source">'+text+'<small>'+esc(locked)+'</small></span>':
    '<button type="button" class="ar93-source" data-ar93-route="'+t+'">'+text+'</button>';
  }
  let progress='';
  if(!owned){
   const t=[3,6,9][g],rate=[5,3,1][g];
   progress='<p>미보유 · '+esc(oldDescription[1]??'')+'</p><p>'+esc(oldDescription[2]??'')+'</p>'+
    (state?source(t,'카드 '+rate+'% · '+t+'단계부터'):'');
  }else if(!state) progress='<p>강화 기록을 불러오지 못했어요. 화면을 다시 열어 주세요.</p>';
  else if(!cost)progress='<p>강화 Lv.'+l+' · '+levelTitle+' +'+(l*5)+'% · 최대 강화</p>';
  else{
   progress='<p>강화 Lv.'+l+' → Lv.'+(l+1)+' · '+levelTitle+' +'+(l*5)+'% → +'+((l+1)*5)+'%</p>'+
    '<p>보유 / 필요: '+cost.map((q,i)=>q?G.MAT[i]+' '+state.materials[f][i]+'/'+q:'').filter(Boolean).join(' · ')+'</p>';
   if(shortages.length)progress+='<div class="ar93-sources"><strong>재료 획득처</strong>'+shortages.map(i=>{
    const fixed=G.FIXED.findIndex(x=>x&&x[i]>0);
    const chance=Object.keys(G.EXTRA).map(Number).find(t=>G.EXTRA[t]===i);
    return '<div><b>'+G.MAT[i]+'</b>'+source(fixed,'확정')+(chance?source(chance,'25%'):'')+'</div>';
   }).join('')+'</div>';
  }
  const canUpgrade=owned&&cost&&!shortages.length;
  const main=document.createElement('div');
  main.className='ar93-inventory';
  main.innerHTML='<p class="ar93-current">현재 장착 · <strong>'+esc(equippedLabel)+'</strong></p>'+
   '<div class="ar93-grid-scroll" tabindex="0" role="region" aria-label="계열변환 카드"><div class="ar93-grid-head"><span>계열</span>'+allG+'</div>'+rows+'</div>'+
   '<section class="ar93-detail" aria-label="수집품 상세"><h3>'+art(f,g,owned?'':'ar93-dim')+'<span>'+esc(cardName(f,g))+'</span></h3>'+
    '<div class="ar93-detail-scroll" tabindex="0" role="region" aria-label="효과와 재료"><p>'+esc(oldDescription[0]??'')+'</p>'+progress+'</div>'+
    '<div class="ar93-actions">'+(owned?'<span data-ar93-toggle></span>':'')+
    (owned&&cost?'<button type="button" id="ar91Upgrade" class="secondary" '+(!canUpgrade||upgrading?'disabled':'')+'>'+(upgrading?'강화 중…':canUpgrade?'강화':'재료 부족')+'</button>':'')+
    '</div>'+(owned&&hasResumableRun()?'<p class="ar93-next">진행 중인 원정은 그대로, 다음 원정부터 적용</p>':'')+'</section>';
  const insert=main.querySelector('[data-ar93-toggle]');
  if(insert&&toggle){toggle.textContent=equipped?'해제':'장착';insert.replaceWith(toggle);}
  old.replaceWith(main);
  const grid=main.querySelector('.ar93-grid-scroll');grid.scrollTop=scroll;
  for(const b of grid.querySelectorAll('[data-ar93-card]')) b.onclick=()=>{
   const [i,j]=b.dataset.ar93Card.split(':').map(Number);
   const seen=col.pendingConversions.includes(i+':'+j)?acknowledgeConversionDetail(i,j):null;
   window.AR100_AUDIO?.cue('select');
   scroll=grid.scrollTop;[collectionDemo.family,collectionDemo.grade]=[i,j];refresh();
   const focused=$('overlay')?.querySelector('[data-ar93-card="'+i+':'+j+'"]');focused?.focus({preventScroll:true});
   if(seen)void Promise.resolve(seen).then(()=>{
    if(!PROFILE_META.collection.pendingConversions.includes(i+':'+j)){
     const card=$('overlay')?.querySelector('[data-ar93-card="'+i+':'+j+'"]');
     card?.querySelector('.ar93-new')?.remove();
     if(card)card.setAttribute('aria-label',card.getAttribute('aria-label').replace(' · 새 수집품',''));
     if(!PROFILE_META.collection.pendingConversions.length){
      const tab=$('overlay')?.querySelector('[data-collection-tab="convert"]');
      tab?.querySelector('.collection-pending-dot')?.remove();tab?.removeAttribute('aria-label');tab?.classList.remove('collection-pending-anchor');
     }
    }
   }).catch(()=>{});
  };
  for(const b of main.querySelectorAll('[data-ar93-route]'))b.onclick=async()=>{
   if(b.disabled)return;b.disabled=true;
   try{await go(f,Number(b.dataset.ar93Route));}catch{flash('획득처를 열지 못했어요. 다시 시도해 주세요.');}finally{b.disabled=false;}
  };
  const b=main.querySelector('#ar91Upgrade');
  if(b&&canUpgrade)b.onclick=async()=>{
   if(upgrading||b.disabled||performance.now()<upgradeLockUntil)return;
   upgrading=true;b.disabled=true;b.textContent='강화 중…';
   try{await upgrade(f,g,l);}catch{flash('기록을 저장하지 못했어요. 다시 시도해 주세요.');}
   finally{
    upgrading=false;upgradeLockUntil=performance.now()+700;
    if(currentDialog==='collection'&&collectionDemo.tab==='convert'&&$('overlay')?.querySelector('.ar93-inventory')){
     refresh();$('ar91Upgrade')?.focus({preventScroll:true});
    }
   }
  };
  function refresh(){refreshing=true;try{openCollection();}finally{refreshing=false;}}
 }
 return {before,render};
})();
