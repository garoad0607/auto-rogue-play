const AR978BarLayout=(()=>{
 // Preserve every non-overlapping bar. Break distance ties by original enemy id.
 function visible(rows,hx,hy){
  const dist=e=>(e.x-hx)**2+(e.y-hy)**2;
  const sorted=[...rows].sort((a,b)=>dist(a)-dist(b)||a.id-b.id);
  const kept=[],ids=new Set();
  for(const a of sorted){
   if(kept.some(b=>Math.abs(a.x-b.x)<(a.w+b.w)/2+1&&Math.abs(a.top-b.top)<6))continue;
   ids.add(a.id);kept.push(a);
  }
  return ids;
 }
 return {visible};
})();
if(typeof module!=='undefined')module.exports=AR978BarLayout;
