const AR83UI=(()=>{
 const tier=['기본','상급','필살'];
 const cache=new Map();
 let detail=null, previousRun=null, recent=null, draft=[], notice='', applying=false;
 document.addEventListener('pointerdown',()=>{recent=null},true);
 document.addEventListener('click',ev=>{
  if(!recent||!ev.detail||performance.now()-recent.t>650||Math.hypot(ev.clientX-recent.x,ev.clientY-recent.y)>24)return;
  ev.preventDefault();ev.stopImmediatePropagation();recent=null;
 },true);
 const data=(run,id)=>runCardData(run,id)||cardData(id);
 const name=(run,r)=>r.col===0&&r.tier===0?(conversionDevSpec(run)?.label||'회전검'):data(run,r.ids[0]).name;
 const iconFamilies=['sword','lightning','flame','common'];
 const conversionFamilies=['ranged','ranged-magic','melee-magic','hybrid'];
 const iconHash={"common-advanced":"b46557fb33e807a1","common-base":"6ae7f9d198526f25","common-ultimate":"959bab8640d3f0bf","flame-advanced":"39a1ec096e8c6553","flame-base":"9bf9821255b2bd43","flame-ultimate":"9e64eb73a92d5005","hybrid-advanced":"bd5297a743a27def","hybrid-base":"4da1f2f187973cba","hybrid-ultimate":"ca5083f40cc0e8cf","lightning-advanced":"2e43957295f906c4","lightning-base":"7db2e0cb3df40253","lightning-ultimate":"ced94724ba2fbcca","melee-magic-advanced":"0395e9a0bfc99319","melee-magic-base":"26f4ae248e25612a","melee-magic-ultimate":"e42046688dbcd103","ranged-advanced":"27523a0a099fe074","ranged-base":"e9ecb6157e9db88c","ranged-magic-advanced":"e27f9879730adfda","ranged-magic-base":"70ba926272da3efe","ranged-magic-ultimate":"7583dceca0b55af4","ranged-ultimate":"696677f328bba336","sword-advanced":"8018f5b319d712c1","sword-base":"73c2f79f4ffd59f0","sword-ultimate":"a12e45c25293786c"};
const iconSrc=key=>'./assets/ar84/'+key+'.webp?v='+iconHash[key];
 const iconStages=['base','advanced','ultimate'];
 function icon(run,r) {
  if(Number.isInteger(r.tier)&&iconStages[r.tier]){
   const conversion=r.col===0?conversionDevSpec(run):null;
   const family=conversion?conversionFamilies[conversion.index]:iconFamilies[r.col];
   const key=family+'-'+iconStages[r.tier];
   return '<img src="'+iconSrc(key)+'" class="ar84-icon" data-ar84-icon="'+key+'" width="64" height="64" alt="" aria-hidden="true">';
  }
  return '<canvas width="64" height="64" data-ar83-icon="'+r.ids[0]+'" aria-hidden="true"></canvas>';
 }
 function paint(run,node){
  const id=node.dataset.ar83Icon, svg=pv2CardGlyph(data(run,id)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" shape-rendering="crispEdges" ');
  if(!cache.has(svg)){
   cache.set(svg,new Promise((done,fail)=>{
    const im=new Image();im.onload=()=>{const low=document.createElement('canvas');low.width=low.height=16;const ctx=low.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(im,0,0,16,16);done(low);};im.onerror=fail;im.src='data:image/svg+xml,'+encodeURIComponent(svg);
   }));
  }
  cache.get(svg).then(low=>{const ctx=node.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(low,0,0,64,64);node.dataset.ready='1';}).catch(()=>{node.dataset.ready='0';});
 }
 function tile(run,r,key,title,active,count) {
  const cls=(r.col===3?' passive':'')+(r.locked?' locked':'')+(r.master?' master':'');
  const shortName=title.split(' · ')[0].replace(/ 획득$/,'');
  const pad=r.locked?'<span class="ar83-lock" role="img" aria-label="잠김"></span>':active?'<span class="ar83-dot" aria-hidden="true"></span>':'';
  return '<div class="ar83-node'+cls+'"><button type="button" class="ar83-button" data-detail="'+key+'" aria-label="'+esc(title)+'"><span class="ar83-art">'+icon(run,r)+pad+(count?'<span class="ar85-draft-badge">+'+count+'</span>':'')+'</span><span class="ar83-name">'+esc(shortName)+'</span><span class="ar83-rank">'+(r.master?'MASTER <i aria-hidden="true">★</i>':('Lv '+(r.locked?0:r.level)))+'</span></button>'+(active?'<button type="button" class="ar83-plus" data-node="'+key+'" data-spend="'+r.next+'" aria-label="'+esc(title)+' 강화"><span>+</span></button>':'')+'</div>';
 }
 function render(source){
  const fresh=previousRun!==source;
  if(fresh){previousRun=source;draft=[];detail=null;notice='';applying=false;}
  const state=AR85Draft.replay(source,draft),run=state.preview;
  const grid=AR83V2.rows(run),legal=run.pendingLevelUps>0?state.legal:[], extra=grid.some(r=>state.legal.includes(r.next))?[]:state.legal;
  const first=grid.find(r=>legal.includes(r.next));
  if(!detail)detail=first?first.col+':'+first.tier:extra[0]||'0:0';
  const num=ids=>draft.filter(id=>ids.includes(id)).length;
  const key=r=>r.col+':'+r.tier;
  const fallbackRows=['F01','F02','F03'].filter(id=>extra.includes(id)||draft.includes(id));
  const makeFallback=id=>({ids:[id],next:id,col:3,level:run.fallbackCardRanks[id]||0});
  const rows=tier.map((label,i)=>'<section><h2>'+label+'</h2><div class="ar83-grid">'+grid.filter(r=>r.tier===i).map(r=>tile(run,r,key(r),name(run,r),legal.includes(r.next),num(r.ids))).join('')+'</div>'+(i<2?'<div class="ar83-grid ar83-connect">'+grid.filter(r=>r.tier===i+1).map(r=>'<i class="'+(r.locked?'locked':'')+'"></i>').join('')+'</div>':'')+'</section>');
  if(fallbackRows.length)rows.push('<section><h2>보충</h2><div class="ar83-grid">'+fallbackRows.map(id=>tile(run,makeFallback(id),id,cardData(id).name,legal.includes(id),num([id]))).join('')+'</div></section>');
  const host=$('screen');
  const previous=fresh?0:host.querySelector('.ar83-tree')?.scrollTop||0;
  const sp=run.pendingLevelUps;
  const label=state.confirmable?(sp?'확인 (남은 SP '+sp+' 소멸)':'확인'):'확인 (SP '+sp+' 남음)';
  host.innerHTML='<main class="ar83-v2 ar85"><header><strong>스킬 선택</strong><output aria-label="남은 스킬 포인트 '+sp+'">SP '+sp+'</output></header><div class="ar83-tree" aria-label="스킬 트리">'+rows.join('')+'</div><footer></footer><div class="ar85-bar"><button data-confirm type="button" aria-disabled="'+(!state.confirmable)+'">'+label+'</button></div></main>';
  const root=host.querySelector('.ar85'), scroll=root.querySelector('.ar83-tree'), info=root.querySelector('footer');
  root.querySelectorAll('canvas[data-ar83-icon]').forEach(node=>paint(run,node));
  const fallback=id=>fallbackRows.includes(id)?makeFallback(id):null;
  function removeMessage(rem,selected){
   if(rem.why==='tier1'||rem.why==='tier2'){
    const dependent=grid.find(r=>r.ids.includes(rem.id));
    if(dependent)return '먼저 '+name(run,dependent)+'을 빼 주세요';
   }
   if(rem.why==='points'){
    const recent=[...draft].reverse().find(id=>!selected.ids.includes(id));
    const row=grid.find(r=>r.ids.includes(recent));
    if(recent)return '보너스 SP로 찍은 칸이 있어요. 먼저 '+(row?name(run,row):cardData(recent).name)+'을 빼 주세요';
   }
   return rem.message;
  }
  function selected(){return grid.find(r=>key(r)===detail)||fallback(detail);}
  function show(){
   const r=selected(),card=r&&data(run,r.ids[0]);
   const title=r?(r.tier!==undefined?name(run,r):card.name):'스킬 선택';
   const undo=r&&AR85Draft.remove(source,draft,r.ids);
   const status=notice||(!draft.length?'+로 배분하고 확인을 눌러야 확정돼요':'');
   let html='';
   if(r?.tier!==undefined){
    const effects=r.ids.filter(id=>run.cards.includes(id)).map(id=>data(run,id).desc);
    html=effects.length?'<ul>'+effects.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'<p>'+(r.col===0&&r.tier===0?'기본 공격 보유':'미보유')+'</p>';
    html+=(r.locked?'<p>해금: '+esc(name(run,grid.find(q=>q.col===r.col&&q.tier===r.tier-1)))+' Master</p>':r.next?'<p>다음: '+esc(data(run,r.next).desc)+'</p>':'');
   }else if(r){
    html='<p>누적 '+r.level+'회</p><p>'+esc(card.desc)+'</p>';
   }
   info.innerHTML='<div class="ar85-info-head"><h2>'+esc(title)+'</h2>'+(undo?'<button type="button" data-undo aria-label="임시 레벨 취소" aria-disabled="'+(!undo.ok)+'"><span aria-hidden="true"></span></button>':'')+'</div><div class="ar85-info-body">'+(status?'<p class="ar85-note" role="status">'+esc(status)+'</p>':'')+html+'</div>';
  }
  scroll.scrollTop=previous;
  const firstButton=root.querySelector('[data-spend]');
  if(fresh&&firstButton){const clip=scroll.getBoundingClientRect(),hit=firstButton.getBoundingClientRect();if(hit.bottom>clip.bottom)scroll.scrollTo({top:hit.bottom-clip.bottom+12,behavior:'smooth'});}
  show();
  let ptr=null,cancelAt=0;
  root.addEventListener('pointerdown',ev=>{const b=ev.target.closest('button');if(b&&!b.disabled&&ev.isPrimary!==false)ptr={b,id:ev.pointerId,x:ev.clientX,y:ev.clientY,bad:false};},true);
  root.addEventListener('pointermove',ev=>{if(ptr?.id===ev.pointerId&&Math.hypot(ev.clientX-ptr.x,ev.clientY-ptr.y)>8)ptr.bad=true;},true);
  root.addEventListener('pointercancel',ev=>{if(ptr?.id===ev.pointerId){cancelAt=performance.now();ptr=null;}},true);
  root.addEventListener('pointerup',ev=>{
   if(ptr?.id!==ev.pointerId)return;
   const q=ptr;ptr=null;
   const ok=!q.bad&&Math.hypot(ev.clientX-q.x,ev.clientY-q.y)<=8&&document.elementFromPoint(ev.clientX,ev.clientY)?.closest('button')===q.b;
   if(!ok)cancelAt=performance.now();
   else if(ev.pointerType==='touch'){recent={t:performance.now(),x:ev.clientX,y:ev.clientY};activate(q.b);}
  },true);
  root.addEventListener('click',ev=>{
   const button=ev.target.closest('button');
   if(button&&!button.disabled&&(!ev.detail||performance.now()-cancelAt>=400))activate(button);
  });
  async function activate(button){
   if(RUN!==source||applying||!button.isConnected)return;
   if(button.dataset.detail){detail=button.dataset.detail;notice='';show();return;}
   if(button.dataset.spend){
    const next=[...draft,button.dataset.spend];const out=AR85Draft.replay(source,next);if(!out.ok)return;
    draft=next;detail=button.dataset.node;notice='';render(source);return;
   }
   if(button.hasAttribute('data-undo')){
    const r=selected();const undo=r&&AR85Draft.remove(source,draft,r.ids);if(!undo)return;
    if(!undo.ok){notice=removeMessage(undo,r);show();return;}
    draft=undo.remaining;notice='';render(source);return;
   }
   if(button.hasAttribute('data-confirm')){
    if(!state.confirmable){notice='남은 SP '+sp+'을 모두 배분해 주세요';show();return;}
    applying=true;button.textContent='적용 중…';root.querySelectorAll('button').forEach(b=>b.disabled=true);
    if(await ar87SaveAction(()=>ar85CommitDraft(source,draft))){window.AR100_AUDIO?.cue('upgrade');draft=[];previousRun=null;renderScene(true);}
    else{window.AR100_AUDIO?.cue('failure');applying=false;notice='저장하지 못했어요. 확인을 다시 눌러 주세요';if(!ar87SaveBlocked&&RUN===source)render(source);}
   }
  }
 }
 return {render,iconSrc};
})();

