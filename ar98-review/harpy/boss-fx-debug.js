// Review-only bounded log. No persistent state.
const AR98_BOSSFX_DEBUG=(()=>{
 const enabled=new URLSearchParams(location.search).get('ar98debug')==='1';
 if(enabled)window.AR98_BOSSFX_LOG=[];
 return {event(run,boss,pattern,kind,geom){if(!enabled)return;const log=window.AR98_BOSSFX_LOG;log.push({t:run.playtime,boss,pattern,kind,geom:{...geom}});if(log.length>2048)log.splice(0,log.length-2048);}};
})();
