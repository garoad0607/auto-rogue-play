// AR-97 common boss contract. This adapter is loaded only in the private preview.
const AR97_BOSS_RAGE=(()=>{
 const threshold=.30, damage=1.10, cooldown=.80, phase2Threshold=.50;
 const modes=new Set(['hall','nest','altar','gate']);
 function applies(run,e){return run.ar90?.stage===3&&modes.has(run.ar90.k)&&e?.type===ROOM12_BOSS;}
 function active(s){return Number.isFinite(s?.ar97RageAt);}
 function update(run,e,s){
  if(!applies(run,e)||e.dead||!(e.hp>0&&e.maxHp>0)||active(s)||e.hp>e.maxHp*threshold)return false;
  s.ar97RageAt=run.playtime;
  if(s.phase==='wait')s.left*=cooldown; // once; never shorten a live tell or recovery
  return true;
 }
 function age(run,e){return applies(run,e)&&!e.dead&&e.hp>0&&active(run.room12)?Math.max(0,run.playtime-run.room12.ar97RageAt):-1;}
 return Object.freeze({threshold,phase2Threshold,applies,active,update,age,
  damageFactor:s=>active(s)?damage:1, cooldownFor:(s,base)=>active(s)?base*cooldown:base});
})();
