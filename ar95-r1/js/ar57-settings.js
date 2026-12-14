// AR-57: one settings view. Game semantics remain in their original consumers.
function openAR57Settings(origin){
 if((origin==='pause'&&currentDialog!=='pause')||
    (origin==='lobby'&&(currentDialog||RUN.scene!=='TITLE')))return;
 resetMovement();
 closeDialog();
 currentDialog='ar57Settings';
 const rows=[['sound','효과음'],['lowFx','이펙트 약화'],['shake','화면 흔들림']];
 $('app').insertAdjacentHTML('beforeend',`<section id="overlay" class="overlay ar57-overlay" role="dialog" aria-modal="true" aria-labelledby="ar57Heading">
 <div class="modal ar57-modal"><header class="ar57-header"><h2 id="ar57Heading">설정</h2><button type="button" id="ar57Close" class="ar57-press" aria-label="설정 닫기">×</button></header>
 <div class="ar57-list">${rows.map(([key,label])=>`<label class="ar57-row"><span>${label}</span><input id="ar57-${key}" data-ar57-key="${key}" type="checkbox" role="switch" ${RUN.settings[key]?'checked':''}><span class="ar57-switch" aria-hidden="true"></span></label>`).join('')}</div>
 <p class="ar57-version">${esc(AR57_BUILD)}</p></div></section>`);
 const overlay=$('overlay'), close=$('ar57Close'), screen=$('screen');
 // Keep pointer/backdrop behavior local and prevent keyboard focus behind the dialog.
 const wasInert=screen.inert;
 screen.inert=true;
 overlay.ar57OnClose=()=>{screen.inert=wasInert;};
 const leave=()=>{
  closeDialog();
  if(origin==='pause'){openDialog('pause');$('ar57Pause')?.focus({preventScroll:true});}
  else $('ar57Lobby')?.focus({preventScroll:true});
 };
 close.onclick=leave;
 overlay.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();leave();return;}
  if(e.key!=='Tab')return;
  const tab=Array.from(overlay.querySelectorAll('button,input'));
  if((e.shiftKey&&document.activeElement===tab[0])||(!e.shiftKey&&document.activeElement===tab.at(-1))){
   e.preventDefault();(e.shiftKey?tab.at(-1):tab[0]).focus();
  }
 });
 for(const input of overlay.querySelectorAll('[data-ar57-key]')){
  input.onchange=async()=>{
   const accepted=await ar87SaveAction(()=>{
   if(!input.isConnected)return false;
   const key=input.dataset.ar57Key,on=input.checked,before=RUN.settings[key];
   const target=origin==='lobby'&&SAVED_RUN?SAVED_RUN:RUN;
   const targetBefore=target.settings;
   RUN.settings={...RUN.settings,[key]:on};
   if(target!==RUN)target.settings={...target.settings,[key]:on};
   // Saving a pristine TITLE snapshot is valid and is not resumable.
   const lobbySetting=origin==='lobby'&&target!==RUN?{key,value:on}:null;
   if(!storeSave(target,lobbySetting).ok){
    if(target===RUN)RUN.settings=targetBefore;
    else{RUN.settings={...RUN.settings,[key]:before};target.settings=targetBefore;}
    input.checked=!!before;
    flash('설정을 저장할 수 없습니다. 다시 시도해 주세요.');
    return false;
   }
   if(key==='sound'&&on)initializeSound();
   return true;
   });
   if(!accepted&&input.isConnected)input.checked=!!RUN.settings[input.dataset.ar57Key];
  };
 }
 close.focus({preventScroll:true});
}
