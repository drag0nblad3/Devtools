const vec=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
const nonnegative=v=>Number.isFinite(v)&&v>=0;
const length=v=>Math.hypot(...v);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cap=(v,n)=>{const s=length(v);return s>n?v.map(x=>x*n/s):v.slice()};
// Closest separation over a finite horizon for two constant-velocity discs.
export function closestApproach(offset,relativeVelocity,horizon){
 if(!vec(offset)||!vec(relativeVelocity)||!nonnegative(horizon))throw Error("invalid approach");
 const vv=dot(relativeVelocity,relativeVelocity);
 const time=vv===0?0:Math.max(0,Math.min(horizon,-dot(offset,relativeVelocity)/vv));
 return {time,distance:Math.hypot(offset[0]+relativeVelocity[0]*time,offset[1]+relativeVelocity[1]*time)};
}
// Local sampled velocity planning. The caller supplies perceived neighbors only.
export function steer(self,preferred,neighbors,{horizon=1,dt=.1,maxSpeed=1,maxAcceleration=10,margin=.05,angles=12,speeds=[1,.5,0],maxNeighbors=32,sideBias=0}={}){
 if(!self||typeof self.id!=="string"||!vec(self.position)||!vec(self.velocity)||!nonnegative(self.radius)||!vec(preferred)||!Array.isArray(neighbors)||neighbors.length>100000||!Number.isFinite(horizon)||horizon<=0||!Number.isFinite(dt)||dt<=0||![maxSpeed,maxAcceleration,margin].every(nonnegative)||!Number.isSafeInteger(angles)||angles<4||angles>64||!Array.isArray(speeds)||!speeds.length||speeds.length>16||speeds.some(s=>!nonnegative(s)||s>1)||!Number.isSafeInteger(maxNeighbors)||maxNeighbors<1||maxNeighbors>1024||![-1,0,1].includes(sideBias))throw Error("invalid steering");
 const seen=new Set([self.id]),near=[];
 for(const n of neighbors){
  if(!n||typeof n.id!=="string"||seen.has(n.id)||!vec(n.position)||!vec(n.velocity)||!nonnegative(n.radius))throw Error("invalid neighbor");
  seen.add(n.id);const offset=sub(n.position,self.position);
  near.push({id:n.id,offset,velocity:n.velocity.slice(),radius:self.radius+n.radius+margin,distance:length(offset)});
 }
 // Prioritize closest potential contact (surface gap) rather than center distance.
 near.sort((a,b)=>(a.distance-a.radius)-(b.distance-b.radius)||(a.id<b.id?-1:1));
 const selected=near.slice(0,maxNeighbors),truncated=selected.length<near.length;
 const target=cap(preferred,maxSpeed),base=length(target)>0?Math.atan2(target[1],target[0]):0;
 const samples=[target,[0,0],cap(self.velocity,maxSpeed)];
 for(const s of speeds)for(let j=0;j<angles;j++){
  const a=base+2*Math.PI*j/angles;samples.push([Math.cos(a)*maxSpeed*s,Math.sin(a)*maxSpeed*s])
 }
 const deltaLimit=maxAcceleration*dt;let best=null,checks=0;
 for(const sample of samples){
  const change=cap(sub(sample,self.velocity),deltaLimit);
  const v=[self.velocity[0]+change[0],self.velocity[1]+change[1]];
  // If initially overspeed, decelerate within the actual acceleration limit.
  if(length(v)>Math.max(maxSpeed,length(self.velocity))+1e-9)continue;
  let risk=0,clearance=Infinity,overlap=false;
  for(const n of selected){
   const relative=sub(n.velocity,v),a=closestApproach(n.offset,relative,horizon);checks++;
   const gap=a.distance-n.radius;clearance=Math.min(clearance,gap);
   if(gap<0){
    const start=n.distance-n.radius;const end=Math.hypot(n.offset[0]+relative[0]*horizon,n.offset[1]+relative[1]*horizon)-n.radius;
    // Already-overlapping proxies may move apart; prefer greater separation.
    if(start<0&&dot(n.offset,relative)>=0&&end>start)risk+=Math.max(0,-end)+(-start)*.05;
    else {risk+=-gap+1;overlap=true}
   }
  }
  const cross=target[0]*v[1]-target[1]*v[0],preference=length(sub(v,target))+.05*length(change)-sideBias*Math.sign(cross)*1e-7;
  const item={velocity:v,risk,preference,clearance:clearance===Infinity?null:clearance,overlap};
  if(!best||Number(item.overlap)<Number(best.overlap)||item.overlap===best.overlap&&(item.risk<best.risk-1e-9||Math.abs(item.risk-best.risk)<=1e-9&&item.preference<best.preference))best=item;
 }
 return {status:truncated?"budget":best.overlap?"conflict":best.risk>0?"separating":"clear",...best,checks,neighbors:selected.length,truncated};
}
