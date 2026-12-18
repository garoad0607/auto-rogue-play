function drawHeroDamageNumbers(ctx,run,top,badgeOffset){
 const {hero}=run;
 const numbers=run.effects.filter(fx=>fx.type==='heroDamageNumber'&&fx.t>0);
 for(const fx of numbers){
  const y=AR35.damageTop(hero,top,badgeOffset,fx);
  ctx.save();
  ctx.globalAlpha=Math.min(1,fx.t/.2)*(ar98WarningAt(run,hero.x,y)?.7:1);
  ctx.font='900 '+(FX.original?21:21*(1+.35*Math.max(0,1-(HERO_DAMAGE_NUMBER_LIFE-fx.t)/.1)))+'px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=AR12_FLAGS.b?2:4;ctx.lineJoin='round';ctx.strokeStyle='#160b14';
  ctx.strokeText(fx.text,hero.x,y);
  ctx.fillStyle='#ff8398';ctx.fillText(fx.text,hero.x,y);
  ctx.restore();
 }
 return numbers.length>0;
}
const BASIC_FINISHER_KINDS=['pierce','meteor','earth','execute'];
const FINISHER_STACK_LIMITS={storm:9,pierce:11,meteor:9,earth:9,execute:6,thunder:7,fire:7};
const FINISHER_STACK_ICONS={storm:'⚔',pierce:'➶',meteor:'✦',earth:'◎',execute:'◇',thunder:'ϟ',fire:'♨'};

function heroFinisherBadges(run){
 const basic=BASIC_FINISHER_KINDS[conversionDevSpec(run)?.index]??'storm';
 const badges=[];
 for(const [id,kind] of [['C25',basic],['C26','thunder'],['C27','fire']]){
  if(!run.cards.includes(id))continue;
  const limit=FINISHER_STACK_LIMITS[kind];
  const readyAt=limit-1;
  const count=clamp(run.finisherCounts?.[id]??0,0,readyAt);
  const ready=finisherReady(run,id,limit);
  badges.push({text:FINISHER_STACK_ICONS[kind]+' '+count+'/'+readyAt,ready});
 }
 if(rageActive(run))badges.push({text:'분노',ready:true});
 return badges;
}
function drawHeroFinisherBadges(ctx,badges,cx,y,left,right){
 if(!badges.length)return;
 ctx.save();
 ctx.font='bold 11px system-ui';
 ctx.textAlign='center';ctx.textBaseline='middle';
 const widths=badges.map(({text})=>Math.ceil(ctx.measureText(text).width)+10);
 const total=widths.reduce((sum,width)=>sum+width,0)+(widths.length-1)*3;
 let x=clamp(cx-total/2,left,Math.max(left,right-total));
 for(const [i,badge] of badges.entries()){
  const width=widths[i];
  if(AR12_FLAGS.b){
   ar12Rect(ctx,x,y,width,16,badge.ready?'#617886':'#536b7b');
   ar12Rect(ctx,x+1,y+1,width-2,14,'#15212d');ar12Rect(ctx,x+2,y+2,width-4,12,'#253443');
  }else{
   ctx.fillStyle=badge.ready?'#352a15':'#101827';ctx.fillRect(x,y,width,16);
   ctx.strokeStyle=badge.ready?'#ffd66e':'#465977';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,width-1,15);
  }
  ctx.fillStyle=AR12_FLAGS.b?(badge.ready?'#b7c4c9':'#afc4cf'):(badge.ready?'#ffe9a4':'#e8f1ff');
  if(AR12_FLAGS.b)ar12BadgeText(ctx,badge.text,x,y,width,ctx.fillStyle);else ctx.fillText(badge.text,x+width/2,y+8);
  x+=width+3;
 }
 ctx.restore();
}

const ar61HpTrails=new WeakMap();
function drawHeroGauges(ctx,run,top,left,right,badges){
 const hero=run.hero;
 if(run.scene!=='COMBAT'||hero.hp<=0)return;
 const hpRatio=clamp(hero.hp/hero.maxHp,0,1);
 const xpCap=AutoRogueRules.xpToNext(run.combatLevel)||1;
 const xpRatio=run.rulesetVersion==='REV2'
  ? (run.combatLevel>=16?1:clamp(run.combatXp/xpCap,0,1))
  : 0;
 const y=Math.round(AR35.gaugeTop(hero,top,badges)),x=Math.round(hero.x)-14;
 const now=performance.now();
 let trail=ar61HpTrails.get(run);
 if(!trail||trail.room!==run.room){trail={room:run.room,current:hpRatio,high:hpRatio,until:0};ar61HpTrails.set(run,trail);}
 if(hpRatio<trail.current){trail.high=Math.max(trail.current,now<trail.until?trail.high:0);trail.until=now+400;}
 trail.current=hpRatio;
 ctx.save();
 ctx.fillStyle='#0B0E14';ctx.fillRect(x,y,28,4);
 ctx.fillStyle='#1B1F2A';ctx.fillRect(x+1,y+1,26,2);
 if(now<trail.until){ctx.fillStyle='#B4B9C2';ctx.fillRect(x+1,y+1,Math.round(26*trail.high),2);}
 ctx.fillStyle=hpRatio<=.30?'#E5484D':hpRatio<=.50?'#E0BE45':'#59C36A';
 ctx.fillRect(x+1,y+1,Math.round(26*hpRatio),2);
 // Keep the existing XP bar's size, colours and vertical anchor.
 const xpX=hero.x-26;
 if(AR12_FLAGS.b){ar12Rect(ctx,xpX,y+14,52,1,'#14212c');ar12Rect(ctx,xpX,y+15,52,3,'#253646');ar12Rect(ctx,xpX,y+15,52*xpRatio,3,'#6f899d');}
 else{ctx.fillStyle='#39485f';ctx.fillRect(xpX,y+15,52,3);ctx.fillStyle='#9db4ff';ctx.fillRect(xpX,y+15,52*xpRatio,3);}
 ctx.restore();
 drawHeroFinisherBadges(ctx,badges,hero.x,y+21,left,right);
}
