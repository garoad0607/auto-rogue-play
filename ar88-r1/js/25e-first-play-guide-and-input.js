const AR23_CHOICE='ar23_AB_choice',AR23_GUIDE='ar23_AB_first_guide',AR23_WARN='ar23_AB_first_evade';
// Read legacy choices without rewriting them. A missing choice was the old default (A).
const AR37_DRAG_GUIDE='ar37_screen_drag_guide_v1';
let ar37InputOrigin='new';
try{
 const legacy=localStorage.getItem(AR23_CHOICE);
 if(legacy==='B')ar37InputOrigin='B';
 else if(legacy==='A'||localStorage.getItem(AR23_GUIDE)==='1'||localStorage.getItem(CONFIG.saveKey)||localStorage.getItem(PROFILE_SAVE_KEY))ar37InputOrigin='A';
}catch(_){}
const ar23Runs=new WeakMap();
let ar23Listeners=null;
function ar23Get(run){let s=ar23Runs.get(run);if(!s){s={guide:false,moved:false,movedAt:null,warnUntil:0,resumedRoom:null,dragRoom:null};ar23Runs.set(run,s);}return s;}
function ar23Seen(k){try{return localStorage.getItem(k)==='1'}catch(_){return false}}
function ar23Set(k){try{localStorage.setItem(k,'1')}catch(_){}}
function ar23GuideOn(run){const s=ar23Get(run);return run.room===0 && s.guide && !s.moved && run.roomTimer<3 && !run.awaitingResume;}
function ar23DrawGuide(ctx,run){const s=ar23Get(run),fade=run.room===0&&s.guide&&s.movedAt!==null&&run.roomTimer<3&&!matchMedia('(prefers-reduced-motion:reduce)').matches?Math.max(0,1-(run.roomTimer-s.movedAt)/.14):0;if(!ar23GuideOn(run)&&fade<=0)return;const h=run.hero,a=h.facing;
 ctx.save();ctx.globalAlpha=fade||1;ctx.fillStyle='rgba(100,255,219,.18)';ctx.strokeStyle='rgba(122,255,225,.58)';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.arc(h.x,h.y,swordRadius(run),a-SWORD_HALF_ARC,a+SWORD_HALF_ARC);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function ar23Hud(run){const a=$('arena');if(!a)return;const s=ar23Get(run);let guide=a.querySelector('.ar37-drag-guide');
 const active=s.dragRoom===run.room&&!s.ar61GuideMoved&&run.roomTimer<3&&!run.awaitingResume&&!currentDialog;
 if(active&&!guide){
  const touch=matchMedia('(pointer: coarse)').matches;
  a.insertAdjacentHTML('beforeend','<div role="status" class="ar37-drag-guide"><span>'+(touch?'화면을 드래그해 이동':'WASD/방향키로 이동')+'</span><small>공격은 자동</small></div>');
 }
 if(!active&&guide)guide.remove();
 if(run.room<2&&!ar23Seen(AR23_WARN)&&((run.hazards||[]).length||run.enemies.some(e=>!e.dead&&e.hp>0&&e.windup>0))){
  ar23Set(AR23_WARN);s.warnUntil=run.playtime+1.8;
 }
 let n=a.querySelector('.ar23-evade');const warn=run.room<2&&s.warnUntil>run.playtime;
 if(warn&&!n)a.insertAdjacentHTML('beforeend','<div role="status" class="ar23-evade">붉은 예고선 밖으로 이동해 회피!</div>');
 if(!warn&&n)n.remove();
}
function ar23Synergy(data,run){
 if(run.cardSelectionCount!==0)return '';
 const explicit=data.requiresAll||[];
 const basic={C01:['기본 회전검'],C02:['기본 회전검'],C03:['기본 회전검'],C05:['번개 구체'],C06:['번개 구체'],C08:['화염 파동'],C09:['화염 파동']};
 const labels=explicit.length?explicit.map(id=>AutoRogueRules.CARDS.find(c=>c.id===id)?.name||id):basic[data.id];
 if(!labels)return '';
 return '<span class="ar23-synergy" title="'+esc(labels.join(' · '))+'">시너지 · '+esc(labels.join(' · '))+'</span>';
}
function ar23Stick(){
 const arena=$('arena'),scale=$('ar37DragScale');if(!arena||!scale)return;
 ar23Listeners?.abort();ar23Listeners=new AbortController();const opt={signal:ar23Listeners.signal};
 const state=ar23Get(RUN);
 if(RUN.awaitingResume)state.resumedRoom=RUN.room;
 if(!RUN.awaitingResume&&state.resumedRoom!==RUN.room&&RUN.roomTimer<.15){
  const originalFirst=RUN.room===0&&!ar23Seen(AR23_GUIDE);
  if(originalFirst){state.guide=true;ar23Set(AR23_GUIDE);}
  if(!ar23Seen(AR37_DRAG_GUIDE)&&runIsStartingExpedition(RUN))state.dragRoom=RUN.room;
 }
 let cx=0,cy=0;
 const update=e=>{
  const b=scale.getBoundingClientRect(),radius=Math.max(5,Math.min(b.width,b.height)*.34);
  const dx=e.clientX-cx,dy=e.clientY-cy,dist=Math.hypot(dx,dy);
  const mag=dist<=4?0:Math.min(1,(dist-4)/(radius-4));
  joystickState.x=dist?dx/dist*mag:0;joystickState.y=dist?dy/dist*mag:0;

  syncControls();ar23Hud(RUN);
 };
 arena.addEventListener('pointerdown',e=>{
  if((e.pointerType!=='touch'&&e.pointerType!=='pen'&&(e.pointerType!=='mouse'||e.button!==0||!scale.offsetWidth))||RUN.scene!=='COMBAT'||currentDialog||RUN.awaitingResume||RUN.backgroundPaused||RUN.manualPaused||joystickState.active||!e.isPrimary)return;
  if(e.target.closest('button,a,input,[role="button"]'))return;
  const a=arena.getBoundingClientRect();
  if(e.clientY<a.top||e.clientY>=a.bottom||e.clientX<a.left||e.clientX>=a.right)return;

  cx=e.clientX;cy=e.clientY;
  e.preventDefault();joystickState.active=true;joystickState.id=e.pointerId;arena.setPointerCapture(e.pointerId);update(e);
 },opt);
 arena.addEventListener('pointermove',e=>{if(joystickState.active&&joystickState.id===e.pointerId){e.preventDefault();update(e)}},opt);
 const release=e=>{if(joystickState.id!==e.pointerId)return;if(e.cancelable)e.preventDefault();joystickState.active=false;joystickState.id=null;joystickState.x=0;joystickState.y=0;syncControls();};
 arena.addEventListener('pointerup',release,opt);arena.addEventListener('pointercancel',release,opt);arena.addEventListener('lostpointercapture',release,opt);
 ar23Hud(RUN);
}



function runIsStartingExpedition(run){return run.room===(run.startRoomIndex??0);}
function ar61TrackFirstMovement(run){
 const s=ar23Runs.get(run);
 if(!s||s.dragRoom!==run.room||s.ar61GuideMoved||run.roomTimer>=3||!run.hero.moving||
    run.scene!=='COMBAT'||run.awaitingResume||currentDialog)return;
 // manualHero sets moving from the accepted displacement (after wall/root tests).
 const touchMotion=joystickState.active&&Math.hypot(joystickState.x,joystickState.y)>0;
 const keyboardMotion=[...keyState].some(k=>MOVE_KEYS.has(k));
 if((touchMotion||keyboardMotion)&&Math.hypot(run.controls.x,run.controls.y)>0){
  s.ar61GuideMoved=true;ar23Set(AR37_DRAG_GUIDE);ar23Hud(run);
 }
}
