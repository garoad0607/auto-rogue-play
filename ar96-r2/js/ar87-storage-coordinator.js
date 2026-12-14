(function () {
'use strict';

/* AR-87 v2.3.3. Phase 0B foundation: no game/UI hooks or startup writes. */
const AR87_SAVE_KEYS = Object.freeze({
  campaign: 'auto_rogue_profile_v04_rev2',
  tower: 'auto_rogue_tower_v1',
  lastgood: 'auto_rogue_profile_lastgood',
  migration: 'auto_rogue_backup_before_v04rev2'
});
const AR87_LOCK = 'auto-rogue-save';
const campaignSchema = 3;
const towerSchema = 1;
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isRevision = v => Number.isSafeInteger(v) && v >= 0;
const hasCampaignFlags = v => isObject(v?.meta?.campaign) &&
  typeof v.meta.campaign.chapter1Cleared === 'boolean' &&
  typeof v.meta.campaign.campaignCleared === 'boolean';

function readEntry(raw, mode) {
  if (raw === null) return {raw, status:'absent', value:null, revision:null};
  let value;
  try { value = JSON.parse(raw); }
  catch (_) { return {raw, status:'invalid', value:null, revision:null}; }
  const revision = mode === 'campaign' ? value?.meta?.revision : value?.revision;
  if (Number.isSafeInteger(value?.schemaVersion) &&
      value.schemaVersion > (mode === 'campaign' ? campaignSchema : towerSchema)) {
    return {raw, status:'unsupported', value:null, revision:null};
  }
  if (value?.schemaVersion !== (mode === 'campaign' ? campaignSchema : towerSchema) ||
      (mode === 'campaign' && (!isObject(value?.meta) ||
        (value.run !== null && !isObject(value.run)))) ||
      (mode === 'tower' && !isRevision(revision))) {
    return {raw, status:'invalid', value:null, revision:null};
  }
  return {raw, status:'valid', value, revision:isRevision(revision) ? revision : null};
}

function classifyCampaign(main, backup) {
  const hasVerifiedBackup = backup.status==='valid' &&
    backup.revision!==null && hasCampaignFlags(backup.value);
  if (main.status==='unsupported') return 'blocked-unsupported';
  if (main.status==='absent') return hasVerifiedBackup ? 'restore-offered' : 'empty';
  if (main.status==='invalid') return hasVerifiedBackup ? 'restore-offered' : 'blocked-damaged';
  if (main.revision===null || !hasCampaignFlags(main.value)) {
    return hasVerifiedBackup ? 'restore-offered' : 'needs-migration';
  }
  if (hasVerifiedBackup && main.revision < backup.revision) return 'restore-offered';
  if (hasVerifiedBackup && main.revision === backup.revision && main.raw !== backup.raw) return 'branch-conflict';
  return 'ready';
}

function inspectCampaign(storage, validateCampaign=()=>true) {
  const load=key=>{
    const e=readEntry(storage.getItem(key),'campaign');
    if(e.status==='valid'&&!validateCampaign(e.value)) return {...e,status:'invalid'};
    return e;
  };
  const main=load(AR87_SAVE_KEYS.campaign);
  const backup=load(AR87_SAVE_KEYS.lastgood);
  return {state:classifyCampaign(main,backup),main,backup};
}

function flagsFrom(v) {
  return {chapter1Cleared:v?.meta?.campaign?.chapter1Cleared===true,
    campaignCleared:v?.meta?.campaign?.campaignCleared===true};
}

function migrateCampaignValue(input, now=Date.now) {
  if (!isObject(input) || !isObject(input.meta)) throw Error('invalid campaign');
  const v = structuredClone(input);
  const history = Array.isArray(v.run?.history) ? v.run.history : [];
  const proven = (room, final) =>
    history.some(x=>x?.win===true && x.room===room) ||
    (v.run?.result?.win===true && v.run.result.room===room && v.run.finalResult===final);
  const prior=flagsFrom(v);
  v.meta.campaign = {
    chapter1Cleared:prior.chapter1Cleared || proven(9,'CH2_PUBLIC_COMPLETE'),
    campaignCleared:prior.campaignCleared || proven(18,'CHAPTER3_COMPLETE'),
    migratedAt:isRevision(v.meta.campaign?.migratedAt) ? v.meta.campaign.migratedAt : now()
  };
  return v;
}

async function sha256Text(s, cryptoImpl) {
  const hash = await cryptoImpl.subtle.digest('SHA-256',new TextEncoder().encode(s));
  return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
}

function createAR87SaveCoordinator({storage,locks=null,cryptoImpl=globalThis.crypto,now=Date.now,
    logger=()=>{},validateTower=()=>true,validateCampaign=()=>true}={}) {
  if (!storage) throw Error('storage required');
  const locking = typeof locks?.request==='function';
  const log = (code, e) => {try {logger(code,String(e?.message??e));}catch (_){}};
  const validators={campaign:validateCampaign,tower:validateTower};
  const reject = (reason, data={})=>({ok:false,reason,...data});
  const isMode = mode=>mode==='campaign'||mode==='tower';
  function valid(value, mode, raw) {
    return readEntry(raw,mode).status==='valid' && validators[mode](value)===true;
  }
  async function gate(mode, immediate, fn) {
    if (!isMode(mode)) return reject('bad-mode');
    try {
      if (!locking) {
        // v2.3.3 explicitly permits the pre-existing campaign without a lock.
        if (mode==='tower') return reject('locks-unavailable');
        return await fn();
      }
      return await locks.request(AR87_LOCK,{mode:'exclusive',...(immediate?{ifAvailable:true}:{})},
        lock=>lock ? fn() : reject('lock-busy'));
    } catch(e) { log('storage-or-lock-error',e);return reject('storage-or-lock-error'); }
  }
  function write(mode,value) {
    const raw=JSON.stringify(value);
    if(!valid(value,mode,raw)) return reject('invalid-save');
    try { storage.setItem(AR87_SAVE_KEYS[mode],raw); }
    catch(e) {log('primary-write-failed',e);return reject('primary-write-failed');}
    let backupSynced=true;
    if(mode==='campaign'){
      try { storage.setItem(AR87_SAVE_KEYS.lastgood,raw); }
      catch(e) {backupSynced=false;log('lastgood-write-failed',e);}
    }
    return {ok:true,raw,value,backupSynced};
  }
  function bump(mode,value,prior) {
    if(prior>=Number.MAX_SAFE_INTEGER) return null;
    const next=structuredClone(value);
    const revision=prior+1;
    if(mode==='campaign') next.meta={...next.meta,revision};
    else next.revision=revision;
    return next;
  }
  const identified = async snapshot => {
    const ids = await Promise.all([snapshot.main,snapshot.backup].map(a=>
      a.raw===null?null:sha256Text(a.raw,cryptoImpl)));
    return {
      ...snapshot,
      token:{mainRevision:snapshot.main.revision, lastgoodRevision:snapshot.backup.revision,
        mainHash:ids[0], lastgoodHash:ids[1]}
    };
  };
  function sameToken(a, b) {
    return a && b && a.mainRevision===b.mainRevision &&
      a.lastgoodRevision===b.lastgoodRevision && a.mainHash===b.mainHash &&
      a.lastgoodHash===b.lastgoodHash;
  }
  async function loadCampaign() {
    return gate('campaign',false,async()=>({
      ok:true,snapshot:await identified(inspectCampaign(storage,validateCampaign))
    }));
  }
  async function loadTower() {
    return gate('tower',false,()=>{
      const data=readEntry(storage.getItem(AR87_SAVE_KEYS.tower),'tower');
      if(data.status==='unsupported') return reject('blocked-unsupported');
      return data.status==='invalid'||(data.status==='valid'&&!validators.tower(data.value)) ? reject('blocked-damaged') : {ok:true,data};
    });
  }
  function stale(expected, entry) {
    return !expected || expected.raw!==entry.raw || expected.revision!==entry.revision;
  }
  function checkedEntry(mode, expected) {
    const entry=readEntry(storage.getItem(AR87_SAVE_KEYS[mode]),mode);
    if(stale(expected,entry)) return reject('stale-save');
    if(entry.status==='unsupported') return reject('blocked-unsupported');
    if(entry.status==='invalid') return reject('blocked-damaged');
    if(mode==='campaign'){
      const observed=inspectCampaign(storage);
      if(stale(entry,observed.main)) return reject('stale-save');
      if(!['empty','ready'].includes(observed.state)) return reject('resolve-first',{state:observed.state});
    }
    return {ok:true,entry};
  }
  function writeNext(mode,value,entry) {
    if(mode==='campaign'){
      if(!hasCampaignFlags(value)) return reject('invalid-campaign-flags');
      const previous=flagsFrom(entry.value), requested=flagsFrom(value);
      if((previous.chapter1Cleared&&!requested.chapter1Cleared)||
        (previous.campaignCleared&&!requested.campaignCleared)) return reject('flag-regression');
    }
    const next=bump(mode,value,entry.revision ?? 0);
    return next ? write(mode,next) : reject('revision-limit');
  }
  async function commit(mode, {expected, value, immediate=false}={}) {
    return gate(mode,immediate,()=>{
      const checked=checkedEntry(mode,expected);
      return checked.ok ? writeNext(mode,value,checked.entry) : checked;
    });
  }
  // The game already has synchronous mutation/rollback handlers. Hold the browser lock
  // while the callback runs, and keep the actual commit synchronous inside that callback.
  async function modeAction(mode,{expected,immediate=false,action}={}){
    return gate(mode,immediate,()=>{
      const first=checkedEntry(mode,expected);
      if(!first.ok)return first;
      let entry=first.entry, active=true, written=false;
      const tx=Object.freeze({
        current:()=>entry,
        write(value){
          if(!active||written)return reject('transaction-closed');
          const checked=checkedEntry(mode,entry);
          if(!checked.ok)return checked;
          const result=writeNext(mode,value,checked.entry);
          if(result.ok){entry=readEntry(result.raw,mode);written=true;}
          return result;
        }
      });
      try{
        const value=action(tx);
        if(value?.then)throw Error('Save actions must be synchronous');
        return {ok:true,value,entry};
      }finally{active=false;}
    });
  }
  const campaignAction=options=>modeAction('campaign',options);
  const towerAction=options=>modeAction('tower',options);
  async function resolveCampaign({token,choice='main'}={}) {
    return gate('campaign',false,async()=>{
      const snapshot=await identified(inspectCampaign(storage,validateCampaign));
      if(!sameToken(token,snapshot.token)) return reject('stale-choice',{snapshot});
      if(!['needs-migration','restore-offered','branch-conflict'].includes(snapshot.state)) {
        return reject('no-resolution-needed',{snapshot});
      }
      if(choice!=='main' && choice!=='lastgood') return reject('bad-choice');
      const selected=choice==='main'?snapshot.main:snapshot.backup;
      if(selected.status!=='valid') return reject('invalid-choice');
      const migrating=selected.revision===null || !hasCampaignFlags(selected.value);
      let candidate;
      try { candidate=migrating?migrateCampaignValue(selected.value,now):structuredClone(selected.value); }
      catch(e){log('migration-invalid',e);return reject('migration-invalid');}
      const x=flagsFrom(snapshot.main.value), y=flagsFrom(snapshot.backup.value), c=flagsFrom(candidate);
      candidate.meta.campaign={...candidate.meta.campaign,
        chapter1Cleared:c.chapter1Cleared||x.chapter1Cleared||y.chapter1Cleared,
        campaignCleared:c.campaignCleared||x.campaignCleared||y.campaignCleared};
      const next=bump('campaign',candidate,Math.max(snapshot.main.revision??0,snapshot.backup.revision??0));
      if(!next) return reject('revision-limit');
      if(!valid(next,'campaign',JSON.stringify(next))) return reject('invalid-save');
      const existing=storage.getItem(AR87_SAVE_KEYS.migration);
      let protectedBackup=false;
      try { protectedBackup=JSON.parse(existing)?.kind==='v23_migration'; }
      catch(_) {}
      const shouldWrite=!protectedBackup;
      let envelope=null;
      if(shouldWrite){
        const payload=selected.raw;
        envelope=JSON.stringify({kind:'v23_migration',savedAt:now(),sourceKey:AR87_SAVE_KEYS.campaign,
          sha256:await sha256Text(payload,cryptoImpl),payload});
      }
      // Old clients don't honor Web Locks. Re-read after hashing and before any writes.
      if(storage.getItem(AR87_SAVE_KEYS.campaign)!==snapshot.main.raw ||
         storage.getItem(AR87_SAVE_KEYS.lastgood)!==snapshot.backup.raw ||
         storage.getItem(AR87_SAVE_KEYS.migration)!==existing) {
        return reject('stale-choice',{snapshot:await identified(inspectCampaign(storage,validateCampaign))});
      }
      if(envelope!==null){
        try { storage.setItem(AR87_SAVE_KEYS.migration,envelope); }
        catch(e){log('migration-backup-failed',e);return reject('migration-backup-failed');}
      }
      return write('campaign',next);
    });
  }
  return Object.freeze({locking,loadCampaign,loadTower,commit,campaignAction,towerAction,resolveCampaign,
    supportsTower:()=>locking});
}

const AR87Storage={AR87_SAVE_KEYS,AR87_LOCK,createAR87SaveCoordinator,migrateCampaignValue,sha256Text};
if(typeof module==='object' && module.exports) module.exports=AR87Storage;
if(typeof window!=='undefined') window.AR87Storage=Object.freeze(AR87Storage);

})();

