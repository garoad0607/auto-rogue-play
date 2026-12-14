// AR-52 A′: use the existing action for explicitly scoped touch buttons.
(()=>{
 const scope='#speed,#build,#pause,#start,#growthOpen,#collectionOpen,[data-hud-skill]';
 const limit2=100;
 const locks=':disabled,[aria-disabled="true"],[aria-busy="true"],[inert],[hidden]';
 let active=null,recent=null;
 const button=e=>e.target instanceof Element?e.target.closest('button'):null;
 const ready=b=>b?.isConnected&&b.matches(scope)&&!b.closest(locks)&&typeof b.onclick==='function';
 const at=(e)=>document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
 const tooFar=(e,t)=>(e.clientX-t.x)**2+(e.clientY-t.y)**2>=limit2;
 const remember=(t,e)=>{if(t) recent={b:t.b,id:t.id,x:e.clientX,y:e.clientY,until:performance.now()+650};};
 document.addEventListener('pointerdown',e=>{
  if(!e.isTrusted)return;
  if(active&&active.id!==e.pointerId){active.invalid=true;return;}
  recent=null;
  const b=button(e);
  if(e.pointerType==='touch'&&e.button===0&&e.isPrimary&&ready(b))
   active={b,id:e.pointerId,x:e.clientX,y:e.clientY,invalid:false};
 },true);
 document.addEventListener('pointermove',e=>{
  if(e.isTrusted&&active?.id===e.pointerId&&tooFar(e,active))active.invalid=true;
 },true);
 document.addEventListener('pointercancel',e=>{
  if(e.isTrusted&&active?.id===e.pointerId){remember(active,e);active=null;}
 },true);
 document.addEventListener('pointerup',e=>{
  if(!e.isTrusted||active?.id!==e.pointerId)return;
  const t=active;
  active=null;
  remember(t,e);
  if(t.invalid||tooFar(e,t)||!ready(t.b)||at(e)!==t.b)return;
  // All scoped actions are ordinary callbacks, with no browser default to mimic.
  t.b.onclick.call(t.b,e);
 },true);
 document.addEventListener('click',e=>{
  if(!e.isTrusted||!recent||performance.now()>recent.until)return;
  // WebKit can label a touch compatibility click as "mouse".
  // A genuine mouse/pen pointerdown clears this record; keyboard/AT clicks stay native.
  if(e.detail===0)return;
  // A newly opened overlay can receive this same tap's compatibility click.
  // Never let it activate the new control under the release point.
  const sameContact=e.pointerType==='touch'&&e.pointerId===recent.id;
  const closeToRelease=(e.clientX-recent.x)**2+(e.clientY-recent.y)**2<=24**2;
  if(button(e)!==recent.b&&!sameContact&&!closeToRelease)return;
  recent=null;
  e.preventDefault();
  e.stopImmediatePropagation();
 },true);
 window.addEventListener('blur',()=>{active=null;recent=null;});
})();
