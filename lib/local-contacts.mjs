import {sweepPairs} from "./broadphase.mjs";
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const nonnegative=v=>Number.isFinite(v)&&v>=0;
const idOrder=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
// Positional sphere contacts, useful for granular/crowd proxies. Not continuous collision.
export function solveContacts(bodies,{iterations=8,maxChecks=1000000,maxPairs=100000,relaxation=.8,tolerance=1e-6}={}){
 if(!Array.isArray(bodies)||bodies.length>10000||!Number.isSafeInteger(iterations)||iterations<1||iterations>100||![maxChecks,maxPairs].every(n=>Number.isSafeInteger(n)&&n>0)||!Number.isFinite(relaxation)||relaxation<=0||relaxation>1||!nonnegative(tolerance))throw Error("invalid contacts settings");
 const ids=new Set(),ps=bodies.map(b=>{
  if(typeof b.id!=="string"||!b.id||ids.has(b.id)||!vec(b.position)||!nonnegative(b.radius)||!nonnegative(b.invMass))throw Error("invalid contact body");
  ids.add(b.id);return {...b,position:b.position.slice()}
 }).sort(idOrder);
 const index=new Map(ps.map((p,i)=>[p.id,i]));
 let checks=0,pairs=0,steps=0,overlap=0,contacts=0,immovable=0,status="limit";
 // Jacobi accumulation avoids changes in candidate order changing pair positions.
 // Average multiple corrections to reduce dense-cluster overshoot.
 for(let pass=0;pass<=iterations;pass++){
  const remainingChecks=maxChecks-checks,remainingPairs=maxPairs-pairs;
  if(remainingChecks<=0||remainingPairs<=0){status="budget";break}
  const result=sweepPairs(ps.map(p=>({id:p.id,min:p.position.map(v=>v-p.radius),max:p.position.map(v=>v+p.radius)})),{maxChecks:remainingChecks,maxPairs:remainingPairs});
  checks+=result.checks;pairs+=result.pairs.length;
  if(result.status!=="complete"){status="budget";break}
  const corrections=ps.map(()=>[0,0,0]),counts=new Uint32Array(ps.length);
  overlap=0;contacts=0;immovable=0;
  for(const [aid,bid] of result.pairs){
   const ai=index.get(aid),bi=index.get(bid),a=ps[ai],b=ps[bi];
   const d=b.position.map((v,k)=>v-a.position[k]),distance=Math.hypot(...d),depth=a.radius+b.radius-distance;
   if(depth<=tolerance)continue;
   contacts++;overlap=Math.max(overlap,depth);
   const den=a.invMass+b.invMass;if(den===0){immovable++;continue}
   const n=distance>0?d.map(v=>v/distance):[1,0,0];
   if(a.invMass>0){counts[ai]++;for(let k=0;k<3;k++)corrections[ai][k]-=n[k]*depth*a.invMass/den}
   if(b.invMass>0){counts[bi]++;for(let k=0;k<3;k++)corrections[bi][k]+=n[k]*depth*b.invMass/den}
  }
  if(contacts===0){status="clear";break}
  if(contacts===immovable){status="immovable";break}
  if(pass===iterations)break; // Final scan reports actual residual, without applying further corrections.
  for(let i=0;i<ps.length;i++)if(counts[i]){
   const p=ps[i];for(let k=0;k<3;k++)p.position[k]+=relaxation*corrections[i][k]/counts[i];
   if(!vec(p.position))throw Error("nonfinite contact position");
  }
  steps++;
 }
 return {status,bodies:ps,iterations:steps,checks,pairs,contacts:status==="budget"?null:contacts,maxOverlap:status==="budget"?null:overlap,immovable:status==="budget"?null:immovable}
}
