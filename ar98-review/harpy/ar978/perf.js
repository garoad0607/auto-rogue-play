(()=>{
 const q=new URLSearchParams(location.search);if(q.get('ar978perf')!=='1')return;
 const candidate=q.get('ar978')==='library-sample';
 const begin=async()=>{
  try{
   const data=await AR978Atlas.ready;if(!data)throw Error('manifest unavailable');
   const spriteSet=data.groups.filter(g=>g.campaign.includes(3)).map(g=>candidate?'./harpy/ar978/'+g.versions[g.active]:g.original.file.replace('../../','./'));
   const cold=[];
   for(let i=0;i<5;i++){
    const t=performance.now(), files=await Promise.all(spriteSet.map(async url=>{
     const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('missing sprite '+url);
     const b=await response.blob(),img=new Image(),u=URL.createObjectURL(b);
     try{img.src=u;await img.decode();return b.size;}finally{URL.revokeObjectURL(u);}
    }));cold.push({ms:performance.now()-t,bytes:files.reduce((a,b)=>a+b,0)});
   }
   const r=createRun(174978);r.r12Prototype=true;r.mode='campaign';r.settings.sound=false;startRoom(r,3);
   const kinds=['BAT_R4','IMP_R4','SKELETON_R4'];r.hero.x=480;r.hero.y=490;r.enemies=[];
   for(let i=0;i<22;i++){const e=spawnEnemy(r,kinds[i%3]);e.x=350+(i%6)*48;e.y=408+Math.floor(i/6)*42;e.windup=i%3===0?.16:0;}
   let rendered=new Set();window.ar978Record=e=>rendered.add(e.species);
   const canvas=document.createElement('canvas');canvas.width=390;canvas.height=706;
   const ctx=canvas.getContext('2d',{alpha:false});
   for(let i=0;i<12;i++){paintWorld(ctx,r,390,706);await new Promise(requestAnimationFrame);}
   if(candidate&&rendered.size!==3)throw Error('not all 3 replacement sprites drawn');
   const dt=[],frame=[];
   let before=performance.now();
   for(let i=0;i<90;i++){
    await new Promise(requestAnimationFrame);const at=performance.now();if(i>0)frame.push(at-before);before=at;
    r.playtime+=1/60;
    for(let j=0;j<r.enemies.length;j++){const e=r.enemies[j];e.x+=((i+j)%4<2?.14:-.14);}
    const ts=performance.now();paintWorld(ctx,r,390,706);dt.push(performance.now()-ts);
   }
   const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
   window.parent.postMessage({type:'ar978-perf',result:{candidate,count:r.enemies.length,cold,paintP50:pct(dt,.5),paintP95:pct(dt,.95),rafP50:pct(frame,.5),rafP95:pct(frame,.95),species:[...rendered]}},location.origin);
  }catch(e){window.parent.postMessage({type:'ar978-perf',result:{candidate,error:String(e)}},location.origin);}
 };
 if(document.readyState==='complete')begin();else window.addEventListener('load',begin,{once:true});
})();
