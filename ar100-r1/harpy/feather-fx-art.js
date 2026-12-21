/* Runway pixel art; drawing only. The old effects stay available as a fallback. */
const HALL_FX_ART=(()=>{
 const enabled=new URLSearchParams(location.search).get('ink')!=='original' &&
  HALL_POLISH_FX&&HALL_DIRECTIONS&&HALL_STEEL_FX;
 const atlas=enabled?new Image():null;
 if(atlas)atlas.src='./harpy/feather-fx-atlas.png?v=47';
 const regions={feather:[5,24,54,16],streak:[71,26,49,12],chips:[149,21,22,21],small:[206,27,36,10]};
 const ready=()=>atlas?.complete&&atlas.naturalWidth===256&&atlas.naturalHeight===64;
 function draw(ctx,k,x,y,w,h){
  if(!ready()||!regions[k])return false;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(atlas,...regions[k],x,y,w,h);
  return true;
 }
 return Object.freeze({ready,draw});
})();
