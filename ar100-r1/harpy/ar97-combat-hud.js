// AR-97: combat readability only. No rule, damage, timing or save change.
// 1) Current hero target: corner brackets on the mob the hero is attacking (replaces the R16 range ring).
// 2) Boss groggy gauge under the boss HP bar (reads AR98_BOSS_MELEE_GROGGY state).
// ?heroTarget=off / ?groggyGauge=off hide each one for comparison.
(()=>{
 const q=new URLSearchParams(location.search);
 // ---- 1. current target ----
 if(q.get('heroTarget')!=='off'){
  const HOLD=.5,hits=new WeakMap();
  const nativeHurt=hurtEnemy;
  hurtEnemy=function(run,e,...args){
   const alive=e&&!e.dead&&e.hp>0,before=e?.hp,out=nativeHurt.call(this,run,e,...args);
   // Only a hit that actually landed (immune boss / rejected damage is not the current target).
   if(alive&&out!==false&&before>e.hp&&run?.hero&&run.scene==='COMBAT'){let m=hits.get(run);if(!m){m=new Map();hits.set(run,m);}m.set(e.id,run.playtime);}
   return out;
  };
  const live=(run,id)=>run.enemies.find(e=>e.id===id&&!e.dead&&e.hp>0);
  function target(run){
   // A queued aimed strike (ranged/magic/finisher) names its target outright.
   let best=null;
   for(const s of run.pendingStrikes||[])if(s.targetId!=null){const e=live(run,s.targetId);if(e&&(!best||s.releaseAt>best.at))best={e,at:s.releaseAt};}
   if(best)return best.e;
   // Otherwise: the most recently hit living mob; same-frame area hits go to the one nearest the hero.
   const m=hits.get(run);if(!m)return null;
   let pick=null;
   for(const [id,at] of m){
    if(run.playtime-at>HOLD){m.delete(id);continue;}
    const e=live(run,id);if(!e)continue;
    const d=dist(e,run.hero);
    if(!pick||at>pick.at+1e-6||Math.abs(at-pick.at)<=1e-6&&d<pick.d)pick={e,at,d};
   }
   return pick?.e??null;
  }
  function draw(ctx,run){
   if(run?.scene!=='COMBAT'||!run.hero||run.hero.hp<=0)return;
   const e=target(run);if(!e)return;
   const scale=typeof AR978BatPreview!=='undefined'?AR978BatPreview.wraithDisplayScale(e):1;
   const size=Math.min(150,unitDrawSize(e)*scale*(run.ar90&&e.type===ROOM12_BOSS?1.5:1));
   const w=Math.max(30,size*.72),top=e.y-size*.86,bottom=e.y+8,left=e.x-w/2,right=e.x+w/2;
   const pulse=run.settings?.lowFx?0:Math.round(Math.sin(run.playtime*8)*1.5),L=Math.max(6,Math.min(12,w*.22));
   ctx.save();ctx.setLineDash([]);ctx.lineCap='square';
   for(const [lw,col] of [[5,'#1a1020'],[2.5,'#ffd54a']]){
    ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.beginPath();
    for(const [x,y,sx,sy] of [[left-pulse,top-pulse,1,1],[right+pulse,top-pulse,-1,1],[left-pulse,bottom+pulse,1,-1],[right+pulse,bottom+pulse,-1,-1]]){
     ctx.moveTo(x+sx*L,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*L);
    }
    ctx.stroke();
   }
   ctx.restore();
  }
  // Front layer (after unit sprites), same world transform as the warning edges.
  const nativeEdges=ar98DrawWarningEdges;
  ar98DrawWarningEdges=function(ctx,run,...args){const out=nativeEdges.call(this,ctx,run,...args);try{draw(ctx,run);}catch(e){}return out;};
  window.AR97_HERO_TARGET={target};
 }
 // ---- 3. unified boss HUD (top centre): name / thick HP bar with numbers / thin labelled groggy bar ----
 // ?bossHud=previous keeps the earlier corner HP text and the 4-px gauge under the bar.
 const unified=q.get('bossHud')!=='previous';
 if(unified){
  const G=typeof AR98_BOSS_MELEE_GROGGY!=='undefined'&&AR98_BOSS_MELEE_GROGGY.enabled&&q.get('groggyGauge')!=='off'?AR98_BOSS_MELEE_GROGGY:null;
  const css=document.createElement('style');css.id='ar97-boss-hud-css';
  css.textContent=`
html #screen .s37-hud.s37-boss.ar97-bh{grid-template-columns:52px minmax(0,1fr) auto!important;grid-template-rows:14px 17px 13px 14px auto!important;column-gap:6px!important;row-gap:1px!important;align-content:center!important;padding:3px 6px!important;height:auto!important;min-height:60px!important;flex:0 0 auto!important}
html #screen .s37-hud.s37-boss.ar97-bh.ar97-bh-stack{grid-template-columns:52px minmax(0,1fr)!important}
html #screen .ar97-bh .s37-armor{position:static!important;grid-column:3;grid-row:1/4;align-self:center;justify-self:end;min-width:0}
html #screen .ar97-bh.ar97-bh-stack .s37-armor{grid-column:1/-1;grid-row:5;justify-self:end;margin-top:2px}
html #screen .ar97-bh .s37-meter{display:contents}
html #screen .ar97-bh .s37-clock{grid-column:1;grid-row:1/3;align-self:center;font-size:15px!important}
html #screen .ar97-bh .s37-name{grid-column:2;grid-row:1;text-align:center;overflow:hidden;text-overflow:ellipsis;font-size:11px;line-height:14px}
html #screen .ar97-bh #s37-health{grid-column:2;grid-row:2;position:relative;height:15px;align-self:center;border:1px solid #8a3340;background:#1a1016;box-sizing:border-box;overflow:hidden}
html #screen .ar97-bh #s37-health>i{position:relative;z-index:2;background:linear-gradient(#e8505c,#b4263a);transition:none}
html #screen .ar97-bh #s37-health>.ar97-bh-trail{position:absolute;left:0;top:0;bottom:0;z-index:1;background:#ffd7c4;transition:width .28s ease-out}
html #screen .ar97-bh .ar97-bh-hp{position:absolute;z-index:3;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#fff;text-shadow:0 1px 0 #000,0 0 2px #000;letter-spacing:.2px;pointer-events:none}
html #screen .ar97-bh .s37-status{grid-column:1/-1;grid-row:4;min-width:0;height:14px;box-sizing:border-box;font-size:10px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;align-self:start;padding-top:1px}
html #screen .ar97-bh .s37-status.ar97-bh-none{visibility:hidden}
html #screen .ar97-bh .ar97-bh-gg{grid-column:2;grid-row:3;display:flex;align-items:center;gap:4px;height:12px;font-size:9px;font-weight:800;color:#ffe08a;line-height:12px}
html #screen .ar97-bh .ar97-bh-gg[hidden]{display:none}
html #screen .ar97-bh .ar97-bh-gg>span{flex:0 0 auto}
html #screen .ar97-bh .ar97-bh-gg>div{position:relative;flex:1;height:5px;border:1px solid #6b5a22;background:#241f0c;box-sizing:border-box}
html #screen .ar97-bh .ar97-bh-gg>div>b{position:absolute;right:0;top:0;bottom:0;width:0;background:#ffd24a}
html #screen .ar97-bh .ar97-bh-gg.on>span{color:#fff;background:#b8860b;padding:0 4px;border-radius:2px}
html #screen .s37-boss.ar97-bh .ar61-combat-progress{display:none!important}`;
  document.head.append(css);
  const hold=new WeakMap();
  // The icon group (enhancements, regen, barrier) sits in its own grid column at its real width; when that would
  // squeeze the HP numbers or the groggy bar below MIN_BAR px it drops to its own row instead of covering them.
  const MIN_BAR=130;
  function fit(header){
   const armor=header.querySelector('.s37-armor');if(!armor)return;
   const cs=getComputedStyle(header),inner=header.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
   header.classList.toggle('ar97-bh-stack',inner-52-6-6-armor.offsetWidth<MIN_BAR);
  }
  function build(header,bar){
   header.classList.add('ar97-bh');
   if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(()=>fit(header));ro.observe(header);const a=header.querySelector('.s37-armor');if(a)ro.observe(a);}
   fit(header);
   const trail=document.createElement('b');trail.className='ar97-bh-trail';bar.append(trail);
   const hp=document.createElement('span');hp.className='ar97-bh-hp';bar.append(hp);
   bar.setAttribute('aria-label','보스 체력');
   const gg=document.createElement('div');gg.className='ar97-bh-gg';gg.hidden=true;gg.setAttribute('role','progressbar');gg.setAttribute('aria-label','보스 그로기 게이지');
   gg.innerHTML='<span>그로기</span><div><b></b></div>';header.append(gg);
   const st={boss:null,pct:100,trail:100,until:0,groggy:false,toastUntil:0,trailEl:trail,hpEl:hp,gg,label:gg.firstElementChild,fill:gg.querySelector('b')};
   hold.set(bar,st);return st;
  }
  const nativeUpdate=s37Update;
  s37Update=function(run){
   const out=nativeUpdate.apply(this,arguments);
   const bar=document.getElementById('s37-health'),header=bar?.closest('.s37-hud');if(!bar||!header)return out;
   const st=hold.get(bar)||build(header,bar);
   const type=G37_ROOMS[run.room],live=s37Boss(run),e=live||(type?run.enemies.find(x=>x.type===type):null);
   const now=performance.now()/1000;
   const hpNow=Math.max(0,Math.ceil(e?.hp||0)),max=Math.ceil(e?.maxHp||(type?enemyConfig(run,type).hp:0));
   const pct=e&&max>0?clamp(hpNow/max*100,0,100):(live?100:0);
   if(st.boss!==e){st.boss=e;st.pct=pct;st.trail=pct;st.until=0;st.groggy=false;st.toastUntil=0;}
   if(pct<st.pct-1e-6){if(now>=st.until)st.trail=Math.max(st.trail,st.pct);st.until=now+.38;}
   else if(pct>st.pct)st.trail=pct;
   st.pct=pct;
   if(now>=st.until)st.trail=pct;
   bar.firstElementChild.style.width=pct+'%';
   st.trailEl.style.width=Math.max(pct,st.trail)+'%';
   const text=hpNow.toLocaleString('en-US')+' / '+max.toLocaleString('en-US');
   if(st.hpEl.textContent!==text)st.hpEl.textContent=text;
   // Reserve one status line even when empty; retain the full native string for assistive tech and hover.
   const statusRow=header.querySelector('.s37-status'),statusText=statusRow?.textContent.trim();
   if(statusRow){
    const empty=!statusText||statusText==='상태 없음';
    statusRow.classList.toggle('ar97-bh-none',empty);
    statusRow.setAttribute('role','group');
    statusRow.setAttribute('aria-label',empty?'':statusText);
    statusRow.title=empty?'':statusText;
    // Keyboard users can focus a clipped line and access its complete accessible name.
    statusRow.tabIndex=empty?-1:0;
   }
   // groggy row: only for bosses that already have a groggy gauge
   const show=!!(G&&live&&G.isMain(run,live));st.gg.hidden=!show;
   if(show){
    const R=G.rules,in_=G.groggy(run,live);let p2,col='#ffd24a';
    if(in_)p2=100;
    else if(run.playtime<(live.bmgLockUntil??0)){p2=(1-(live.bmgLockUntil-run.playtime)/R.lockout)*100;col='#7d7a6a';}
    else p2=Math.min(100,(live.bmgGauge||0)/(live.maxHp*R.gauge)*100);
    if(in_&&!st.groggy)st.toastUntil=now+1.4;
    st.groggy=in_;
    st.fill.style.width=p2.toFixed(1)+'%';st.fill.style.background=in_?(Math.floor(now*6)%2?'#fff4c2':'#ffd24a'):col;
    st.gg.setAttribute('aria-valuenow',String(Math.round(p2)));
    const toast=in_&&now<st.toastUntil;st.gg.classList.toggle('on',toast);
    const label=toast?'그로기 · 공격 기회':'그로기';if(st.label.textContent!==label)st.label.textContent=label;
   }
   return out;
  };
 }
 // ---- 2. boss groggy gauge (previous layout) ----
 if(!unified&&q.get('groggyGauge')!=='off'&&typeof AR98_BOSS_MELEE_GROGGY!=='undefined'&&AR98_BOSS_MELEE_GROGGY.enabled){
  const G=AR98_BOSS_MELEE_GROGGY,R=G.rules;
  const nativeUpdate=s37Update;
  s37Update=function(run){
   const out=nativeUpdate.apply(this,arguments);
   const bar=document.getElementById('s37-health');if(!bar)return out;
   let g=document.getElementById('ar97-groggy');
   if(!g){
    bar.style.position='relative';
    g=document.createElement('div');g.id='ar97-groggy';g.setAttribute('role','progressbar');g.setAttribute('aria-label','보스 그로기 게이지');
    g.style.cssText='position:absolute;left:-1px;right:-1px;top:calc(100% + 2px);height:4px;background:#2a2410;border:1px solid #6b5a22;box-sizing:border-box;pointer-events:none';
    g.innerHTML='<b style="display:block;height:100%;width:0;background:#ffd24a"></b>';
    bar.append(g);
   }
   const e=s37Boss(run),fill=g.firstElementChild;
   if(!e||!G.isMain(run,e)){fill.style.width='0%';return out;}
   let pct,col;
   if(G.groggy(run,e)){pct=100;col=Math.floor(run.playtime*6)%2?'#fff4c2':'#ffd24a';}
   else if(run.playtime<(e.bmgLockUntil??0)){const left=e.bmgLockUntil-run.playtime;pct=(1-left/R.lockout)*100;col='#7d7a6a';}
   else {pct=Math.min(100,(e.bmgGauge||0)/(e.maxHp*R.gauge)*100);col='#ffd24a';}
   fill.style.width=pct.toFixed(1)+'%';fill.style.background=col;g.setAttribute('aria-valuenow',String(Math.round(pct)));
   return out;
  };
 }
})();
