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
 // ---- 2. boss groggy gauge ----
 if(q.get('groggyGauge')!=='off'&&typeof AR98_BOSS_MELEE_GROGGY!=='undefined'&&AR98_BOSS_MELEE_GROGGY.enabled){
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
