
// AUTO ROGUE v0.3 REV2 — combat/card numbers retained from v0.2 REV1; REV2 controls/visuals and forward 100-degree sword geometry changed.
const CHAPTERS = Object.freeze([
 {chapterId:1,name:'폐허의 심연',startRoom:1,endRoom:6,enabled:true},
 {chapterId:2,name:'오염의 군락',startRoom:7,endRoom:12,enabled:false,testRoom:9},
 {chapterId:3,name:'심화 · 폐허의 심연',startRoom:13,endRoom:18,enabled:false},
 {chapterId:4,name:'미공개',startRoom:19,endRoom:24,enabled:false}
]);
const FINISHER_CARDS=[
 {id:'C25',name:'폭풍참',desc:'9번째 베기에 전방 110° 참격 5회 · 타당 기본 피해의 77%',group:'sword',icon:'⚔',requiresAll:['C01','C02','C03']},
 {id:'C26',name:'천둥 일격',desc:'7번째 번개가 첫 대상에게 기본 번개 피해의 270% 추가 낙뢰',group:'lightning',icon:'⚡',requiresAll:['C04','C05','C06']},
 {id:'C27',name:'화염 분출',desc:'7번째 화염의 즉시 피해 170% · 공격 각도 1.3배',group:'flame',icon:'🔥',requiresAll:['C07','C08','C09']},
 {id:'C28',name:'불굴의 분노',desc:'HP 30% 이하 · 공격력 +200%, 피해 감소 +5%p, 이동속도 +15%, 재사용 10% 단축, 치명타 확률 +5%p·피해 +15%p · 분노 화염 80, 분출 96',group:'common',icon:'♦',requiresAll:['C10','C11','C12']}
].map(card=>({...card,tier:2,kind:'tier2',tag:card.group==='common'?'공용':card.name}));
const CONFIG = Object.freeze({
  chapters:CHAPTERS,
  chapter2:{plannedRooms:[7,8,9,10,11,12],playableRooms:[7,8,9],entryRoomIndex:6,publicEndRoomIndex:8},
  saveKey:'auto_rogue_run_v01', schemaVersion:3,
  world:960,border:64,tick:1/60,roomLimit:90,
  player:{hp:100,speed:120,invuln:.65,range:78},
  foes:{
    SLIME_R1:{name:'슬라임',hp:22,damage:4,speed:45,interval:1.4,windup:.14,radius:15,range:28},
    BAT_R1:{name:'박쥐',hp:14,damage:3,speed:70,interval:1.6,windup:.12,radius:13,range:28},
    SKELETON_R2:{name:'망령 전사',hp:44,damage:8,speed:55,interval:1.7,windup:.35,radius:16,range:31},
    BAT_R2:{name:'동굴 박쥐',hp:18,damage:4,speed:75,interval:1.6,windup:.12,radius:13,range:28},
    ELITE_OGRE:{name:'정예 오우거',hp:210,damage:13,speed:45,interval:2.4,windup:.35,radius:27,range:43},
    BOSS_WATCHER:{name:'심연 감시자',hp:720,damage:0,speed:50,interval:99,windup:0,radius:37,range:0},
    SUMMON_SLIME:{name:'소환 슬라임',hp:20,damage:3,speed:50,interval:1.5,windup:.14,radius:14,range:27},
    SKELETON_R4:{name:'망령 전사',hp:54,damage:8,speed:55,interval:1.7,windup:.35,radius:16,range:31},
    BAT_R4:{name:'심연 박쥐',hp:23,damage:4,speed:75,interval:1.6,windup:.12,radius:13,range:28},
    IMP_R4:{name:'균열 임프',hp:36,damage:6,speed:85,interval:2.2,windup:.7,radius:14,range:270,projectileSpeed:155},
    SKELETON_R5:{name:'망령 전사',hp:62,damage:8,speed:55,interval:1.7,windup:.35,radius:16,range:31},
    BAT_R5:{name:'박쥐',hp:26,damage:4,speed:75,interval:1.6,windup:.12,radius:13,range:28},
    IMP_R5:{name:'균열 임프',hp:42,damage:7,speed:90,interval:2.0,windup:.7,radius:14,range:270,projectileSpeed:165},
    ELITE_OGRE_R5:{name:'오염 집행자',hp:320,damage:13,speed:45,interval:2.4,windup:.35,radius:27,range:43},
    VOID_LORD:{name:'공허 군주',hp:1100,damage:10,speed:42,interval:2.4,windup:.35,radius:44,range:55},
    SPORELING_R7:{name:'포자충',hp:48,damage:6,speed:65,interval:1.55,windup:.18,radius:15,range:29},
    FUNGAL_GUARD_R7:{name:'균사 수호체',hp:105,damage:10,speed:44,interval:2.15,windup:.42,radius:23,range:38},
    SUMMON_IMP:{name:'소환 임프',hp:36,damage:6,speed:85,interval:2.2,windup:.7,radius:14,range:270,projectileSpeed:155},
    // ROOM08 values below are explicitly PROVISIONAL (design REV2 proposal, not approved balance).
    ROOT_HUNTER_R8:{name:'뿌리 사냥꾼',hp:62,damage:8,speed:93,interval:1.65,windup:.25,radius:17,range:31},
    FUNGAL_SENTRY_R8:{name:'균사 포탑',hp:85,damage:7,speed:0,interval:2.35,windup:.65,radius:21,range:260,projectileSpeed:170},
    RIFT_BREAKER_R8:{name:'균열 파쇄수',hp:155,damage:13,speed:50,interval:3,windup:.7,radius:25,range:38,dashSpeed:200,dashDistance:140,dashRecover:.4,dashMin:50,dashMax:190},
    // ROOM09: REV2 proposal ONLY; no original ROOM09 code or final full sprite pack supplied.
    MYCO_WEAVER_R9:{name:'균핵 직조자',hp:1688,damage:0,speed:0,interval:4.3,windup:0,radius:44,range:0}
  },
  rooms:[
    {name:'폐허 입구',subtitle:'잠든 폐허의 첫 번째 관문',waves:[{at:0,SLIME_R1:6,BAT_R1:3},{at:18,SLIME_R1:4,BAT_R1:2},{at:36,SLIME_R1:4,BAT_R1:1}],scheduled:20},
    {name:'오염된 회랑',subtitle:'균열 아래의 정예 추격자',waves:[{at:0,SKELETON_R2:4,BAT_R2:3},{at:15,SKELETON_R2:2,BAT_R2:3},{at:30,SKELETON_R2:2,BAT_R2:2,ELITE_OGRE:1}],scheduled:17},
    {name:'심연 제단',subtitle:'심연 감시자 · 중간 보스',waves:[{at:0,BOSS_WATCHER:1}],scheduled:1},
    {name:'망각의 서고',subtitle:'푸른 촛불과 붕괴된 서가',waves:[{at:0,SKELETON_R4:4,BAT_R4:2,IMP_R4:2},{at:20,SKELETON_R4:3,BAT_R4:2,IMP_R4:2},{at:40,SKELETON_R4:3,BAT_R4:2,IMP_R4:2}],scheduled:22},
    {name:'균열 감옥',subtitle:'검은 철창과 불타는 균열',waves:[{at:0,SKELETON_R5:3,IMP_R5:3,BAT_R5:1},{at:18,SKELETON_R5:3,IMP_R5:3,BAT_R5:1},{at:36,SKELETON_R5:2,IMP_R5:2,ELITE_OGRE_R5:1}],scheduled:19},
    {name:'공허의 심장',subtitle:'공허 군주 · 최종 보스',waves:[{at:0,VOID_LORD:1}],scheduled:1},
    {name:'오염의 군락',subtitle:'챕터 2 · 7룸 단독 전투 테스트',chapter:2,testRoom:true,timerLimit:90,waves:[{at:0,SPORELING_R7:4,FUNGAL_GUARD_R7:2},{at:20,SPORELING_R7:4,FUNGAL_GUARD_R7:2},{at:40,SPORELING_R7:3,FUNGAL_GUARD_R7:2}],scheduled:17},
    // ROOM08: three waves x 9 are approved. Composition and 0/20/40s times are balance-proposal values.
    {name:'뿌리 침식 회랑',subtitle:'챕터 2 · 8룸 개발 테스트 (밸런스 제안값)',chapter:2,testRoom:true,timerLimit:90,
     waves:[{at:0,ROOT_HUNTER_R8:6,FUNGAL_SENTRY_R8:3},{at:20,ROOT_HUNTER_R8:5,FUNGAL_SENTRY_R8:3,RIFT_BREAKER_R8:1},{at:40,ROOT_HUNTER_R8:4,FUNGAL_SENTRY_R8:3,RIFT_BREAKER_R8:2}],scheduled:27},
    // ROOM09 stand-alone development stage; same 90-second limit, no room10.
    {name:'균핵 직조실',subtitle:'챕터 2 · 9룸 보스 개발 테스트 (REV5)',chapter:2,testRoom:true,timerLimit:90,
     waves:[{at:0,MYCO_WEAVER_R9:1}],scheduled:1}
  ],
  weapons:{sword:{name:'회전검',cooldown:2,damage:18,radius:78,targets:3},lightning:{name:'번개 구체',cooldown:3.2,damage:14,chains:2,chainRadius:115},flame:{name:'화염 파동',cooldown:4.5,damage:28,distance:110,angle:Math.PI/2,dot:4,dotDuration:3}},
  cards:[
    {id:'C01',name:'강화 회전검',tag:'회전검',desc:'회전검 피해 +40%',requires:'sword'},
    {id:'C02',name:'확장 날',tag:'회전검',desc:'전방 베기 사거리 +25%',requires:'sword'},
    {id:'C03',name:'이중 회전',tag:'회전검',desc:'0.25초 뒤 60% 추가타',requires:'sword'},
    {id:'C04',name:'번개 구체 획득',tag:'새로운 무기',desc:'주변 적 2명 연쇄 공격',requires:'!lightning'},
    {id:'C05',name:'전류 증폭',tag:'번개',desc:'번개 피해 +35%',requires:'lightning'},
    {id:'C06',name:'연쇄 확산',tag:'번개',desc:'연쇄 대상 +2명',requires:'lightning'},
    {id:'C07',name:'화염 파동 획득',tag:'새로운 무기',desc:'전방 화염과 지속 연소',requires:'!flame'},
    {id:'C08',name:'화염 압축',tag:'화염',desc:'즉시 피해 +50%',requires:'flame'},
    {id:'C09',name:'장기 연소',tag:'화염',desc:'연소 지속시간 +2초',requires:'flame'},
    {id:'C10',name:'급속 회복',tag:'공용',desc:'최대 HP +20 · HP +20'},
    {id:'C11',name:'경량 갑주',tag:'공용',desc:'받는 피해 -15%'},
    {id:'C12',name:'신속한 발',tag:'공용',desc:'이동속도 +15%'},
    {"id":"C13","name":"회전 안정","tag":"회전검","desc":"회전검 공격 주기 -8% · 공격력 +5%","tier":1,"group":"sword","requiresAll":["C01","C02","C03"]},
    {"id":"C14","name":"전도 개선","tag":"번개","desc":"연쇄 탐색 거리 +15% · 공격력 +10%","tier":1,"group":"lightning","requiresAll":["C04","C05","C06"]},
    {"id":"C15","name":"잔열 강화","tag":"화염","desc":"연소 피해 +25%","tier":1,"group":"flame","requiresAll":["C07","C08","C09"]},
    {"id":"C16","name":"방어 균형","tag":"공용","desc":"받는 피해 추가 -15%","tier":1,"group":"common","requiresAll":["C10","C11","C12"]},
    {"id":"C17","name":"검풍 방출","desc":"회전검 기본 공격 3회마다 검기 1발 · 검기 피해 60%","tier":1,"group":"sword","requiresAll":["C01","C02","C03"],"tag":"회전검"},
    {"id":"C18","name":"균열 절단","desc":"정예·보스 대상 회전검 피해 +20%","tier":1,"group":"sword","requiresAll":["C01","C02","C03"],"tag":"회전검"},
    {"id":"C19","name":"잔류 전하","desc":"번개 적중 시 5초 표식 · 다음 번개 또는 희귀 감전탄 피해 +20%","tier":1,"group":"lightning","requiresAll":["C04","C05","C06"],"tag":"번개"},
    {"id":"C20","name":"분열 낙뢰","desc":"마지막 연쇄 타격 시 주변 적 1명 추가 · 기존 피해 50%","tier":1,"group":"lightning","requiresAll":["C04","C05","C06"],"tag":"번개"},
    {"id":"C21","name":"화염 장벽","desc":"화염 파동 사용 시 전방 2초간 화염 지대 (0.5초마다 기본 피해 10)","tier":1,"group":"flame","requiresAll":["C07","C08","C09"],"tag":"화염"},
    {"id":"C22","name":"폭연","desc":"연소 상태 적 처치 시 범위 폭발 · 화염 즉시 피해의 50%","tier":1,"group":"flame","requiresAll":["C07","C08","C09"],"tag":"화염"},
    {"id":"C23","name":"전투 재생","desc":"적 처치 시 최대 HP의 8% 회복 · 재발동 대기 8초","tier":1,"group":"common","requiresAll":["C10","C11","C12"],"tag":"공용"},
    {"id":"C24","name":"긴급 방벽","desc":"HP 30% 이하에서 피해 1회 방어 · 재사용 30초","tier":1,"group":"common","requiresAll":["C10","C11","C12"],"tag":"공용"},
    ...FINISHER_CARDS
  ]
});

