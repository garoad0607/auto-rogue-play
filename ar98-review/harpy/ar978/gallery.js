(()=>{
 const list=document.querySelector('#list'),only=document.querySelector('#readyOnly'),play=document.querySelector('#play');
 let readyOnly=false,paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const entries=[],plays=new Set();
 function label(tag,text,cl){const p=document.createElement(tag);p.textContent=text;if(cl)p.className=cl;return p;}
 function canvas(parent,w,h,title,wide=false){
  const card=label('div',title,'card'+(wide?' wide':''));parent.append(card);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.setAttribute('role','img');c.setAttribute('aria-label',title);
  card.append(c);const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx;
 }
 function ground(ctx,x,y,w){ctx.fillStyle='#05090f95';ctx.beginPath();ctx.ellipse(x,y+2,w*.32,3.5,0,0,Math.PI*2);ctx.fill();}
 function draw(ctx,im,row,col,cx,cy,size,s){const unit=size/s.logical,N=s.cell*unit;ctx.drawImage(im,col*s.cell,row*s.cell,s.cell,s.cell,cx-s.pivot[0]*unit,cy-s.pivot[1]*unit,N,N);}
 function renderOriginal(ctx,g,img){
  if(!img?.naturalWidth)return;
  const o=g.original,[w,h]=o.frame,k=o.index||0,unit=Math.min(1.25,70/(g.baseWidth||54))*(g.baseWidth||54)/h;
  const dh=h*unit,dw=w*unit;ground(ctx,84,70,dh);
  ctx.drawImage(img,(k%o.cols)*w,Math.floor(k/o.cols)*h,w,h,84-dw/2,70-dh*(o.origin??.88),dw,dh);
 }
 async function fill(entry){
  const g=entry.g,s=AR978Atlas.spec(), box=label('div',null,'layout');
  entry.content.replaceChildren(box);
  const old=canvas(box,168,88,'이전 그림'),fresh=canvas(box,168,88,'새 그림');
  if(g.original){const im=AR978Atlas.file(g.original.file);try{await im.decode();renderOriginal(old,g,im);}catch{old.canvas.replaceWith(label('p','원본 파일 확인 필요','placeholder'));}}
  else old.canvas.replaceWith(label('p','원본 연결 확인 중','placeholder'));
  if(!g.active){
   const incomplete=g.status==='incomplete';
   fresh.canvas.replaceWith(label('p',incomplete?g.reason:'새 시트 제작 전','placeholder'));
   if(incomplete)for(const [i,ref] of (g.drafts||[]).entries()){
    if(!/^review-drafts\/[a-z0-9-]+\.png$/.test(ref))continue;
    const card=label('div','미채택 시안 '+(i+1),'card wide'),im=document.createElement('img');
    im.src=ref;im.alt='미채택 시안 '+(i+1);im.className='draft';im.loading='lazy';card.append(im);box.append(card);
   }
   return;
  }
  const file=g.versions[g.active],raw=AR978Atlas.file(file);try{await raw.decode();}catch{}
  const art=AR978Atlas.atlas(file);if(!art){fresh.canvas.replaceWith(label('p','새 시트 누락 또는 규격 불일치','placeholder'));return;}
  const scale=Math.min(1.25,70/(g.baseWidth||54)),size=(g.displayWidth??g.baseWidth??54)*scale;
  const dirs=canvas(box,320,130,g.stationary?'8방향 조준 대기':'8방향 이동',true);
  const hits=canvas(box,320,71,'피격·사망: 왼쪽 / 오른쪽',true);
  const crowd=canvas(box,320,106,'같은 종 5마리 · 표시 예시',true);
  entry.content.append(label('p','이 화면은 시트 비교용입니다. 실제 전투·겹침 검수와는 별개입니다.','dirnote'));
  function paint(t){
   for(const c of [fresh,dirs,hits,crowd])c.clearRect(0,0,c.canvas.width,c.canvas.height);
   const plane=g.airborne?13:0,tick=paused?0:Math.floor(t/140)%2;
   ground(fresh,84,70,size);draw(fresh,art,0,2,84,70-plane,size,s);
   const names=['동','남동','남','남서','서','북서','북','북동'];
   for(let n=0;n<8;n++){const x=40+80*(n%4),y=53+63*Math.floor(n/4); ground(dirs,x,y,size*.68);draw(dirs,art,g.stationary?0:1+tick,n,x,y-plane*.62,size*.72,s);dirs.fillStyle='#bcd0e2';dirs.font='10px system-ui';dirs.textAlign='center';dirs.fillText(names[n],x,y+11);}
   const phase=paused?2:Math.floor(t/260)%3;
   for(let side=0;side<2;side++){const shift=side?158:0;draw(hits,art,5,side,38+shift,56-plane*.6,size*.69,s);draw(hits,art,6+phase,side,110+shift,56,size*.69,s);}
   for(let i=0;i<5;i++){const x=101+35*i,y=70+((i%3)-1)*11;ground(crowd,x,y,size);draw(crowd,art,g.stationary?0:1+(tick+i)%2,[1,2,4,3,6][i],x,y-plane,size*.8,s);}
  }
  entry.paint=paint;paint(0);if(entry.el.open)plays.add(entry);entry.el.dataset.assetReady='yes';
 }
 function sync(){for(const e of entries)e.el.hidden=readyOnly&&!e.g.active;only.textContent=readyOnly?'전체 보기':'새 그림만 보기';play.textContent=paused?'움직임 재생':'움직임 일시정지';}
 only.onclick=()=>{readyOnly=!readyOnly;sync();};play.onclick=()=>{paused=!paused;for(const e of plays)e.paint?.(0);sync();};
 let last=0;function tick(t){if(!paused&&t-last>=110){last=t;for(const e of plays)if(!e.el.hidden)e.paint?.(t);}requestAnimationFrame(tick);}
 AR978Atlas.ready.then(data=>{
  if(!data){document.querySelector('#progress').textContent='시트 목록을 불러오지 못했습니다.';return;}
  const active=data.groups.filter(g=>g.active).length,idCount=data.groups.reduce((n,g)=>n+g.ids.length,0);
  document.querySelector('#progress').textContent='그림 그룹 '+data.groups.length+'개 · 적 ID '+idCount+'개 · 새 시트 연결 '+active+'개';
  document.querySelector('#note').textContent='미완료 그룹은 이전 그림만 표시합니다. 번호는 교체하거나 되돌릴 때도 유지됩니다.';
  for(const g of data.groups){
   const el=document.createElement('details'),sum=document.createElement('summary'),mid=label('div',g.label,'name');mid.append(label('span',g.ids.join(' · '),'ids'));
   el.id='group-'+g.number;
   const incomplete=g.status==='incomplete'&&!g.active;
   sum.append(label('span',String(g.number).padStart(2,'0'),'n'),mid,label('span',g.active?'격리 후보':incomplete?'미완료':'제작 전','status'));
   if(incomplete){
    document.querySelector('#incomplete').hidden=false;
    const link=label('a',String(g.number).padStart(2,'0')+' '+g.label);link.href='#'+el.id;
    link.addEventListener('click',()=>{readyOnly=false;sync();el.open=true;});
    document.querySelector('#incompleteLinks').append(link);
   }
   const content=label('div',null,'content');el.append(sum,content);list.append(el);
   const entry={g,el,content,paint:null,opened:false};entries.push(entry);
   el.addEventListener('toggle',()=>{if(el.open){if(!entry.opened){entry.opened=true;void fill(entry);}else if(entry.paint)plays.add(entry);}else plays.delete(entry);});
  }
  sync();document.body.dataset.ready='yes';requestAnimationFrame(tick);
 });
})();
