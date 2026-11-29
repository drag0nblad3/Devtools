// Sequential normal and Coulomb friction impulses for translational contact proxies.
// Normals point from A toward B; contacts are supplied by the trusted world adapter.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,k)=>a.map(x=>x*k);
const nonnegative=n=>Number.isFinite(n)&&n>=0;
const unit=n=>nonnegative(n)&&n<=1;
const label=s=>typeof s==="string"&&s.length>0;
export function resolveImpulses(bodies,contacts,{iterations=8,restitutionThreshold=.1}={}){
 if(!Array.isArray(bodies)||bodies.length>100000||!Array.isArray(contacts)||contacts.length>100000||!Number.isSafeInteger(iterations)||iterations<1||iterations>64||!nonnegative(restitutionThreshold))throw Error("invalid impulse settings");
 const byId=new Map(),ps=bodies.map(b=>{
  if(!label(b.id)||byId.has(b.id)||!vec(b.velocity)||!nonnegative(b.invMass))throw Error("invalid contact body");
  const p={id:b.id,velocity:b.velocity.slice(),invMass:b.invMass};byId.set(b.id,p);return p
 }).sort((a,b)=>a.id<b.id?-1:1);
 const seen=new Set(),cs=contacts.map(c=>{
  if(!label(c.id)||seen.has(c.id)||!byId.has(c.a)||!byId.has(c.b)||c.a===c.b||!vec(c.normal)||!unit(c.restitution??0)||!nonnegative(c.friction??0))throw Error("invalid contact");
  seen.add(c.id);const len=Math.hypot(...c.normal);if(!Number.isFinite(len)||len<1e-12)throw Error("zero normal");
  const n=scale(c.normal,1/len),a=byId.get(c.a),b=byId.get(c.b),v=dot(sub(b.velocity,a.velocity),n),target=v< -restitutionThreshold?-(c.restitution??0)*v:0;
  return {id:c.id,a,b,n,target,friction:c.friction??0,normalImpulse:0,tangentImpulse:[0,0,0]}
 }).sort((a,b)=>a.id<b.id?-1:1);
 function apply(c,j){c.a.velocity=sub(c.a.velocity,scale(j,c.a.invMass));c.b.velocity=add(c.b.velocity,scale(j,c.b.invMass));if(!vec(c.a.velocity)||!vec(c.b.velocity))throw Error("nonfinite impulse")}
 let solved=0;
 for(let k=0;k<iterations;k++)for(const c of cs){
  const den=c.a.invMass+c.b.invMass;if(den===0)continue;
  let relative=sub(c.b.velocity,c.a.velocity),vn=dot(relative,c.n);
  const previous=c.normalImpulse;c.normalImpulse=Math.max(0,previous+(c.target-vn)/den);
  apply(c,scale(c.n,c.normalImpulse-previous));
  relative=sub(c.b.velocity,c.a.velocity);
  const tangent=sub(relative,scale(c.n,dot(relative,c.n))),candidate=sub(c.tangentImpulse,scale(tangent,1/den)),len=Math.hypot(...candidate),limit=c.friction*c.normalImpulse;
  const next=len>limit?scale(candidate,limit/len):candidate;
  apply(c,sub(next,c.tangentImpulse));c.tangentImpulse=next;solved++;
 }
 let maxClosing=0;
 for(const c of cs)if(c.a.invMass+c.b.invMass>0)maxClosing=Math.max(maxClosing,Math.max(0,-dot(sub(c.b.velocity,c.a.velocity),c.n)));
 return {bodies:ps,contacts:cs.map(c=>({id:c.id,normalImpulse:c.normalImpulse,tangentImpulse:c.tangentImpulse.slice()})),iterations,solved,maxClosing}
}
