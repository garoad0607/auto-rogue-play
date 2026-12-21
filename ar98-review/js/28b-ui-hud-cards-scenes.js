const COMBAT_SKILL_HUD=[
 {id:'sword',label:'회전검',icon:'⚔'},
 {id:'lightning',label:'번개',icon:'⚡',unlock:'C04'},
 {id:'flame',label:'화염',icon:'🔥',unlock:'C07'},
 {id:'C23',label:'전투 재생',icon:'✚',timer:'regenReadyAt',duration:REGEN_COOLDOWN},
 {id:'C24',label:'긴급 방벽',icon:'⬡',timer:'shieldReadyAt',duration:SHIELD_COOLDOWN}
];
function hudSkillCards(run,spec){
 return run.cards.map(id=>runCardData(run,id)).filter(card=>card&&(spec.timer?card.id===spec.id:(card.group??card.requires)===spec.id&&card.id!==spec.unlock));
}
function isCommonEnhancement(card){
 return card?.tag==='공용'||card?.group==='common'||card?.group==='fallback';
}
function commonEnhancements(run){
 const cards=run.cards.map(cardData).filter(isCommonEnhancement)
  .map(card=>({card,count:1}));
 for(const card of AutoRogueRules.FALLBACK){
  const count=run.fallbackCardRanks?.[card.id]||0;
  if(count>0)cards.push({card,count});
 }
 return cards;
}
function renderCommonEnhancements(run){
 const acquired=commonRewardFx.get(run)?.id;
 const cards=commonEnhancements(run);
 const icon=({card,count})=>`<button type="button" class="common-enhancement ${card.id===acquired?'new-enhancement':''}" data-common-enhancement="${card.id}" aria-label="${esc(card.name)}${count>1?' '+count+'중첩':''}">${esc(card.icon||AutoRogueRules.CARDS.find(entry=>entry.id===card.id)?.icon||'✦')}${count>1?`<small>×${count}</small>`:''}</button>`;
 const hidden=cards.length-3;
 if(AR12_FLAGS.a&&cards.length){
  const visual=({card,count})=>`<span class="common-enhancement ${card.id===acquired?'new-enhancement':''}" aria-hidden="true">${esc(card.icon||AutoRogueRules.CARDS.find(entry=>entry.id===card.id)?.icon||'✦')}${count>1?`<small>×${count}</small>`:''}</span>`;
  return `<div class="common-enhancements" role="group" aria-label="보유 공용 강화">${cards.slice(0,3).map(visual).join('')}${hidden>0?`<span class="common-enhancement" aria-hidden="true">+${hidden}</span>`:''}<button type="button" class="ar12-common-hit" data-common-enhancement="all" aria-label="보유 공용 강화 전체 상세, ${cards.length}종"></button></div>`;
 }
 const more=hidden>0?`<button type="button" class="common-enhancement ${cards.slice(3).some(({card})=>card.id===acquired)?'new-enhancement':''}" data-common-enhancement="all" aria-label="공용 강화 ${hidden}개 더 보기">+${hidden}</button>`:'';
 return `<div class="common-enhancements" role="group" aria-label="보유 공용 강화">${cards.slice(0,3).map(icon).join('')}${more}</div>`;
}
function renderSkillHud(run,utility=false){
 return (utility?'<div class="s37-utility combat-skill-hud" aria-label="회복과 방벽">':'<div class="s37-slots combat-skill-hud" aria-label="무기 상태">')+COMBAT_SKILL_HUD.filter(spec=>utility?(spec.timer&&run.cards.includes(spec.id)):!spec.timer).map(base=>{
  const ranged=base.id==='sword'?conversionDevSpec(run):null;
  const spec=ranged?{...base,icon:ranged.icon,label:ranged.label}:base;
  const locked=!spec.timer&&!run.weapons[spec.id];
  const enhanced=!spec.timer&&hudSkillCards(run,spec).length>0;
  const name=`<span aria-hidden="true">${spec.icon}</span><span class="hud-skill-label"> ${spec.label}</span>${enhanced?' <b aria-label="강화됨">↑</b>':''}`;
  const {label,progress}=hudSkillState(run,spec);
  return `<button type="button" id="skill-slot-${spec.id}" class="weapon" data-hud-skill="${spec.id}" aria-label="${spec.label}${enhanced?' 강화됨':''}" aria-describedby="skill-time-${spec.id}" style="--hud-fill:${progress*100}%" ${locked?'disabled':''}><span class="hud-skill-name">${name}</span><span class="hud-skill-bright" aria-hidden="true">${name}</span><span id="skill-time-${spec.id}" class="hud-skill-time">${label}</span></button>`;
 }).join('')+'</div>';
}
function hudSkillState(run,spec){
 if(!spec.timer&&!run.weapons[spec.id])return {label:'잠김',progress:0};
 const remaining=spec.timer?(run.cardSkillState?.[spec.timer]??0)-run.playtime:run.cooldowns[spec.id];
 if(!(remaining>1e-8))return {label:'준비',progress:1};
 const duration=spec.duration??weaponCooldownDuration(run,spec.id);
 return {label:(Math.ceil(remaining*10)/10).toFixed(1)+'초',progress:clamp(1-remaining/duration,0,1)};
}
function updateSkillHud(){
 for(const spec of COMBAT_SKILL_HUD){
  const node=$('skill-time-'+spec.id);
  if(!node)continue;
  const {label,progress}=hudSkillState(RUN,spec);
  if(node.textContent!==label)node.textContent=label;
  const style=$('skill-slot-'+spec.id).style, fill=(progress*100).toFixed(2)+'%';
  if(style.getPropertyValue('--hud-fill')!==fill)style.setProperty('--hud-fill',fill);
 }
}
function s37Boss(run){return run.enemies.find(e=>e.type===G37_ROOMS[run.room]&&!e.dead&&e.hp>0);}
function ar87ModeLabel(run){
 return run.mode==='tower'?'무한 탑 · '+run.towerPlan.floor+'층':'챕터 '+ar87ChapterForRoom(run.room)+' · '+(run.room+1)+'룸';
}
function ar87CombatStats(run){
 const lv=Math.min(16,Math.max(1,run.combatLevel||1));
 const hp='HP '+Math.max(0,Math.ceil(run.hero.hp))+'/'+Math.ceil(run.hero.maxHp);
 const xp=lv===16?'Lv MAX · XP 상한':'Lv '+lv+' · XP '+Math.floor(run.combatXp||0)+'/'+AutoRogueRules.xpToNext(lv);
 return hp+' · '+xp;
}
function s37Header(run,room){
 const boss=G37_ROOMS[run.room], name=boss==='VOID_LORD'?'공허 군주':CONFIG.foes[boss]?.name;
 const clock='<div class="time s37-clock" id="clock" aria-label="남은 시간">'+mmss((room.timerLimit||CONFIG.roomLimit)-run.roomTimer)+'</div>';
 const armor=renderCommonEnhancements(run)+renderSkillHud(run,true);
 return '<header class="hud s37-hud '+(boss?'s37-boss':'s37-normal')+'">'+(boss?
  '<div class="s37-name">'+esc(name)+' <span id="s37-phase">· 1페이즈</span></div><div class="s37-meter">'+clock+'<div id="s37-health" role="progressbar" aria-label="보스 HP" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><div class="s37-status"><span id="s37-effect"></span></div>':
  '<div class="s37-normal-title"><div class="eyebrow">'+esc(ar87ModeLabel(run))+'</div><b>'+esc(room.name)+'</b></div>'+clock)+
 '<div class="s37-armor">'+armor+'</div><div id="arenaInfo" class="ar61-combat-progress" aria-label="방 진행"></div></header>';
}
function s37Update(run){
 const e=s37Boss(run),bar=$('s37-health');
 if(!bar)return;
 const phase=run.room===8?(run.room09State?.phase??1):run.room===11?(run.room12?.rageAt==null?1:2):run.bossPhase;
 const pct=e?clamp(e.hp/e.maxHp*100,0,100):100;
 bar.firstElementChild.style.width=pct+'%';bar.setAttribute('aria-valuenow',String(Math.round(pct)));
 $('s37-phase').textContent='· '+(phase??1)+'페이즈';
 const status=[];const rage=s37Rage(run,e);
 if(rage)status.push('◆ 분노 '+rage);
 if(run.hero.room09RootTicks>0)status.push('◇ 속박');
 if(e?.dotRemaining>0)status.push('◇ 지속 피해');
 if(!status.length)status.push('상태 없음');
 $('s37-effect').textContent=status.join(' · ');
}

// Presentation only: retain the exact stats text and emphasize HP outside the arena.
function arUiCombatStatsMarkup(value){
 const [hp,...rest]=value.split(' · ');
 return '<strong class="ar-ui-hero-hp">'+esc(hp)+'</strong>'+(rest.length?'<span class="ar-ui-combat-progress"> · '+esc(rest.join(' · '))+'</span>':'');
}
function combatView(){resetMovement();const room=roomConfigForRun(RUN);$('screen').innerHTML=`${s37Header(RUN,room)}<div class="ar87-combat-meta"><span id="ar87CombatMode">${esc(ar87ModeLabel(RUN))}</span><span id="ar87CombatStats">${arUiCombatStatsMarkup(ar87CombatStats(RUN))}</span></div><div class="arena" id="arena"><canvas id="arenaCanvas" aria-label="직접 이동하며 자동 공격하는 탑다운 던전 화면"></canvas><div id="ar61WeaponNotice" role="status" aria-live="polite" hidden></div><div class="room-banner${RUN.room===8?' pv2-boss-intro':''}" id="roomBanner"><b>${room.name}</b><small>${RUN.mode==='tower'?'무한 탑 · '+RUN.towerPlan.floor+'층':'챕터 '+ar87ChapterForRoom(RUN.room)+' · '+(RUN.room+1)+'룸'} · ${esc(room.subtitle)}</small></div><div class="combat-status-stack"><div id="sporeSlowStatus" class="spore-slow-status" role="status" aria-label="잔류 포자 이동속도 감소 20%" hidden>둔화 20%</div><div id="room09RootStatus" class="spore-slow-status room09-root-status" role="status" aria-label="속박으로 이동 불가" hidden>속박</div></div><div class="joystick" id="ar37DragScale" aria-hidden="true"></div></div><div class="bottom"><button id="speed" class="secondary">×${RUN.settings.speed} 배속</button><button id="build">빌드 보기</button><button id="pause" class="ghost">일시정지</button></div>`;
 for(const button of $('screen').querySelectorAll('[data-common-enhancement]')){
  button.onclick=()=>openDialog('common:'+button.dataset.commonEnhancement);
 }
 for(const button of $('screen').querySelectorAll('[data-hud-skill]')){
  button.onclick=()=>{if(!joystickState.active)openDialog('skill:'+button.dataset.hudSkill);};
 }
 updateSkillHud();
 ar23Stick();const c=$('arenaCanvas');appEls.canvas=c;appEls.context=c.getContext('2d');appEls.arena=$('arena');appEls.clock=$('clock');appEls.info=$('arenaInfo');appEls.speed=$('speed');
 $('speed').onclick=()=>ar87SaveAction(()=>{const old=RUN.settings.speed;RUN.settings.speed=old===1?1.5:1;if(!save().ok)RUN.settings.speed=old;appEls.speed.textContent=`×${RUN.settings.speed} 배속`});$('build').onclick=()=>openDialog('build');$('pause').onclick=()=>openDialog('pause');
 ar61PresentWeaponNotice();
 if(RUN.awaitingResume)openDialog('resume');}
// Presentation-only queue: absent from the saved run and discarded on new expeditions.
let ar61QueuedWeapons=[],ar61NoticeTimer=0,ar61CurrentWeapon='',ar61NoticeRun=null;
function ar61QueueWeapons(before,after){
 if(ar61NoticeRun!==after.runId){
  clearTimeout(ar61NoticeTimer);ar61NoticeTimer=0;ar61CurrentWeapon='';ar61QueuedWeapons=[];
  ar61NoticeRun=after.runId;
 }
 for(const spec of COMBAT_SKILL_HUD){
  if(spec.unlock&&!before.weapons[spec.id]&&after.weapons[spec.id])ar61QueuedWeapons.push(spec.label);
 }
}
function ar61PresentWeaponNotice(){
 const box=$('ar61WeaponNotice');
 if(!box||RUN.scene!=='COMBAT'||RUN.runId!==ar61NoticeRun)return;
 if(!ar61CurrentWeapon&&ar61QueuedWeapons.length){
  ar61CurrentWeapon=ar61QueuedWeapons.shift();
  ar61NoticeTimer=setTimeout(()=>{
   ar61NoticeTimer=0;ar61CurrentWeapon='';
   const current=$('ar61WeaponNotice');
   if(current)current.hidden=true;
   ar61PresentWeaponNotice();
  },1500);
 }
 if(ar61CurrentWeapon){box.textContent=ar61CurrentWeapon+' 획득!';box.hidden=false;}
}
function ar61FitProgress(){
 const el=$('arenaInfo');if(!el)return;
 const header=el.parentElement,title=header.querySelector('.s37-normal-title b,.s37-name'),clock=header.querySelector('.s37-clock'),armor=header.querySelector('.s37-armor');
 if(header.classList.contains('s37-boss'))return;
 // Put it on the main row when the title and equipped status controls leave room.
 const safeLeft=Math.max(title.getBoundingClientRect().right,clock.getBoundingClientRect().right);
 const safeRight=armor.textContent.trim()?armor.getBoundingClientRect().left-8:header.getBoundingClientRect().right-8;
 el.style.right=(header.getBoundingClientRect().right-safeRight)+'px';
 const wraps=safeRight-safeLeft<el.offsetWidth+8;
 el.style.right=wraps?'8px':el.style.right;
 el.classList.toggle('ar61-progress-second',wraps);
 header.classList.toggle('ar61-header-second',wraps);
}
function pv2CardGlyph(c){
 const g=AutoRogueRules.CARDS.find(x=>x.id===c.id)?.group||c.group;
 const palette={sword:['#cdb8fb','M12 1h3v3l-7 7-2-2zm-8 7 4 4-2 2-1-1-2 2-2-2 2-2-1-1z'],lightning:['#f9d66e','M9 1h5L9 7h4l-8 8 2-6H3z'],flame:['#ffad79','M8 1l3 3 2 1v3l2 2-2 4H4l-2-3V7l3 2 1-4zm0 8-2 3h4z'],common:['#90eab9','M3 3h4l1 2 1-2h4l2 2v4l-7 6-7-6V5z']};
 const [fill,shape]=palette[g]||palette.common;
 return '<svg class="pv2-card-icon" aria-hidden="true" viewBox="0 0 16 16"><path fill="'+fill+'" d="'+shape+'" fill-rule="evenodd"/></svg>';
}
function pv3WeaponSlots(){
 return [conversionDevSpec(RUN)?.label||'회전검',RUN.weapons.lightning?'번개':null,RUN.weapons.flame?'화염':null];
}
function pv3Build(){
 return '<div class="pv3-build" aria-label="현재 무기와 체력">'+pv3WeaponSlots().map(name=>'<span class="pv3-slot'+(name?'':' empty')+'">'+esc(name||'빈 슬롯')+'</span>').join('')+'<span class="pv3-slot pv3-hp">HP '+Math.ceil(RUN.hero.hp)+'/'+RUN.hero.maxHp+'</span></div>';
}
function pv3CardChoice(c){
 const data=AutoRogueRules.CARDS.find(x=>x.id===c.id)||c;
 const group=['sword','lightning','flame'].includes(data.group)?data.group:'common', labels={sword:'회전검',lightning:'번개',flame:'화염',common:'공용'};
 const newWeapon=c.id==='C04'||c.id==='C07';
 const role=newWeapon?'NEW 무기':group==='common'?'생존·유틸':'무기 강화';
 const info=c.id==='C10'?'현재 HP '+Math.ceil(RUN.hero.hp)+'/'+RUN.hero.maxHp+' → 최대 '+(RUN.hero.maxHp+20):newWeapon?'빈 무기 슬롯 '+pv3WeaponSlots().filter(x=>!x).length+'개 남음':'';
 return '<button class="cardchoice pv3-card pv3-'+group+(c.tier>0?' tier'+c.tier:'')+'" data-card="'+esc(c.id)+'" aria-label="'+esc(c.name)+' · 즉시 획득"><span class="pv3-top"><span class="pv3-kind">'+labels[group]+'</span><span class="pv3-role-side">'+(c.tier>0?'<span class="pv3-tier">TIER '+(c.tier===2?'II':'I')+'</span>':'')+'<span class="pv3-role'+(newWeapon?' new':'')+'">'+role+'</span></span></span><span class="pv3-body"><span class="pv3-iconbox">'+pv2CardGlyph(c)+'</span><span class="pv3-copy"><strong>'+esc(c.name)+'</strong>'+ar23Synergy(data,RUN)+'<span class="pv3-effect">'+esc(c.desc)+'</span>'+(info?'<span class="pv3-note">'+esc(info)+'</span>':'')+'</span><span class="pv3-chevron" aria-hidden="true">›</span></span></button>';
}
function cardView(){
 if(AR83V2.direct(RUN)){AR83UI.render(RUN);return;}
 cardSelectionPending=false;
 const room=RUN.room,data=RUN.cardOffers.map(id=>runCardData(RUN,id)),levelMode=RUN.rulesetVersion==='REV2';
 $('screen').innerHTML=`<main class="card-view pv3-card-view"><div class="card-heading"><div class="pretitle">${levelMode?`COMBAT LEVEL ${RUN.combatLevel} · ${RUN.cardSelectionCount+1}/7`:`ROOM ${room+1} CLEAR · ${RUN.cards.length+1}/5`}</div><h1>${levelMode?'레벨업! 스킬 선택':'강화 카드 선택'}</h1><p>카드 한 장 선택 · 선택 후 변경 불가</p></div><div class="cards">${data.map(pv3CardChoice).join('')}</div>${pv3Build()}<div class="card-footer" id="cardFeedback"></div></main>`;
 document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>ar87SaveAction(()=>{
  const id=b.dataset.card;
  if(!b.isConnected||cardSelectionPending||RUN.scene!=='CARD'||!RUN.cardOffers.includes(id))return;
  cardSelectionPending=true;RUN.selectionLocked=true;
  const next=JSON.parse(JSON.stringify(RUN));next.selectionLocked=false;
  if(!selectCard(next,id)){RUN.selectionLocked=false;cardSelectionPending=false;flash('유효하지 않은 카드입니다.');return;}
  // Save one complete after-selection snapshot before swapping gameplay state.
  const result=storeSave(next);
  if(!result.ok){RUN.selectionLocked=false;cardSelectionPending=false;window.AR100_AUDIO?.cue('failure');flash('저장에 실패했습니다. 공간·브라우저 설정 확인 후 다시 선택하세요.');return;}
  const weaponAcquired=COMBAT_SKILL_HUD.some(x=>x.unlock&&!RUN.weapons[x.id]&&next.weapons[x.id]);
  ar61QueueWeapons(RUN,next);
  RUN=next;
  window.AR100_AUDIO?.cue('upgrade');
  if(isCommonEnhancement(cardData(id)))commonRewardFx.set(RUN,{id});
  resetMovement();b.classList.add('selected');
  document.querySelectorAll('[data-card]').forEach(x=>x.disabled=true);
  $('cardFeedback').textContent=`${cardName(id)} 획득 · ${levelMode?'전투로 복귀':'다음 방으로 이동'}`;
  cardTransitionUntil=performance.now()+300;
  setTimeout(()=>{cardTransitionUntil=0;renderScene(true);if(!weaponAcquired)flash(`${cardName(id)} 획득!`)},300);
 }));
}
// Preserve the weapons/cards earned in ROOM08 when entering the newly unlocked boss fight.
// New room-specific run ID prevents ROOM08 RESULT history from suppressing ROOM09 records.
function continueCompletedRoom8To9(){return false;}
// V44 approved chapter 3 results presentation.
function pv1Forecast(idx){
 const text={7:'균사 포탑 투사체 · 외곽에서 피한 뒤 접근',8:'균핵 직조자 보스전 · 예고 범위를 피한 뒤 반격'}[idx];
 return text?'<div class="pv1-forecast">다음 방 예고: '+esc(text)+'</div>':'';
}
const pv1Cup='<svg class="pv1-trophy" aria-hidden="true" viewBox="0 0 16 16"><path fill="#523915" d="M4 1h8v2h3v5h-2v2h-3v2h2v3H4v-3h2v-2H3V8H1V3h3Z"/><path fill="#e5a23a" d="M2 4h3v1H3v2h2v2H4V8H2Zm9 0h3v4h-2v1h-1V7h2V5h-2ZM7 9h2v4h2v1H5v-1h2Z"/><path fill="#ffdb72" d="M5 2h6v6h-1v1H6V8H5Z"/><path fill="#fff3b8" d="M6 3h4v1H7v3H6Z"/></svg>';
function pv1Affordable(){
 return META_STATS.some(id=>{
   const level=PROFILE_META.statLevels[id];
   return level<AutoRogueRules.MAX_META_LEVEL && AutoRogueRules.upgradeCost(id,level)<=PROFILE_META.abyssCrystal;
 });
}
function pv1CardSummary(ids){
 const groups={lightning:['번개',[]],flame:['화염',[]],sword:['회전검',[]],common:['공용',[]]};
 for(const id of ids){const g=AutoRogueRules.CARDS.find(c=>c.id===id)?.group ?? runCardData(RUN,id)?.group; (Object.hasOwn(groups,g)?groups[g]:groups.common)[1].push(cardName(id));}
 const active=Object.entries(groups).filter(([,v])=>v[1].length);
 if(!active.length)return '선택한 강화: 없음';
 return '<details class="pv1-upgrades"><summary class="pv1-summary" aria-label="선택한 강화 전체 목록 보기">'+active.map(([key,[name,arr]])=>'<span class="pv1-chip pv1-chip-'+key+'">'+name+' '+arr.length+'</span>').join('')+'</summary><div class="pv1-card-list">'+active.map(([,v])=>'<div><b>'+v[0]+':</b> '+v[1].map(esc).join(' · ')+'</div>').join('')+'</div></details>';
}
// AR-82: presentation only; result, reward and save calculations are unchanged.
function ar82FinalMarkup(r, shownCards, affordable){
 const rewardHtml=collectionRewardMarkup(RUN), rewardDoc=document.createElement('template');
 rewardDoc.innerHTML=rewardHtml;
 const spans=[...rewardDoc.content.querySelectorAll('span')];
 const entries=spans.flatMap(s=>s.textContent.startsWith('계열 변환')?[s.textContent]:s.textContent.split(' · ')).filter(Boolean);
 const chips=entries.length>10?entries.slice(0,9):entries;
 const symbols={'공격력':'⚔','최대 HP':'♥','받는 피해 감소':'⬟','이동속도':'➜','자동 스킬 쿨타임 감소':'◷','치명타 확률':'✧','치명타 피해':'◆'};
 const chip=t=>{const m=t.match(/^(.+) (\d+)개$/);return m?'<span class="ar82-reward-chip" title="'+esc(t)+'" aria-label="'+esc(t)+'"><i aria-hidden="true">'+(symbols[m[1]]||'•')+'</i><b>'+m[2]+'</b></span>':'<button class="ar82-reward-chip" type="button" data-ar82-sheet="rewards" aria-label="'+esc(t)+'"><i aria-hidden="true">◇</i><span>변환</span></button>';};
 const cell=(label,value)=>'<div><span>'+label+'</span><b>'+value+'</b></div>';
 const title=r.win?(r.room===18?'캠페인 클리어':r.room===9?'챕터 1 클리어':'원정 승리'):'원정 실패';
 const roomLabel=r.win&&r.room===18?'18번 방 · 공허 군주 격파':r.room+'번 방'+(!r.win&&r.reason?' · '+esc(r.reason):r.win&&/보상 미지급|보상 없음/.test(r.reason)?' · 보상 없음':'');
 return `<main class="center-view"><div class="stars"></div><div class="result-panel ar82-result">
 <div class="ar82-body">
 <header><h1>${title}</h1><p>${roomLabel}</p></header>
 <div class="ar82-stats">${cell('도달한 방',r.room+'/'+(r.room>=10?'18':'9'))}${cell('원정 시간',mmss(r.seconds))}${cell('남은 HP',r.remainingHP)}${cell('처치 수',r.kills+' <small>최고 '+(RUN.maxKills||r.kills)+'</small>')}</div>
 ${AR24Recap.render(RUN,r)}
 <section class="ar82-reward"><div class="ar82-reward-head"><strong>보상</strong><button id="growthResult" class="ar82-growth${affordable?' pv1-affordable':''}">능력치 강화 ›${!r.win?'<span class="growth-available-dot" aria-hidden="true" hidden></span>':''}</button></div>
 <div class="ar82-wallet">✦ 이번 원정 +${RUN.crystalsEarned||0} · 보유 결정 <strong data-abyss-balance>${PROFILE_META.abyssCrystal}</strong></div>
 ${entries.length?'<div class="ar82-reward-grid">'+chips.map(chip).join('')+(entries.length>10?'<button type="button" data-ar82-sheet="rewards">+'+(entries.length-9)+'</button>':'')+'</div>':''}</section>
 <button type="button" class="ar82-upgrades" data-ar82-sheet="upgrades">선택한 강화 ${shownCards.length}장 보기 ›</button>
 </div>
 <div class="ar24-actions"><button id="restart" class="accent mainbtn">다시 도전</button><button id="goTitle" class="ghost mainbtn">로비로</button></div>
 <dialog class="ar82-sheet" aria-labelledby="ar82-sheet-title"><header><strong id="ar82-sheet-title"></strong><button type="button" class="ar82-close" aria-label="닫기">×</button></header><div class="ar82-sheet-body"></div></dialog>
 <template id="ar82-upgrade-copy"><ul>${shownCards.length?shownCards.map(id=>'<li>'+esc(cardName(id))+'</li>').join(''):'<li>없음</li>'}</ul></template>
 <template id="ar82-reward-copy"><ul>${entries.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></template>
 </div></main>`;
}
function ar82BindSheets(root){
 const dialog=root.querySelector('.ar82-sheet');
 let opener=null;
 root.querySelectorAll('[data-ar82-sheet]').forEach(button=>button.addEventListener('click',()=>{
  const rewards=button.dataset.ar82Sheet==='rewards';
  opener=button;
  dialog.querySelector('strong').textContent=rewards?'수집품 보상':'선택한 강화';
  dialog.querySelector('.ar82-sheet-body').replaceChildren(root.querySelector(rewards?'#ar82-reward-copy':'#ar82-upgrade-copy').content.cloneNode(true));
  dialog.showModal();dialog.querySelector('.ar82-close').focus();
 }));
 dialog.querySelector('.ar82-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
}

function resultView(){
 if(RUN.mode==='tower'){ar87TowerResultView();return;}
 if(RUN.r12Prototype){room12ResultView();return;}
 if(ar87LegacyClear(RUN)){roomClearView();return;}
 const r=RUN.result;
 if(!r){RUN.scene='TITLE';titleView();return;}
 const shownCards=RUN.acquiredCardIds?.length?RUN.acquiredCardIds:r.cards;
 $('screen').innerHTML=ar82FinalMarkup(r,shownCards,r.win&&r.room===18&&pv1Affordable());ar82BindSheets($('screen'));refreshGrowthEntrance();
 if(r.win&&r.room===9&&ar87CanStartChapter2())$('screen').querySelector('.ar82-body header')?.insertAdjacentHTML('beforeend','<p>챕터 2 해금 · 로비에서 10룸 새 원정을 시작할 수 있어요.</p>');
 if(r.win&&r.room===18&&PROFILE_META.campaign?.campaignCleared)$('screen').querySelector('.ar82-body header')?.insertAdjacentHTML('beforeend','<p>무한 탑 해금</p>');

 $('growthResult').onclick=()=>openDialog('growth');$('restart').onclick=()=>{const room=RUN.room>=9?9:0;AR60Assets.enter($('restart'),room,null,()=>beginNew(room));};$('goTitle').onclick=ar87ReturnToLobby;
 if(r.win && r.room===6 && endBossPreviewShownForRun!==RUN.runId && RUN.effects?.some(f=>f.type==='spriteDeath'&&f.unitType==='VOID_LORD')) ROOM06.playVictoryDeath($('screen'));
 if(r.win&&r.room===9) ROOM09_VISUAL.playVictoryDeath($('screen'));}
function roomClearView(){
 if(RUN.mode==='tower'){ar87TowerClearView();return;}
 const idx=RUN.room+1,quantity=RUN.lastRoomCrystal||0;
 $('screen').innerHTML=`<main class="center-view"><div class="result-panel clear-panel"><div class="pretitle">챕터 ${ar87ChapterForRoom(idx-1)} · ${idx}룸</div><h1>${idx===6||idx===12?'중간 보스 격파 · ':''}${idx}룸 클리어</h1><div class="result-icon">✦</div><h2>심연 결정 +${quantity}</h2><div class="chosen">현재 보유 <span data-abyss-balance>${PROFILE_META.abyssCrystal}</span>개 · ${ar87DeferredOldRecovery(RUN)?'다음 방 입장 시 HP +15 회복':'HP +15 회복'}<br>전투 레벨 Lv.${RUN.combatLevel} · 다음 방에서도 카드와 XP 유지</div>${RUN.scene==='ROOM_CLEAR'?pv1Forecast(idx):''}<button id="nextRoom" class="accent mainbtn">${idx>=9?String(idx+1)+'룸 진입':'다음 방 진행'}</button><button id="clearLobby" class="ghost mainbtn">로비로</button></div></main>`;
 $('clearLobby').onclick=ar87ReturnToLobby;
 $('nextRoom').onclick=()=>{
  const origin=RUN;
  if(!ar87ClearAvailable(origin)||origin.room===8)return;
  const advance=()=>ar87SaveAction(()=>{
   if(RUN!==origin)return false;
   const next=structuredClone(origin);
   if(ar87DeferredOldRecovery(origin))next.hero.hp=Math.min(next.hero.maxHp,next.hero.hp+15);
   next.result=null;next.finalResult=null;next.awaitingResume=false;next.backgroundPaused=false;next.manualPaused=false;
   startRoom(next,next.room+1);
   if(!storeSave(next).ok){flash('저장 실패: 다음 방으로 이동할 수 없습니다.');return false;}
   RUN=next;renderScene(true);return true;
  });
  // AR-89: wait before calling the unchanged progression/save transaction.
  return AR60Assets.enter($('nextRoom'),origin.room+1,null,advance);
 };
}
function renderScene(force=false){if(!force&&RUN.scene===LAST_SCENE)return;if(RUN.scene!=='COMBAT'){resetMovement();op03DangerActive=false;}LAST_SCENE=RUN.scene;const old=$('overlay');if(old)old.remove();currentDialog='';if(RUN.scene==='TITLE')titleView();else if(RUN.scene==='COMBAT')combatView();else if(RUN.scene==='CARD')cardView();else if(RUN.scene==='ROOM_CLEAR')roomClearView();else resultView();if(RUN.scene==='ROOM_CLEAR'||RUN.scene==='RESULT'){
 const notice=$('collectionEarnedNotice');if(notice)notice.hidden=true;
 pendingCollectionNotices.delete(RUN);
 $('screen').querySelector('.result-panel h1')?.insertAdjacentHTML('afterend',collectionRewardMarkup(RUN)+(RUN.scene==='RESULT'?AR35.recap(RUN):''));
 if(ar12P2Unit('d')){const recap=document.querySelector('#screen .ar35-result'), stats=document.querySelector('#screen .result-panel .stats');if(recap&&stats){recap.classList.add('ar12-recap-row');stats.append(recap);}}
}}
function closeDialog(reopeningCollection=false){
 const acknowledgeStats=currentDialog==='collection'&&!reopeningCollection;
 const overlay=$('overlay');if(overlay){overlay.ar57OnClose?.();overlay.remove();}currentDialog='';
 const collection=PROFILE_META.collection;
 if(acknowledgeStats&&collection.pendingStats?.length){
  void ar87SaveAction(()=>{
   if(PROFILE_META.collection!==collection)return;
   const pending=collection.pendingStats;
   delete collection.pendingStats;
   if(!save().ok)collection.pendingStats=pending;
  },{quiet:true});
 }
}
function overlayHtml(title,body,buttons){return `<section id="overlay" class="overlay" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal"><h2>${esc(title)}</h2>${body}<div class="actions">${buttons}</div></div></section>`}
function openDialog(type){const fromBuild=currentDialog==='build'&&type.startsWith('skill:');resetMovement();closeDialog();currentDialog=type;let title='',body='',buttons='';
 if(type.startsWith('common:')){
  const id=type.slice(7);
  const cards=commonEnhancements(RUN).filter(({card})=>id==='all'||card.id===id);
  title=id==='all'?'보유 공용 강화':(cards[0]?.card.name||'공용 강화');
  body=cards.map(({card,count})=>`<div class="buildline"><span><b>${esc(card.name)}${count>1?' ×'+count:''}</b><br>${esc(card.desc)}</span></div>`).join('');
  buttons='<button id="dlgCloseSkill" class="accent">전투로 돌아가기</button>';
 }
 if(type.startsWith('skill:')){
  const skill=type.slice(6), spec=COMBAT_SKILL_HUD.find(entry=>entry.id===skill);
  title=(skill==='sword'?conversionDevSpec(RUN)?.label:null)??spec.label;
  const cards=hudSkillCards(RUN,spec);
  const effect=skill==='sword'?conversionDevSpec(RUN)?.effect:null;
  body=(effect?'<p>'+esc(effect)+'</p>':'')+(cards.length?cards.map(card=>`<div class="buildline"><span><b>${esc(card.name)}</b><br>${esc(card.desc)}</span></div>`).join(''):'<p>획득한 강화 효과 없음</p>');
  buttons='<button id="dlgCloseSkill" class="accent">'+(fromBuild?'빌드 보기로 돌아가기':'전투로 돌아가기')+'</button>';
 }
 if(type==='growth'){
  if(!['TITLE','RESULT'].includes(RUN.scene))return;
  title='능력치 강화';
  body=`<p class="growth-explain">심연 결정 <span data-abyss-balance>${PROFILE_META.abyssCrystal}</span>개 · 강화 상한 Lv.${AutoRogueRules.MAX_META_LEVEL}<br>구매한 강화는 <b>다음 원정부터</b> 적용됩니다.</p><div class="growth-grid">${META_STATS.map(id=>{
    const spec=AutoRogueRules.STATS[id],cap=AutoRogueRules.MAX_META_LEVEL,{level:lv,cost,available}=AutoRogueRules.upgradeAvailability(PROFILE_META,id);
    return `<div class="growth-row"><div><b>${spec.label}</b><small>Lv.${lv}/Lv.${cap} · ${id==='hp'?'추가 HP +'+formatGrowthValue(id,lv).replace(/ HP$/,''):spec.effect+' '+formatGrowthValue(id,lv)}</small>${lv<cap?`<small>다음 Lv.${lv+1} · ${id==='hp'?'추가 HP +'+formatGrowthValue(id,lv+1).replace(/ HP$/,''):formatGrowthValue(id,lv+1)}</small>`:''}</div><button data-upgrade="${id}" data-level="${lv}" ${available?'':'disabled'}>${lv>=cap?'최대':`✦ ${cost} 결정`}${available?'<span class="growth-available-dot" aria-hidden="true"></span>':''}</button></div>`;
   }).join('')}</div>`;
  buttons='<button id="dlgCloseGrowth" class="accent">돌아가기</button>';
 }
 if(type==='pause'||type==='resume'){title=type==='resume'?'게임을 이어서 진행할까요?':'일시정지';body='<p>현재 전투 시간과 몬스터 움직임이 멈춰 있습니다.</p>';buttons='<button id="dlgResume" class="accent">재개</button><button id="dlgLobbyPause" class="ghost">로비로</button><button id="dlgQuit" class="danger">포기</button>'+(type==='pause'?'<button id="ar57Pause" type="button" class="secondary ar57-press">설정</button>':'');}
 if(type==='build'){title='현재 원정 빌드';const rows=buildSummary(),ids=['sword','lightning','flame'];body='<div class="ar61-build-list">'+rows.map((x,i)=>i<3
  ?(RUN.weapons[ids[i]]?`<button type="button" class="buildline ar61-build-weapon" data-ar61-build-weapon="${ids[i]}"><span>${esc(x)}</span><span aria-hidden="true">›</span></button>`:'')
  :`<div class="buildline"><span>${esc(x)}</span></div>`).join('')+'</div>'+`<p>선택 카드: ${(RUN.acquiredCardIds?.length?RUN.acquiredCardIds:RUN.cards).map(cardName).join(' · ')||'없음'}<br>빌드를 확인하는 동안 전투는 정지됩니다.</p>`;buttons='<button id="dlgResume" class="accent">전투로 돌아가기</button><button id="dlgQuit" class="danger">포기</button>';}
 if(type==='quit'){title='원정을 포기하시겠습니까?';body='<p>현재 원정이 실패로 끝납니다. 이 선택은 되돌릴 수 없습니다.</p>';buttons='<button id="dlgCancel" class="ghost">취소</button><button id="dlgConfirmQuit" class="danger">포기 확정</button>';}
 if(type==='expeditionChoice'){const chapter=CONFIG.chapters.find(ch=>ch.startRoom===pendingNewStartRoom+1);const newLabel=chapter?'챕터 '+chapter.chapterId+' 새 원정':'새 원정';title='진행 중인 원정';body='<p class="ar88-current-expedition"><strong>진행 중: '+esc(ar88ExpeditionLocation(SAVED_RUN))+'</strong></p><p>저장된 원정을 이어서 플레이하거나 새 원정을 시작할 수 있습니다.<br>새 원정은 현재 진행 상태만 교체하며 심연 결정·영구 강화·최고 기록은 유지됩니다.</p>';buttons='<button id="dlgContinueRun" class="accent">이어하기</button><button id="dlgStartNew" class="secondary">'+esc(newLabel)+'</button><button id="dlgCancel" class="ghost">취소</button>';}
 if(type==='restart'){title='새 원정을 시작할까요?';body='<p>기존 진행 데이터가 교체됩니다. 이전 자동사냥 RPG 저장 데이터에는 영향을 주지 않습니다.</p>';buttons='<button id="dlgCancel" class="ghost">취소</button><button id="dlgStartNew" class="accent">새 원정</button>';}
 $('app').insertAdjacentHTML('beforeend',overlayHtml(title,body,buttons));
 if(type==='growth'){
  for(const btn of document.querySelectorAll('[data-upgrade]'))btn.onclick=()=>ar87SaveAction(()=>{
   if(!btn.isConnected||currentDialog!=='growth')return;
   const r=buyPermanentStat(btn.dataset.upgrade,Number(btn.dataset.level));
   if(!r.ok){flash(r.reason==='NOT_ENOUGH'?'심연 결정이 부족합니다.':r.reason==='STALE_OR_MAX'?'이미 처리됐거나 최대 레벨입니다.':'강화를 저장하지 못했습니다. 다시 시도해 주세요.');return;}
   openDialog('growth');flash('능력치 강화 완료 · 다음 원정부터 적용');
  });
  if($('dlgCloseGrowth'))$('dlgCloseGrowth').onclick=closeDialog;
 }
 if(type==='build')document.querySelectorAll('[data-ar61-build-weapon]').forEach(button=>{
  button.onclick=()=>openDialog('skill:'+button.dataset.ar61BuildWeapon);
 });
 if(fromBuild&&$('dlgCloseSkill'))$('dlgCloseSkill').dataset.ar61Back='build';
 if($('dlgCloseSkill'))$('dlgCloseSkill').onclick=()=>{if(fromBuild){openDialog('build');document.querySelector('[data-ar61-build-weapon="'+type.slice(6)+'"]')?.focus();}else closeDialog();};
 if($('dlgResume'))$('dlgResume').onclick=()=>ar87SaveAction(()=>{const before=RUN;const draft={...before,awaitingResume:false,manualPaused:false,backgroundPaused:false};if(!storeSave(draft).ok){flash('진행을 저장하지 못했어요.');return;}Object.assign(before,{awaitingResume:false,manualPaused:false,backgroundPaused:false});resetMovement();closeDialog();});
 if($('dlgContinueRun'))$('dlgContinueRun').onclick=()=>ar88ContinueFrom($('dlgContinueRun'),()=>currentDialog==='expeditionChoice');
 if($('ar57Pause'))$('ar57Pause').onclick=()=>openAR57Settings('pause');
 if($('dlgLobbyPause'))$('dlgLobbyPause').onclick=ar87ReturnToLobby;
 if($('dlgQuit'))$('dlgQuit').onclick=()=>openDialog('quit');
 if($('dlgCancel'))$('dlgCancel').onclick=()=>{closeDialog();if(RUN.scene==='COMBAT')openDialog('pause')};
 if($('dlgConfirmQuit'))$('dlgConfirmQuit').onclick=()=>ar87SaveAction(()=>{if(currentDialog!=='quit')return;const draft=structuredClone(RUN);draft.manualPaused=false;draft.awaitingResume=false;draft.backgroundPaused=false;finish(draft,false,'사용자 포기');if(!storeSave(draft).ok){flash('포기를 저장하지 못했어요.');return;}RUN=draft;closeDialog();renderScene(true)});
 if($('dlgStartNew'))$('dlgStartNew').onclick=()=>{const room=pendingNewStartRoom;AR60Assets.enter($('dlgStartNew'),room,null,()=>{closeDialog();beginNew(room)});};
}
// OP-03 APPROVED: stateful low-HP warning with 30% trigger / 35% release; no persistence.
let op03DangerActive=false;
function updateOp03LowHpWarning(){
 const hero=RUN?.hero;
 const hp=Number(hero?.hp), maxHp=Number(hero?.maxHp);
 const eligible=RUN?.scene==='COMBAT' && Number.isFinite(hp) && Number.isFinite(maxHp) && hp>0 && maxHp>0;
 const hpRatio=eligible?hp/maxHp:Infinity;
 if(!eligible || (op03DangerActive && hpRatio>=0.35))op03DangerActive=false;
 else if(!op03DangerActive && hpRatio<=0.30)op03DangerActive=true;
 const hud=$('screen')?.querySelector('.hud');
 const arena=appEls.arena?.isConnected?appEls.arena:null;
 const danger=eligible&&op03DangerActive;
 hud?.classList.toggle('op03-danger',danger);
 arena?.classList.toggle('op03-danger',danger);
 arena?.classList.toggle('op03-low-fx',!!RUN?.settings?.lowFx);
 arena?.classList.toggle('op03-paused',!!(RUN?.manualPaused||RUN?.backgroundPaused||RUN?.awaitingResume||currentDialog));
}
function updateCombatHUD(){if(!appEls.canvas||!appEls.arena||!appEls.arena.isConnected)return;const intro=$('roomBanner');if(intro&&G37_ROOMS[RUN.room]&&RUN.roomTimer>=.80)intro.hidden=true;s37Update(RUN);ar23Hud(RUN);updateOp03LowHpWarning();updateSkillHud();const slowBadge=$('sporeSlowStatus');if(slowBadge)slowBadge.hidden=!room07IsSlowed(RUN);const rootBadge=$('room09RootStatus');if(rootBadge)rootBadge.hidden=!(RUN.scene==='COMBAT'&&RUN.room===8&&RUN.hero?.hp>0&&RUN.hero?.room09RootTicks>0);let w=appEls.arena.clientWidth,h=appEls.arena.clientHeight;if(w<1||h<1)return;const c=appEls.canvas,dpr=Math.min(2,window.devicePixelRatio||1);const px=Math.round(w*dpr),py=Math.round(h*dpr);if(c.width!==px||c.height!==py){c.width=px;c.height=py;}const ctx=appEls.context;ctx.setTransform(dpr,0,0,dpr,0,0);paintWorld(ctx,RUN,w,h);appEls.clock.textContent=mmss((roomConfigForRun(RUN).timerLimit||CONFIG.roomLimit)-RUN.roomTimer);const stats=$('ar87CombatStats');if(stats){const value=ar87CombatStats(RUN);if(stats.textContent!==value)stats.innerHTML=arUiCombatStatsMarkup(value);}
 const room=roomConfigForRun(RUN),type=G37_ROOMS[RUN.room],boss=type?RUN.enemies.find(e=>e.type===type&&!e.dead):null;
 const nextWave=!type?room.waves.find((w,i)=>!RUN.waveSpawnFlags[i]):null;
 appEls.info.textContent=type?`보스 HP ${Math.max(0,Math.ceil(boss?.hp||0))} / ${Math.ceil(boss?.maxHp||enemyConfig(RUN,type).hp)}`:`처치 ${RUN.roomKills}/${room.scheduled}${nextWave?` · 다음 ${Math.max(0,Math.ceil(nextWave.at-RUN.roomTimer))}초`:''}`;
 ar61FitProgress();}
// OP-04: start AFTER the authoritative tick has settled win/loss and its reward has been saved.
function startEndSceneTransition(now,bossHint){
 const endScene=RUN.scene;
 if(!['RESULT','ROOM_CLEAR','CARD'].includes(endScene)||endScene==='CARD'&&!RUN.pendingRoomClear)return false;
 const manualQuit=endScene==='RESULT'&&RUN.result?.reason==='사용자 포기';
 if(manualQuit)return false;
 const lost=endScene==='RESULT'&&!RUN.result?.win;
 const heroLost=lost&&RUN.hero.hp<=0;
 const bossTypes=['BOSS_WATCHER','VOID_LORD','MYCO_WEAVER_R9'];
 const dyingBoss=(RUN.effects||[]).find(f=>f.type==='spriteDeath'&&bossTypes.includes(f.unitType));
 const bossWin=!lost&&!!(dyingBoss||bossHint&&bossHint.hp<=0);
 // ROOM09 was missing a death FX in combat: emit a cosmetic FX only, after result/save.
 if(bossWin&&RUN.room===8&&bossHint?.type==='MYCO_WEAVER_R9'&&!dyingBoss){
   RUN.effects.push({x:bossHint.x,y:bossHint.y,t:1,life:1,type:'spriteDeath',unitType:'MYCO_WEAVER_R9',arOutcomeOnly:true});
 }
 const kind=heroLost?'hero':bossWin?'boss':lost?'timeout':'room';
 const baseDuration=kind==='boss'?1500:kind==='hero'?1200:800;
 // OP-05: slowdown is visual-only, anchored to wall-clock time and independent of 1x/1.5x combat speed.
 // Low-FX or reduced-motion uses a short stationary hit-stop instead of slowed animation.
 const reducedMotion=!!RUN.settings.lowFx||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const slowMs=kind==='boss'?450:kind==='room'?300:0;
 const slowRate=.35;
 const hitStopMs=reducedMotion&&slowMs?(kind==='boss'?120:90):0;
 const dropRemaining=(RUN.effects||[]).reduce((remaining,fx)=>
   fx.type==='collectionDrop'?Math.max(remaining,fx.t):remaining,0);
 const visualDelay=reducedMotion?hitStopMs:slowMs*(1-slowRate);
 const duration=dropRemaining>0?Math.max(baseDuration,Math.ceil(dropRemaining*1000+visualDelay)):baseDuration;
 endSceneTransition={kind,endScene,started:now,until:now+duration,last:now,runId:RUN.runId,
   slowMs,slowRate,hitStopMs,reducedMotion};
 window.__arEndPresentation={kind,progress:0,slowActive:slowMs>0&&!reducedMotion};
 resetMovement();
 const arena=appEls.arena;
 if(arena?.isConnected){
   arena.classList.add('ar-end-freeze');
   const tag=document.createElement('div');tag.className='ar-end-caption'+(lost?' ar-end-loss':'');
   tag.textContent=kind==='boss'?'보스 격파':kind==='hero'?'탐사자 쓰러짐':kind==='timeout'?'전투 종료':'룸 돌파';
   arena.appendChild(tag);
 }
 document.querySelectorAll('.bottom button').forEach(button=>button.disabled=true);
 return true;
}
function advanceEndSceneTransition(now){
 const e=endSceneTransition;if(!e)return false;
 if(e.runId!==RUN.runId){endSceneTransition=null;window.__arEndPresentation=null;return false;}
 const frameEnd=Math.max(e.last,Math.min(now,e.until));
 const frameStart=e.last;
 const frameMs=Math.max(0,frameEnd-frameStart);e.last=frameEnd;
 const progress=clamp((now-e.started)/(e.until-e.started),0,1);
 // Precisely integrate the time spent before/after the slowmo boundary, including frames that cross it.
 const slowEnd=e.started+e.slowMs;
 const slowOverlap=e.reducedMotion?0:Math.max(0,Math.min(frameEnd,slowEnd)-Math.max(frameStart,e.started));
 const stopEnd=e.started+e.hitStopMs;
 const stopOverlap=e.reducedMotion?Math.max(0,Math.min(frameEnd,stopEnd)-Math.max(frameStart,e.started)):0;
 const visualDt=e.reducedMotion?(frameMs-stopOverlap)/1000:(frameMs-slowOverlap+slowOverlap*e.slowRate)/1000;
 window.__arEndPresentation={kind:e.kind,progress,slowActive:!e.reducedMotion&&e.slowMs>0&&now<slowEnd};
 advanceDamageNumbers(RUN,visualDt);
 // Cosmetic effects only: combat clock, RNG, AI, hit detection, and currency remain frozen.
 advanceCombatEffects(RUN,visualDt,true);
 if(appEls.arena?.isConnected)updateCombatHUD();
 if(now<e.until)return true;
 if(e.kind==='boss')endBossPreviewShownForRun=e.runId;
 endSceneTransition=null;window.__arEndPresentation=null;
 return false;
}
let ar87FrameSettlement=null;
async function ar87SaveTerminal(next){
 if(ar87FrameSettlement!==next||RUN!==next.run)return;
 const stored=await ar87SaveAction(()=>next.settled?storeSave(next.settled,null,next.settledMeta).ok:save(false).ok,{quiet:true});
 if(ar87FrameSettlement!==next||RUN!==next.run)return;
 if(stored){
  if(next.settled){RUN=next.settled;PROFILE_META=next.settledMeta;}
  ar87FrameSettlement=null;
  window.AR100_AUDIO?.sync();
  if(RUN.result?.win||RUN.scene==='ROOM_CLEAR'||next.settled&&RUN.scene==='CARD')window.AR100_AUDIO?.cue('reward');
  if(currentDialog==='ar87TerminalSave'){closeDialog();}
  startEndSceneTransition(performance.now(),next.bossHint);
  return;
 }
 if(ar87SaveBlocked)return;
 $('overlay')?.remove();currentDialog='ar87TerminalSave';
 $('app').insertAdjacentHTML('beforeend',overlayHtml('진행을 저장하지 못했어요','<p>저장에 성공할 때까지 다음 방으로 이동하지 않아요.</p>','<button id="ar87RetryTerminal" class="accent">다시 시도</button>'));
 $('ar87RetryTerminal').onclick=()=>{const b=$('ar87RetryTerminal');b.disabled=true;void ar87SaveTerminal(next);};
}
function frame(now){window.AR100_AUDIO?.sync();if(!lastFrame)lastFrame=now;let delta=clamp((now-lastFrame)/1000,0,.2);lastFrame=now;
 const ar98=typeof AR98_DEBUG!=='undefined'&&AR98_DEBUG.enabled;
 if(ar98)delta=AR98_DEBUG.delta(delta,CONFIG.tick,RUN.settings.speed);
 if(!ar87FrameSettlement&&!ar87SaveBlocked&&!(RUN.mode==='tower'&&ar87TowerBlocked)&&!ar87WritePending&&RUN.scene==='COMBAT'&&now>=cardTransitionUntil&&!RUN.backgroundPaused&&!RUN.awaitingResume&&!RUN.manualPaused&&!currentDialog){accumulator+=delta*RUN.settings.speed;let cycles=0;while(accumulator>=CONFIG.tick&&cycles++<27){
   const bossHint=RUN.enemies.find(e=>['BOSS_WATCHER','VOID_LORD','MYCO_WEAVER_R9'].includes(e.type)&&!e.dead);
   const collectionBefore=PROFILE_META.collection;
   tick(RUN);ar61TrackFirstMovement(RUN);accumulator-=CONFIG.tick;
   const staged=ar87VictoryTransactions.get(RUN);
   if(staged){ar87VictoryTransactions.delete(RUN);ar87FrameSettlement={run:RUN,bossHint,...staged};void ar87SaveTerminal(ar87FrameSettlement);break;}
   if(PROFILE_META.collection!==collectionBefore&&RUN.scene==='COMBAT'){const rewardRun=RUN;void ar87SaveAction(()=>save()).then(result=>{if(result?.ok&&RUN===rewardRun)window.AR100_AUDIO?.cue('reward');});break;}
   if(RUN.scene!=='COMBAT'){ar87FrameSettlement={run:RUN,bossHint};void ar87SaveTerminal(ar87FrameSettlement);break;}
 }if(cycles>=27)accumulator=0;}
 else accumulator=0;
 if(!window.AR100_AUDIO&&RUN.log?.length){const recent=RUN.log.at(-1),key=recent.t+':'+recent.msg;if(key!==lastLogKey){lastLogKey=key;soundEvent(recent.msg)}}
 window.AR100_AUDIO?.sync();
 const lingering=advanceEndSceneTransition(now);
 if(lingering||RUN.scene==='COMBAT')announceCollectionReward(RUN);
 if(!ar87FrameSettlement&&!ar87SaveBlocked&&!lingering&&RUN.scene!==LAST_SCENE&&now>=cardTransitionUntil)renderScene(true);
 if(!lingering&&RUN.scene==='COMBAT')updateCombatHUD();
 if(!ar87FrameSettlement&&now-lastSaveAt>5000&&RUN.scene==='COMBAT'&&!RUN.backgroundPaused){lastSaveAt=now;void ar87SaveAction(()=>save(false),{quiet:true})}
 if(ar98)AR98_DEBUG.draw(appEls.context,RUN);
 requestAnimationFrame(frame);
}
// v0.3 user movement inputs: keyboard and analog virtual joystick.

