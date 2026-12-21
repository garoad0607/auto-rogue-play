
let cardSelectionPending=false,cardTransitionUntil=0,pendingNewStartRoom=0;
// OP-04: view-only wall-clock transition. Not part of the saved gameplay schema.
let endSceneTransition=null,endBossPreviewShownForRun='';
let keyState=new Set(),joystickState={active:false,id:null,x:0,y:0};
let RUN=createRun();let SAVED_RUN=null;let LAST_SCENE='';let appEls={};let accumulator=0,lastFrame=0,lastSaveAt=0,saveErrorReported=false,currentDialog='',soundCtx=null,lastSoundAt=0,lastLogKey='';
const $=id=>document.getElementById(id);
const iconFor=id=>({'C01':'⚔️','C02':'🗡️','C03':'🌀','C04':'⚡','C05':'🌩️','C06':'🔗','C07':'🔥','C08':'🌋','C09':'♨️','C10':'💚','C11':'🛡️','C12':'👟','C13':'⚔','C14':'⚡','C15':'🔥','C16':'🛡','C17':'➶','C18':'⛓','C19':'⊕','C20':'✧','C21':'▥','C22':'✹','C23':'♥','C24':'⬡'}[id]||'✧');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const mmss=s=>{s=Math.max(0,Math.floor(s));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
const RANGED_CARD_DISPLAY={
 C01:{name:'투사체 강화',icon:'➶',desc:'물리 투사체 피해 +20%'},
 C02:{name:'사거리 확장',icon:'◎',desc:'투사체 조준 사거리 +25%'},
 C03:{name:'이중 발사',icon:'»',desc:'기본 투사체 발사 0.25초 뒤 60% 피해의 투사체 1발 추가'},
 C13:{name:'사격 안정',icon:'◈',desc:'원거리 공격 주기 -8% · 투사체 피해 +5%'},
 C17:{name:'강화 탄환',icon:'✦',desc:'기본 투사체 발사 3회마다 60% 피해의 강화 투사체 1발 추가'},
 C18:{name:'약점 사격',icon:'⛓',desc:'정예·보스 대상 원거리 피해 +20%'}
};
const RANGED_MAGIC_CARD_DISPLAY={
 C01:{name:'위력 강화',icon:'✦',desc:'피해 +40% · 발사체 또는 착탄 전 비전 마력에 스파크 추가'},
 C02:{name:'착탄 범위 확장',icon:'◎',desc:'착탄 피해 반경 +25% · 발사체 또는 착탄 전 비전 마력 크기 +20%'},
 C03:{name:'중심 타격',icon:'⊙',desc:'처음 조준한 적이 착탄에 맞으면 그 적에게 피해 +30% · 흰 섬광과 큰 피해 숫자 표시'},
 C13:{name:'시전 안정',icon:'◈',desc:'공격 주기 -8% · 피해 +5%'},
 C17:{name:'밀집 폭발',icon:'✧',desc:'한 번에 적 3마리 이상 명중 시, 기존 범위 밖부터 반경 150%까지 60% 피해 · 피격된 적에게서 바깥쪽으로 파편이 날아감'},
 C18:{name:'정예 파쇄',icon:'⛓',desc:'정예·보스 대상 피해 +20%'}
};
const MELEE_MAGIC_CARD_DISPLAY={
 C01:{name:'파동 강화',icon:'✦',desc:'파동 피해 +40%'},
 C02:{name:'파동 확장',icon:'◎',desc:'파동 반경 +15%'},
 C03:{name:'충격 집중',icon:'⊙',desc:'캐릭터 중심 거리 40 이내에 있는 적에게 파동 피해 +25% · 적마다 1회 타격'},
 C13:{name:'파동 안정',icon:'◈',desc:'공격 주기 -8% · 파동 피해 +5%'},
 C17:{name:'충격 흡수',icon:'⬡',desc:'파동으로 적 3마리 이상 적중 시 2초간 피해 8을 흡수하는 보호막 획득 · 재발동 시 갱신'},
 C18:{name:'정예 파쇄',icon:'⛓',desc:'정예·보스 대상 파동 피해 +20%'}
};
const HYBRID_CARD_DISPLAY={
 C01:{name:'마력 주입',icon:'✦',desc:'인챈트 베기 피해 +40% · 검날 인챈트 연출 강화'},
 C02:{name:'마력 연장',icon:'◎',desc:'베기 거리 78 → 97.5 · 공격 예고와 베기 궤적도 확대'},
 C03:{name:'마력 각인',icon:'◇',desc:'적중 시 4초간 각인. 각인된 적을 다시 베면 피해 +10%를 주고 각인 소모'},
 C13:{name:'인챈트 안정',icon:'◈',desc:'공격 주기 -8% · 인챈트 베기 피해 +5%'},
 C17:{name:'마력 개방',icon:'✧',desc:'세 번째 베기마다 전방 150° · 최대 5마리 타격'},
 C18:{name:'마력 관통',icon:'⛓',desc:'정예·보스 대상 인챈트 베기 피해 +20%'}
};
function runCardData(run,id){
 const card=cardData(id);
 const spec=conversionDevSpec(run);
 if(id==='C25'&&spec){
  const variants=[
   ['섬광 일직선','11번째 사격 · 최대 4명 관통 · 첫 적 616%, 후속 대상 280%'],
   ['유성 낙하','9번째 시전 · 착탄 반경 1.6배 · 중심 638%, 외곽 319%'],
   ['대지 붕괴','9번째 파동 · 반경 1.5배, 피해 380% · 일반 적 밀쳐내기'],
   ['각인 처형','각인 5회 소모 후 다음 각인 소모 대상 1명에게 280% 피해']
  ];
  const [name,desc]=variants[spec.index];
  return {...card,name,desc,tag:spec.name};
 }
 const hybrid=spec?.index===3&&HYBRID_CARD_DISPLAY[id];
 if(hybrid)return {...card,...hybrid,tag:spec.name};
 const melee=spec?.index===2&&MELEE_MAGIC_CARD_DISPLAY[id];
 if(melee)return {...card,...melee,tag:spec.name};
 const ranged=spec?.index===0&&RANGED_CARD_DISPLAY[id];
 const magic=spec?.index===1&&RANGED_MAGIC_CARD_DISPLAY[id];
 if(magic)return {...card,...magic,name:spec.label+' · '+magic.name,tag:'원거리 마법'};
 return ranged?{...card,...ranged,tag:'원거리'}:card;
}
const cardName=id=>runCardData(RUN,id)?.name||id;
function formatGrowthValue(id, level) {
  const value = AutoRogueRules.growthBonus(id, level);
  const text = Number(value.toFixed(4)).toString();
  if(id==='attack')return `+${value.toFixed(1)}`;
  return id === 'hp' ? `${text} HP` : `${text}%`;
}

function initializeSound(){if(window.AR100_AUDIO)return;if(!RUN.settings.sound)return;try{if(!soundCtx)soundCtx=new (window.AudioContext||window.webkitAudioContext)();if(soundCtx.state==='suspended')soundCtx.resume().catch(()=>{});}catch(e){soundCtx=null}}
function soundEvent(msg){if(!RUN.settings.sound||!soundCtx)return;const now=performance.now();if(now-lastSoundAt<110)return;let tone=msg.includes('처치')?440:msg.includes('피해')?130:msg.includes('페이즈')?230:msg.includes('레벨업')?660:0;if(!tone)return;lastSoundAt=now;try{const osc=soundCtx.createOscillator(),gain=soundCtx.createGain();osc.type=msg.includes('피해')?'triangle':'square';osc.frequency.setValueAtTime(tone,soundCtx.currentTime);osc.frequency.exponentialRampToValueAtTime(tone*.62,soundCtx.currentTime+.075);gain.gain.setValueAtTime(.025,soundCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,soundCtx.currentTime+.11);osc.connect(gain);gain.connect(soundCtx.destination);osc.start();osc.stop(soundCtx.currentTime+.11)}catch(e){}}
function flash(msg){const node=$('toast');if(!node)return;node.textContent=msg;node.classList.remove('hidden');clearTimeout(flash.timeout);flash.timeout=setTimeout(()=>node.classList.add('hidden'),3200)}
function save(showError=true){const target=RUN.scene==='TITLE'&&SAVED_RUN?SAVED_RUN:RUN;const r=storeSave(target);if(!r.ok&&showError&&!saveErrorReported){saveErrorReported=true;flash('진행을 저장할 수 없습니다. 이 탭을 닫으면 데이터가 사라질 수 있습니다.')}return r}
function buildSummary(){const conversion=conversionDevSpec(RUN);
const upgrades=conversion?.index===0?RANGED_CARD_DISPLAY:conversion?.index===1?RANGED_MAGIC_CARD_DISPLAY:conversion?.index===2?MELEE_MAGIC_CARD_DISPLAY:conversion?.index===3?HYBRID_CARD_DISPLAY:null;
return [upgrades?`${conversion.icon} ${conversion.label}${RUN.cards.filter(id=>upgrades[id]&&id!=='C13'&&id!=='C17'&&id!=='C18').map(id=>' · '+cardName(id)).join('')}`:`⚔ 회전검${RUN.cards.includes('C01')?' +40%':''}${RUN.cards.includes('C02')?' 범위+25%':''}${RUN.cards.includes('C03')?' 2회타':''}`,RUN.weapons.lightning?`⚡ 번개${RUN.cards.includes('C05')?' +35%':''}${RUN.cards.includes('C06')?' 연쇄+2':''}`:'⚡ 번개 미보유',RUN.weapons.flame?`🔥 화염${RUN.cards.includes('C08')?' +50%':''}${RUN.cards.includes('C09')?' 연소+2초':''}`:'🔥 화염 미보유',`❤️ ${Math.ceil(RUN.hero.hp)}/${RUN.hero.maxHp}`,`👟 ${RUN.hero.speed.toFixed(1)} px/s`,`${RUN.cards.includes('C11')?'🛡 피해 감소 15%':'🛡 피해 감소 없음'}`,`전투 Lv.${RUN.combatLevel||1} · 심연 결정 ${PROFILE_META.abyssCrystal}개`,...CONFIG.cards.filter(c=>c.tier===1&&RUN.cards.includes(c.id)).map(c=>runCardData(RUN,c.id)).map(c=>`TIER I · ${c.name} — ${c.desc}`)]}
function hasRoom7Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room7TestComplete||saved?.result?.win&&saved?.result?.room===7||saved?.history?.some(h=>h.win&&h.room===7));}
function hasRoom8Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room8TestComplete||saved?.result?.win&&saved?.result?.room===8||saved?.history?.some(h=>h.win&&h.room===8));}
function hasRoom6Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room6BossCleared||saved?.result?.win&&saved?.result?.room===6||saved?.history?.some(h=>h.win&&h.room===6));}
function hasResumableRun(){return !!SAVED_RUN&&(['COMBAT','CARD','ROOM_CLEAR'].includes(SAVED_RUN.scene)||ar87LegacyClear(SAVED_RUN));}
function ar87ReturnToLobby(){
 if(RUN.mode==='tower')return ar87TowerReturn();
 const origin=RUN;
 return ar87SaveAction(()=>{
  if(RUN!==origin)return false;
  const saved=structuredClone(origin);saved.ar87Lobby=true;
  if(!storeSave(saved).ok){flash('로비로 돌아가기 전에 저장하지 못했어요.');return false;}
  SAVED_RUN=saved;RUN=createRun();RUN.settings={...saved.settings};ar87LobbyTab='main';renderScene(true);return true;
 });
}
let selectedChapterStart=0;

const collectionDemo={
 tab:'stats', family:0, grade:0,
 families:[
  ['원거리','➶','가장 가까운 적에게 물리 투사체 1발을 발사합니다.','부채꼴로 3발을 발사합니다. 일반 대비 중앙 125%, 좌우 각 50%이며 한 적에게 여러 발이 맞을 수 있습니다.'],
  ['원거리 마법','✦','적 위치에 마법이 지연 착탄하고 좁은 범위에 피해를 줍니다.','착탄 폭발 반경이 증가합니다.'],
  ['근거리 마법','◎','캐릭터 주변 360도에 짧은 마력 파동을 발동합니다.','이중 고리로 파동 반경이 넓어집니다. 피해 판정은 1회입니다.'],
  ['하이브리드','⚔','마법을 두른 검으로 전방 100°의 적을 최대 3마리까지 한 번씩 벱니다.','일반 대비 피해 +10%.']
 ]
};
const collectionGrades=['일반','희귀','전설'];
function collectionEquipped(){
 const key=PROFILE_META.collection.equipped;
 if(!key)return null;
 const spec=CONVERSION_DEV_GRADES[key];
 return {key,name:spec.name,icon:spec.icon,grade:collectionGrades[spec.grade]};
}
function collectionRewardMarkup(run){
 if(run.scene==='RESULT'&&!run.result?.win)return '';
 const room=run.room+1;
 const reward=run.collectionRewards?.[room];
 const mobCounts=run.mobCollectionCounts?.[room];
 const bossStats=Array.isArray(reward?.stats)?reward.stats:[reward?.stat];
 const counts=COLLECTION_STATS.map(stat=>[stat,collectionCount(mobCounts?.[stat])+
  bossStats.filter(value=>value===stat).length]).filter(([,count])=>count>0);
 const total=counts.reduce((sum,[,count])=>sum+count,0);
 const name=CONVERSION_DEV_FAMILIES[reward?.family]?.name;
 const grade=Number.isInteger(reward?.grade)?collectionGrades[reward.grade]:null;
 const crystals=collectionCount(reward?.crystals);
 const card=name&&grade?name+' '+grade+(reward.pity?' (전설 확정)':'')+
  (crystals?' (중복 · 심연 결정 +'+crystals+')':''):'';
 if(!total&&!card)return '';
 const detail=counts.map(([stat,count])=>COLLECTION_STAT_LABELS[stat]+' '+count+'개').join(' · ');
 const stats=total?`<strong>수집품 ${total}개</strong><span>${esc(detail)}</span>`:'';
 const cardReward=card?`<span>계열 변환 · ${esc(card)}</span>`:'';
 return `<section class="collection-earned" aria-label="수집품 획득">${stats}${cardReward}</section>`;
}
const pendingCollectionNotices=new WeakMap();
function advanceCombatEffects(run,dt,endScene=false){
 for(const fx of run.effects||[]){
  if(!Number.isFinite(fx.t))continue;
  const remaining=fx.t-dt;
  if(fx.type==='collectionDrop'&&Object.hasOwn(COLLECTION_STAT_LABELS,fx.notifyStat)
   &&fx.t>COLLECTION_DROP_FLASH+1e-9&&remaining<=COLLECTION_DROP_FLASH+1e-9){
   let counts=pendingCollectionNotices.get(run);
   if(!counts){counts=new Map();pendingCollectionNotices.set(run,counts);}
   counts.set(fx.notifyStat,(counts.get(fx.notifyStat)??0)+1);
  }
  fx.t=endScene?Math.max(fx.type==='spriteDeath'?.005:0,remaining):remaining;
 }
}
function announceCollectionReward(run){
 const counts=pendingCollectionNotices.get(run);
 if(!counts)return;
 pendingCollectionNotices.delete(run);
 const notice=$('collectionEarnedNotice');
 if(!notice)return;
 notice.querySelector('span').textContent=Array.from(counts,([stat,count])=>
  COLLECTION_STAT_LABELS[stat]+' 수집품 +'+count).join(' · ');
 notice.hidden=false;
 clearTimeout(announceCollectionReward.timeout);
 announceCollectionReward.timeout=setTimeout(()=>{notice.hidden=true;},1000);
}
const collectionDetailDot='<span class="collection-pending-dot" aria-hidden="true"></span>';
function collectionLobbyDotActive(collection=PROFILE_META.collection){
 return collection.unread||collection.pendingConversions.length>0||AR35.unread(collection);
}
function syncCollectionLobbyDot(){
 const button=$('collectionOpen');
 if(!button)return;
 const active=collectionLobbyDotActive();
 const dot=button.querySelector('.collection-unread-dot');
 if(active&&!dot)button.insertAdjacentHTML('beforeend','<span class="collection-unread-dot" aria-hidden="true"></span>');
 if(!active)dot?.remove();
 if(active)button.setAttribute('aria-label','수집품, 새 수집품 있음');
 else button.removeAttribute('aria-label');
}
function acknowledgeCollection(){
 return ar87SaveAction(()=>{
  if(currentDialog!=='collection')return;
  const undoOrb=AR35.seen(false);
  const collection=PROFILE_META.collection, unread=collection.unread;
  if(unread)collection.unread=false;
  if((undoOrb||unread)&&!save().ok){undoOrb?.();collection.unread=unread;}
  syncCollectionLobbyDot();
 });
}
function acknowledgeConversionDetail(family,grade){return ar87SaveAction(()=>acknowledgeConversionDetailNow(family,grade))}
function acknowledgeConversionDetailNow(family,grade){
 const collection=PROFILE_META.collection;
 const key=family+':'+grade;
 const previous=collection.pendingConversions;
 if(!previous.includes(key))return;
 collection.pendingConversions=previous.filter(value=>value!==key);
 if(!save().ok)collection.pendingConversions=previous;
 syncCollectionLobbyDot();
}
function conversionComparison(active,selectedKey,selectedOwned){
 const row=(title,key,status='')=>{
  const spec=key?CONVERSION_DEV_GRADES[key]:null;
  const value=spec?spec.name+' · '+collectionGrades[spec.grade]+(spec.skillName?' · '+spec.skillName:''):'기본 회전검';
  return `<div class="ar56-conversion-row"><span class="ar56-conversion-label">${title}</span><strong class="ar56-conversion-value grade-${spec?.grade??0}">${value}</strong>${status?`<span class="ar56-conversion-status">${status}</span>`:''}</div>`;
 };
 const status=active?.key===selectedKey?'장착 중':selectedOwned?'':'잠김';
 return `<section class="ar56-conversion-compare" aria-label="계열 변환 비교">${row('현재 장착',active?.key)}${row('선택 항목',selectedKey,status)}</section>`;
}
function openCollection(){
 closeDialog(true);currentDialog='collection';
 const state=collectionDemo;
 const [name,icon,defaultAttack,legendary]=state.families[state.family];
 const collection=PROFILE_META.collection;
 const owned=collection.owned[state.family];
 const active=collectionEquipped();
 const magicSkill=state.family===1?RANGED_MAGIC_SKILLS[state.grade]:null;
 const meleeMagicEffect=state.family===2?[
  '반경 75에 파란 전류 파동이 퍼집니다.',
  '반경 75에 불꽃 파동이 퍼집니다. 일반 대비 피해 +10%.',
  '반경 92에 파란 불꽃 고리와 검은 불꽃 고리가 차례로 퍼집니다. 일반 대비 피해 +25%. 적마다 한 번 타격합니다.'
 ][state.grade]:null;
 const enchantEffect=state.family===3?['노란 전기 스파크','붉은 불꽃','검은 전기 스파크'][state.grade]:null;
 const attack=enchantEffect?defaultAttack+' 베기 전에 공격 범위를 표시하며, 검과 피격 대상에 '+enchantEffect+'가 나타납니다.'+(state.grade===1?' 일반 대비 피해 +5%.':''):magicSkill?.effect??meleeMagicEffect??defaultAttack;
 const key=state.family+':'+state.grade;
 const equipped=active?.key===key;
 const pending=collection.pendingConversions;
 const pendingStats=collection.pendingStats??[];
 const tabs=[['stats','능력치'],['convert','계열 변환']].map(([id,label])=>{
  const isNew=id==='convert'?pending.length>0:pendingStats.length>0;
  return `<button type="button" data-collection-tab="${id}" aria-pressed="${state.tab===id}" ${isNew?`class="collection-pending-anchor" aria-label="${label}, 새 수집품 있음"`:''}>${label}${isNew?collectionDetailDot:''}</button>`;
 }).join('');
 const stats=COLLECTION_STATS.map(id=>{
  const label=COLLECTION_STAT_LABELS[id],count=collection.counts[id];
  const {level,last,next}=collectionProgress(count);
  const amount=collectionBonus(id,level);
  const bonus=id==='hp'? '+'+amount : '+'+(amount*100).toFixed(id==='critChance'?2:1)+(['defense','cooldown','critChance','critDamage'].includes(id)?'%p':'%');
  const isNew=pendingStats.includes(id);
  return `<div class="collection-card${isNew?' ar44-pending-card':''}" data-ar44-stat="${id}"${isNew?` role="group" aria-label="${label}, 새 수집품 있음"`:''}>${isNew?collectionDetailDot:''}<div><b>${label}</b><strong>${bonus}</strong></div><progress class="ar61-shared-gauge" aria-label="${label} 다음 목표 진행률" value="${count-last}" max="${next-last}"></progress><small>누적 ${count} / ${next}회</small></div>`;}).join('');
 const families=state.families.map(([label],i)=>{
  const isNew=pending.some(value=>value.startsWith(i+':'));
  return `<button type="button" data-collection-family="${i}" aria-pressed="${state.family===i}" ${isNew?`class="collection-pending-anchor" aria-label="${label}, 새 수집품 있음"`:''}>${label}${isNew?collectionDetailDot:''}</button>`;
 }).join('');
 const grades=collectionGrades.map((label,i)=>{
  const isNew=pending.includes(state.family+':'+i);
  return `<button type="button" class="collection-grade grade-${i}${isNew?' collection-pending-anchor':''}" data-collection-grade="${i}" aria-pressed="${state.grade===i}" ${isNew?`aria-label="${label}, 새 수집품 있음"`:''}><b>${label}</b><small>${active?.key===state.family+':'+i?'ON':owned[i]?'보유':'잠금'}</small>${isNew?collectionDetailDot:''}</button>`;
 }).join('');
 const sourceRooms=COLLECTION_BOSSES.filter(boss=>[true,boss.rare,boss.legendary][state.grade]).map(boss=>boss.room).join('·');
 const pityLabel=collection.owned.every(grades=>grades[2])?'전설 4계열 수집 완료':
  '미보유 전설 확정까지 '+(COLLECTION_PITY-collection.pityProgress)+'회 ('+COLLECTION_LEGENDARY_ROOMS.join('·')+'룸 합산)';
 
 const detail=`<div class="collection-detail"><h3>${icon} ${magicSkill?.skillName??name} · ${collectionGrades[state.grade]}</h3><p>${magicSkill||meleeMagicEffect?attack:state.family===0&&state.grade===2?legendary:attack+(state.family===0&&state.grade===1?' 일반 대비 피해 +15%. 감전탄 적중 시 0.3초간 마비(이동·공격 정지). 재적중 시 0.3초로 갱신.':state.grade===2?' '+legendary:'')}</p><p>${sourceRooms}룸 보스 · 전체 계열 공용</p><p>${pityLabel}</p><button type="button" id="collectionToggle" class="accent" aria-pressed="${equipped}" ${owned[state.grade]?'':'disabled'}>${equipped?'OFF로 전환':owned[state.grade]?'ON으로 전환':'미획득'}</button></div>`;
 const preview=`<div class="collection-preview"><small>다음 새 원정 적용 · ${active?(Object.hasOwn(CONVERSION_DEV_GRADES,active.key)?active.name+' '+active.grade:active.name+' '+active.grade+' (미리보기)'):'기본 회전검'}</small><div class="collection-preview-hud"><span>ROOM 12</span><b>01:14</b><span aria-label="공용 강화 예시">♥ ⬡</span></div><div class="collection-preview-slots"><span>${active?.icon||'⚔'} · 준비</span><span>ϟ · 1.2초</span><span>♨ · 잠김</span></div></div>`;
 const body=`<div class="collection-content"><div class="collection-tabs">${tabs}</div><div class="collection-scroll" tabindex="0" role="region" aria-label="수집품 목록">${state.tab==='stats'?AR35.panel()+stats:`${conversionComparison(active,key,owned[state.grade])}<div class="collection-families">${families}</div><div class="collection-grades">${grades}</div>${detail}${preview}`}</div></div>`;
 $('app').insertAdjacentHTML('beforeend',overlayHtml('수집품',body,'<button id="collectionClose" class="secondary">로비로</button>'));
 const dialog=$('overlay');
 dialog.classList.add('collection-overlay');
 for(const button of dialog.querySelectorAll('[data-collection-tab],[data-collection-family],[data-collection-grade]')){
  button.onclick=()=>{
   const {collectionTab,collectionFamily,collectionGrade}=button.dataset;
   window.AR100_AUDIO?.cue('select');
   if(collectionTab)state.tab=collectionTab;
   if(collectionFamily!==undefined){
    state.family=Number(collectionFamily);
    if(!Object.hasOwn(CONVERSION_DEV_GRADES,state.family+':'+state.grade))state.grade=0;
   }
   if(collectionGrade!==undefined){
    state.grade=Number(collectionGrade);
    acknowledgeConversionDetail(state.family,state.grade);
   }
   openCollection();
  };
 }
 const toggle=$('collectionToggle');
 if(toggle)toggle.onclick=()=>ar87SaveAction(()=>{
  if(!toggle.isConnected||!owned[state.grade])return;
  const previous=collection.equipped;
  collection.equipped=equipped?null:key;
  if(!save().ok){collection.equipped=previous;window.AR100_AUDIO?.cue('failure');return;}
  window.AR100_AUDIO?.cue('equip');
  openCollection();$('collectionToggle')?.focus();
 });
 $('collectionClose').onclick=()=>{closeDialog();$('collectionOpen')?.focus()};
 acknowledgeCollection();
}

function collectionEquippedLabel(){
 const active=collectionEquipped();
 return '새 원정 · '+(active?active.name+' '+active.grade:'기본 회전검');
}
function canStartSelectedChapter(start){
 return start===0||(start===9&&ar87CanStartChapter2());
}
function refreshGrowthEntrance(){
 const buttons=[ $('growthOpen'), $('growthResult') ].filter(b=>b?.querySelector('.growth-available-dot'));
 if(!buttons.length)return;
 const available=META_STATS.some(id=>AutoRogueRules.upgradeAvailability(PROFILE_META,id).available);
 for(const button of buttons){
  button.querySelector('.growth-available-dot').hidden=!available;
  if(available)button.setAttribute('aria-label','능력치 강화, 강화 가능');
  else button.removeAttribute('aria-label');
 }
}
const AR57_BUILD="AR-96 R4 검수본";
let ar87LobbyTab='main';
const AR88_CHAPTER_UI_KEY='auto_rogue_ui_chapter_choice_v1';
let ar88ChapterMemory;
function ar88ChapterPreference(){
 if(ar88ChapterMemory)return ar88ChapterMemory;
 try{
  const saved=JSON.parse(localStorage.getItem(AR88_CHAPTER_UI_KEY)||'null');
  if(saved&&(saved.start===0||saved.start===9)&&typeof saved.sawUnlock==='boolean')return ar88ChapterMemory=saved;
 }catch{}
 return ar88ChapterMemory={start:0,sawUnlock:false};
}
function ar88RememberChapter(start,sawUnlock){
 ar88ChapterMemory={start,sawUnlock};
 try{localStorage.setItem(AR88_CHAPTER_UI_KEY,JSON.stringify(ar88ChapterMemory));}catch{}
}
function ar88InitialChapter(){
 const ui=ar88ChapterPreference(),unlocked=ar87CanStartChapter2();
 if(unlocked&&!ui.sawUnlock){
  ar88RememberChapter(9,true);
  return 9;
 }
 return canStartSelectedChapter(ui.start)?ui.start:0;
}
const AR88_LOCK_ICON='<svg aria-hidden="true" focusable="false" class="ar88-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/></svg>';
function ar88ExpeditionLocation(run){
 if(!Number.isInteger(run?.room))return '';
 const room=run.room+1,chapter=CONFIG.chapters.find(c=>c.startRoom<=room&&room<=c.endRoom);
 return chapter?'챕터 '+chapter.chapterId+' · '+room+'룸':room+'룸';
}
function ar88ContinueFrom(button,eligible){
 const saved=hasResumableRun()?SAVED_RUN:null;
 if(!button||!saved||!eligible())return;
 return AR60Assets.enter(button,saved.room,saved,()=>{
  if(eligible()&&SAVED_RUN===saved)continueSavedExpedition();
 });
}
function ar94WalletMarkup(){return `<div class="wallet ar94-wallet"><span>✦ 심연 결정</span> <strong data-abyss-balance>${PROFILE_META.abyssCrystal}</strong></div>`;}
// Only the named public review surface may show diagnostic metadata, never production.
function arUiReviewBuildInfo(){
 if(typeof HALL_PREVIEW_ART==='undefined'||!/\/ar98-review\/harpy\/(?:index\.html)?$/.test(location.pathname))return '';
 const params=new URLSearchParams(location.search);
 const version=file=>{
  const script=Array.from(document.scripts).find(node=>new URL(node.src||location.href).pathname.endsWith('/'+file));
  return script?new URL(script.src).searchParams.get('v')||'버전 없음':'로딩 전';
 };
 const sound=params.get('audio')==='previous'?'이전 로그톤 (audio=previous)':params.get('ar100assets')==='candidate'?'REV2 후보 (ar100assets=candidate)':'기본 음원';
 const comparisons=['harpyAudio','heroFx','bosspack','playerMotion','swordMotion','heroArt','art','skin','fx','impact','motion','weather','wave','look','pattern','ai','memory','tower'];
 const active=comparisons.filter(key=>params.has(key)).map(key=>key+'='+params.get(key));
 return '<aside id="arUiReviewBuild" class="ar-ui-review-build" aria-label="검수 빌드와 비교 옵션"><div>빌드 토큰 · UI '+esc(version('js/ar83-v2-ui.js'))+' · 오디오 '+esc(version('harpy/combat-audio.js'))+'</div><div>음원 · '+esc(sound)+'</div><div>비교 · '+esc(active.join(' · ')||'없음')+'</div></aside>';
}
window.addEventListener('load',()=>{
 const info=document.getElementById('arUiReviewBuild');
 if(info)info.outerHTML=arUiReviewBuildInfo();
},{once:true});
function titleView(){
 if(ar87LobbyTab==='chapters'){ar87ChapterSelectView();return;}
 const towerReady=PROFILE_META.campaign?.campaignCleared===true;
 const saved=hasResumableRun()?SAVED_RUN:null;
 $('screen').innerHTML=`<main class="center-view ar87-menu ar87-main-lobby ar88-menu"><div class="stars"></div>
  <h1 class="logo">AUTO<br>ROGUE</h1>
  <small aria-label="검수본 버전" style="color:#b4c4d9">AR-96 R4 검수본</small>
  ${arUiReviewBuildInfo()}
  ${ar94WalletMarkup()}
  <div class="ar88-primary">
   ${saved?`<button id="ar88Resume" type="button" class="accent mainbtn">이어하기 · ${esc(ar88ExpeditionLocation(saved))}</button>`:''}
   <button id="ar87CampaignOpen" type="button" class="${saved?'secondary':'accent'} mainbtn">챕터 원정</button>
   <button id="ar87TowerOpen" type="button" class="secondary mainbtn${towerReady?'':' ar88-locked'}">${towerReady?'무한 탑':`<span class="ar88-card-label">${AR88_LOCK_ICON}<b>무한 탑</b></span><small>챕터 2 클리어 후 해금</small>`}</button>
  </div>
  <div class="ar87-lobby-actions"><button id="growthOpen" type="button" class="secondary">능력치 강화<span class="growth-available-dot" hidden></span></button>
  <button id="collectionOpen" type="button" class="secondary">수집품</button><button id="ar57Lobby" type="button" class="secondary">설정</button></div></main>`;
 const resume=$('ar88Resume');
 if(resume)resume.onclick=()=>ar88ContinueFrom(resume,()=>resume.isConnected&&!currentDialog&&ar87LobbyTab==='main');
 $('ar87CampaignOpen').onclick=()=>{ar87LobbyTab='chapters';titleView();};
 $('ar87TowerOpen').onclick=ar87OpenTower;
 $('growthOpen').onclick=()=>openDialog('growth');
 $('collectionOpen').onclick=()=>openCollection();
 $('ar57Lobby').onclick=()=>openAR57Settings('lobby');
 refreshGrowthEntrance();syncCollectionLobbyDot();AR35.lobby();
 if(towerReady&&ar87Coordinator.supportsTower()){
  const button=$('ar87TowerOpen');
  void ar87Coordinator.loadTower().then(out=>{
   if(!out.ok&&button.isConnected)button.textContent='무한 탑 · 탑 기록 확인 필요';
  });
 }
}
function ar87ChapterSelectView(){
 selectedChapterStart=ar88InitialChapter();
 $('screen').innerHTML=`<main class="center-view ar87-menu ar87-chapter-lobby ar88-menu"><div class="stars"></div>
  <h1 class="ar88-chapter-heading">챕터 원정</h1>
  <div class="chapters" role="group" aria-label="챕터 선택">${CONFIG.chapters.map(ch=>{
    const start=ch.startRoom-1,available=canStartSelectedChapter(start);
    const cleared=ch.chapterId===1?PROFILE_META.campaign?.chapter1Cleared:PROFILE_META.campaign?.campaignCleared;
    return `<button type="button" class="chapter ${available?'ready':'locked ar88-locked'}" ${available?`data-chapter-start="${start}" aria-pressed="${selectedChapterStart===start}"`:'disabled'}>
      <span class="ar88-card-label">${available?'':AR88_LOCK_ICON}<b>챕터 ${ch.chapterId} · ${esc(ch.name)}</b></span>
      <small>${ch.startRoom}~${ch.endRoom}룸${available?(cleared?' · 클리어':''):' · 챕터 1 클리어 후 해금'}</small></button>`;
   }).join('')}</div>
   <div class="ar88-primary ar88-chapter-actions">
    <p id="collectionEquippedStatus" class="ar88-new-expedition"></p>
    <button id="start" type="button" class="accent mainbtn">${hasResumableRun()?'새 원정 시작':'원정 시작'}</button>
    <button id="ar87ChapterBack" type="button" class="secondary mainbtn">로비로</button>
   </div></main>`;
 for(const button of $('screen').querySelectorAll('[data-chapter-start]')){
  button.onclick=()=>{
   const start=Number(button.dataset.chapterStart);
   if(!canStartSelectedChapter(start))return;
   selectedChapterStart=start;
   ar88RememberChapter(start,ar87CanStartChapter2());
   for(const card of $('screen').querySelectorAll('[data-chapter-start]'))
    card.setAttribute('aria-pressed',String(card===button));
   AR60Assets.warm(selectedChapterStart,hasResumableRun()?SAVED_RUN:null);
  };
 }
 $('start').onclick=()=>{
  pendingNewStartRoom=canStartSelectedChapter(selectedChapterStart)?selectedChapterStart:0;
  if(hasResumableRun())openDialog('expeditionChoice');
  else {const room=pendingNewStartRoom;AR60Assets.enter($('start'),room,null,()=>{if(!currentDialog&&selectedChapterStart===room)beginNew(room)})}
 };
 $('ar87ChapterBack').onclick=()=>{ar87LobbyTab='main';titleView();};
 AR35.lobby();AR60Assets.warm(selectedChapterStart,hasResumableRun()?SAVED_RUN:null);
}
function continueSavedExpedition(){return ar87SaveAction(continueSavedExpeditionNow)}
function continueSavedExpeditionNow(){
 if(!hasResumableRun())return false;
 // Commit the resume before replacing the in-memory run.
 const next=structuredClone(SAVED_RUN);
 next.awaitingResume=false;next.backgroundPaused=false;next.manualPaused=false;next.ar87Lobby=false;
 if(!storeSave(next).ok){flash('이어하기를 저장하지 못했어요. 다시 시도해 주세요.');return false;}
 resetMovement();
 RUN=next;SAVED_RUN=null;ar23Get(RUN).resumedRoom=RUN.room;
 cardSelectionPending=false;cardTransitionUntil=0;accumulator=0;lastFrame=0;
 if(RUN.settings.sound)initializeSound();
 renderScene(true);return true;
}
function beginNew(startIndex=0){return ar87SaveAction(()=>{
 const notice=$('collectionEarnedNotice');if(notice)notice.hidden=true;
 if(!canStartSelectedChapter(startIndex))return false;
 const source=RUN,prev=SAVED_RUN||source,next=createRun((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0);
 next.settings={...source.settings};next.history=[...(prev.history||[])];
 next.room12BossCleared=hasRoom12Win(prev);next.maxKills=prev.maxKills||0;
 next.room6BossCleared=!!prev.room6BossCleared||next.history.some(h=>h.win&&h.room===6);
 startExpedition(next,startIndex);
 if(!storeSave(next).ok){flash('새 원정을 저장하지 못했어요. 다시 시도해 주세요.');return false;}
 SAVED_RUN=null;RUN=next;resetMovement();if(next.settings.sound)initializeSound();renderScene(true);return true;
});}
