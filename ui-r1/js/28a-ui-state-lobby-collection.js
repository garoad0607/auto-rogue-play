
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
  return `<div class="collection-card${isNew?' ar44-pending-card':''}" data-ar44-stat="${id}"${isNew?` role="group" aria-label="${label}, 새 수집품 있음"`:''}>${isNew?collectionDetailDot:''}<div><b>${label}</b><strong>${bonus}</strong></div><progress aria-label="${label} 다음 목표 진행률" value="${count-last}" max="${next-last}"></progress><small>누적 ${count} / ${next}회</small></div>`;}).join('');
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
 const body=`<div class="collection-content"><p class="collection-note">보스 처치로 수집 · 다음 새 원정부터 적용</p><div class="collection-tabs">${tabs}</div><div class="collection-scroll" tabindex="0" role="region" aria-label="수집품 목록">${state.tab==='stats'?AR35.panel()+stats:`${conversionComparison(active,key,owned[state.grade])}<div class="collection-families">${families}</div><div class="collection-grades">${grades}</div>${detail}${preview}`}</div></div>`;
 $('app').insertAdjacentHTML('beforeend',overlayHtml('수집품',body,'<button id="collectionClose" class="secondary">로비로</button>'));
 const dialog=$('overlay');
 dialog.classList.add('collection-overlay');
 for(const button of dialog.querySelectorAll('[data-collection-tab],[data-collection-family],[data-collection-grade]')){
  button.onclick=()=>{
   const {collectionTab,collectionFamily,collectionGrade}=button.dataset;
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
const AR57_BUILD="UI 통합 R1";
function titleView(){
 if(!canStartSelectedChapter(selectedChapterStart))selectedChapterStart=0;$('screen').innerHTML=`<main class="center-view"><div class="stars"></div><div class="pretitle">${AR57_BUILD}</div><div class="logo">AUTO<br>ROGUE</div><p class="subline">폐허의 문을 넘어 · 여섯 방 · 처치 경험치로 성장하는 전투</p><div class="start-art new-cover" aria-label="폐허의 탐사자 픽셀아트"><div class="pixel-moon"></div><div class="pillar p1"></div><div class="pillar p2"></div><span class="pixel-hero" aria-hidden="true"></span></div><p class="lead">WASD/방향키 또는 가상 조이스틱으로 이동하세요.<br>공격과 스킬은 가장 가까운 적을 자동 조준합니다.</p><div class="wallet">✦ 심연 결정 <strong data-abyss-balance>${PROFILE_META.abyssCrystal}</strong> </div><div class="chapters" role="group" aria-label="던전 선택">${CONFIG.chapters.map(ch=>{
 const start=ch.startRoom-1;
 const enabled=canStartSelectedChapter(start);
 const status=enabled?'':' · '+(start===6?'6룸 클리어 필요':start===CHAPTER3_START?'12룸 클리어 필요':'미공개');
 return `<button type="button" class="chapter ${enabled?'ready':'locked'}" ${enabled?`data-chapter-start="${start}" aria-pressed="${selectedChapterStart===start}"`:'disabled'}><b>${({1:'1장 폐허의 심연',2:'2장 오염의 군락',3:'3장 심화 · 공허',4:'4장 미공개'})[ch.chapterId]||esc(ch.name)}</b><small>ROOM ${ch.startRoom}–${ch.endRoom}${status}</small></button>`;
}).join('')}</div><button id="start" class="accent mainbtn">원정 시작</button><div class="pv2-lobby-actions"><button id="growthOpen" class="secondary">능력치 강화<span class="growth-available-dot" aria-hidden="true" hidden></span></button><button id="collectionOpen" class="secondary collection-open"${collectionLobbyDotActive()?' aria-label="수집품, 새 수집품 있음"':''}>수집품${collectionLobbyDotActive()?'<span class="collection-unread-dot" aria-hidden="true"></span>':''}</button></div><div id="collectionEquippedStatus" class="last-result">${esc(collectionEquippedLabel())}</div><div class="options ar57-entry"><button id="ar57Lobby" type="button" class="secondary ar57-press">설정</button></div><div class="last-result">${(SAVED_RUN?.history||RUN.history||[]).length?`최근 원정 ${(SAVED_RUN?.history||RUN.history).at(-1).win?'승리':'패배'} · 최고 처치 ${SAVED_RUN?.maxKills||RUN.maxKills||0}마리`:'6개 방 = 1개 챕터 · 강화 6종 · 전투 중 레벨업 · 기기별 자동 저장'}</div></main>`;
 for(const button of $('screen').querySelectorAll('[data-chapter-start]')){
  button.onclick=()=>{
   selectedChapterStart=Number(button.dataset.chapterStart);
   for(const card of $('screen').querySelectorAll('[data-chapter-start]'))
    card.setAttribute('aria-pressed',String(card===button));
   AR60Assets.warm(selectedChapterStart, hasResumableRun()?SAVED_RUN:null);
  };
 }refreshGrowthEntrance();$('collectionOpen').onclick=()=>openCollection();$('growthOpen').onclick=()=>openDialog('growth');$('start').onclick=()=>{pendingNewStartRoom=canStartSelectedChapter(selectedChapterStart)?selectedChapterStart:0;
 if(hasResumableRun())openDialog('expeditionChoice');else {const room=pendingNewStartRoom;AR60Assets.enter($('start'),room,null,()=>{if(!currentDialog&&selectedChapterStart===room)beginNew(room)})}};
 $('ar57Lobby').onclick=()=>openAR57Settings('lobby');AR35.lobby();AR60Assets.warm(selectedChapterStart,hasResumableRun()?SAVED_RUN:null);}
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
