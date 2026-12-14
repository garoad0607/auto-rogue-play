/* AR-90 v1.0 phase 1. Pure rules; no campaign or tower writes. */
(function(root){
'use strict';
const IDS=['hall','nest','altar'], CAP=10, MAX=30;
const zeros=(v=0)=>Object.fromEntries(IDS.map(k=>[k,v]));
const initial=()=>({version:1,rev:0,lastGrant:null,keys:{...zeros(),gate:0},essence:0,materials:zeros(),levels:zeros(),equipped:null,records:Object.fromEntries(IDS.map(k=>[k,{}])),gates:zeros(),active:null,lastResult:null});
const copy=s=>JSON.parse(JSON.stringify(s));
const good=x=>Number.isSafeInteger(x)&&x>=0;
const known=k=>IDS.includes(k);
const cost=l=>l<=10?3:l<=20?6:9;
const levelPower=l=>Math.max(0,l)*.5+GATE_LEVELS.filter(x=>x<=l).length*2;
const bonus=(k,l,baseCdr=0,cap=0)=>{const power=levelPower(l);const gap=Math.max(0,cap-baseCdr);return {hp:k==='hall'?Math.round(power):0,atk:k==='nest'?power:0,cdr:k==='altar'?Math.min(power,gap):0,skillDamage:k==='altar'?Math.max(power-gap,0):0};};
const day=(ms)=>{const t=new Date(ms);if(!Number.isFinite(t.getTime()))return null;t.setHours(t.getHours()-5);return Math.floor(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000);};
const cleared=(s,k,n)=>Object.hasOwn(s.records[k],n);
const unlocked=(s,k,chapter1)=>!!chapter1&&(k==='hall'||k==='nest'&&cleared(s,'hall',1)||k==='altar'&&cleared(s,'nest',1));
const unlockedTier=(s,k,n,chapter1)=>known(k)&&unlocked(s,k,chapter1)&&Number.isInteger(n)&&n>=1&&n<=CAP&&(n===1||cleared(s,k,n-1));
const GATE_LEVELS=Object.freeze([9,13,17,19,21,23,25,27,29,30]);
const gateFor=l=>GATE_LEVELS.indexOf(l)+1;
const stageFor=l=>({7:4,9:5,11:6,13:7,15:8,17:9,19:10,21:10,23:10,25:10,27:10,29:10,30:10})[l]||0;
const requirement=(s,k,l)=>{const i=IDS.indexOf(k);if(l===3)return cleared(s,IDS[(i+1)%3],2);if(l===5)return cleared(s,IDS[(i+2)%3],3);if(stageFor(l))return IDS.every(d=>cleared(s,d,stageFor(l)));return true;};
const afford=(s,k,l)=>s.materials[k]+s.essence>=cost(l);
function pay(s,k,l){const take=Math.min(cost(l),s.materials[k]);s.materials[k]-=take;s.essence-=cost(l)-take;}
function update(before,a){
  const s=copy(before);
  const done=(value=null)=>({state:{...s,rev:before.rev+1},value});
  const stop=(reason)=>({state:before,reason});
  const {k,tier,id}=a;
  if(a.type==='daily'){
    const today=day(a.now);
    if(today===null||s.lastGrant!==null&&today<=s.lastGrant)return stop('already-granted');
    const delta=s.lastGrant===null?1:Math.min(3,today-s.lastGrant);
    for(const d of IDS)s.keys[d]=Math.min(6,s.keys[d]+3*delta);
    s.keys.gate=Math.min(3,s.keys.gate+delta);s.lastGrant=today;return done();
  }
  if(a.type==='settle'&&s.lastResult?.id===id)return {state:before,value:s.lastResult};
  if(a.type==='settle'||a.type==='abandon'){
    const run=s.active;
    if(!run||run.id!==id)return stop('different-run');
    let result={id,win:false,charged:0,material:0,essence:0,first:false};
    if(a.type==='settle'&&a.win){
      if(!good(a.elapsed))return stop('invalid-time');
      const d=run.k;result.win=true;
      if(run.mode==='gate'){
        const l=s.levels[d]+1,g=gateFor(l);
        if(!g||(run.gate||1)!==g||s.gates[d]!==g-1||!requirement(s,d,l)||!afford(s,d,l)||s.keys.gate<1)return stop('gate-changed');
        const from=levelPower(l-1);s.keys.gate--;pay(s,d,l);s.levels[d]=l;s.gates[d]=g;
        Object.assign(result,{charged:1,gate:g,from,to:levelPower(l),k:d,level:l});
      }else{
        const first=!cleared(s,d,run.tier);
        if(!first&&s.keys[d]<1)return stop('no-key');
        if(!first){s.keys[d]--;result.charged=1;}
        if(!IDS.every(x=>s.levels[x]>=30)){result.essence=first?3:1;result.material=run.tier<=3?2:3;s.essence+=result.essence;s.materials[d]+=result.material;}
        s.records[d][run.tier]=first?a.elapsed:Math.min(s.records[d][run.tier],a.elapsed);
        Object.assign(result,{first,k:d,tier:run.tier});
      }
    }
    s.active=null;s.lastResult=result;return done(result);
  }
  if(s.active)return stop('active-run');
  if(a.type==='equip'){
    if(k!==null&&(!known(k)||!s.levels[k]))return stop('locked-effect');
    s.equipped=k;return done();
  }
  if(!known(k))return stop('unknown-dungeon');
  if(a.type==='level'){
    const l=s.levels[k]+1;
    if(l>MAX||gateFor(l)||!requirement(s,k,l)||!afford(s,k,l))return stop('level-locked');
    pay(s,k,l);s.levels[k]=l;return done(l);
  }
  if(a.type==='start'){
    if(typeof id!=='string'||!id||id===s.lastResult?.id)return stop('invalid-run');
    if(a.mode==='gate'){
      const l=s.levels[k]+1,g=gateFor(l);if(s.equipped!==k||!g||s.gates[k]!==g-1||!requirement(s,k,l)||!afford(s,k,l)||s.keys.gate<1)return stop('gate-locked');
    }else if(a.mode!=='dungeon'||!unlockedTier(s,k,tier,a.chapter1)||(cleared(s,k,tier)&&s.keys[k]<1))return stop('dungeon-locked');
    s.active={id,k,mode:a.mode,tier:a.mode==='gate'?1:tier,...(a.mode==='gate'?{gate:gateFor(s.levels[k]+1),level:s.levels[k]}:{})};return done(s.active);
  }
  return stop('unknown-action');
}
function valid(s){
  return !!s&&s.version===1&&good(s.rev)&&good(s.essence)&&(s.lastGrant===null||Number.isInteger(s.lastGrant))&&
    (s.equipped===null||known(s.equipped))&&good(s.keys?.gate)&&s.keys.gate<=3&&
    IDS.every(k=>good(s.keys?.[k])&&s.keys[k]<=6&&good(s.materials?.[k])&&good(s.levels?.[k])&&s.levels[k]<=MAX&&good(s.gates?.[k])&&s.gates[k]<=10&&s.records?.[k]&&Object.entries(s.records[k]).every(([n,v])=>/^(?:[1-9]|10)$/.test(n)&&good(v)));
}
root.RiftPhase1=Object.freeze({IDS,CAP,MAX,initial,update,unlockedTier,requirement,bonus,levelPower,valid,day,cost,gateFor,stageFor,GATE_LEVELS});
})(globalThis);
