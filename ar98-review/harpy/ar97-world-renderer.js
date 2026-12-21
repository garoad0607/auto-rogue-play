// White sprite pixels on engines without Canvas2D filters. Paint only into a
// reusable scratch canvas so the floor, HUD and previously drawn units are untouched.
const AR98_NATIVE_HIT_FILTER='filter' in CanvasRenderingContext2D.prototype;
let ar98WhiteHitMask;
function ar98WhiteHitSprite(ctx){
 const nativeDraw=ctx.drawImage;
 ctx.drawImage=function(img,...args){
  // The authored atlases draw a source cell into a world-space sprite rectangle.
  if(args.length!==8||!(args[2]>0&&args[3]>0&&args[6]>0&&args[7]>0))return nativeDraw.call(this,img,...args);
  const [sx,sy,sw,sh,dx,dy,dw,dh]=args;
  const canvas=ar98WhiteHitMask??=(document.createElement('canvas'));
  if(canvas.width!==sw)canvas.width=sw;
  if(canvas.height!==sh)canvas.height=sh;
  const mask=canvas.getContext('2d');
  mask.clearRect(0,0,sw,sh);
  mask.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
  mask.globalCompositeOperation='source-in';
  mask.fillStyle='#fff';
  mask.fillRect(0,0,sw,sh);
  mask.globalCompositeOperation='source-over';
  return nativeDraw.call(this,canvas,0,0,sw,sh,dx,dy,dw,dh);
 };
 return ()=>{ctx.drawImage=nativeDraw;};
}
const AR29_ASSET_REVIEW=Object.fromEntries(Object.entries({"floor2":"./assets/png/de36e8e9544bc51de6c4d2b9e2e1af10e7c2676338e26d14f7c0eb2f0995130f.webp","floor5":"./assets/png/1445ad305248989ababd676e169437d8435ce059e9524d9a642bc014e45cf376.webp","floor6":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","floor7":"./assets/png/d9aa68a6aa33ad8574d10eb60e03aff14a1378db2de92aeee50f96e29aa7125c.webp","floor9":"./assets/png/2d57dccb819eab10922262e93864fa51826026d3d6e1cf7805405f2279f015ae.webp","floor12":"./assets/png/9d606eac923535768ea618a0887488918cb3b9b50e356094c013d419a4a03a0b.webp","floor13":"./assets/png/b52e921d5aed1f4a7357864a567748020c82a72c8354f984dcf6a931221a9abb.webp","floor14":"./assets/png/407d5c5eec1015ed3150d6a87ac5dedda84f6bee6889d52201f92fb8dfcc7689.webp","floor17":"./assets/png/31cfc24f7dc7423a635701bdddbfe0645b3f4e417ebe944dad3ef0cb652073f7.webp","floor18":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","floor3":"./assets/png/6bc122e68209ca84aafe38c013cb4c11cc6a82e502532f173c8daa330fbe7be6.webp","floor4":"./assets/png/f7ae8d6f1cd93cc927e57b69bf13afbff19d4270b8450ebc1fe32e1bf842f22d.webp","nw3":"./assets/png/9958b360cf8c0a384489dfb37b311a89413438250c769c80dbc7835c17ca0e53.webp","wall4":"./assets/png/e62b76d35d615e4532b984a465aa2d6d2cf5080a69f49d829c5b95a93300f4ed.webp","chest4l":"./assets/png/f0a73080faa6412fd7a126da46c88e75c41339ad10b9d40fb589804ea68fb679.webp","chest4r":"./assets/png/fd55719752d05edb2e719ae2229d84057a8b4b22b30a3d7d647e88d8c7d87185.webp","left15":"./assets/png/7772a97d68598f21c49b207c08256d54191f94282da112d13ee775a58ee73e91.webp","right15":"./assets/png/d66352f240811fd1ba79db70fb55959489203780d6ebdebf840c4be08a1f5c0f.webp","floor15":"./assets/png/6046f66e8343cd80d3ed722bae7aae358165a394a7ba6d962cc6d9bad2249e2a.webp","floor16":"./assets/png/504b2ba18337bab3368d0419d01099d05577205fdd4390e6ebdf66a26cac8b21.webp","shelf16a":"./assets/png/aecbcc70d4a660285c40dd32091072ad0999d44546ab819ad691a97372697b1a.png","shelf16b":"./assets/png/7d271fcd6149e3601187666fe55414ff8c05e9040fb613634e5c4d0a3f69581d.png","wall16":"./assets/png/8e4ff4ae3dbf5b8e1acfd7f0b6afefb180ddd196339dae7bb7bb2953f4cb4ea8.webp"}).map(([k,src])=>{const im=new Image();AR60Assets.register(im, src);return [k,im]}));
const AR29_R18_FLOOR=new Image();AR60Assets.register(AR29_R18_FLOOR, "./assets/png/55c17740e6e004769e566d717674dcc36d19ed6d16de6c8a81cb98ab8800d496.png");
const AR29_R03_FLOOR=new Image(),AR29_R03_NW_DECOR=new Image();AR60Assets.register(AR29_R03_FLOOR, "./assets/png/43215e27ef08bf8f163abc64b6b8ba7251bd4148018fb855be31b14e1d331a45.png");AR60Assets.register(AR29_R03_NW_DECOR, "./assets/png/24592035be73f1891ee5afd3b68da5062ae197e02c5dc66de416533bcdc1dcd8.webp");
const AR29_R04_FLOOR=new Image();AR60Assets.register(AR29_R04_FLOOR, "./assets/png/702c43df544b6f9edbfe887197138a9a5fd587661d87fd5a4dc1e5981b34b835.png");
const AR29_R07_FLOOR=new Image();AR60Assets.register(AR29_R07_FLOOR, "./assets/png/c01f4ca50074c260521167e07c22dd76ccc899a2ae6d4132ff128dd0cf414648.png");
const AR29_R01_FLOOR=new Image();AR60Assets.register(AR29_R01_FLOOR, "./assets/png/b61e54c7d56369f648d843d63d0b465e7b5d9a48be0ae67156538fe8df37f6b0.png");
const AR29_R02_FLOOR=new Image();AR60Assets.register(AR29_R02_FLOOR, "./assets/png/87f2cac2c4a5c7d42c9f610467862b8cf06a6020a14d588bce51e5b8f8cb7cb9.webp");
const AR29_R05_FLOOR=new Image();AR60Assets.register(AR29_R05_FLOOR, "./assets/png/fc49d81140a910ed51d390666e55bb3a5c6539dea0002c719348e0938e25d8fb.png");
const AR29_R06_FLOOR=new Image();AR60Assets.register(AR29_R06_FLOOR, "./assets/png/18794bafe2c004b3734c0e105db7407c8a48f1cc3d82599564f667aeb82839ed.webp");
const AR29_R08_FLOOR=new Image();AR60Assets.register(AR29_R08_FLOOR, "./assets/png/659f7909b8c3d1d4c565774ebc628f38873c92049fdf471792d297c0e49ef157.png");
const AR29_R09_FLOOR=new Image();AR60Assets.register(AR29_R09_FLOOR, "./assets/png/e8f4d9c270692ecbba5f07389ec3d289c106db03c5a78d8d2a2df959bee6341f.webp");
const AR29_R10_FLOOR=new Image();AR60Assets.register(AR29_R10_FLOOR, "./assets/png/c038f8c8c7ea3045f83ba4980f906c57747ccbd67fcf766084e3d0ed2b593b45.webp");
const AR29_R12_FLOOR=new Image();AR60Assets.register(AR29_R12_FLOOR, "./assets/png/0c38e136751577c4d2c50b81248e6b893033878ffd782824b3f72504f2f87159.webp");
const AR29_R13_FLOOR=new Image();AR60Assets.register(AR29_R13_FLOOR, "./assets/png/c25c02fa2f45f7d8e1ba83e132c93d74079eb70b6130b06894f7ef161b627dce.webp");
const AR29_R14_FLOOR=new Image();AR60Assets.register(AR29_R14_FLOOR, "./assets/png/35226a0ddf755f5a21c0aa7145d7081ea11445c1e2c20e05b8fadf155ab3d166.webp");
const AR29_R17_FLOOR=new Image();AR60Assets.register(AR29_R17_FLOOR, "./assets/png/1d7f416a4b9d1838766a0575967a24c3e4bce54bb4f88d50cbfa862d895db67e.png");
function ar29PaintReview(ctx,room){
 const n=room+1, a=AR29_ASSET_REVIEW;
 if(!a['floor'+n]) return;
 const draw=(k,x,y,w,h)=>{const im=a[k];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x,y,w,h);};
 const z=1.14;
 ctx.save();
 ctx.beginPath();ctx.rect(64,64,832,832);ctx.clip();
 if(n===15||n===16){
  const tw=360/z,th=640/z,ox=480-tw/2,oy=(n===15?246:480)-th/2;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   ctx.save();ctx.translate(ox+i*tw,oy+j*th);
   if(Math.abs(i)%2){ctx.translate(tw,0);ctx.scale(-1,1);}
   if(Math.abs(j)%2){ctx.translate(0,th);ctx.scale(1,-1);}
   draw('floor'+n,0,0,tw,th);ctx.restore();
  }
 }else if(n===18&&AR29_R18_FLOOR.complete&&AR29_R18_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R18_FLOOR,0,0,960,960);
 else if(n===3&&AR29_R03_FLOOR.complete&&AR29_R03_FLOOR.naturalWidth===960&&AR29_R03_NW_DECOR.complete&&AR29_R03_NW_DECOR.naturalWidth===360)ctx.drawImage(AR29_R03_FLOOR,0,0,960,960);
 else if(n===4&&AR29_R04_FLOOR.complete&&AR29_R04_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R04_FLOOR,0,0,960,960);
 else if(n===7&&AR29_R07_FLOOR.complete&&AR29_R07_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R07_FLOOR,0,0,960,960);
 else if(n===2&&AR29_R02_FLOOR.complete&&AR29_R02_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R02_FLOOR,0,0,960,960);
 else if(n===5&&AR29_R05_FLOOR.complete&&AR29_R05_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R05_FLOOR,0,0,960,960);
 else if(n===6&&AR29_R06_FLOOR.complete&&AR29_R06_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R06_FLOOR,0,0,960,960);
 else if(n===9&&AR29_R09_FLOOR.complete&&AR29_R09_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R09_FLOOR,0,0,960,960);
 else if(n===12&&AR29_R12_FLOOR.complete&&AR29_R12_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R12_FLOOR,0,0,960,960);
 else if(n===13&&AR29_R13_FLOOR.complete&&AR29_R13_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R13_FLOOR,0,0,960,960);
 else if(n===14&&AR29_R14_FLOOR.complete&&AR29_R14_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R14_FLOOR,0,0,960,960);
 else if(n===17&&AR29_R17_FLOOR.complete&&AR29_R17_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R17_FLOOR,0,0,960,960);
 else draw('floor'+n,64,64,832,832);
 if(n===3){
  if(AR29_R03_FLOOR.complete&&AR29_R03_FLOOR.naturalWidth===960&&AR29_R03_NW_DECOR.complete&&AR29_R03_NW_DECOR.naturalWidth===360)ctx.drawImage(AR29_R03_NW_DECOR,144.105,30.649,360/z,491/z);
  else draw('nw3',144.105,30.649,360/z,491/z);
 }
 if(n===4){
  // Replace wall-facing strip, not the interactive collision objects.
  for(const x of [64,380,696])draw('wall4',x,64,316,43/z);
  draw('chest4l',347,103,37/z,26/z);draw('chest4r',581,103,37/z,26/z);
 }
 if(n===15){draw('left15',321,64,54/z,72/z);draw('right15',638-35/z,64,35/z,45/z);}
 function accent(x,y,w,h,kind){
  ctx.save();ctx.translate(x,y);
  const neutral=n===7||n===9?'#303e37':n===5||n===6?'#393349':'#333344';
  ctx.fillStyle=neutral;
  if(kind==='base'||kind==='chest'){ctx.fillRect(0,9,w,h-9);ctx.fillRect(3,4,w-6,5);ctx.fillStyle='#42435a';ctx.fillRect(5,3,w-10,2);if(kind==='chest'){ctx.fillStyle='#56505a';ctx.fillRect(w/2-1,10,3,4);}}
  if(kind==='growth'){for(let i=0;i<4;i++){let q=i*Math.floor(w/4);ctx.fillRect(q,6+(i%2)*4,w/4+1,4);ctx.fillRect(q+3,10+(i%2)*4,2,5);}}
  if(kind==='stone'||kind==='break'){ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(5,5);ctx.lineTo(w*.5,0);ctx.lineTo(w*.7,6);ctx.lineTo(w-2,3);ctx.lineTo(w-4,h);ctx.closePath();ctx.fill();ctx.fillStyle='#454558';ctx.fillRect(6,6,w/3,2);}
  if(kind==='book'){ctx.fillRect(0,0,w,2);ctx.fillRect(0,0,2,h);ctx.fillRect(w-2,0,2,h);ctx.fillRect(0,h-2,w,2);ctx.fillStyle='#444152';ctx.fillRect(5,3,2,h-6);ctx.fillRect(9,3,2,h-6);}
  ctx.restore();
 }
 const motifs={2:[[370,70,22,14,'base'],[571,70,22,14,'base']],5:[[337,68,32,14,'book'],[444,68,32,14,'book'],[551,68,32,14,'book']],6:[[475,68,34,19,'chest']],7:[[363,69,29,18,'growth'],[554,69,32,19,'growth']],9:[[569,70,35,19,'growth']],12:[[528,73,37,19,'break']],13:[[360,68,30,26,'stone']],14:[[587,68,21,23,'break']],17:[[376,68,35,16,'book']],18:[[561,68,33,16,'book']]};
 for(const m of motifs[n]||[])accent(...m);
 if(n===16){draw('wall16',64,240,41/z,350/z);draw('shelf16a',360,333,60,48);draw('shelf16b',539,521,60,48);}
 ctx.restore();
}


const AR29_FINISH_IMAGES=Object.fromEntries(Object.entries({"f1":"./assets/png/23f793cead90ff5a22f7326859acd0e9fda86f4a1270b6f83c742e2f7decc9b4.webp","f8":"./assets/png/52a0993c5f27f472227ff73d95c315bbc9a87cad05efe8469328bb3464a33303.webp","f10":"./assets/png/0351e304010c89f66d7558b3e5578ad4d3afeff82ff11052399d565a9764904b.webp","f11":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","d8":"./assets/png/b18b395c1379fb9d1dbb56f1ee6b87cad22b9b4fd97e17078006558dc4604385.webp","d11":"./assets/png/a95557687a719afc69bcfdfc5154478ed05fb0abfec6855319ca1bf9d73b5048.webp","s18":"./assets/png/fdbfc1b6bf2f65a6d4ad78ed6323a1187d79177d41749139a432a9f616e5b6cc.webp"}).map(([k,src])=>{const im=new Image();AR60Assets.register(im, src);return [k,im]}));
AR29_FINISH_IMAGES.r11Dedicated=new Image();AR60Assets.register(AR29_FINISH_IMAGES.r11Dedicated, "./assets/png/d756caa10e26c826f0bbab9c14bb888b1ec346a2c3fd50bf8a169d344b288104.png");AR29_FINISH_IMAGES.r11Supports=new Image();AR60Assets.register(AR29_FINISH_IMAGES.r11Supports, "./assets/png/bfb7de263de626bc103c39cd58f750cb47f9885b44459f50bcb278144d60a434.webp");
function ar29PaintFinish(ctx,room){
 const n=room+1,a=AR29_FINISH_IMAGES;if(![1,8,10,11,18].includes(n)) return;
 const draw=(k,...f)=>{const im=a[k];if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,...f);};
 ctx.save();ctx.beginPath();ctx.rect(64,64,832,832);ctx.clip();
 if(n===18) {
  // Clear only the old tiny R18 motif by restoring the same room floor under it.
  ctx.save();ctx.beginPath();ctx.rect(555,67,53,25);ctx.clip();const f=AR29_ASSET_REVIEW.floor18;if(AR29_R18_FLOOR.complete&&AR29_R18_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R18_FLOOR,0,0,960,960);else if(f?.complete&&f.naturalWidth)ctx.drawImage(f,64,64,832,832);ctx.restore();
  draw('s18',480-180/1.14+111/1.14,246-(491/2)/1.14+(138-88.59375)/1.14,98/1.14,64/1.14);
 }else{
  if(n===11&&a.r11Dedicated.complete&&a.r11Dedicated.naturalWidth){
   const src=a.r11Dedicated.naturalWidth,w=src===1254?832:src,d=w>=960,at=(960-w)/2;
   draw('r11Dedicated',d?at:64,d?at:64,w,w);
   draw('r11Supports',0,0,960,960);
  }else{
   if(n===1&&AR29_R01_FLOOR.complete&&AR29_R01_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R01_FLOOR,0,0,960,960);
 else if(n===8&&AR29_R08_FLOOR.complete&&AR29_R08_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R08_FLOOR,0,0,960,960);
 else if(n===10&&AR29_R10_FLOOR.complete&&AR29_R10_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R10_FLOOR,0,0,960,960);
   else{draw('f'+n,64,64,832,832);if(n===8||n===11)draw('d'+n,0,0,960,960);}
  }
  if(n===1) {
   const x=380,y=66;
   ctx.fillStyle='#222c39';ctx.fillRect(x-2,y+12,42,8);ctx.fillStyle='#333b4a';ctx.fillRect(x-2,y+8,8,7);
   ctx.fillStyle='#343d4d';ctx.fillRect(x+9,y+8,31,10);
   ctx.fillStyle='#404859';ctx.fillRect(x+11,y+4,27,6);
   ctx.fillStyle='#4b5262';ctx.fillRect(x+13,y+3,24,2);
  }
 }
 ctx.restore();
}

const AR97_HALL_BOUNDS_PREVIOUS=new URLSearchParams(location.search).has('hallBoundsPrevious');
function paintWorld(ctx,run,w,h){const room=run.room,colors=[['#172736','#1c3040','#263b49','#386158'],['#1b1b33','#22263c','#383550','#5e3c6e'],['#20182d','#2a203c','#493353','#7a4c6b'],['#121e32','#1e4057','#386c8b','#64b7d4'],['#261721','#493139','#8b4939','#e09a52'],['#131226','#32244b','#7440a9','#92caea']],pal=room===10?["#191526","#272139","#514268","#9d6fc4"]:colors[room%colors.length];const tile=32, zoomBoss=!!G37_ROOMS[run.room]&&w<=360,z=Math.max(w/960,h/960,w<600?1.14:1.04);
const riftArtPreview=run.ar90?.visualPreview===true&&['nest','altar','gate'].includes(run.ar90.k)&&run.ar90.stage===3;
// Art previews keep the player as the camera anchor even when the boss enters or leaves view.
const playerAnchor=!!run.ar97BossReview||riftArtPreview||(typeof AR97_CAMPAIGN_ART!=='undefined'&&AR97_CAMPAIGN_ART.eligible(run))||(typeof AR97_TOWER_REVIEW!=='undefined'&&!!AR97_TOWER_REVIEW.known(run))||(typeof HALL_EAGLE!=='undefined'&&HALL_EAGLE&&run.ar90?.visualPreview&&run.ar90.k==='hall'&&run.ar90.stage===3&&
 !AR97_HALL_BOUNDS_PREVIOUS);
const framingBoss=zoomBoss&&!playerAnchor?run.enemies.find(e=>e.type===G37_ROOMS[run.room]&&!e.dead&&e.hp>0):null;
const top=framingBoss?ctx.canvas.getBoundingClientRect().top:0;
const tx=framingBoss?run.hero.x+(framingBoss.x-run.hero.x)*.3:run.hero.x;
const wantedY=framingBoss?run.hero.y+(framingBoss.y-run.hero.y)*.3:run.hero.y;
const ty=framingBoss?clamp(wantedY,run.hero.y-(380-top-h/2)/z,run.hero.y-(150-top-h/2)/z):wantedY;
let camX=clamp(tx-w/(2*z),0,Math.max(0,960-w/z));
 let camY=clamp(ty-h/(2*z)-(framingBoss?12/z:0),0,Math.max(0,960-h/z));
 if(!playerAnchor&&typeof HALL_PREVIEW_ART!=='undefined'&&HALL_PREVIEW_ART==='harpy'&&run.ar90?.visualPreview&&run.ar90.k==='hall'&&run.ar90.stage===3){
  const harpy=run.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead&&e.hp>0);
  if(harpy){
   // Move the existing view upward only when a harpy head would leave it. Never crop the hero by chasing the boss.
   const head=harpy.y-unitDrawSize(harpy)*1.5*(108-22)/128;
   const ceiling=Math.max(0,head-12/z),heroLimit=Math.max(0,run.hero.y-(h-40)/z);
   camY=Math.min(camY,Math.max(ceiling,heroLimit));
  }
 }
 if(typeof AR97_PLAYER_MOTION!=='undefined')[camX,camY]=AR97_PLAYER_MOTION.safeCamera(run,w,h,z,camX,camY);
 ctx.save();ctx.fillStyle=pal[0];ctx.fillRect(0,0,w,h);if(run.settings.shake&&run.effects.some(fx=>fx.type==='heroHit'&&fx.t>.15)){ctx.translate(Math.sin(run.playtime*135)*3,Math.cos(run.playtime*103)*2)}if(!FX.original&&run.settings.shake&&run.effects.some(f=>f.type==='r9Stat'&&f.kind==='rageStart'&&f.life-f.t<.1)){ctx.translate(Math.sin(run.playtime*135)*2,Math.cos(run.playtime*103)*2)}ctx.imageSmoothingEnabled=false;ctx.scale(z,z);ctx.translate(-camX,-camY);if(run.room===10&&ROOM11_COMPOSITE.visual.bg())ROOM11_COMPOSITE.visual.background(ctx);else if(artReady('room'+(sourceRoomIndex(room)+1)))ctx.drawImage(ART['room'+(sourceRoomIndex(room)+1)],0,0,960,960);
 const bossVictory=(window.__arEndPresentation?.kind==='boss'&&run.effects.some(f=>f.ar97VisualDeath))||!!(run.ar90?.stage===3&&(run.enemies.some(e=>e.type===ROOM12_BOSS&&(e.dead||e.hp<=0))||(typeof AR97_BOSS_DEATH!=='undefined'&&AR97_BOSS_DEATH.record?.(run))));
 const minX=Math.max(0,Math.floor(camX/tile)-1),maxX=Math.min(30,Math.ceil((camX+w/z)/tile)+1),minY=Math.max(0,Math.floor(camY/tile)-1),maxY=Math.min(30,Math.ceil((camY+h/z)/tile)+1);
 if(!(room===10&&ROOM11_COMPOSITE.visual.bg())&&!artReady('room'+(sourceRoomIndex(room)+1)))for(let tx=minX;tx<maxX;tx++)for(let ty=minY;ty<maxY;ty++){let x=tx*tile,y=ty*tile,n=((tx*9187+ty*6121+tx*ty*777)>>>0)%13;ctx.fillStyle=n%4===0?pal[1]:pal[0];ctx.fillRect(x,y,32,32);ctx.fillStyle=pal[2];if(n===1||n===5){ctx.fillRect(x+4,y+25,19,2);ctx.fillRect(x+5,y+8,2,15)}if(n===3){ctx.fillRect(x+18,y+7,8,3);ctx.fillRect(x+9,y+16,3,8)}if(n===9){ctx.fillStyle=pal[3];ctx.fillRect(x+5,y+5,3,3);ctx.fillRect(x+11,y+13,2,2);ctx.fillRect(x+19,y+9,3,3)} }
 // The arena walls are purely outer bounds; no invisible colliding columns.
 ctx.fillStyle='#0b1222';ctx.fillRect(0,0,960,64);ctx.fillRect(0,896,960,64);ctx.fillRect(0,0,64,960);ctx.fillRect(896,0,64,960);
 ctx.strokeStyle=pal[3];ctx.lineWidth=5;ctx.strokeRect(64,64,832,832);ar29PaintReview(ctx,room);ar29PaintFinish(ctx,room);
 if(sourceRoomIndex(run.room)===5)for(const e of run.enemies)if(ROOM06.isBoss(run,e)&&e.hp>0)ROOM06.magicCircle(ctx,run,e);
 if([6,8].includes(run.room))ROOM07_GRAPHICS.drawSpores(ctx,run);
 ar23DrawGuide(ctx,run);
 // REV3 red warnings are drawn on the floor before enemy/hero sprites; no hit logic.
 if(!bossVictory&&[7,8].includes(run.room))ROOM08_REV3_WARNINGS.draw(ctx,run);
 if(!bossVictory&&run.ar90?.zone&&run.room!==11)drawRoom12Warnings(ctx,run);
 if(!bossVictory&&run.room===11){drawRoom12Warnings(ctx,run);drawRoom12SkillEffects(ctx,run,true);}
 if(!bossVictory&&run.room===10)ROOM11_COMPOSITE.visual.drawWarnings(ctx,run);
 if(!bossVictory&&run.room===8)ROOM09_VISUAL.drawGround(ctx,run);
 if(!bossVictory&&room===14){for(const h of run.hazards)if(!ar98DeadOwner(run,h)&&h.pattern==='bossAOE')ar10Ground(ctx,h);for(const h of run.hazards)if(!ar98DeadOwner(run,h)&&h.pattern==='bossCharge')ar10Line(ctx,h,false);}
 for(const hazard of bossVictory?[]:run.hazards){if(typeof AR97_CAMPAIGN_POLISH!=='undefined'&&AR97_CAMPAIGN_POLISH.c6Band?.(run,hazard))continue;if(!FX.original&&r7bEligible(run,hazard)){if(!r7bDead(run,hazard))r7bDraw(ctx,hazard,run.settings.lowFx);continue;}if(ar98DeadOwner(run,hazard))continue;if((room===14&&['bossAOE','bossCharge'].includes(hazard.pattern))||(room===17&&hazard.pattern==='voidPierce'))continue;ctx.save();const progress=1-hazard.t/hazard.warn;const ar46Dots=(shapes)=>{
  const m=ctx.getTransform(), dot=(x,y)=>[Math.floor(m.a*x+m.c*y+m.e),Math.floor(m.b*x+m.d*y+m.f)];
  const pts=[];
  let s=0;
  for(const [length,at] of shapes){
    for(let center=5+16*Math.max(0,Math.floor((s-5)/16));center<s+length;center+=16){
      // Stay in the middle of the same ten-world-pixel dash, without painting around path joins.
      if(center-s<.8||s+length-center<.8)continue;
      for(const offset of [-.54,0,.54]){const [x,y]=at(center-s+offset);pts.push(dot(x,y));}
    }
    s+=length;
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#FFEEF0';
  for(const [x,y] of pts)ctx.fillRect(x,y,1,1);
  ctx.restore();
};
const ar46Arc=(x,y,r,a,b)=>[r*(b-a),d=>[x+Math.cos(a+d/r)*r,y+Math.sin(a+d/r)*r]];
const ar46Line=(x,y,u,v)=>{const l=Math.hypot(u-x,v-y);return[l,d=>[x+(u-x)*d/l,y+(v-y)*d/l]];};ctx.fillStyle=`rgba(240,107,120,${.16+.17*progress})`;ctx.strokeStyle='#ff7385';ctx.lineWidth=2+progress*2;ctx.setLineDash([10,6]);if(hazard.type==='ring'){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2);ctx.arc(hazard.x,hazard.y,hazard.inner,0,Math.PI*2,true);ctx.fill('evenodd');ctx.stroke();ar46Dots([ar46Arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2)]);ctx.setLineDash([]);ctx.strokeStyle='#8be8ff';ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.inner,0,Math.PI*2);ctx.stroke();}if(hazard.type==='circle'){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ar46Dots([ar46Arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2)])}if(hazard.type==='line'){let a=Math.atan2(hazard.y1-hazard.y,hazard.x1-hazard.x),l=Math.hypot(hazard.x1-hazard.x,hazard.y1-hazard.y);ctx.translate(hazard.x,hazard.y);ctx.rotate(a);ctx.fillRect(0,-hazard.width/2,l,hazard.width);ctx.strokeRect(0,-hazard.width/2,l,hazard.width);const q=hazard.width/2;ar46Dots([ar46Line(0,-q,l,-q),ar46Line(l,-q,l,q),ar46Line(l,q,0,q),ar46Line(0,q,0,-q)])}if(hazard.type==='fan'){ctx.beginPath();ctx.moveTo(hazard.x,hazard.y);ctx.arc(hazard.x,hazard.y,hazard.radius,hazard.angle-hazard.arc/2,hazard.angle+hazard.arc/2);ctx.closePath();ctx.fill();ctx.stroke();const x=hazard.x,y=hazard.y,r=hazard.radius,a=hazard.angle-hazard.arc/2,b=hazard.angle+hazard.arc/2;ar46Dots([ar46Line(x,y,x+r*Math.cos(a),y+r*Math.sin(a)),ar46Arc(x,y,r,a,b),ar46Line(x+r*Math.cos(b),y+r*Math.sin(b),x,y)])}ctx.restore()}
 if(typeof AR98_BOSS_DASH!=='undefined')AR98_BOSS_DASH.drawTrails(ctx,run);
 if(!FX.original)r7bDrawAfter(ctx,run);
 if(typeof AR98_CAMPAIGN_FX!=='undefined')AR98_CAMPAIGN_FX.draw(ctx,run);
 if(!bossVictory&&typeof AR98_RIFT_FX!=='undefined')AR98_RIFT_FX.draw(ctx,run);
 // Same world-space columns as combat collisions.
 for(const o of (run.ar90?.k==='hall'&&run.ar90.stage===2?movementBlocks(run):run.room===10&&AR29_FINISH_IMAGES.r11Dedicated.naturalWidth&&AR29_FINISH_IMAGES.r11Supports.naturalWidth?[]:(ROOM_BLOCKS[run.room]||[]))){ctx.fillStyle='#090e1e88';ctx.fillRect(o.x+7,o.y+10,o.w,o.h);ctx.fillStyle=room===2?'#35364a':pal[2];ctx.fillRect(o.x,o.y,o.w,o.h);ctx.fillStyle=room===2?'#404257':'#51647b';ctx.fillRect(o.x+5,o.y+5,o.w-10,10);ctx.fillStyle=room===2?'#201e31':pal[0];ctx.fillRect(o.x+8,o.y+17,o.w-16,o.h-24);ctx.strokeStyle=room===2?'#4b4b63':'#7b8193';ctx.lineWidth=2;ctx.strokeRect(o.x+2,o.y+2,o.w-4,o.h-4);}
 if(typeof AR40!=="undefined")AR40.draw(ctx,run);
 for(const imp of run.enemies)if(!imp.dead&&IMP_REV2_VISUAL.impType(imp.type))IMP_REV2_VISUAL.ground(ctx,imp,run);
 if([7,8].includes(run.room))for(const e of run.enemies)if(!e.dead&&isRoom08Enemy(e.type))ROOM08_VISUAL.ground(ctx,e,run);
 // C21: bottom-layer floor scorch visuals, independent of hero sprites and hit cones.
 for(const zone of(run.cardSkillZones||[]))drawC21FireZone(ctx,run,zone);
 drawCommonRewardFx(ctx,run);
 if(!bossVictory)AR10_R10_VISUAL.aim(ctx,run,z);
 AR10_R10_VISUAL.executioner(ctx,run,z);
 if(typeof AR97_TOWER_REVIEW!=='undefined')AR97_TOWER_REVIEW.impactFX(ctx,run);
 if(!bossVictory&&run.room===11)drawRoom12SkillEffects(ctx,run);
 C19_MARK_VFX.drawMarks(ctx,run);
 drawSkillChoiceShield(ctx,run); // world-space overlay after hero sprite
 if(run.room===8)drawRoom09Root(ctx,run);
 // Play the supplied death states for mobs removed from the combat array.
 const ar98Corpse=typeof AR97_BOSS_DEATH!=='undefined'?AR97_BOSS_DEATH.record?.(run):null;
 if(typeof AR97_BOSS_DEATH!=='undefined')AR97_BOSS_DEATH.paint?.(ctx,run);
 for(const fx of run.effects){if(ar98Corpse&&fx.unitType===ar98Corpse.type&&fx.type==='spriteDeath')continue;if(fx.type!=='spriteDeath')continue;ctx.save();const endSummonDeath=typeof AR98_SUMMON_ART!=='undefined'?AR98_SUMMON_ART.death(ctx,run,fx):()=>{};try{if(!FX.original&&r7DeathFlashReady(fx)&&fx.unitType!==ROOM12_BOSS&&((fx.life||.25)-fx.t)<.05)ctx.filter='brightness(0) invert(1)';
  if(AR98_NEST_ART.death(ctx,fx,run))continue;
  if(typeof AR97_BOSS_DEATH!=='undefined'&&AR97_BOSS_DEATH.draw(ctx,fx,run))continue;
  if(typeof AR978BatPreview!=='undefined'&&AR978BatPreview.drawDeath(ctx,fx,run))continue;
  if(fx.unitType==='RIFT_SUMMON_R12'){const size=unitDrawSize({type:fx.unitType});ctx.globalAlpha*=Math.min(1,fx.t/.2);ctx.translate(fx.x-size/2,fx.y-size*62/72+(1-fx.t/(fx.life||.7))*12);drawRoom12Unit(ctx,{type:fx.unitType,windup:0},size,run);continue;}
  if(typeof HALL_EAGLE!=='undefined'&&HALL_EAGLE&&run.ar90?.k==='hall'&&run.ar90.stage===3&&fx.unitType===ROOM12_BOSS&&HALL_HARPY_MOTION.drawEagleDeath(ctx,fx,run))continue;
  const key=fx.unitType==='VOID_LORD'?'voidlord':fx.unitType==='BOSS_WATCHER'?'watcher':fx.unitType.startsWith('ELITE_OGRE')?'ogre':fx.unitType.startsWith('SKELETON')?'wraith':fx.unitType.startsWith('IMP_')||fx.unitType==='SUMMON_IMP'?'imp':fx.unitType.startsWith('BAT')?'bat':'slime';
  // OP-04: draw approved ROOM09 8-frame boss death in its world position, not on the results panel.
  if(run.room===8&&fx.unitType==='MYCO_WEAVER_R9'){
    const im=ART.room9Death,age=Math.max(0,(fx.life||1)-fx.t),fr=Math.min(7,Math.floor(age*8));
    if(im?.complete&&im.naturalWidth===2048&&im.naturalHeight===176){
      const width=148,height=width*176/256;ctx.drawImage(im,fr*256,0,256,176,fx.x-width/2,fx.y-height*.94,width,height);
    }continue;
  }
  if(run.room===10&&ROOM11_COMPOSITE.visual.has(fx.unitType)){ROOM11_COMPOSITE.visual.death(ctx,fx);continue;}if(run.room===9&&ROOM10_VISUAL.has(fx.unitType)){ROOM10_VISUAL.death(ctx,fx);continue;}if([7,8].includes(run.room)&&isRoom08Enemy(fx.unitType)){ROOM08_VISUAL.death(ctx,fx);continue;}
  if([6,8].includes(run.room)&&['SPORELING_R7','FUNGAL_GUARD_R7'].includes(fx.unitType)){ROOM07_GRAPHICS.drawDeath(ctx,fx,fx.unitType==='SPORELING_R7'?44:60);continue;}
  if(sourceRoomIndex(run.room)===5 && fx.unitType==='VOID_LORD') {
    const age=Math.max(0,(fx.life||1.25)-fx.t), m=ROOM06.SPEC.boss_room06_death;
    const frame=Math.min(m.frames-1,Math.floor(age/1.25*m.frames));
    ROOM06.frame(ctx,'boss_room06_death',frame,fx.x,fx.y,132,132);
    ROOM06.frame(ctx,'vfx_room06_death_burst',Math.min(7,Math.floor(age/1.25*8)),fx.x,fx.y-38,132,132);
    continue;
  }
  const sh=SPRITE_MANIFEST.sheets[key];if(!sh?.animations?.death)continue;
  const age=Math.max(0,(fx.life||.7)-fx.t),size=fx.unitType==='VOID_LORD'?132:fx.unitType==='BOSS_WATCHER'?104:fx.unitType.startsWith('ELITE_OGRE')?70:fx.unitType.startsWith('SKELETON')?44:fx.unitType.startsWith('IMP_')||fx.unitType==='SUMMON_IMP'?52:fx.unitType.startsWith('BAT')?36:34;
  const frame=spriteAnim(sh,'death',age);
  const oy=sh.origin?.[1]??.86;
  ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,fx.t/.18));
  const floatBat=typeof AR978BatPreview!=='undefined'&&AR978BatPreview.batApplies(fx);
  const floatY=floatBat?AR978BatPreview.legacyBatDeathShift(fx,run,age,frame,size):0;
  if(floatBat&&frame<9)AR978BatPreview.batShadow(ctx,fx.x,fx.y);
  const deathSize=typeof AR978BatPreview!=='undefined'?size*AR978BatPreview.wraithDisplayScale(fx):size;
  sheetDraw(ctx,key,key,frame,fx.x-deathSize/2,fx.y-deathSize*oy+floatY,deathSize);ctx.restore();
 }finally{endSummonDeath();ctx.restore();}}
 if(!bossVictory&&typeof AR978BatPreview!=='undefined')AR978BatPreview.drawAfterDeaths(ctx,run);
 if(!bossVictory&&run.room===8)ROOM09_VISUAL.drawWeaves(ctx,run);
 // LV16_CARDS8_DEV: Card effects below are isolated rendering only, no combat RNG.
 C19_MARK_VFX.drawBursts(ctx,run);
 for(const p of(run.cardSkillProjectiles||[]))drawC17Wave(ctx,run,p);
 for(const fx of run.effects)if(fx.type==='c17GaleHitFx')drawC17Impact(ctx,run,fx);
 for(const fx of run.effects){if(!['shieldBlock','burnBurstFx','regenHeal','fireWallContactFx'].includes(fx.type))continue;
  if(fx.type==='regenHeal'){drawCombatRegenFx(ctx,run,fx);continue;}
  if(fx.type==='fireWallContactFx'){drawC21FireContact(ctx,run,fx);continue;}
   if(fx.type==='burnBurstFx'){drawC22BurstVfx(ctx,run,fx);continue;}
  ctx.save();ctx.globalAlpha=Math.min(1,fx.t/.3);
  if(fx.type==='shieldBlock'&&!FX.original){r9Shield(ctx,run,fx);}else if(fx.type==='shieldBlock'){ctx.strokeStyle='#9fecff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius,0,Math.PI*2);ctx.stroke();}
  if(fx.type==='burnBurstFx'){ctx.strokeStyle='#ffac57';ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius*(1-fx.t/.6),0,Math.PI*2);ctx.stroke();}
  ctx.restore();}

 if(run.room===10)ROOM11_VFX.effects(ctx,run);
 if(typeof AR98_CAMPAIGN_FX!=='undefined')AR98_CAMPAIGN_FX.draw(ctx,run,true);
 if(!bossVictory&&typeof AR98_RIFT_FX!=='undefined')AR98_RIFT_FX.draw(ctx,run,true);
 AR100Ranged.drawFades(ctx,run);
 for(const p of bossVictory?[]:run.projectiles){if(typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.projectile(ctx,run,p))continue;if(ar10Bolt(ctx,p,room))continue;if(ROOM11_VFX.projectile(ctx,p,run)||ROOM10_VISUAL.projectile(ctx,p,run)||ROOM06.projectile(ctx,run,p)||IMP_REV2_VISUAL.bolt(ctx,p)||ROOM08_VISUAL.bolt(ctx,p,run))continue;ctx.fillStyle='#f8a6df';ctx.beginPath();ctx.arc(p.x,p.y,p.radius||6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff0ff';ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill()}
 for(const p of bossVictory?[]:run.projectiles)AR10_R10_VISUAL.bolt(ctx,p,run);
 for(const fx of run.effects)if(fx.type==='c20Split')C20_SPLIT_VFX.draw(ctx,fx,run.settings.lowFx);
 for(const fx of run.effects){if(run.hero.hp<=0&&['arc','bolt','flameWave','burst','finisherFx'].includes(fx.type))continue;if(typeof AR98_HERO_FX!=='undefined'&&AR98_HERO_FX.handles(fx))continue;if(fx.type==='vfx'&&!ROOM06.effect(ctx,run,fx))drawRev4FX(ctx,fx,run.settings.lowFx);else if(fx.type==='impImpact')IMP_REV2_VISUAL.impact(ctx,fx,run);else if(fx.type==='impCastRelease')IMP_REV2_VISUAL.release(ctx,fx,run);else if(fx.type==='room08Vfx')ROOM08_VISUAL.effect(ctx,fx,run);else if(fx.type==='room10Vfx')ROOM10_VISUAL.effect(ctx,fx,run.settings.lowFx);}
 if(typeof AR98_HERO_FX!=='undefined')AR98_HERO_FX.draw(ctx,run);
 for(const fx of run.effects){if(run.hero.hp<=0&&['arc','bolt','flameWave','burst','finisherFx'].includes(fx.type))continue;if(typeof AR98_HERO_FX!=='undefined'&&AR98_HERO_FX.handles(fx))continue;if(fx.type==='r9Stat')continue;if(fx.type==='c20Split'||fx.type==='c19ChargeBurst'||fx.c17MotionOwned||fx.type==='c17GaleHitFx'||fx.type==='vfx'||fx.type==='spriteDeath'||fx.type==='impImpact'||fx.type==='impCastRelease'||fx.type==='room08Vfx'||fx.type==='room10Vfx'||fx.type==='shieldBlock'||fx.type==='burnBurstFx'||fx.type==='regenHeal'||fx.type==='fireWallContactFx')continue;if(fx.text&&run.room===5)ROOM06.effect(ctx,run,fx);let alpha=(FX.original||!['arc','bolt','flameWave','burst'].includes(fx.type)?clamp(fx.t/.4,0,1):FX.phase(fx,fx.life||({arc:.3,bolt:.3,flameWave:.45,burst:.4}[fx.type])).alpha*(run.settings.lowFx?.5:1))*(!fx.text&&ar98WarningAt(run,fx.x,fx.y)?.6:1);ctx.save();ctx.globalAlpha=alpha;if(fx.type==='arc'&&!FX.original){r7Crescent(ctx,fx,'#c8ecff',.3,false);}else if(fx.type==='arc'){ctx.save();ctx.translate(fx.x,fx.y);ctx.strokeStyle=run.settings.lowFx?'#d5f2ff':'#c8ecff7a';ctx.lineWidth=run.settings.lowFx?2:3;ctx.beginPath();ctx.rotate(fx.angle||0);const half=(fx.arc||SWORD_ARC_RAD)/2;ctx.moveTo(0,0);ctx.arc(0,0,fx.radius,-half,half);ctx.closePath();if(!run.settings.lowFx){ctx.fillStyle='#c8ecff21';ctx.fill();}ctx.stroke();ctx.strokeStyle='#f7fbff';ctx.lineWidth=run.settings.lowFx?3:8;ctx.beginPath();ctx.arc(0,0,fx.radius,-half,half);ctx.stroke();ctx.restore();}else if(fx.type==='bolt'){drawSkillBoltLink(ctx,fx,run.settings.lowFx)}else if(fx.type==='flameWave'){drawSkillFlameCone(ctx,fx,run.settings.lowFx)}else if(!run.settings.lowFx&&fx.type==='burst'){ctx.strokeStyle='#ffd0ab';ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius*.7,0,Math.PI*2);ctx.stroke()}
 if(fx.text&&!fx.targetUnitType&&fx.type!=='heroHit'&&fx.type!=='heroDamageNumber'){ctx.font='bold '+(fx.centerImpact?Math.round(24+6*Math.max(0,(fx.t-.29)/.13)):17)+'px system-ui';ctx.fillStyle=fx.centerImpact?'#ffffff':fx.type==='heroHit'?'#f799a4':fx.type==='lightning'?'#77f8e9':'#fff3d0';ctx.textAlign='center';ctx.fillText(fx.text,fx.x,fx.y-32-(.42-fx.t)*33)}ctx.restore()}
 if(run.evadeState){ctx.strokeStyle='#9fffd0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(run.hero.x,run.hero.y,25,0,Math.PI*2);ctx.stroke()}
 if(run.hero.hp>0)drawCollectionAttacks(ctx,run);
 ar98DrawCombatFx(ctx,run);
 if(run.hero.hp>0)drawFinishers(ctx,run);
 drawCollectionDrops(ctx,run);
 AR98_NEST_ART.demo(ctx,run);
 // entities painter sort stable by y
 const ar98Occlusion=AR98_HERO_OCCLUSION.begin(ctx,run,z);
 let ordered=[...run.enemies.filter(e=>e.hp>0&&e.id!==ar98Corpse?.id).map(e=>({...e,hero:false})),{...run.hero,hero:true,radius:15}].sort((a,b)=>a.y-b.y);
 let ar978BarIds=null;
 if(typeof AR978BarLayout!=='undefined'&&typeof AR978BatPreview!=='undefined'&&AR978BatPreview.barsOn&&ordered.some(e=>!e.hero&&AR978BatPreview.eligible(run,e))){
  const boxes=ordered.filter(e=>!e.hero&&AR978BatPreview.eligible(run,e)&&!ROOM06.isBoss(run,e)&&e.type!==G37_ROOMS[run.room]&&!e.type.startsWith('ELITE_')).map(e=>{
   const size=unitDrawSize(e);return {id:e.id,x:e.x,y:e.y,w:Math.min(size,62),top:e.y-size*AR978BatPreview.wraithDisplayScale(e)*.9-11};
  });
  ar978BarIds=AR978BarLayout.visible(boxes,run.hero.x,run.hero.y);
  globalThis.ar978BarRecord?.({total:boxes.length,visible:[...ar978BarIds]});
 }
 for(const e of ordered){if(e.ar90Nest){AR98_NEST_ART.draw(ctx,run,e);continue;}const isHero=e.hero;const glyph=isHero?'hero':spriteFor(e,run.playtime),palE=isHero?PALETTES.hero:PALETTES[e.type];const size=isHero?64:unitDrawSize(e)*(run.ar90&&e.type===ROOM12_BOSS?1.5:1);const unit=size/16;const t=Math.floor(run.playtime*(isHero&&run.hero.moving?6:4));const dir=isHero?(Math.abs(Math.cos(e.facing))>Math.abs(Math.sin(e.facing))?(Math.cos(e.facing)<0?'left':'right'):(Math.sin(e.facing)<0?'up':'down')):'down';ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));if(!isHero&&!ROOM06.isBoss(run,e)&&(['BOSS_WATCHER','VOID_LORD','ELITE_OGRE','ELITE_OGRE_R5'].includes(e.type))){ctx.strokeStyle=e.type==='BOSS_WATCHER'||e.type==='VOID_LORD'?'#b89bff':'#f09abd';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,size*.48,size*.2,0,0,Math.PI*2);ctx.stroke()}
 const floatingBat=!isHero&&typeof AR978BatPreview!=='undefined'&&AR978BatPreview.batApplies(e);
 if(floatingBat)AR978BatPreview.batShadow(ctx);
 else if(!isHero&&typeof AR978BatPreview!=='undefined'&&(AR978BatPreview.watcherGround(ctx,run,e)||AR978BatPreview.slimeGround(ctx,run,e,size))){}
 else if(isHero||(!(typeof AR97_TOWER_REVIEW!=='undefined'&&AR97_TOWER_REVIEW.ground(ctx,e,size,run))&&!(typeof AR97_CAMPAIGN_ART!=='undefined'&&AR97_CAMPAIGN_ART.ground(ctx,e,size,run))&&!AR97_NEST_QUEEN.ground(ctx,e,size,run)&&!(typeof AR97_BOSS_PACK!=='undefined'&&AR97_BOSS_PACK.ground(ctx,e,size,run)))){ctx.save();if(isHero&&run.hero.hp<=0&&typeof AR98_DEATH_REVIEW!=='undefined')ctx.globalAlpha*=AR98_DEATH_REVIEW.heroAlpha(run);ctx.fillStyle='#04071388';ctx.beginPath();ctx.ellipse(0,5,size*.4,9,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 if(e.ar90Split){ctx.strokeStyle='#c38af9';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,3,22,9,0,0,Math.PI*2);ctx.stroke();}

 const atlasKey=isHero?'hero':e.type==='VOID_LORD'?'voidlord':e.type==='BOSS_WATCHER'?'watcher':e.type.startsWith('ELITE_OGRE')?'ogre':e.type.startsWith('SKELETON')?'wraith':e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'?'imp':e.type.startsWith('BAT')?'bat':'slime';
 const meta=SPRITE_MANIFEST.sheets[isHero?'hero_run':atlasKey];const originY=e.type===ROOM12_BOSS?108/128:e.type===ROOM12_ADD?62/72:(!isHero&&ROOM11_COMPOSITE.visual.has(e.type))?.91:(!isHero&&ROOM10_VISUAL.has(e.type))?ROOM10_VISUAL.pivot(e.type):ROOM06.isBoss(run,e)?235/256:(run.room===6&&!isHero?.88:(meta?.origin?.[1]??.86));
 drawChapter3Aura(ctx,run,e,size,originY);
 if(!isHero&&run.ar90?.stage===1&&e.ar90Mutation==='blast'){
  ctx.save();ctx.strokeStyle='#ffc266';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,4,size*.45,10,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 const ar98BreathFoot=ctx.getTransform();
 const artScale=!isHero&&typeof AR978BatPreview!=='undefined'?AR978BatPreview.wraithDisplayScale(e):1;
 if(artScale!==1)ctx.scale(artScale,artScale); // world origin = same foot pivot; no collision change
 ctx.translate(-size/2,-size*originY-(floatingBat?AR978BatPreview.batLift(e.id,run.playtime):0));
 const hit=isHero?run.hero.hitFlash>0:e.hitFlash>0;
 if(!FX.original){const age=run.playtime-(e.ar98HitAt??-10);if(!isHero&&age<.1){const k=Math.max(0,1-age/.1),a=e.ar98HitAngle||0;ctx.translate(Math.cos(a)*2*k,Math.sin(a)*2*k);if(e.ar98StrongHit)ctx.scale(1+.12*k,1-.1*k);}if(isHero&&run.hero.invuln>0)ctx.filter=Math.floor(run.playtime/.1)%2?'brightness(.5)':'brightness(1)';}
 if(!FX.original&&hit){const age=isHero?.08-run.hero.hitFlash:run.playtime-(e.ar98HitAt??-10);if(age<2/60)ctx.filter='brightness(0) invert(1)';}
 const facingIndex={down:0,right:1,up:2,left:3}[dir]||0;
 const frame=isHero?0:e.windup>0?5+t%3:t%8;
 // Masked flash: brighten only nontransparent sprite pixels, never draw AABB overlays.
 const tint=!isHero&&isChapter3Room(run.room)&&!(typeof AR97_BOSS_PACK!=='undefined'&&AR97_BOSS_PACK.ready()&&AR97_BOSS_PACK.spec(run,e))&&!(typeof AR978BatPreview!=='undefined'&&AR978BatPreview.ownPalette(run,e))?'hue-rotate(95deg) saturate(1.35)':'';
 const ar98EndBreath=isHero?()=>{}:AR98_BREATH.begin(ctx,run,e,ar98BreathFoot);
 const ar98EndPicture=AR98_HERO_OCCLUSION.unit(ar98Occlusion,isHero);
 const endSummonArt=typeof AR98_SUMMON_ART!=='undefined'&&!isHero?AR98_SUMMON_ART.begin(ctx,run,e):()=>{};
 const flashFilter=hit?(!isHero&&e.ar98StrongHit&&e.hitFlash<.065?((run.mode==='tower'||run.mode==='campaign'&&run.room===14&&e.type===G37_ROOMS[14])?'brightness(1.35) saturate(1.15)':'brightness(1.85) sepia(1) saturate(3)'):(!FX.original&&(isHero?.08-run.hero.hitFlash:run.playtime-(e.ar98HitAt??-10))<2/60?'brightness(0) invert(1)':'brightness(1.85) saturate(1.1)')):'';
 if(hit||tint)ctx.filter=[tint,flashFilter].filter(Boolean).join(' ');
 const endWhiteHit=!AR98_NATIVE_HIT_FILTER&&flashFilter==='brightness(0) invert(1)'?ar98WhiteHitSprite(ctx):null;
 try{
 if(!isHero&&typeof AR978BatPreview!=='undefined'&&AR978BatPreview.draw(ctx,run,e,size,originY)){if(run.room===9&&ROOM10_VISUAL.has(e.type))ROOM10_VISUAL.drawMonsterCues(ctx,e,run,size);}else if(!isHero&&typeof AR97_TOWER_REVIEW!=='undefined'&&AR97_TOWER_REVIEW.draw(ctx,e,size,run,originY)){}else if(!isHero&&e.type==='BAT_R2'){if(!drawAtlas(ctx,'bat',frameForSprite('bat',e,run),0,0,0,size))spritePixels(ctx,'bat',PALETTES.BAT_R1,unit,t%6,hit,dir);}else if(run.room===11&&!isHero)drawRoom12Unit(ctx,e,size,run);else if(!isHero&&typeof AR97_CAMPAIGN_ART!=='undefined'&&AR97_CAMPAIGN_ART.draw(ctx,e,size,run,originY)){}else if(!isHero&&typeof AR97_BOSS_PACK!=='undefined'&&AR97_BOSS_PACK.draw(ctx,e,size,run,originY)){}else if(run.room===10&&!isHero&&ROOM11_COMPOSITE.visual.has(e.type)){ROOM11_COMPOSITE.visual.enemy(ctx,e,run,size)}else if(run.room===9&&!isHero&&ROOM10_VISUAL.has(e.type)){ROOM10_VISUAL.enemy(ctx,e,run,size)}else if((run.room===6||(run.room===8&&e.room09Minion))&&!isHero&&(e.type==='SPORELING_R7'||e.type==='FUNGAL_GUARD_R7')){
  if(!ROOM07_GRAPHICS.drawEnemy(ctx,e,run,size))spritePixels(ctx,'slime',PALETTES.SLIME_R1,unit,t%6,hit,dir);
 }else if([7,8].includes(run.room)&&!isHero&&isRoom08Enemy(e.type)){
  if(!ROOM08_VISUAL.enemy(ctx,e,run,size))spritePixels(ctx,'skeleton',PALETTES.SKELETON_R2,unit,t%6,hit,dir);
 }else if(run.room===8&&!isHero&&e.type==='MYCO_WEAVER_R9'){
  ROOM09_VISUAL.drawBoss(ctx,e,run,size);
 }else if(!(isHero?drawHeroRev2(ctx,run.hero,run,size):(ROOM06.isBoss(run,e)?ROOM06.bossRect(ctx,run,e,size):drawAtlas(ctx,atlasKey,frameForSprite(atlasKey,e,run),facingIndex,0,0,size))))spritePixels(ctx,glyph,palE||(IMP_REV2_VISUAL.impType(e.type)?PALETTES.BAT_R1:null)||(e.type.startsWith('SKELETON')?PALETTES.SKELETON_R2:e.type.startsWith('BAT')?PALETTES.BAT_R1:e.type.startsWith('ELITE')?PALETTES.ELITE_OGRE:PALETTES.SLIME_R1),unit,t%6,hit,dir);
 }finally{endWhiteHit?.();}
 endSummonArt();
 ar98EndPicture();
 ar98EndBreath();
 ctx.filter='none';
 ctx.restore();if(!isHero){if(e.type!==G37_ROOMS[run.room]&&(!ar978BarIds||!AR978BatPreview.eligible(run,e)||ROOM06.isBoss(run,e)||e.type.startsWith('ELITE_')||ar978BarIds.has(e.id))){const wid=Math.min(size,62);ctx.fillStyle='#0a0b12';ctx.fillRect(e.x-wid/2,e.y-size*artScale*.9-11,wid,5);ctx.fillStyle=e.type.startsWith('ELITE_')?'#ffb2cb':'#f67886';ctx.fillRect(e.x-wid/2,e.y-size*artScale*.9-11,wid*(e.hp/e.maxHp),5);}
 if(e.dotRemaining>0&&!(typeof AR98_HERO_FLAME!=='undefined'&&AR98_HERO_FLAME.enabled)){ctx.fillStyle='#ffac67';ctx.fillRect(e.x-3,e.y-size*artScale*.9-19,6,5)}if(e.windup>0&&!(typeof AR978BatPreview!=='undefined'&&AR978BatPreview.eligible(run,e))){ctx.strokeStyle='#f7a4ad';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,20,0,Math.PI*2);ctx.stroke()}}}
 if(typeof AR98_HERO_FX!=='undefined'){ctx.save();ctx.globalAlpha=1;AR98_HERO_FX.drawFront(ctx,run);ctx.restore();}
 AR98_HERO_OCCLUSION.draw(ar98Occlusion);
 r9Draw(ctx,run);
 const finisherBadges=heroFinisherBadges(run);
 AR35.draw(ctx,run,{w,h,z,camX,camY,badges:finisherBadges});
 const guardFX=run.effects.find(f=>f.type==='g37Block'&&f.t>0);
 if(guardFX){ctx.save();ctx.fillStyle=G37_DARK;ctx.font='bold 12px system-ui';ctx.textAlign='center';
 const x=Math.round(run.hero.x), y=Math.round(run.hero.y);
 for(const [dx,dy] of [[-21,-23],[19,-23],[-17,-8],[15,-8]])ctx.fillRect(x+dx,y+dy,3,2);
 ctx.fillText('막음',x,y-36);ctx.restore();}
 ar98TrimDamageNumbers(run,camX,camY,w,h,z);
 const showHeroDamage=drawHeroDamageNumbers(ctx,run,camY+6/z,finisherBadges.length?19:0);
 drawHeroGauges(ctx,run,camY+6/z+(showHeroDamage?25:0),camX+4/z,camX+(w-4)/z,finisherBadges);
 if(!bossVictory&&room===17)for(const h of run.hazards)if(!ar98DeadOwner(run,h)&&h.pattern==='voidPierce')ar10Line(ctx,h,true);
 if(run.room===10){
   for(const e of run.enemies)if(e.type==='RIFT_RUSHER_R11'&&e.r11State==='basic_warn'&&!e.dead&&e.hp>0&&e.windup>0){
     const r=ROOM11_RUSHER.SPEC.range+6;
     ctx.save();ctx.globalAlpha=.95;ctx.beginPath();ctx.arc(e.x,e.y,r,0,Math.PI*2);
     ctx.lineWidth=7;ctx.strokeStyle='#251217';ctx.stroke();ctx.lineWidth=3.5;ctx.strokeStyle='#ffe2bd';ctx.stroke();ctx.restore();
   }
 }
 if(!bossVictory&&typeof AR978BatPreview!=='undefined')AR978BatPreview.drawWarningLayer(ctx,run);
 drawEnemyDamageNumbers(ctx,run,camX,camY,w,h,z);
 if(!bossVictory)ar98DrawWarningEdges(ctx,run);
 ctx.restore();
 if(typeof AR98_SUMMON_ART!=='undefined')AR98_SUMMON_ART.demo(ctx,run,w,h);
 if(!run.settings.lowFx&&run.effects.some(f=>f.type==='ar98HurtBorder'&&f.t>0)){ctx.save();ctx.globalAlpha=.25;ctx.strokeStyle='#b82020';ctx.lineWidth=12;ctx.strokeRect(6,6,w-12,h-12);ctx.restore();}
 // Off-screen enemy radar. Draw grouped direction signals, not one marker per mob.
 const groups=new Map();
 for(const enemy of run.enemies){if(enemy.dead||enemy.hp<=0)continue;
  const sx=(enemy.x-camX)*z,sy=(enemy.y-camY)*z;
  if(sx>=20&&sx<=w-20&&sy>=25&&sy<=h-20)continue;
  let angle=Math.atan2(sy-h/2,sx-w/2),sector=(Math.round(angle/(Math.PI/4))+8)%8;
  const g=groups.get(sector)||{count:0,angle,elite:false,boss:false};g.count++;g.elite||=enemy.type.startsWith('ELITE_OGRE');g.boss||=['BOSS_WATCHER','VOID_LORD'].includes(enemy.type);groups.set(sector,g);
 }
 for(const g of groups.values()){
  const dx=Math.cos(g.angle),dy=Math.sin(g.angle),r=Math.min((w/2-20)/Math.max(.001,Math.abs(dx)),(h/2-20)/Math.max(.001,Math.abs(dy)));
  const x=clamp(w/2+dx*r,20,w-20),y=clamp(h/2+dy*r,20,h-(g.count>1?28:20));
  ctx.save();ctx.translate(x,y);ctx.rotate(g.angle+Math.PI/2);ctx.fillStyle=g.boss?'#c59bf8':g.elite?'#ed9bdd':'#80c9b7';ctx.globalAlpha=.93;
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(10,9);ctx.lineTo(-10,9);ctx.closePath();ctx.fill();ctx.restore();
  if(g.count>1){ctx.fillStyle='#e2f6ec';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(g.count,x,y+18)}
 }
 drawAr08Cue(ctx,run,camX,camY,w,h,z);

}


function ar98DeadOwner(run,fx){const id=fx.owner??fx.unitId;if(id==null)return false;const e=run.enemies.find(e=>e.id===id);return !e||e.dead||e.hp<=0;}
