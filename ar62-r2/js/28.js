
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

function initializeSound(){if(!RUN.settings.sound)return;try{if(!soundCtx)soundCtx=new (window.AudioContext||window.webkitAudioContext)();if(soundCtx.state==='suspended')soundCtx.resume().catch(()=>{});}catch(e){soundCtx=null}}
function soundEvent(msg){if(!RUN.settings.sound||!soundCtx)return;const now=performance.now();if(now-lastSoundAt<110)return;let tone=msg.includes('처치')?440:msg.includes('피해')?130:msg.includes('페이즈')?230:msg.includes('레벨업')?660:0;if(!tone)return;lastSoundAt=now;try{const osc=soundCtx.createOscillator(),gain=soundCtx.createGain();osc.type=msg.includes('피해')?'triangle':'square';osc.frequency.setValueAtTime(tone,soundCtx.currentTime);osc.frequency.exponentialRampToValueAtTime(tone*.62,soundCtx.currentTime+.075);gain.gain.setValueAtTime(.025,soundCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,soundCtx.currentTime+.11);osc.connect(gain);gain.connect(soundCtx.destination);osc.start();osc.stop(soundCtx.currentTime+.11)}catch(e){}}
function flash(msg){const node=$('toast');if(!node)return;node.textContent=msg;node.classList.remove('hidden');clearTimeout(flash.timeout);flash.timeout=setTimeout(()=>node.classList.add('hidden'),3200)}
function save(showError=true){const target=RUN.scene==='TITLE'&&SAVED_RUN?SAVED_RUN:RUN;const r=storeSave(target);if(!r.ok&&showError&&!saveErrorReported){saveErrorReported=true;flash('진행을 저장할 수 없습니다. 이 탭을 닫으면 데이터가 사라질 수 있습니다.')}return r}
function buildSummary(){const conversion=conversionDevSpec(RUN);
const upgrades=conversion?.index===0?RANGED_CARD_DISPLAY:conversion?.index===1?RANGED_MAGIC_CARD_DISPLAY:conversion?.index===2?MELEE_MAGIC_CARD_DISPLAY:conversion?.index===3?HYBRID_CARD_DISPLAY:null;
return [upgrades?`${conversion.icon} ${conversion.label}${RUN.cards.filter(id=>upgrades[id]&&id!=='C13'&&id!=='C17'&&id!=='C18').map(id=>' · '+cardName(id)).join('')}`:`⚔ 회전검${RUN.cards.includes('C01')?' +40%':''}${RUN.cards.includes('C02')?' 범위+25%':''}${RUN.cards.includes('C03')?' 2회타':''}`,RUN.weapons.lightning?`⚡ 번개${RUN.cards.includes('C05')?' +35%':''}${RUN.cards.includes('C06')?' 연쇄+2':''}`:'⚡ 번개 미보유',RUN.weapons.flame?`🔥 화염${RUN.cards.includes('C08')?' +50%':''}${RUN.cards.includes('C09')?' 연소+2초':''}`:'🔥 화염 미보유',`❤️ ${Math.ceil(RUN.hero.hp)}/${RUN.hero.maxHp}`,`👟 ${RUN.hero.speed.toFixed(1)} px/s`,`${RUN.cards.includes('C11')?'🛡 피해 감소 15%':'🛡 피해 감소 없음'}`,`전투 Lv.${RUN.combatLevel||1} · 심연 결정 ${PROFILE_META.abyssCrystal}개`,...CONFIG.cards.filter(c=>c.tier===1&&RUN.cards.includes(c.id)).map(c=>runCardData(RUN,c.id)).map(c=>`TIER I · ${c.name} — ${c.desc}`)]}
function hasRoom7Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room7TestComplete||saved?.result?.win&&saved?.result?.room===7||saved?.history?.some(h=>h.win&&h.room===7));}
function hasRoom8Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room8TestComplete||saved?.result?.win&&saved?.result?.room===8||saved?.history?.some(h=>h.win&&h.room===8));}
function hasRoom6Win(){const saved=SAVED_RUN||RUN;return !!(saved?.room6BossCleared||saved?.result?.win&&saved?.result?.room===6||saved?.history?.some(h=>h.win&&h.room===6));}
function canContinueRoom10(run){
 return run?.scene==='RESULT'&&run.room===9&&run.result?.win===true&&
   run.result.room===10&&run.startRoomIndex!==9;
}
function hasResumableRun(){return canContinueRoom13(SAVED_RUN)||canContinueRoom12(SAVED_RUN)||canContinueRoom10(SAVED_RUN)||!!SAVED_RUN && (['COMBAT','CARD','ROOM_CLEAR'].includes(SAVED_RUN.scene)||(SAVED_RUN.scene==='RESULT'&&SAVED_RUN.room===8&&SAVED_RUN.result?.win&&SAVED_RUN.result.room===9))}
function chapter2View(){
 if(typeof ARChapter2Publishing==='undefined'){flash('챕터 2 화면을 불러오지 못했습니다.');return;}
 ARChapter2Publishing.mount($('screen'),{unlocked:hasRoom6Win(),publicComplete:!!((SAVED_RUN||RUN)?.room9TestComplete||(SAVED_RUN||RUN)?.history?.some(h=>h.win&&h.room===9)),assetBase:'./assets/chapters/'},{
  onStart(){if(!hasRoom6Win()){flash('6룸을 먼저 클리어하세요.');return;}pendingNewStartRoom=6;if(hasResumableRun())openDialog('expeditionChoice');else beginNew(6);},
  onBack(){titleView();}
 });
}
function chapter2ResultView(){
 const r=RUN.result;
 ARChapter2Publishing.mount($('screen'),{view:'publicResult',time:mmss(r.seconds),hp:r.remainingHP,kills:r.kills},{onBack(){SAVED_RUN=RUN;RUN=createRun();RUN.settings={...SAVED_RUN.settings};renderScene(true);}});
 // Existing reward settlement remains in the engine; expose real awarded currency here.
 const panel=$('screen').querySelector('.ar-ch2-result-actions');
 if(panel){const info=document.createElement('p');info.className='ar-ch2-reward-summary';info.innerHTML=`✦ 이번 원정 +${RUN.crystalsEarned||0} · 보유 결정 <span data-abyss-balance>${PROFILE_META.abyssCrystal}</span>`;panel.before(info);
  const next=document.createElement('button');next.type='button';next.className='accent mainbtn';next.id='from9to10';next.textContent='10룸 이어서 진행';next.addEventListener('click',continueCompletedRoom9To10);panel.prepend(next);}
 if(typeof ROOM09_VISUAL!=='undefined'&&endBossPreviewShownForRun!==RUN.runId)ROOM09_VISUAL.playVictoryDeath($('screen'));
}
function continueCompletedRoom9To10(){
 if(RUN.scene!=='RESULT'||!RUN.result?.win||RUN.result.room!==9||RUN.room!==8)return false;
 const next=JSON.parse(JSON.stringify(RUN));next.result=null;next.finalResult=null;
 next.awaitingResume=false;next.backgroundPaused=false;next.manualPaused=false;
 next.hero.hp=Math.min(next.hero.maxHp,next.hero.hp+15);
 startRoom(next,9);const persisted=storeSave(next);
 if(!persisted.ok){flash('저장 실패: 10룸으로 이동할 수 없습니다.');return false;}
 RUN=next;resetMovement();renderScene(true);return true;
}
function continueCompletedRoom10To11(){
 if(!canContinueRoom10(RUN))return false;
 const next=JSON.parse(JSON.stringify(RUN));
 next.result=null;next.finalResult=null;next.lastRoomCrystal=0;
 next.awaitingResume=false;next.backgroundPaused=false;next.manualPaused=false;
 next.hero.hp=Math.min(next.hero.maxHp,next.hero.hp+15);
 startRoom(next,10);
 const persisted=storeSave(next);
 if(!persisted.ok){flash('저장 실패: 11룸으로 이동할 수 없습니다.');return false;}
 RUN=next;resetMovement();renderScene(true);return true;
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
 AR35.seen();
 const collection=PROFILE_META.collection;
 if(collection.unread){
  collection.unread=false;
  if(!save().ok)collection.unread=true;
 }
 syncCollectionLobbyDot();
}
function acknowledgeConversionDetail(family,grade){
 const collection=PROFILE_META.collection;
 const key=family+':'+grade;
 const previous=collection.pendingConversions;
 if(!previous.includes(key))return;
 collection.pendingConversions=previous.filter(value=>value!==key);
 if(!save().ok)collection.pendingConversions=previous;
 syncCollectionLobbyDot();
}
function openCollection(){
 closeDialog();currentDialog='collection';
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
 const tabs=[['stats','능력치'],['convert','계열 변환']].map(([id,label])=>{
  const isNew=id==='convert'&&pending.length>0;
  return `<button type="button" data-collection-tab="${id}" aria-pressed="${state.tab===id}" ${isNew?`class="collection-pending-anchor" aria-label="${label}, 새 수집품 있음"`:''}>${label}${isNew?collectionDetailDot:''}</button>`;
 }).join('');
 const stats=COLLECTION_STATS.map(id=>{
  const label=COLLECTION_STAT_LABELS[id],count=collection.counts[id];
  const {level,last,next}=collectionProgress(count);
  const amount=collectionBonus(id,level);
  const bonus=id==='hp'? '+'+amount : '+'+(amount*100).toFixed(id==='critChance'?2:1)+(['defense','cooldown','critChance','critDamage'].includes(id)?'%p':'%');
  return `<div class="collection-card"><div><b>${label}</b><strong>${bonus}</strong></div><progress aria-label="${label} 다음 목표 진행률" value="${count-last}" max="${next-last}"></progress><small>누적 ${count} / ${next}회</small></div>`;}).join('');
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
 const body=`<div class="collection-content"><p class="collection-note">보스 처치로 수집 · 다음 새 원정부터 적용</p><div class="collection-tabs">${tabs}</div><div class="collection-scroll" tabindex="0" role="region" aria-label="수집품 목록">${state.tab==='stats'?AR35.panel()+stats:`<div class="collection-families">${families}</div><div class="collection-grades">${grades}</div>${detail}${preview}`}</div></div>`;
 $('app').insertAdjacentHTML('beforeend',overlayHtml('수집품',body,'<button id="collectionClose" class="secondary">로비로</button>'));
 const dialog=$('overlay');
 dialog.classList.add('collection-overlay');
 for(const button of dialog.querySelectorAll('[data-collection-tab],[data-collection-family],[data-collection-grade]')){
  button.onclick=()=>{
   const {collectionTab,collectionFamily,collectionGrade}=button.dataset;
   if(collectionTab)state.tab=collectionTab;
   if(collectionFamily!==undefined){state.family=Number(collectionFamily);state.grade=0;}
   if(collectionGrade!==undefined){
    state.grade=Number(collectionGrade);
    acknowledgeConversionDetail(state.family,state.grade);
   }
   openCollection();
  };
 }
 const toggle=$('collectionToggle');
 if(toggle)toggle.onclick=()=>{
  if(!owned[state.grade])return;
  const previous=collection.equipped;
  collection.equipped=equipped?null:key;
  if(!save().ok){collection.equipped=previous;return;}
  const status=$('collectionEquippedStatus');
  if(status)status.textContent=collectionEquippedLabel();
  openCollection();$('collectionToggle')?.focus();
 };
 $('collectionClose').onclick=()=>{closeDialog();$('collectionOpen')?.focus()};
 acknowledgeCollection();
}

function collectionEquippedLabel(){
 const active=collectionEquipped();
 return '새 원정 · '+(active?active.name+' '+active.grade:'기본 회전검');
}
function canStartSelectedChapter(start){
 return start===0||(start===6&&hasRoom6Win())||(start===CHAPTER3_START&&hasRoom12Win(SAVED_RUN||RUN));
}
function refreshGrowthEntrance(){
 const button=$('growthOpen');
 if(!button)return;
 const available=META_STATS.some(id=>AutoRogueRules.upgradeAvailability(PROFILE_META,id).available);
 button.querySelector('.growth-available-dot').hidden=!available;
 if(available)button.setAttribute('aria-label','능력치 강화, 강화 가능');
 else button.removeAttribute('aria-label');
}
function titleView(){
 if(!canStartSelectedChapter(selectedChapterStart))selectedChapterStart=0;$('screen').innerHTML=`<main class="center-view"><div class="stars"></div><div class="pretitle">V50 · 전설 보정 90회</div><div class="logo">AUTO<br>ROGUE</div><p class="subline">폐허의 문을 넘어 · 여섯 방 · 처치 경험치로 성장하는 전투</p><div class="start-art new-cover" aria-label="폐허의 탐사자 픽셀아트"><div class="pixel-moon"></div><div class="pillar p1"></div><div class="pillar p2"></div><span class="pixel-hero" aria-hidden="true"></span></div><p class="lead">WASD/방향키 또는 가상 조이스틱으로 이동하세요.<br>공격과 스킬은 가장 가까운 적을 자동 조준합니다.</p><div class="wallet">✦ 심연 결정 <strong data-abyss-balance>${PROFILE_META.abyssCrystal}</strong> </div><div class="chapters" role="group" aria-label="던전 선택">${CONFIG.chapters.map(ch=>{
 const start=ch.startRoom-1;
 const enabled=canStartSelectedChapter(start);
 const status=enabled?'':' · '+(start===6?'6룸 클리어 필요':start===CHAPTER3_START?'12룸 클리어 필요':'미공개');
 return `<button type="button" class="chapter ${enabled?'ready':'locked'}" ${enabled?`data-chapter-start="${start}" aria-pressed="${selectedChapterStart===start}"`:'disabled'}><b>${({1:'1장 폐허의 심연',2:'2장 오염의 군락',3:'3장 심화 · 공허',4:'4장 미공개'})[ch.chapterId]||esc(ch.name)}</b><small>ROOM ${ch.startRoom}–${ch.endRoom}${status}</small></button>`;
}).join('')}</div><button id="start" class="accent mainbtn">원정 시작</button><div class="pv2-lobby-actions"><button id="growthOpen" class="secondary">능력치 강화<span class="growth-available-dot" aria-hidden="true" hidden></span></button><button id="collectionOpen" class="secondary collection-open"${collectionLobbyDotActive()?' aria-label="수집품, 새 수집품 있음"':''}>수집품${collectionLobbyDotActive()?'<span class="collection-unread-dot" aria-hidden="true"></span>':''}</button></div><div id="collectionEquippedStatus" class="last-result">${esc(collectionEquippedLabel())}</div><div class="options"><label><input id="sound" type="checkbox" ${RUN.settings.sound?'checked':''}> 효과음</label><label><input id="lowfx" type="checkbox" ${RUN.settings.lowFx?'checked':''}> 이펙트 약화</label><label><input id="shake" type="checkbox" ${RUN.settings.shake?'checked':''}> 화면 흔들림</label></div><div class="last-result">${(SAVED_RUN?.history||RUN.history||[]).length?`최근 원정 ${(SAVED_RUN?.history||RUN.history).at(-1).win?'승리':'패배'} · 최고 처치 ${SAVED_RUN?.maxKills||RUN.maxKills||0}마리`:'6개 방 = 1개 챕터 · 강화 6종 · 전투 중 레벨업 · 기기별 자동 저장'}</div></main>`;
 for(const button of $('screen').querySelectorAll('[data-chapter-start]')){
  button.onclick=()=>{
   selectedChapterStart=Number(button.dataset.chapterStart);
   for(const card of $('screen').querySelectorAll('[data-chapter-start]'))
    card.setAttribute('aria-pressed',String(card===button));
   AR60Assets.warm(selectedChapterStart, hasResumableRun()?SAVED_RUN:null);
  };
 }refreshGrowthEntrance();$('collectionOpen').onclick=()=>openCollection();$('growthOpen').onclick=()=>openDialog('growth');$('start').onclick=()=>{pendingNewStartRoom=canStartSelectedChapter(selectedChapterStart)?selectedChapterStart:0;
 if(hasResumableRun())openDialog('expeditionChoice');else {const room=pendingNewStartRoom;AR60Assets.enter($('start'),room,null,()=>{if(!currentDialog&&selectedChapterStart===room)beginNew(room)})}};
 $('sound').onchange=e=>{RUN.settings.sound=e.target.checked;if(RUN.settings.sound)initializeSound();saveTitleSettings()};$('lowfx').onchange=e=>{RUN.settings.lowFx=e.target.checked;saveTitleSettings()};$('shake').onchange=e=>{RUN.settings.shake=e.target.checked;saveTitleSettings()};AR35.lobby();AR60Assets.warm(selectedChapterStart,hasResumableRun()?SAVED_RUN:null);}
function saveTitleSettings(){if(SAVED_RUN){SAVED_RUN.settings={...RUN.settings};storeSave(SAVED_RUN)}}
function continueSavedExpedition(){
 if(!hasResumableRun())return;
 resetMovement();
 RUN=SAVED_RUN;SAVED_RUN=null;ar23Get(RUN).resumedRoom=RUN.room;
 // The lobby choice itself is the resume confirmation; no second modal.
 RUN.awaitingResume=false;RUN.backgroundPaused=false;RUN.manualPaused=false;
 cardSelectionPending=false;cardTransitionUntil=0;accumulator=0;lastFrame=0;
 if(RUN.settings.sound)initializeSound();
 renderScene(true);
 save(false);
}
function beginNew(startIndex=0){const notice=$('collectionEarnedNotice');if(notice)notice.hidden=true;resetMovement();let st={...RUN.settings};if(st.sound)initializeSound();const previous=SAVED_RUN||RUN;const history=[...(previous.history||[])],maxKills=previous.maxKills||0;SAVED_RUN=null;RUN=createRun((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0);RUN.settings=st;RUN.history=history;RUN.room12BossCleared=hasRoom12Win(previous);RUN.maxKills=maxKills;RUN.room6BossCleared=!!previous.room6BossCleared||history.some(h=>h.win&&h.room===6);startExpedition(RUN,startIndex);save();renderScene(true);}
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
function s37Header(run,room){
 const boss=G37_ROOMS[run.room], name=boss==='VOID_LORD'?'공허 군주':CONFIG.foes[boss]?.name;
 const clock='<div class="time s37-clock" id="clock" aria-label="남은 시간">'+mmss(90-run.roomTimer)+'</div>';
 const armor=renderCommonEnhancements(run)+renderSkillHud(run,true);
 return '<header class="hud s37-hud '+(boss?'s37-boss':'s37-normal')+'">'+(boss?
  '<div class="s37-name">'+esc(name)+' <span id="s37-phase">· 1페이즈</span></div><div class="s37-meter">'+clock+'<div id="s37-health" role="progressbar" aria-label="보스 HP" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><div class="s37-status"><span id="s37-effect"></span></div>':
  '<div class="s37-normal-title"><div class="eyebrow">ROOM '+(run.room+1)+'</div><b>'+esc(room.name)+'</b></div>'+clock)+
 '<div class="s37-armor">'+armor+'</div></header>';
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

function combatView(){resetMovement();const room=roomConfigForRun(RUN);$('screen').innerHTML=`${s37Header(RUN,room)}<div class="arena" id="arena"><canvas id="arenaCanvas" aria-label="직접 이동하며 자동 공격하는 탑다운 던전 화면"></canvas>${renderSkillHud(RUN)}<div class="room-banner${RUN.room===8?' pv2-boss-intro':''}" id="roomBanner"><b>${room.name}</b><small>${RUN.room===8?'챕터 2 · 9룸 보스':room.subtitle}</small></div><div class="combat-status-stack"><div id="sporeSlowStatus" class="spore-slow-status" role="status" aria-label="잔류 포자 이동속도 감소 20%" hidden>둔화 20%</div><div id="room09RootStatus" class="spore-slow-status room09-root-status" role="status" aria-label="속박으로 이동 불가" hidden>속박</div></div><div class="arena-info" id="arenaInfo">몬스터 ${RUN.roomKills}/${room.scheduled}</div><div class="joystick" id="ar37DragScale" aria-hidden="true"></div></div><div class="bottom"><button id="speed" class="secondary">×${RUN.settings.speed} 배속</button><button id="build">빌드 보기</button><button id="pause" class="ghost">일시정지</button></div>`;
 for(const button of $('screen').querySelectorAll('[data-common-enhancement]')){
  button.onclick=()=>openDialog('common:'+button.dataset.commonEnhancement);
 }
 for(const button of $('screen').querySelectorAll('[data-hud-skill]')){
  button.onclick=()=>{if(!joystickState.active)openDialog('skill:'+button.dataset.hudSkill);};
 }
 updateSkillHud();
 ar23Stick();const c=$('arenaCanvas');appEls.canvas=c;appEls.context=c.getContext('2d');appEls.arena=$('arena');appEls.clock=$('clock');appEls.info=$('arenaInfo');appEls.speed=$('speed');
 $('speed').onclick=()=>{RUN.settings.speed=RUN.settings.speed===1?1.5:1;appEls.speed.textContent=`×${RUN.settings.speed} 배속`;save()};$('build').onclick=()=>openDialog('build');$('pause').onclick=()=>openDialog('pause');
 if(RUN.awaitingResume)openDialog('resume');}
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
 cardSelectionPending=false;
 const room=RUN.room,data=RUN.cardOffers.map(id=>runCardData(RUN,id)),levelMode=RUN.rulesetVersion==='REV2';
 $('screen').innerHTML=`<main class="card-view pv3-card-view"><div class="card-heading"><div class="pretitle">${levelMode?`COMBAT LEVEL ${RUN.combatLevel} · ${RUN.cardSelectionCount+1}/7`:`ROOM ${room+1} CLEAR · ${RUN.cards.length+1}/5`}</div><h1>${levelMode?'레벨업! 스킬 선택':'강화 카드 선택'}</h1><p>카드 1번 터치 · 즉시 획득 · ${levelMode?'전투 재개':'다음 방 이동'}</p></div><div class="cards">${data.map(pv3CardChoice).join('')}</div>${pv3Build()}<div class="card-footer" id="cardFeedback">한 장만 선택할 수 있으며, 적용 후 되돌릴 수 없습니다.</div></main>`;
 document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.card;
  if(cardSelectionPending||RUN.scene!=='CARD'||!RUN.cardOffers.includes(id))return;
  cardSelectionPending=true;RUN.selectionLocked=true;
  const next=JSON.parse(JSON.stringify(RUN));next.selectionLocked=false;
  if(!selectCard(next,id)){RUN.selectionLocked=false;cardSelectionPending=false;flash('유효하지 않은 카드입니다.');return;}
  // Save one complete after-selection snapshot before swapping gameplay state.
  const result=storeSave(next);
  if(!result.ok){RUN.selectionLocked=false;cardSelectionPending=false;flash('저장에 실패했습니다. 공간·브라우저 설정 확인 후 다시 선택하세요.');return;}
  RUN=next;
  if(isCommonEnhancement(cardData(id)))commonRewardFx.set(RUN,{id});
  resetMovement();b.classList.add('selected');
  document.querySelectorAll('[data-card]').forEach(x=>x.disabled=true);
  $('cardFeedback').textContent=`${cardName(id)} 획득 · ${levelMode?'전투로 복귀':'다음 방으로 이동'}`;
  cardTransitionUntil=performance.now()+300;
  setTimeout(()=>{cardTransitionUntil=0;renderScene(true);flash(`${cardName(id)} 획득!`)},300);
 });
}
// Preserve the weapons/cards earned in ROOM08 when entering the newly unlocked boss fight.
// New room-specific run ID prevents ROOM08 RESULT history from suppressing ROOM09 records.
function continueCompletedRoom8To9(){return false; /* legacy standalone transition disabled */

 if(RUN.scene!=='RESULT'||!RUN.result?.win||RUN.result.room!==8)return false;
 const next=JSON.parse(JSON.stringify(RUN));
 next.runId=RUN.runId+':room9:'+Date.now();
 next.result=null;next.finalResult=null;next.startRoomIndex=8;
 next.claimedRoomRewards=[];next.crystalsEarned=0;next.lastRoomCrystal=0;
 startRoom(next,8);
 const persisted=storeSave(next);
 if(!persisted.ok){flash('저장 실패: 9룸으로 이동할 수 없습니다.');return false;}
 RUN=next;resetMovement();renderScene(true);return true;
}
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
function resultView(){if(canContinueRoom13(RUN)){roomClearView();return;}if(RUN.r12Prototype){room12ResultView();return;}if(canContinueRoom12(RUN)||canContinueRoom10(RUN)){roomClearView();return;}if(RUN.result?.win&&RUN.result.room===9){roomClearView();return;}const r=RUN.result||{win:false,reason:'중단',room:RUN.room+1,seconds:RUN.playtime,remainingHP:RUN.hero.hp,cards:RUN.cards,kills:RUN.totalKills};const ch3=r.win&&r.room===18, affordable=ch3&&pv1Affordable(), shownCards=RUN.acquiredCardIds?.length?RUN.acquiredCardIds:r.cards;$('screen').innerHTML=`<main class="center-view"><div class="stars"></div><div class="result-panel"><div class="result-icon">${ch3?pv1Cup:r.win?'🏆':'💀'}</div><div class="pretitle">${r.win&&r.room===9?'ROOM 09 TEST COMPLETE':r.win&&r.room===8?'ROOM 08 TEST COMPLETE':r.win&&r.room===7?'ROOM 07 TEST COMPLETE':r.win?'EXPEDITION COMPLETE':'EXPEDITION FAILED'}</div><h1>${r.win&&r.room===9?'9룸 테스트 완료':r.win&&r.room===8?'8룸 테스트 완료':r.win&&r.room===7?'7룸 테스트 완료':r.win&&r.room===10?'10룸 탐험 완료':r.win&&r.room===11?'11룸 탐험 완료':r.win&&r.room===18?'챕터 3 클리어':r.win&&r.room===12?'챕터 2 클리어':r.win?'공허를 정복했습니다':'원정 실패'}</h1><p>${ch3?'18번 방 · 공허 군주 격파':esc(r.reason)+' · '+r.room+'번 방'}</p><div class="stats"><div class="stat"><span>원정 시간</span><b>${mmss(r.seconds)}</b></div><div class="stat"><span>남은 HP</span><b>${r.remainingHP}</b></div><div class="stat"><span>처치 수</span><b>${r.kills}</b></div><div class="stat"><span>도달한 방</span><b>${r.room}/${r.room>=13?'18':r.room>=7?'12':'6'}</b></div></div>${r.win&&[11,12].includes(r.room)&&RUN.lastRoomCrystal>0?`<div class="wallet result-wallet">${r.room}룸 클리어 · 심연 결정 +${RUN.lastRoomCrystal}</div>`:''}<div class="wallet result-wallet">✦ 이번 원정 +${RUN.crystalsEarned||0} · 보유 결정 <strong data-abyss-balance>${PROFILE_META.abyssCrystal}</strong></div><div class="chosen">최대 처치 기록 ${RUN.maxKills||r.kills}마리<br>${ch3?pv1CardSummary(shownCards):'선택한 강화: '+(r.cards.length?shownCards.map(x=>esc(cardName(x))).join(' · '):'없음')}</div>${r.win&&r.room===7?'<button id="from7to8" class="accent mainbtn">8룸 이어서 진행</button>':''}${r.win&&r.room===8?'<button id="from8to9" class="accent mainbtn">9룸 이어서 진행</button>':''}${canContinueRoom10(RUN)?'<button id="from10to11" class="accent mainbtn">11룸 이어서 진행</button>':''}<button id="growthResult" class="secondary mainbtn${affordable?' pv1-affordable':''}">능력치 강화${affordable?'<span class="pv1-badge">강화 가능</span>':''}</button><button id="restart" class="accent mainbtn">다시 도전</button><button id="goTitle" class="ghost mainbtn">메인으로</button></div></main>`;
 if($('from7to8'))$('from7to8').onclick=()=>beginNew(7);
 if($('from8to9'))$('from8to9').onclick=()=>continueCompletedRoom8To9();
 if($('from10to11'))$('from10to11').onclick=continueCompletedRoom10To11;
 $('growthResult').onclick=()=>openDialog('growth');$('restart').onclick=()=>{const room=[6,7,8,CHAPTER3_START].includes(RUN.startRoomIndex)?RUN.startRoomIndex:0;AR60Assets.enter($('restart'),room,null,()=>beginNew(room));};$('goTitle').onclick=()=>{SAVED_RUN=RUN;RUN=createRun();RUN.settings={...SAVED_RUN.settings};renderScene(true)};
 if(r.win && r.room===6 && endBossPreviewShownForRun!==RUN.runId && RUN.effects?.some(f=>f.type==='spriteDeath'&&f.unitType==='VOID_LORD')) ROOM06.playVictoryDeath($('screen'));
 if(r.win&&r.room===9) ROOM09_VISUAL.playVictoryDeath($('screen'));}
function roomClearView(){
 const idx=RUN.room+1,quantity=RUN.lastRoomCrystal||0;
 $('screen').innerHTML=`<main class="center-view"><div class="result-panel clear-panel"><div class="pretitle">${idx>=13?`CHAPTER 3 · ROOM ${idx}/18`:idx>=7?`CHAPTER 2 · ROOM ${idx}/12`:`CHAPTER 1 · ROOM ${idx}/6`}</div><h1>${esc(CONFIG.rooms[RUN.room].name)} 돌파!</h1><div class="result-icon">✦</div><h2>심연 결정 +${quantity}</h2><div class="chosen">현재 보유 <span data-abyss-balance>${PROFILE_META.abyssCrystal}</span>개 · ${[9,10,11,12].includes(idx)?'다음 방 입장 시 HP +15 회복':'HP +15 회복'}<br>전투 레벨 Lv.${RUN.combatLevel} · 다음 방에서도 카드와 XP 유지</div>${RUN.scene==='ROOM_CLEAR'?pv1Forecast(idx):''}<button id="nextRoom" class="accent mainbtn">${idx>=9?String(idx+1)+'룸 진입':'다음 방 진행'}</button></div></main>`;
 $('nextRoom').onclick=()=>{
  if(RUN.scene==='RESULT'&&RUN.room===8)return continueCompletedRoom9To10();
  if(canContinueRoom10(RUN))return continueCompletedRoom10To11();
  if(!canContinueRoom13(RUN)&&!canContinueRoom12(RUN)&&(RUN.scene!=='ROOM_CLEAR'||(RUN.room>=8&&!isChapter3Room(RUN.room))||RUN.room===17))return;
  const next=JSON.parse(JSON.stringify(RUN));
  if(canContinueRoom12(next)||canContinueRoom13(next)){
   next.hero.hp=Math.min(next.hero.maxHp,next.hero.hp+15);
   next.result=null;next.finalResult=null;next.lastRoomCrystal=0;
   next.awaitingResume=false;next.backgroundPaused=false;next.manualPaused=false;
  }
  startRoom(next,next.room+1);
  const saved=storeSave(next);if(!saved.ok){flash('저장 실패: 다음 방으로 이동할 수 없습니다.');return;}
  RUN=next;renderScene(true);
 };
}
function renderScene(force=false){if(!force&&RUN.scene===LAST_SCENE)return;if(RUN.scene!=='COMBAT'){resetMovement();op03DangerActive=false;}LAST_SCENE=RUN.scene;const old=$('overlay');if(old)old.remove();currentDialog='';if(RUN.scene==='TITLE')titleView();else if(RUN.scene==='COMBAT')combatView();else if(RUN.scene==='CARD')cardView();else if(RUN.scene==='ROOM_CLEAR')roomClearView();else resultView();if(RUN.scene==='ROOM_CLEAR'||RUN.scene==='RESULT'){
 const notice=$('collectionEarnedNotice');if(notice)notice.hidden=true;
 pendingCollectionNotices.delete(RUN);
 $('screen').querySelector('.result-panel h1')?.insertAdjacentHTML('afterend',collectionRewardMarkup(RUN)+(RUN.scene==='RESULT'?AR35.recap(RUN):''));
 if(ar12P2Unit('d')){const recap=document.querySelector('#screen .ar35-result'), stats=document.querySelector('#screen .result-panel .stats');if(recap&&stats){recap.classList.add('ar12-recap-row');stats.append(recap);}}
}}
function closeDialog(){const overlay=$('overlay');if(overlay)overlay.remove();currentDialog='';}
function overlayHtml(title,body,buttons){return `<section id="overlay" class="overlay" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal"><h2>${esc(title)}</h2>${body}<div class="actions">${buttons}</div></div></section>`}
function openDialog(type){resetMovement();closeDialog();currentDialog=type;let title='',body='',buttons='';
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
  buttons='<button id="dlgCloseSkill" class="accent">전투로 돌아가기</button>';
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
 if(type==='pause'||type==='resume'){title=type==='resume'?'게임을 이어서 진행할까요?':'일시정지';body='<p>현재 전투 시간과 몬스터 움직임이 멈춰 있습니다.</p>';buttons='<button id="dlgResume" class="accent">재개</button><button id="dlgQuit" class="danger">포기</button>';}
 if(type==='build'){title='현재 원정 빌드';body=buildSummary().map(x=>`<div class="buildline"><span>${esc(x)}</span></div>`).join('')+`<p>선택 카드: ${(RUN.acquiredCardIds?.length?RUN.acquiredCardIds:RUN.cards).map(cardName).join(' · ')||'없음'}<br>빌드를 확인하는 동안 전투는 정지됩니다.</p>`;buttons='<button id="dlgResume" class="accent">전투로 돌아가기</button><button id="dlgQuit" class="danger">포기</button>';}
 if(type==='quit'){title='원정을 포기하시겠습니까?';body='<p>현재 원정이 실패로 끝납니다. 이 선택은 되돌릴 수 없습니다.</p>';buttons='<button id="dlgCancel" class="ghost">취소</button><button id="dlgConfirmQuit" class="danger">포기 확정</button>';}
 if(type==='expeditionChoice'){title='진행 중인 원정';body='<p>저장된 원정을 이어서 플레이하거나 새 원정을 시작할 수 있습니다.<br>새 원정은 현재 진행 상태만 교체하며 심연 결정·영구 강화·최고 기록은 유지됩니다.</p>';buttons='<button id="dlgContinueRun" class="accent">이어하기</button><button id="dlgStartNew" class="secondary">새 원정</button><button id="dlgCancel" class="ghost">취소</button>';}
 if(type==='restart'){title='새 원정을 시작할까요?';body='<p>기존 진행 데이터가 교체됩니다. 이전 자동사냥 RPG 저장 데이터에는 영향을 주지 않습니다.</p>';buttons='<button id="dlgCancel" class="ghost">취소</button><button id="dlgStartNew" class="accent">새 원정</button>';}
 $('app').insertAdjacentHTML('beforeend',overlayHtml(title,body,buttons));
 if(type==='growth'){
  for(const btn of document.querySelectorAll('[data-upgrade]'))btn.onclick=()=>{
   if(currentDialog!=='growth')return;
   const r=buyPermanentStat(btn.dataset.upgrade,Number(btn.dataset.level));
   if(!r.ok){flash(r.reason==='NOT_ENOUGH'?'심연 결정이 부족합니다.':r.reason==='STALE_OR_MAX'?'이미 처리됐거나 최대 레벨입니다.':'강화를 저장하지 못했습니다. 다시 시도해 주세요.');return;}
   openDialog('growth');flash('능력치 강화 완료 · 다음 원정부터 적용');
  };
  if($('dlgCloseGrowth'))$('dlgCloseGrowth').onclick=closeDialog;
 }
 if($('dlgCloseSkill'))$('dlgCloseSkill').onclick=closeDialog;
 if($('dlgResume'))$('dlgResume').onclick=()=>{RUN.awaitingResume=false;RUN.manualPaused=false;RUN.backgroundPaused=false;resetMovement();closeDialog();save()};
 if($('dlgContinueRun'))$('dlgContinueRun').onclick=()=>{if(currentDialog!=='expeditionChoice')return;const saved=SAVED_RUN;if(!saved)return;AR60Assets.enter($('dlgContinueRun'),saved.room,saved,()=>{if(currentDialog==='expeditionChoice'&&SAVED_RUN===saved)continueSavedExpedition()});};
 if($('dlgQuit'))$('dlgQuit').onclick=()=>openDialog('quit');
 if($('dlgCancel'))$('dlgCancel').onclick=()=>{closeDialog();if(RUN.scene==='COMBAT')openDialog('pause')};
 if($('dlgConfirmQuit'))$('dlgConfirmQuit').onclick=()=>{RUN.manualPaused=false;RUN.awaitingResume=false;RUN.backgroundPaused=false;closeDialog();finish(RUN,false,'사용자 포기');save();renderScene(true)};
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
function updateCombatHUD(){if(!appEls.canvas||!appEls.arena||!appEls.arena.isConnected)return;const intro=$('roomBanner');if(intro&&G37_ROOMS[RUN.room]&&RUN.roomTimer>=.80)intro.hidden=true;s37Update(RUN);ar23Hud(RUN);updateOp03LowHpWarning();updateSkillHud();const slowBadge=$('sporeSlowStatus');if(slowBadge)slowBadge.hidden=!room07IsSlowed(RUN);const rootBadge=$('room09RootStatus');if(rootBadge)rootBadge.hidden=!(RUN.scene==='COMBAT'&&RUN.room===8&&RUN.hero?.hp>0&&RUN.hero?.room09RootTicks>0);let w=appEls.arena.clientWidth,h=appEls.arena.clientHeight;if(w<1||h<1)return;const c=appEls.canvas,dpr=Math.min(2,window.devicePixelRatio||1);const px=Math.round(w*dpr),py=Math.round(h*dpr);if(c.width!==px||c.height!==py){c.width=px;c.height=py;}const ctx=appEls.context;ctx.setTransform(dpr,0,0,dpr,0,0);paintWorld(ctx,RUN,w,h);appEls.clock.textContent=mmss(90-RUN.roomTimer);const nextWave=![2,5,8].includes(RUN.room)?roomConfigForRun(RUN).waves.find((w,i)=>!RUN.waveSpawnFlags[i]):null;appEls.info.textContent=[2,5,8].includes(RUN.room)?`보스 HP ${Math.max(0,Math.ceil(RUN.enemies.find(e=>e.type===(RUN.room===2?'BOSS_WATCHER':RUN.room===5?'VOID_LORD':'MYCO_WEAVER_R9'))?.hp||0))} / ${RUN.enemies.find(e=>e.type===(RUN.room===2?'BOSS_WATCHER':RUN.room===5?'VOID_LORD':'MYCO_WEAVER_R9'))?.maxHp||CONFIG.foes[RUN.room===2?'BOSS_WATCHER':RUN.room===5?'VOID_LORD':'MYCO_WEAVER_R9'].hp}`:`처치 ${RUN.roomKills} / ${roomConfigForRun(RUN).scheduled}${nextWave?` · 다음 등장 ${Math.max(0,Math.ceil(nextWave.at-RUN.roomTimer))}초`:''}`;}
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
function frame(now){if(!lastFrame)lastFrame=now;let delta=clamp((now-lastFrame)/1000,0,.2);lastFrame=now;
 if(RUN.scene==='COMBAT'&&now>=cardTransitionUntil&&!RUN.backgroundPaused&&!RUN.awaitingResume&&!RUN.manualPaused&&!currentDialog){accumulator+=delta*RUN.settings.speed;let cycles=0;while(accumulator>=CONFIG.tick&&cycles++<27){
   const bossHint=RUN.enemies.find(e=>['BOSS_WATCHER','VOID_LORD','MYCO_WEAVER_R9'].includes(e.type)&&!e.dead);
   const collectionBefore=PROFILE_META.collection;
   tick(RUN);accumulator-=CONFIG.tick;
   if(PROFILE_META.collection!==collectionBefore&&RUN.scene==='COMBAT')save();
   if(RUN.scene!=='COMBAT'){save();startEndSceneTransition(now,bossHint);break}
 }if(cycles>=27)accumulator=0;}
 else accumulator=0;
 if(RUN.log?.length){const recent=RUN.log.at(-1),key=recent.t+':'+recent.msg;if(key!==lastLogKey){lastLogKey=key;soundEvent(recent.msg)}}
 const lingering=advanceEndSceneTransition(now);
 if(lingering||RUN.scene==='COMBAT')announceCollectionReward(RUN);
 if(!lingering&&RUN.scene!==LAST_SCENE&&now>=cardTransitionUntil)renderScene(true);
 if(!lingering&&RUN.scene==='COMBAT')updateCombatHUD();
 if(now-lastSaveAt>5000&&RUN.scene==='COMBAT'&&!RUN.backgroundPaused){lastSaveAt=now;save(false)}
 requestAnimationFrame(frame);
}
// v0.3 user movement inputs: keyboard and analog virtual joystick.
const MOVE_KEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
function resetMovement(){
 keyState.clear();joystickState={active:false,id:null,x:0,y:0};
 if(RUN&&RUN.controls)setMove(RUN,0,0);
 const knob=$('joyKnob');if(knob){knob.style.transform='translate(-50%,-50%)';}
 const base=$('joystick');if(base)base.classList.remove('active');
}
function syncControls(){
 if(RUN.scene!=='COMBAT'||RUN.backgroundPaused||RUN.manualPaused||RUN.awaitingResume||currentDialog){setMove(RUN,0,0);return;}
 let x=0,y=0;
 if(keyState.has('KeyA')||keyState.has('ArrowLeft'))x--;
 if(keyState.has('KeyD')||keyState.has('ArrowRight'))x++;
 if(keyState.has('KeyW')||keyState.has('ArrowUp'))y--;
 if(keyState.has('KeyS')||keyState.has('ArrowDown'))y++;
 if(joystickState.active){x+=joystickState.x;y+=joystickState.y;}
 if(RUN.room===0&&Math.hypot(x,y)>0){const s=ar23Get(RUN);if(!s.moved){s.moved=true;s.movedAt=RUN.roomTimer;}}
 setMove(RUN,x,y);
}
function wireJoystick(){
 const base=$('joystick'),knob=$('joyKnob');if(!base||!knob)return;
 const update=(e)=>{
  const b=base.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
  const radius=Math.max(1,Math.min(b.width,b.height)*.34);
  let x=(e.clientX-cx)/radius,y=(e.clientY-cy)/radius;
  const len=Math.hypot(x,y);if(len>1){x/=len;y/=len;}
  joystickState.x=x;joystickState.y=y;
  knob.style.transform=`translate(calc(-50% + ${Math.round(x*radius)}px),calc(-50% + ${Math.round(y*radius)}px))`;
  syncControls();
 };
 base.addEventListener('pointerdown',e=>{
  if(RUN.scene!=='COMBAT'||currentDialog)return;
  e.preventDefault();joystickState.active=true;joystickState.id=e.pointerId;
  base.classList.add('active');base.setPointerCapture(e.pointerId);update(e);
 });
 base.addEventListener('pointermove',e=>{if(joystickState.active&&joystickState.id===e.pointerId){e.preventDefault();update(e)}});
 const release=e=>{if(joystickState.id!==e.pointerId)return;e.preventDefault();joystickState.active=false;joystickState.id=null;joystickState.x=0;joystickState.y=0;knob.style.transform='translate(-50%,-50%)';base.classList.remove('active');syncControls();};
 base.addEventListener('pointerup',release);base.addEventListener('pointercancel',release);
 base.addEventListener('lostpointercapture',e=>{if(joystickState.id===e.pointerId)release(e)});
}
function initialize(){
 const loaded=readSave();PROFILE_META=sanitizeMeta(loaded.meta);
 const equipped=collectionEquipped();
 if(equipped){
  const spec=CONVERSION_DEV_GRADES[equipped.key];
  Object.assign(collectionDemo,{tab:'convert',family:spec.index,grade:spec.grade});
 }
 if(loaded.run){SAVED_RUN=loaded.run;RUN=createRun();RUN.settings={...SAVED_RUN.settings};titleView();LAST_SCENE='TITLE';}
 else{RUN=createRun();titleView();LAST_SCENE='TITLE'}
 if(!loaded.ok||!storageAvailable()){setTimeout(()=>flash(!loaded.ok?'저장 파일이 손상됐습니다. 새 원정으로 시작하세요.':'저장 기능을 사용할 수 없습니다. 진행 손실에 주의하세요.'),250)}
 window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){resetMovement();if(RUN.scene==='COMBAT'){RUN.backgroundPaused=true;RUN.awaitingResume=true}save(false)}else if(RUN.scene==='COMBAT'){RUN.backgroundPaused=false;RUN.awaitingResume=true;openDialog('resume');lastFrame=0}});
 window.addEventListener('pagehide',()=>{if(RUN.scene==='COMBAT')RUN.awaitingResume=true;save(false)});
 document.addEventListener('keydown',e=>{
  if(MOVE_KEYS.has(e.code)&&RUN.scene==='COMBAT'){
    e.preventDefault();if(!e.repeat){keyState.add(e.code);syncControls()}return;
  }
  if(e.key==='Escape'&&RUN.scene==='COMBAT'){
    e.preventDefault();if(currentDialog==='quit')openDialog('pause');else if(currentDialog)closeDialog();else openDialog('pause');
  }
 });
 document.addEventListener('keyup',e=>{if(MOVE_KEYS.has(e.code)){e.preventDefault();keyState.delete(e.code);syncControls()}});
 window.addEventListener('blur',resetMovement);
 document.addEventListener('contextmenu',e=>{if(e.target.closest('canvas'))e.preventDefault()});
 if(false&&'serviceWorker'in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))navigator.serviceWorker.register('./sw.js').catch(()=>{});
 requestAnimationFrame(frame);
}
const ROOM12_BOSS='RIFT_WARDEN_R12', ROOM12_ADD='RIFT_SUMMON_R12';
const ROOM12_PHASE_2_HP=.30, ROOM12_RAGE_MULTIPLIER=1.10;
const ROOM12_LIMIT={sweep:161,dash:340,dashWidth:49,eruption:60};
const ROOM12_SWEEP_HALF_ANGLE=70*Math.PI/180;
const ROOM12_TIMING={
 sweep:{warn:.9,recover:1,damage:25},
 dash:{warn:1.2,recover:1.4,damage:30},
 eruption:{warn:1.1,recover:.8,damage:22,interval:.15},
 summon:{warn:1,recover:1.5}
};
CONFIG.foes[ROOM12_BOSS]={name:'균열 감시자',hp:2200,damage:25,speed:58,interval:1,windup:.9,radius:52,range:ROOM12_LIMIT.sweep};
CONFIG.foes[ROOM12_ADD]={
 name:'소환 돌격병',hp:210,damage:24,speed:120,interval:1.2,windup:.35,radius:17,range:31
};
CONFIG.rooms[11]={name:'균열 감시자',subtitle:'12룸 보스 전투',timerLimit:90,chapter:2,waves:[{at:0,[ROOM12_BOSS]:1}],scheduled:1};
for(let i=0;i<CHAPTER3_SIZE;i++){
 const original=CONFIG.rooms[i];
 CONFIG.rooms[CHAPTER3_START+i]={...original,name:'심화 · '+original.name,chapter:3,waves:original.waves.map(wave=>({...wave}))};
 ROOM_BLOCKS[CHAPTER3_START+i]=ROOM_BLOCKS[i].map(block=>({...block}));
}
CONFIG.rooms[11].timerLimit=95;
function canContinueRoom13(run){
 return run?.room===11&&run.rulesetVersion==='REV2'&&!run.r12Prototype&&run.scene==='RESULT'&&run.result?.room===12&&run.result.win===true;
}
function canContinueRoom12(run){
 if(run?.room!==10||run.r11DevMode||run.r12Prototype||run.rulesetVersion!=='REV2')return false;
 return run.scene==='ROOM_CLEAR'||(run.scene==='RESULT'&&run.result?.win===true&&run.result.room===11&&run.finalResult==='ROOM11_COMPLETE');
}
const clearRoomBeforeRoom12=clearRoom;
clearRoom=function(run){
 if(run.room!==10||run.r11DevMode||run.rulesetVersion!=='REV2')return clearRoomBeforeRoom12(run);
 if(run.scene!=='COMBAT')return;
 run.lastRoomCrystal=0;
 roomCrystalReward(run);
 run.scene='ROOM_CLEAR';
 run.selectionStatus='none';
 run.cardOffers=[];
 logRun(run,'11룸 클리어 · 12룸 진행 대기');
};
const R12_ORDER=['sweep','dash','eruption'];
const R12_LABELS={sweep:'전방 휩쓸기',dash:'균열 돌진',eruption:'지면 분출',summon:'부하 소환'};
function room12CheckVictory(run){
 if(run.scene!=='COMBAT'||run.room!==11||!run.enemies.some(e=>e.type===ROOM12_BOSS&&e.dead))return false;
 if(run.rulesetVersion==='REV2'&&!run.r12Prototype)roomCrystalReward(run);
 run.enemies=[];run.hazards=[];run.projectiles=[];run.room12=null;
 finish(run,true,'12룸 보스 처치');return true;
}
function room12State(run){
 return run.room12??={phase:'wait',left:1,next:0,used:0};
}
function room12Point(x,y,margin){
 return {x:clamp(x,64+margin,896-margin),y:clamp(y,64+margin,896-margin)};
}
function room12EruptionPoints(run,count){
 const h=run.hero;
 const inward=Math.hypot(480-h.x,480-h.y)>260;
 const escape=inward?Math.atan2(480-h.y,480-h.x):rand(run)*Math.PI*2;
 const dx=Math.cos(escape),dy=Math.sin(escape);
 const points=[{x:h.x,y:h.y}];
 const near=[],outer=[];
 // Reserve one escape lane and use outer candidates only when the wall limits nearby space.
 const rotation=rand(run)*Math.PI*2;
 for(const radius of [65,80,95,110,125,140,155,180,200,220,235]){
  const candidates=radius<=155?near:outer;
  for(let i=0;i<48;i++){
   const a=rotation+i*Math.PI/24+(rand(run)-.5)*.08;
   const r=radius+(rand(run)-.5)*20;
   const x=Math.cos(a)*r,y=Math.sin(a)*r;
   const px=h.x+x,py=h.y+y;
   const projection=clamp(x*dx+y*dy,80,275);
   if(px>=64&&px<=896&&py>=64&&py<=896&&Math.hypot(x-dx*projection,y-dy*projection)>78)
    candidates.push({x:px,y:py});
  }
 }
 for(const candidates of [near,outer]){
  while(points.length<count&&candidates.length){
   const index=Math.floor(rand(run)*candidates.length);
   const [point]=candidates.splice(index,1);
   if(points.every(p=>dist(p,point)>=36))points.push(point);
  }
 }
 return points;
}
function room12Cast(run,e,s,kind){
 const h=run.hero,angle=Math.atan2(h.y-e.y,h.x-e.x);
 s.kind=kind;s.phase='warn';s.left=ROOM12_TIMING[kind].warn;s.angle=angle;s.g37Id=kind==='summon'?null:g37Mark(run,'r12:'+run.playtime);
 s.castClock=s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1;
 if(kind==='dash'){
  let end={x:e.x,y:e.y};
  for(let d=1;d<=ROOM12_LIMIT.dash;d++){
   const p=room12Point(e.x+Math.cos(angle)*d,e.y+Math.sin(angle)*d,e.radius);
   if(Math.abs(dist(e,p)-d)>.00001||lineBlocked(run,end,p,e.radius))break;
   end=p;
  }
  s.end=end;s.origin={x:e.x,y:e.y};s.hit=false;
 }
 if(kind==='eruption'){
  s.slamAt=null;
  s.points=room12EruptionPoints(run,7);
  s.bursts=[];
  s.index=0;
 }
 if(kind==='summon'){
  const open=Math.atan2(480-e.y,480-e.x);
  s.points=[-1,1].map(sign=>room12Point(e.x+Math.cos(open+sign*.65)*160,e.y+Math.sin(open+sign*.65)*160,24));
 }
 logRun(run,R12_LABELS[kind]+' 예고');
}
function room12Recover(s){
 s.phase='recover';s.left=ROOM12_TIMING[s.kind].recover;
}
function room12BossDamage(s,kind){
 return ROOM12_TIMING[kind].damage*(s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1);
}
function room12Erupt(run,e,s){
 if(s.index===0)s.slamAt={x:e.x,y:e.y,at:run.playtime};
 const p=s.points[s.index++];
 if(dist(p,run.hero)<=ROOM12_LIMIT.eruption+15)hurtHero(run,room12BossDamage(s,'eruption'),ROOM12_BOSS,s.g37Id);
 s.bursts.push({x:p.x,y:p.y,at:run.playtime});
 if(s.index===s.points.length)room12Recover(s);
 else {s.phase='erupt';s.left=ROOM12_TIMING.eruption.interval;}
}
function room12BossAI(run,e,dt){
 const h=run.hero,s=room12State(run);
 const wasWalking=s.walking;
 s.walking=false;
 if(s.rageAt==null&&e.hp<=e.maxHp*ROOM12_PHASE_2_HP){
  s.rageAt=run.playtime;
  logRun(run,'균열 감시자 분노 · 페이즈 2');
 }
 const liveClock=s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1;
 const attackDt=dt*(s.phase==='warn'?(s.castClock??=1):liveClock);
 if(s.phase==='dash'){
  const from={x:e.x,y:e.y},remaining=dist(from,s.end),step=Math.min(600*attackDt,remaining);
  if(remaining>0){
   e.x+=(s.end.x-e.x)*step/remaining;e.y+=(s.end.y-e.y)*step/remaining;
   const vx=e.x-from.x,vy=e.y-from.y;
   const t=clamp(((h.x-from.x)*vx+(h.y-from.y)*vy)/(step*step),0,1);
   if(!s.hit&&Math.hypot(h.x-from.x-vx*t,h.y-from.y-vy*t)<=ROOM12_LIMIT.dashWidth+15){
    s.hit=true;hurtHero(run,room12BossDamage(s,'dash'),ROOM12_BOSS,s.g37Id);
   }
  }
  if(remaining<=step+1e-8)room12Recover(s);
  return;
 }
 s.left-=attackDt;
 if(s.left>1e-8){
  if(s.phase==='wait'&&dist(e,h)>105){
   const x=e.x,y=e.y;
   steer(run,e,h,CONFIG.foes[ROOM12_BOSS].speed*dt,e.radius);
   const distance=Math.hypot(e.x-x,e.y-y);
   s.walking=distance>1e-6;
   if(s.walking){
    s.walkDistance=(wasWalking?s.walkDistance:0)+distance;
   }
  }
  return;
 }
 if(s.phase==='recover'){s.phase='wait';s.left=s.rageAt!=null?.5:1;return;}
 if(s.phase==='erupt'){room12Erupt(run,e,s);return;}
 if(s.phase==='wait'){
  const threshold=[.60,ROOM12_PHASE_2_HP][s.used];
  if(threshold!==undefined&&e.hp/e.maxHp<=threshold&&!targetEnemies(run).some(x=>x.type===ROOM12_ADD)){
   room12Cast(run,e,s,'summon');return;
  }
  room12Cast(run,e,s,R12_ORDER[s.next]);
  s.next=(s.next+1)%R12_ORDER.length;return;
 }
 if(s.kind==='dash'){s.phase='dash';return;}
 if(s.kind==='eruption'){room12Erupt(run,e,s);return;}
 if(s.kind==='sweep'){
  const angle=Math.atan2(h.y-e.y,h.x-e.x)-s.angle;
  if(dist(e,h)<=ROOM12_LIMIT.sweep+1e-9&&Math.cos(angle)>=Math.cos(ROOM12_SWEEP_HALF_ANGLE)-1e-9)
   hurtHero(run,room12BossDamage(s,'sweep'),ROOM12_BOSS,s.g37Id);
 }
 if(s.kind==='summon'){
  s.portals=[];
  for(const p of s.points){
   const add=spawnEnemy(run,ROOM12_ADD,{room12Position:p});
   s.portals.push({x:add.x,y:add.y,at:run.playtime});
   add.r12Wake=run.playtime+.8;
  }
  s.used++;
 }
 room12Recover(s);
}
function room12EffectProgress(state,duration){
 if(state.phase!=='recover')return null;
 const age=ROOM12_TIMING[state.kind].recover-state.left;
 return age>=0&&age<duration?age/duration:null;
}
function drawRoom12Impact(ctx,run,e,s){
 const low=run.settings?.lowFx;
 const progress=room12EffectProgress(s,.30);
 if(progress===null&&s.phase!=='dash')return;
 const fade=1-(progress??0);
 ctx.save();
 ctx.globalAlpha=fade*(low?.52:.88);
 if(s.kind==='sweep'){
  const start=s.angle-ROOM12_SWEEP_HALF_ANGLE,end=s.angle+ROOM12_SWEEP_HALF_ANGLE;
  const radius=ROOM12_LIMIT.sweep;
  ctx.strokeStyle='#a049ed';ctx.lineWidth=low?9:18;
  ctx.beginPath();ctx.arc(e.x,e.y,radius-10,start,end);ctx.stroke();
  ctx.strokeStyle='#f8dcff';ctx.lineWidth=low?3:5;
  ctx.beginPath();ctx.arc(e.x,e.y,radius-3,start,end);ctx.stroke();
 }else if(s.kind==='dash'){
  const travelled=dist(s.origin,e);
  ctx.translate(e.x,e.y);ctx.rotate(s.angle);
  ctx.lineCap='round';ctx.strokeStyle='#ba69ff';ctx.lineWidth=low?3:6;
  for(const offset of (low?[0]:[-21,0,21])){
   ctx.beginPath();ctx.moveTo(-Math.min(travelled,96),offset);ctx.lineTo(-6,offset);
   if(travelled>6)ctx.stroke();
  }
  if(progress!==null&&travelled>0){
   ctx.strokeStyle='#efccff';ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(0,0,9+progress*24,18+progress*29,0,0,Math.PI*2);ctx.stroke();
  }
 }
 ctx.restore();
}
/* AR-10: read-only visual cues for rooms 12, 15, and 18. */
function ar10Eruption(ctx,r,s){
 if(s.kind!=='eruption'||s.rageAt==null||!['warn','erupt'].includes(s.phase)||!s.points?.length)return;
 const h=r.hero,burst=s.phase==='warn'?0:s.index,points=s.points.slice(burst),scale=ROOM12_RAGE_MULTIPLIER;
 const t=Math.max(0,s.left/(s.phase==='warn'?(s.castClock??1):scale)),interval=ROOM12_TIMING.eruption.interval/scale;
 const speed=h.speed*(rageActive(r)?1.15:1),margin=ROOM12_LIMIT.eruption+15;
 if(!points.length)return;
 ctx.save();
 const u=clamp(s.left/(s.phase==='warn'?ROOM12_TIMING.eruption.warn:ROOM12_TIMING.eruption.interval),0,1);
 ctx.strokeStyle='#fff1db';ctx.lineWidth=2;ctx.beginPath();ctx.arc(points[0].x,points[0].y,6+(ROOM12_LIMIT.eruption-6)*u,0,Math.PI*2);ctx.stroke();
 let best=null;
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a),d=Math.min(118,speed*(t+interval*(points.length-1)));
  if(d<30)continue;
  const q={x:h.x+dx*d,y:h.y+dy*d};if(q.x<79||q.x>881||q.y<79||q.y>881||lineBlocked(r,h,q,15))continue;
  let m=Infinity;
  for(let k=0;k<points.length;k++){
   const z=Math.min(d,speed*(t+k*interval));m=Math.min(m,Math.hypot(h.x+dx*z-points[k].x,h.y+dy*z-points[k].y)-margin);
  }
  if(m>=6&&(!best||m>best.m))best={a,m,d};
 }
 if(best){
  ctx.translate(h.x,h.y);ctx.rotate(best.a);
  ctx.strokeStyle='#8dffdc';ctx.globalAlpha=r.settings.lowFx?.95:.86+.1*Math.sin(r.playtime*6);
  ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(best.d,0);ctx.stroke();
  ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(best.d-9,-7);ctx.lineTo(best.d,0);ctx.lineTo(best.d-9,7);ctx.stroke();
 }
 ctx.restore();
}
function ar10Ground(c,h){
 c.save();c.beginPath();c.arc(h.x,h.y,h.radius,0,Math.PI*2);c.clip();
 c.fillStyle='#632f3f88';c.fillRect(h.x-h.radius,h.y-h.radius,h.radius*2,h.radius*2);
 c.strokeStyle='#ba71858e';c.lineWidth=1.5;
 for(let dx=-2*h.radius;dx<2*h.radius;dx+=12){c.beginPath();c.moveTo(h.x+dx,h.y-h.radius);c.lineTo(h.x+dx-2*h.radius,h.y+h.radius);c.stroke();}
 c.restore();c.save();c.strokeStyle='#da8191';c.lineWidth=2;c.beginPath();c.arc(h.x,h.y,h.radius,0,Math.PI*2);c.stroke();c.restore();
}
function ar10Line(c,h,pierce){
 const l=Math.hypot(h.x1-h.x,h.y1-h.y),w=h.width/2;if(!l||!w)return;
 c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(h.y1-h.y,h.x1-h.x));c.fillStyle=pierce?'#b8234b50':'#fb9c242e';c.fillRect(0,-w,l,2*w);
 c.strokeStyle=pierce?'#ff526b':'#ffc451';c.lineWidth=pierce?4:3;c.strokeRect(0,-w,l,2*w);c.strokeStyle=pierce?'#fff6f7':'#ffdf79';c.lineWidth=2;c.beginPath();
 if(pierce){c.moveTo(0,0);c.lineTo(l,0);}else for(let x=18;x<l-1;x+=32){c.moveTo(x-8,-6);c.lineTo(x,0);c.lineTo(x-8,6);}
 c.stroke();c.restore();
}
function ar10Bolt(c,p,room){
 if(!((room===14&&p.type==='bossBolt')||(room===17&&p.type==='voidBolt')))return false;
 c.save();const rr=p.radius||8;
 if(room===17){const n=Math.hypot(p.vx,p.vy)||1;c.strokeStyle='#beafff';c.setLineDash([3,5]);c.lineWidth=1.5;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx/n*30,p.y-p.vy/n*30);c.stroke();c.setLineDash([]);}
 c.fillStyle=room===14?'#b329a1':'#342064';c.strokeStyle=room===14?'#fff7ff':'#c3a9ff';c.lineWidth=1.5;c.beginPath();c.arc(p.x,p.y,rr,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle=room===14?'#ffc9fa':'#9b73fe';c.beginPath();c.arc(p.x,p.y,rr*.39,0,Math.PI*2);c.fill();c.restore();return true;
}

function drawRoom12Warnings(ctx,run){
 const s=run.room12,e=run.enemies.find(x=>x.type===ROOM12_BOSS&&!x.dead);
 if(!s||!e)return;
 ctx.save();
 drawRoom12Impact(ctx,run,e,s);
 ctx.lineWidth=3;ctx.strokeStyle='#ff7085';ctx.fillStyle='#ee385857';
 function shape(){ctx.fill();ctx.stroke();}
 if(s.phase==='warn'&&s.kind==='sweep'){
  ctx.beginPath();ctx.moveTo(e.x,e.y);
  ctx.arc(e.x,e.y,ROOM12_LIMIT.sweep,s.angle-ROOM12_SWEEP_HALF_ANGLE,s.angle+ROOM12_SWEEP_HALF_ANGLE);
  ctx.closePath();shape();
 }
 if(s.kind==='dash'&&(s.phase==='warn'||s.phase==='dash')){
  ctx.save();ctx.translate(s.origin.x,s.origin.y);ctx.rotate(s.angle);
  const width=ROOM12_LIMIT.dashWidth,length=dist(s.origin,s.end);
  ctx.beginPath();ctx.roundRect(-width,-width,length+width*2,width*2,width);shape();ctx.restore();
 }
 if((s.kind==='eruption'&&(s.phase==='warn'||s.phase==='erupt'))||(s.kind==='summon'&&s.phase==='warn')){
  if(s.kind==='summon'){ctx.strokeStyle='#67d9ee';ctx.fillStyle='#43cfe447';}
  s.points.forEach((p,i)=>{
   if(s.kind==='eruption'&&i<s.index)return;
   ctx.beginPath();ctx.arc(p.x,p.y,s.kind==='summon'?28:ROOM12_LIMIT.eruption,0,Math.PI*2);shape();
  });
 }
 ar10Eruption(ctx,run,s);
 ctx.restore();
}
function room12FxPolygon(ctx,color,points){
 ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.closePath();ctx.fill();
}

function drawRoom12Rift(ctx,x,y,width,depth){
 ctx.save();ctx.translate(x,y);ctx.scale(width,depth);
 room12FxPolygon(ctx,'#8348a8',[[-1,.12],[-.67,-.3],[-.43,-.27],[-.22,-.77],[.04,-.5],[.41,-.74],[.61,-.33],[1,-.15],[.7,.35],[.49,.29],[.16,.73],[-.13,.52],[-.47,.69],[-.61,.3]]);
 room12FxPolygon(ctx,'#190e25',[[-.87,.12],[-.6,-.21],[-.38,-.19],[-.17,-.56],[.04,-.34],[.37,-.58],[.55,-.24],[.86,-.12],[.63,.21],[.42,.16],[.12,.58],[-.15,.4],[-.44,.55],[-.55,.22]]);
 room12FxPolygon(ctx,'#d890f5',[[-.94,.13],[-.58,.05],[-.3,.27],[-.09,-.02],[.2,.2],[.5,-.08],[.86,-.12],[.52,.04],[.19,.35],[-.08,.12],[-.3,.42],[-.59,.15]]);
 ctx.restore();
}

function drawRoom12Crystal(ctx,x,y,w,h,lean){
 const tip=[x+lean,y-h],shoulder=[x+w*.53,y-h*.53],base=[x+w*.17,y+3];
 const ridge=[x+lean*.27,y-h*.27],left=[x-w*.53,y-h*.34];
 room12FxPolygon(ctx,'#211431',[tip,shoulder,[x+w*.55,y-h*.15],base,[x-w*.45,y],left]);
 room12FxPolygon(ctx,'#67418a',[tip,ridge,base,[x-w*.45,y],left]);
 room12FxPolygon(ctx,'#b16bd5',[tip,ridge,left]);
 room12FxPolygon(ctx,'#e7b6ff',[tip,[x+lean*.61-w*.14,y-h*.66],ridge]);
}

function drawRoom12SkillEffects(ctx,run,ground=false){
 const s=run.room12;
 if(!s)return;
 const low=run.settings?.lowFx;
 ctx.save();
 if(ground&&s.slamAt){
  const {x,y,at}=s.slamAt,age=run.playtime-at;
  if(age<.35){
   const radius=19+age*230;
   ctx.globalAlpha=(1-age/.35)*(low?.48:.8);
   ctx.strokeStyle='#c88bf0';ctx.lineWidth=3;
   ctx.setLineDash([16,9,5,12]);
   ctx.beginPath();ctx.ellipse(x,y,radius,radius*.51,0,0,Math.PI*2);ctx.stroke();
   ctx.setLineDash([]);
  }
 }
 for(const {x,y,at} of s.bursts??[]){
  const age=run.playtime-at;
  if(age>=.55)continue;
  const rise=1-Math.pow(1-Math.min(1,age/.13),3);
  const fall=Math.max(0,(age-.28)/.27);
  ctx.globalAlpha=(1-fall)*(low?.8:1);
  if(ground){
   drawRoom12Rift(ctx,x,y,25+rise*29,9+rise*13);
   continue;
  }
  const height=(19+83*rise)*(1-fall*.76);
  drawRoom12Crystal(ctx,x-22,y+1,27,height*.57,-18);
  drawRoom12Crystal(ctx,x+23,y+2,30,height*.70,16);
  drawRoom12Crystal(ctx,x-2,y+5,38,height,7);
  if(low)continue;
  for(let i=0;i<7;i++){
   const dx=(i-3)*(5+age*17),dy=-age*(210+(i%3)*130)+age*age*510;
   const px=x+dx,py=y+dy;
   room12FxPolygon(ctx,i%2?'#9b63bd':'#d69af7',[[px-3,py],[px+2,py-6],[px+5,py-2],[px+2,py+4]]);
  }
 }
 for(const {x,y,at} of s.portals??[]){
  const age=run.playtime-at;
  if(age>=.8)continue;
  const open=Math.min(1,.40+age*4)*(1-Math.max(0,age-.42)/.38);
  ctx.globalAlpha=(1-Math.max(0,age-.54)/.26)*(low?.82:1);
  if(ground){
   drawRoom12Rift(ctx,x,y,50*open,29*open);
   continue;
  }
  // Draw the front edge and drifting embers without covering the summoned sprite.
  drawRoom12Rift(ctx,x,y+8,47*open,12*open);
  for(let i=0;i<(low?4:8);i++){
   const side=i%2?1:-1, phase=(age*2.1+i*.27)%1;
   const px=x+side*(16+30*phase)*open, py=y-58*phase;
   const size=5*(1-phase)+2;
   room12FxPolygon(ctx,i%3?'#b96de6':'#f0c3ff',[[px-size,py],[px,py-size*1.6],[px+size,py],[px,py+size]]);
  }
 }
 ctx.restore();
}
const ROOM12_WARDEN_IDLE=new Image();
AR60Assets.register(ROOM12_WARDEN_IDLE, './assets/png/0e50a51e90e18fb36efeb2d3d35de67036aa5fb4890190d95a11c35f53227149.png');
const ROOM12_WARDEN_SWEEP=new Image();
AR60Assets.register(ROOM12_WARDEN_SWEEP, './assets/png/788f678ca16a44c4074d9b296b74056842634ae897b07b2eb9481b461e403bcb.webp');
function room12SweepFrame(state){
 if(state?.kind!=='sweep')return null;
 if(state.phase==='warn')return state.left>.75?0:state.left>.42?1:2;
 if(state.phase==='recover')return state.left>.90?3:state.left>.73?4:state.left>.52?5:null;
 return null;
}
const ROOM12_WARDEN_DASH=new Image();
AR60Assets.register(ROOM12_WARDEN_DASH, './assets/png/d08ea36e6ee350055078096759c87e4a0e82a56df10e0f0743abbfb1f6f7667d.webp');
function room12DashFrame(state,unit){
 if(state?.kind!=='dash')return null;
 if(state.phase==='warn')return state.left>.84?0:1;
 if(state.phase==='dash')return dist(state.origin,unit)<42?2:3;
 if(state.phase==='recover')return state.left>1.18?4:state.left>.91?5:null;
 return null;
}
const ROOM12_WARDEN_ERUPTION=new Image();
AR60Assets.register(ROOM12_WARDEN_ERUPTION, './assets/png/ec692781f91ed361a005f3e624bf632849fb07090070253fd0e019294e450485.webp');
function room12EruptionFrame(state){
 if(state?.kind!=='eruption')return null;
 if(state.phase==='warn')return state.left>.90?0:state.left>.50?1:2;
 if(state.phase==='erupt')return state.index===1?3:4;
 if(state.phase==='recover')return state.left>.65?4:state.left>.34?5:null;
 return null;
}
const ROOM12_WARDEN_SUMMON=new Image();
AR60Assets.register(ROOM12_WARDEN_SUMMON, './assets/png/61d02c3992415325f1ebba329b4dfd5a461183f995062061760117b2a5ed6763.webp');
function room12SummonFrame(state){
 if(state?.kind!=='summon')return null;
 if(state.phase==='warn')return state.left>.80?0:state.left>.42?1:2;
 if(state.phase==='recover')return state.left>1.32?3:state.left>1.03?4:state.left>.80?5:null;
 return null;
}
const ROOM12_RUSHER=new Image();
AR60Assets.register(ROOM12_RUSHER, './assets/png/c8aaf6944becb578050c235bf6188d06beb33f4d7fde2a13ecbea145b902758e.webp');
function room12RusherFrame(e,time){
 if(time<e.r12Wake)return 6;
 if(e.windup>0)return 3;
 const sinceStrike=time-(e.r12StrikeAt??-Infinity);
 if(sinceStrike<.10)return 4;
 if(sinceStrike<.22)return 5;
 return e.r12Moving?Math.floor((e.r12WalkDistance??0)/12)%3:6;
}
function drawRoom12RageAura(ctx,size,age,low){
 const flare=Math.max(0,1-age/.45);
 ctx.save();
 ctx.translate(size/2,size*108/128);
 ctx.scale(size/156,size/156);
 const wave=Math.sin(age*11);
 ctx.globalAlpha=(low?.55:.76)+flare*.14;
 room12FxPolygon(ctx,'#54208c',[[-71,0],[-79,-45],[-66,-35],[-83,-100-wave*7],[-60,-82],[-61,-139],[-41,-109],[-21,-160+wave*8],[0,-142],[21,-161-wave*8],[43,-112],[64,-140],[60,-83],[81,-102+wave*7],[68,-36],[78,-45],[70,0]]);
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  room12FxPolygon(ctx,'#c16bff',[[67,0],[76,-47],[64,-34],[72,-96-wave*9],[54,-72],[54,-125+wave*6],[39,-98],[50,-27],[47,3]]);
  room12FxPolygon(ctx,'#f2b7ff',[[65,-12],[67,-60],[57,-47],[58,-89],[49,-54],[55,-15]]);
  for(let i=0;i<(low?2:5);i++){
   const rise=(age*1.8+i*.24)%1;
   const x=54+i%3*9+rise*10, y=-12-rise*155;
   ctx.fillStyle=i%2?'#a650e7':'#efb3ff';
   ctx.fillRect(x,y,3,8-rise*4);
  }
  ctx.restore();
 }
 ctx.restore();
}
const ROOM12_WARDEN_WALK=new Image();
AR60Assets.register(ROOM12_WARDEN_WALK, './assets/png/6704b6604d18c2f2dec7bda0791a22a6f9972b800f9901269e1dca93632032f5.webp');
function room12WalkFrame(state){
 if(state?.phase!=='wait'||!state.walking)return null;
 return Math.floor(state.walkDistance/8)%6;
}
function drawRoom12Unit(ctx,e,size,run){
 const rageAt=run.room12?.rageAt;
 if(e.type===ROOM12_BOSS&&rageAt!=null)
  drawRoom12RageAura(ctx,size,run.playtime-rageAt,run.settings?.lowFx);
 if(e.type===ROOM12_ADD&&ROOM12_RUSHER.naturalWidth){
  const frame=room12RusherFrame(e,run.playtime), pixel=size/72;
  ctx.save();
  ctx.translate(size/2,0);
  if(e.r12FacingLeft)ctx.scale(-1,1);
  ctx.drawImage(ROOM12_RUSHER,frame*96,0,96,72,-48*pixel,0,96*pixel,size);
  ctx.restore();
  return;
 }
 const summoning=run.room12?.kind==='summon';
 const castAtlas=summoning?ROOM12_WARDEN_SUMMON:ROOM12_WARDEN_ERUPTION;
 if(e.type===ROOM12_BOSS&&castAtlas.naturalWidth){
  const frame=summoning?room12SummonFrame(run.room12):room12EruptionFrame(run.room12);
  if(frame!==null){
   const pixel=size/128;
   ctx.drawImage(castAtlas,frame*160,0,160,160,size/2-80*pixel,-28*pixel,160*pixel,160*pixel);
   return;
  }
 }
 if(e.type===ROOM12_BOSS){
  const dash=run.room12?.kind==='dash';
  const atlas=dash?ROOM12_WARDEN_DASH:ROOM12_WARDEN_SWEEP;
  const frame=dash?room12DashFrame(run.room12,e):room12SweepFrame(run.room12);
  if(frame!==null&&atlas.naturalWidth){
   ctx.save();
   ctx.translate(size/2,0);
   if(Math.cos(run.room12.angle)<0)ctx.scale(-1,1);
   const width=dash?192:160;
   ctx.drawImage(atlas,frame*width,0,width,128,-width*size/256,0,width*size/128,size);
   ctx.restore();
   return;
  }
 }
 if(e.type===ROOM12_BOSS&&ROOM12_WARDEN_WALK.naturalWidth){
  const frame=room12WalkFrame(run.room12);
  if(frame!==null){
   ctx.drawImage(ROOM12_WARDEN_WALK,frame*128,0,128,128,(64-77)*size/128,0,size,size);
   return;
  }
 }
 if(e.type===ROOM12_BOSS&&ROOM12_WARDEN_IDLE.naturalWidth){
  const idle = !run.room12 || run.room12.phase === 'wait' || run.room12.phase === 'recover';
  const frame = idle ? Math.floor(run.playtime * 4) % 4 : 0;
  ctx.drawImage(ROOM12_WARDEN_IDLE,frame*128,0,128,128,(64-77)*size/128,0,size,size);
  return;
 }
 ctx.fillStyle=e.type===ROOM12_BOSS?'#787786':'#788f9a';
 ctx.fillRect(size*.15,size*.14,size*.70,size*.73);
 ctx.fillStyle='#cdd7e8';
 ctx.fillRect(size*.3,size*.24,size*.4,size*.12);
}
function startRoom12Prototype(){
 resetMovement();
 const settings={...RUN.settings};
 RUN=createRun(20261112);RUN.r12Prototype=true;RUN.settings=settings;
 RUN.metaAtRunStart={attack:6,hp:7,defense:6,move:6,cooldown:6};
 RUN.combatLevel=16;RUN.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'];
 RUN.weapons={sword:true,lightning:true,flame:true};
 RUN.hero.maxHp=AutoRogueRules.growthStats(RUN.metaAtRunStart).maxHp;
 RUN.hero.hp=RUN.hero.maxHp;refreshRunStats(RUN);startRoom(RUN,11);renderScene(true);
}
function room12ResultView(){
 const r=RUN.result;
 $('screen').innerHTML=`<main class="center-view"><div class="result-panel">
 <div class="pretitle">12룸 · DEV</div><h1>${r?.win?'보스 처치':'테스트 종료'}</h1>
 <p>${esc(r?.reason||'원정 중단')} · ${mmss(r?.seconds||0)} · 피격 ${RUN.heroHits}회</p>
 <button id="r12Retry" class="accent mainbtn">12룸 다시 테스트</button>
 <button id="r12Back" class="ghost mainbtn">메인으로</button></div></main>`;
 $('r12Retry').onclick=startRoom12Prototype;
 $('r12Back').onclick=()=>{const settings={...RUN.settings};RUN=createRun();RUN.settings=settings;renderScene(true);};
}

// AR-35 v5.2: cosmetic-only, backward-compatible optional profile and expedition fields.
const AR35=(()=>{
 const palette=[['47826E','609684','1B3B30'],['4A8E94','64A2A7','1E484C'],['728C9E','8AA1B2','384C5B'],['8E939A','A4A9AF','4E555F'],['A495BF','B9ACD0','665780'],['A6ABAE','BCC1C4','636F75']];
 const spotSets=[[],[[0,-5],[0,5]],[[0,-5],[0,5],[-5,0],[5,0]],[[0,-5],[0,5],[-5,-3],[5,-3],[-5,3],[5,3]],[[0,-5],[0,5],[-5,0],[5,0],[-4,-4],[-4,4],[4,-4],[4,4]]];
 const xDir=[37,32,30,30,29,33,36,35];
 const stateByRun=new WeakMap();
 const stage=total=>Math.max(0,Math.min(6,Number.isSafeInteger(total)?Math.floor(total/10):0));
 const total=collection=>COLLECTION_STATS.reduce((n,id)=>n+collectionProgress(collectionCount(collection?.counts?.[id])).level,0);
 const sanitized=v=>({enabled:v?.enabled!==false,seenPopup:Math.max(0,Math.min(6,Number.isInteger(v?.seenPopup)?v.seenPopup:0)),seenCollection:Math.max(0,Math.min(6,Number.isInteger(v?.seenCollection)?v.seenCollection:0))});
 const orb=palette.map((colors,i)=>{
  const c=document.createElement('canvas');c.width=c.height=13;const g=c.getContext('2d');
  const px=(x,y,k)=>{g.fillStyle='#'+colors[k];g.fillRect(x+6,y+6,1,1);};
  const half=y=>[3,3,2,1,0][Math.abs(y)];
  for(let y=-3;y<=3;y++)for(let x=-half(y);x<=half(y);x++){
   const edge=Math.abs(x)===half(y)||Math.abs(x)>half(y-1)||Math.abs(x)>half(y+1);
   px(x,y,edge?2:y<=-2?1:0);
  }
  for(const [x,y] of spotSets[Math.min(i,4)])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)px(x+dx,y+dy,1);
  if(i===5){
   for(const sx of [-1,1])for(const sy of [-1,1]){px(3*sx,2*sy,0);px(2*sx,3*sy,0);}
   for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)px(x,y,2);
  }
  return c;
 });
 const badgesLayout=(ctx,badges,cx,left,right)=>{
  ctx.save();ctx.font='bold 11px system-ui';const widths=badges.map(({text})=>Math.ceil(ctx.measureText(text).width)+10);ctx.restore();
  const band=widths.reduce((sum,width)=>sum+width,0)+Math.max(0,widths.length-1)*3;
  return [clamp(cx-band/2,left,Math.max(left,right-band)),band];
 };
 const damageTop=(hero,top,badgeOffset,fx)=>Math.max(top+10,hero.y-108-badgeOffset-(1-fx.t/HERO_DAMAGE_NUMBER_LIFE)*24);
 const gaugeTop=(hero,top,badges)=>Math.max(top,hero.y-(badges.length?115:96));
 const deathAlpha=p=>Math.max(.64,1-Math.max(0,p-.7)*1.05);
 function draw(ctx,run,frame){
  const t=run.ar35Active;if(!Number.isInteger(t)||t<1||t>6)return;
  const hero=run.hero, death=window.__arEndPresentation;
  const dead=hero.hp<=0;if(dead&&death?.kind!=='hero')return;
  if(run.scene==='COMBAT'&&run.c17Motion&&Math.abs(Math.cos(run.c17Motion.angle))>=Math.SQRT1_2)return;
  const facing=!dead&&hero.attackAnim>0?hero.attackFacing:hero.moveFacing;
  const angle=Number.isFinite(facing)?facing:Number.isFinite(hero.facing)?hero.facing:Math.PI/2;
  const target=xDir[rev2FacingIndex(angle)]-32, now=performance.now();
  let s=stateByRun.get(run);
  if(!s||s.room!==run.room){s={from:target,to:target,at:now,room:run.room};stateByRun.set(run,s);}
  let offset=s.from+(s.to-s.from)*clamp((now-s.at)/120,0,1);
  if(target!==s.to){s.from=offset;s.to=target;s.at=now;}
  const x=Math.round(hero.x)+Math.round(offset)-6,y=Math.round(hero.y)-67;
  const {w,h,z,camX,camY,badges}=frame;
  if((x-camX)*z<0||(y-camY)*z<0||(x+13-camX)*z>w||(y+13-camY)*z>h)return;
  const overlaps=(a,b,c,d)=>x<a+c&&x+13>a&&y<b+d&&y+13>b;
  const top=camY+6/z,nums=run.effects.filter(f=>f.type==='heroDamageNumber'&&f.t>0);
  if(run.scene==='COMBAT'&&!dead){
   const barY=gaugeTop(hero,top+(nums.length?25:0),badges);
   if(overlaps(hero.x-28,barY-2,56,22))return;
   if(badges.length){const [left,width]=badgesLayout(ctx,badges,hero.x,camX+4/z,camX+(w-4)/z);if(overlaps(left,barY+21,width,16))return;}
  }
  if(nums.length){
   ctx.save();ctx.font='900 21px system-ui';
   const overlapsDamage=nums.some(f=>{
    const m=ctx.measureText(f.text), dy=damageTop(hero,top,badges.length?19:0,f);
    const hw=Math.max(m.width/2,1)+3;
    return overlaps(hero.x-hw,dy-16,hw*2,32);
   });ctx.restore();if(overlapsDamage)return;
  }
  ctx.save();ctx.filter='none';ctx.imageSmoothingEnabled=false;
  if(dead)ctx.globalAlpha*=deathAlpha(clamp(death.progress,0,1));
  ctx.drawImage(orb[t-1],x,y,13,13);ctx.restore();
 }
 const svg=step=>step?'<img class="ar35-orb" width="26" height="26" alt="" src="'+orb[step-1].toDataURL()+'">':'';
 const ar12NextLabel=(next,n)=>'다음 구체(Lv.'+next+')까지 '+(next-n)+'레벨';
 const locked=(n)=>n>=60?null:(stage(n)+1)*10;
 function panel(){
  const n=total(PROFILE_META.collection), t=stage(n), next=locked(n), prev=t*10;
  return '<section class="ar35-panel" aria-label="수집품 총 레벨"><strong>수집품 총 레벨 '+n+'</strong>'+
   (next?'<progress aria-label="다음 구체까지 진행" value="'+(n-prev)+'" max="10"></progress><small>'+(ar12P2Unit('c')?ar12NextLabel(next,n):'다음 구체까지 Lv.'+(next-n))+'</small><div class="ar35-preview">'+(ar12P2Unit('c')?'<span class="ar12-locked-icon">'+svg(t+1)+'</span>':svg(t+1))+'<span>Lv.'+next+' 구체 · 잠김</span></div>':'<small>이번 구체 6종 모두 해금</small><div class="ar35-preview">'+svg(t)+'<span>Lv.60 구체</span></div>')+'</section>';
 }
 function recap(run){
  if(!Number.isSafeInteger(run.ar35StartTotal))return '';
  const n=total(PROFILE_META.collection), diff=Math.max(0,n-run.ar35StartTotal), next=locked(n);
  return '<p class="ar35-result">수집품 총 레벨 +'+diff+(next&&next-n<=2?' · '+(ar12P2Unit('d')?ar12NextLabel(next,n):'다음 구체까지 Lv.'+(next-n)):'')+'</p>';
 }
 function lobby(){
  const n=total(PROFILE_META.collection), unlock=stage(n), pref=PROFILE_META.ar35;
  const slot=document.getElementById('collectionEquippedStatus');
  if(slot&&pref?.enabled!==false&&unlock)slot.insertAdjacentHTML('beforeend','<span class="ar35-lobby-orb" aria-label="Lv.'+unlock*10+' 구체">'+svg(unlock)+'<span>Lv.'+unlock*10+' 구체</span></span>');
  if(!unlock||unlock<=(pref?.seenPopup||0))return;
  queueMicrotask(()=>{
   if(RUN.scene!=='TITLE'||currentDialog||$('overlay'))return;
   const current=stage(total(PROFILE_META.collection));
   if(current<=(PROFILE_META.ar35?.seenPopup||0))return;
   currentDialog='ar35Unlock';
   $('app').insertAdjacentHTML('beforeend',overlayHtml('새 구체 해금','<div class="ar35-preview">'+svg(current)+'<strong>수집품 총 레벨 '+current*10+' 보상</strong></div>'+(ar12P2Unit('e')?'<p class="ar12-unlock-copy">로비에는 바로, <span>전투에는 다음 원정부터 적용돼요.</span></p>':'<p>로비에는 바로 표시되고 전투에는 다음 원정부터 적용돼요.</p>')+'','<button id="ar35Confirm" class="accent" type="button">확인</button>'));
   $('ar35Confirm').focus();
   $('ar35Confirm').onclick=()=>{
    const old=PROFILE_META.ar35;PROFILE_META.ar35={...sanitized(old),seenPopup:current};
    if(!save().ok){PROFILE_META.ar35=old;return;}
    closeDialog();$('collectionOpen')?.focus();
   };
  });
 }
 const unread=collection=>stage(total(collection))>(PROFILE_META.ar35?.seenCollection||0);
 function seen(){
  if(!unread(PROFILE_META.collection))return;
  const old=PROFILE_META.ar35;
  PROFILE_META.ar35={...sanitized(old),seenCollection:stage(total(PROFILE_META.collection))};
  if(!save().ok)PROFILE_META.ar35=old;
 }
 function snapshot(run){
  run.ar35StartTotal=total(PROFILE_META.collection);
  run.ar35Active=PROFILE_META.ar35?.enabled===false?0:stage(run.ar35StartTotal);
 }
 return {draw,damageTop,gaugeTop,badgesLayout,deathAlpha,panel,recap,lobby,unread,seen,snapshot,sanitized};
})();

initialize();

// AR-40: new entries to rooms 4/13 only; never introduce an obstacle into a run already in the room.
const AR40=(()=>{
 const R=9,EPS=1e-8;
 const SHELF={x:448,y:464,w:64,h:32},PILLARS={x:432,y:464,w:96,h:32};
 const HALVES=[{x:432,y:464,w:32,h:32},{x:496,y:464,w:32,h:32}];
 const active=r=>(r.room===3||r.room===12)&&r.ar40Room===r.room;
 const box=r=>r.room===3?SHELF:PILLARS;
 const halves=()=>HALVES;
  const clip=(o,d,lo,hi)=>Math.abs(d)<EPS?(o>=lo-EPS&&o<=hi+EPS?[-Infinity,Infinity]:null):[(lo-o)/d,(hi-o)/d].sort((a,b)=>a-b);
 function slab(x,y,dx,dy,L,l,t,r,b){
  const u=clip(x,dx,l,r),v=clip(y,dy,t,b);if(!u||!v)return Infinity;
  const a=Math.max(0,u[0],v[0]),z=Math.min(L,u[1],v[1]);return a<=z+EPS?a:Infinity;
 }
 function circle(x,y,dx,dy,L,cx,cy,r){
  const a=cx-x,b=cy-y,d=a*dx+b*dy,k=r*r-(a*dy-b*dx)**2;
  if(k< -EPS)return Infinity;const h=Math.sqrt(Math.max(0,k));
  const g=Math.max(0,d-h);return d+h>=-EPS&&g<=L+EPS?g:Infinity;
 }
 function hitBox(x,y,dx,dy,L,b){
  const a=b.x,c=b.y,z=a+b.w,q=c+b.h;
  const d=Math.min(slab(x,y,dx,dy,L,a-R,c,z+R,q),slab(x,y,dx,dy,L,a,c-R,z,q+R),
    ...[[a,c],[z,c],[a,q],[z,q]].map(([u,v])=>circle(x,y,dx,dy,L,u,v,R)));
  if(!Number.isFinite(d))return null;
  const cx=x+dx*d,cy=y+dy*d;
  return {d,cx,cy,x:clamp(cx,a,z),y:clamp(cy,c,q)};
 }

 function trace(run,x,y,dx,dy,L){
  let best=null;
  for(const b of run.room===3?[SHELF]:HALVES){
   const h=hitBox(x,y,dx,dy,L,b);
   if(h&&(!best||h.d<best.d))best=h;
  }
  return best;
 }
 function impact(run,h){run.effects.push({type:'ar40Impact',x:h.x,y:h.y,t:.1,life:.1});}
 const nativeStart=startRoom;
 startRoom=function(run,idx){
  nativeStart(run,idx);
  delete run.ar40Room;
  if(idx!==3&&idx!==12)return;
  if(run.r11DevMode||run.r12Prototype)return;
  run.ar40Room=idx;
  // The previously fixed arena-center spawn is inside both new obstacles.
  const y=box(run).y+box(run).h+16;
  run.hero.y=run.hero.safeY=run.hero.navY=y;
 };
 const nativeImp=impAI;
 impAI=function(run,e,dt){
  if(!active(run)||!IMP_REV2_VISUAL.impType(e.type))return nativeImp(run,e,dt);
  if(e.windup>0&&e.ar40Aim){
   e.attackCd-=dt;
   e.windup-=dt;
   if(e.windup<=0){
    const a=e.ar40Aim,c=enemyConfig(run,e.type);
    run.projectiles.push({x:a.x,y:a.y,vx:a.dx*c.projectileSpeed,vy:a.dy*c.projectileSpeed,
      radius:9,damage:c.damage,t:3.5,type:'impBolt',ar40Remaining:a.L});
    run.effects.push({x:e.x,y:e.y,t:.18,life:.18,type:'impCastRelease'});
    delete e.ar40Aim;
   }
   return;
  }
  const ready=e.windup<=0;
  nativeImp(run,e,dt);
  if(!ready||e.windup<=0)return;
  const a=Math.atan2(run.hero.y-e.y,run.hero.x-e.x),dx=Math.cos(a),dy=Math.sin(a);
  const c=enemyConfig(run,e.type);
  const L=Math.min(c.projectileSpeed*3.5,dx>0?(896-e.x)/dx:dx<0?(64-e.x)/dx:Infinity,
      dy>0?(896-e.y)/dy:dy<0?(64-e.y)/dy:Infinity);
  const hit=trace(run,e.x,e.y,dx,dy,L);
  e.ar40Aim={x:e.x,y:e.y,dx,dy,L,ex:hit?.x??e.x+dx*L,ey:hit?.y??e.y+dy*L,blocked:!!hit};
 };
 function stepImp(run,p,dt){
  if(p.type!=='impBolt'||!Number.isFinite(p.ar40Remaining))return false;
  const speed=Math.hypot(p.vx,p.vy),dx=p.vx/speed,dy=p.vy/speed;
  const L=Math.min(p.ar40Remaining,speed*dt),wall=trace(run,p.x,p.y,dx,dy,L);
  const nx=p.x+dx*L,ny=p.y+dy*L;
  const hit=Math.hypot(run.hero.x-nx,run.hero.y-ny)<=p.radius+12;
  if(wall&&(!hit||wall.d<=circle(p.x,p.y,dx,dy,L,run.hero.x,run.hero.y,p.radius+12)+EPS)){
   impact(run,wall);p.t=0;return true;
  }
  p.x=nx;p.y=ny;p.ar40Remaining-=L;p.t-=dt;
  if(hit){
   if(hurtHero(run,p.damage,'impBolt'))run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'impImpact'});
   p.t=0;
  }
  if(p.ar40Remaining<=EPS)p.t=0;
  return true;
 }
 const nativeLaunch=launchRangedArrow;
 launchRangedArrow=function(run,p,spec){
  if(!active(run)||spec.index!==0||spec.grade!==2)return nativeLaunch(run,p,spec);
  const first=run.pendingStrikes.length;
  const target=p.kind==='primary'?targetEnemies(run).find(e=>e.id===p.targetId):rangedTarget(run,spec,p.targetId);
  nativeLaunch(run,p,spec);
  if(!target)return;
  const list=run.pendingStrikes.slice(first).filter(b=>b.type==='collectionBolt');
  const aim=Math.atan2(target.y-run.hero.y,target.x-run.hero.x);
  for(const [i,b] of list.entries()){
   const a=aim+([0,-RANGED_SPREAD,RANGED_SPREAD][i]??0);
   Object.assign(b,{x:run.hero.x,y:run.hero.y,vx:Math.cos(a),vy:Math.sin(a),remaining:rangedReach(run,spec)});
  }
 };
 const nativeAdvance=advanceRangedBolt;
 advanceRangedBolt=function(run,p,dt){
  if(!active(run))return nativeAdvance(run,p,dt);
  const L=Math.min(p.remaining,RANGED_BOLT_SPEED*dt),wall=trace(run,p.x,p.y,p.vx,p.vy,L);
  if(!wall)return nativeAdvance(run,p,dt);
  for(const e of targetEnemies(run)){
   const d=circle(p.x,p.y,p.vx,p.vy,L,e.x,e.y,e.radius||8);
   if(d<wall.d-EPS)return nativeAdvance(run,p,dt);
  }
  impact(run,wall);return false;
 };
 function draw(ctx,run){
  if(!active(run))return;
  const BOX=box(run),{x,y,w,h}=BOX;
  ctx.save();
  if(run.room===3){
     const front=y+h-21;
   ctx.fillStyle='#100e1b';ctx.fillRect(x,y,w,h);
   ctx.fillStyle='#5a4b6d';ctx.fillRect(x+1,y+1,w-2,5);
   ctx.fillStyle='#30283d';ctx.fillRect(x+1,y+6,w-2,h-7);
   ctx.fillStyle='#211b2e';ctx.fillRect(x+4,front+2,w-8,16);
   for(let j=0;j<2;j++){
    const left=x+6+28*j;
    for(let i=0;i<6;i++){ctx.fillStyle=['#41364e','#544458','#4d4262','#544957','#6b5545','#47384a'][i];const height=7+(i*7%7)+(i%3)*2;ctx.fillRect(left+4*i,y+h-5-height,3,height);}
   }
   ctx.fillStyle='#654e69';ctx.fillRect(x+30,front,3,h-12);ctx.fillStyle='#52445e';ctx.fillRect(x+2,y+h-4,w-4,2);
  }else{
     // Two solid stone feet, and a low, separately traversable-by-bolts rubble bed.
   const poly=(shape,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...shape[0]);for(const point of shape.slice(1))ctx.lineTo(...point);ctx.closePath();ctx.fill();};
   for(const [i,b] of halves().entries()){
     const {x,y,w,h}=b;
     ctx.fillStyle='#202433';ctx.fillRect(x,y,w,h);
     poly([[x,y],[x+w-5,y],[x+w,y+4],[x+w,y+15],[x+4,y+15],[x,y+10]],'#494855');
     poly([[x+3,y+15],[x+w-4,y+15],[x+w-4,y+h],[x+3,y+h],[x,y+h-4],[x,y+17]],'#363748');
     const q=i?x:x+w-4;
     poly([[q,y+4],[q+4,y+6],[q+4,y+h],[q,y+h-1]],'#292a38');
     poly([[x+5,y+4],[x+w-9,y+3],[x+w-12,y+6],[x+5,y+8]],'#55505e');
     ctx.fillStyle='#272939';ctx.fillRect(x+6,y+21,w-12,1);ctx.fillRect(x+10,y+22,1,5);
   }
   for(const [dx,dy] of [[3,20],[13,22],[24,20],[7,27],[20,27]]){
     const a=x+32+dx,b=y+dy;
     poly([[a,b+2],[a+2,b],[a+6,b+1],[a+8,b+4],[a+1,b+5]],'#323240');
     ctx.fillStyle='#43414c';ctx.fillRect(a+2,b+1,3,1);
   }
  }
  for(const e of run.enemies){
   const a=e.ar40Aim;if(!a||e.dead||e.windup<=0)continue;
   ctx.strokeStyle='#ff7f9b';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.ex,a.ey);ctx.stroke();ctx.setLineDash([]);
   if(a.blocked){ctx.fillStyle='#e77d96';ctx.fillRect(a.ex-2,a.ey-2,4,4);}
  }
  for(const f of run.effects)if(f.type==='ar40Impact'&&f.t>0){
   ctx.fillStyle='#bc886f';ctx.fillRect(f.x-3,f.y-1,6,2);ctx.fillRect(f.x-1,f.y-3,2,6);
  }
  ctx.restore();
 }
 return {active,box,trace,stepImp,draw};
})();

