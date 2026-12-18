// Pure presentation sampler. Feet never translate below the ground or change scale.
const AR98_DEATH_MOTION=(()=>{
 const clamp=v=>Math.max(0,Math.min(1,v)),topple=.75,tail=.25,dropTime=.3;
 function sample(age,{wide=false,hover=0,sign=1}={}){
  const delay=hover>0?dropTime:0,t=Math.max(0,age-delay),u=clamp(t/topple);
  const max=(wide?55:85)*Math.PI/180,angle=max*Math.pow(u,2.2);
  const fadeAt=topple*Math.pow((Math.PI/4)/max,1/2.2);
  const alpha=1-clamp((t-fadeAt)/(topple+tail-fadeAt));
  return {angle:angle*(sign<0?-1:1),alpha,drop:hover*clamp(age/dropTime)**2,done:age>=delay+topple+tail};
 }
 function body(c,im,x,y,s,{px=0,py=0,hover=0}={}){
  c.save();c.filter='none';c.globalAlpha*=s.alpha;
  c.translate(x,y-hover+s.drop);c.rotate(s.angle);
  c.drawImage(im,-px,-py+hover);c.restore();
 }
 return {sample,body,holdMs:1650};
})();
