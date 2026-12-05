import {planDynamicContactSupport} from "./dynamic-contact-support.mjs";
// Replan the support load before lifting any contact. Consumer supplies
// actual observations, authorized grip/force directions and collision checks.
export function planContactStep({feedback,contacts,release=[],acquire=[],maxAttempts=16,maxChecks=2000000,warmStart=[]}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!feedback||!Array.isArray(contacts)||contacts.length>32||!Array.isArray(release)||!Array.isArray(acquire)||release.length>32||acquire.length>32||!u(maxAttempts)||maxAttempts>64||!u(maxChecks))throw Error("invalid step");
 const map=new Map();for(const c of contacts){if(!id(c?.id)||map.has(c.id))throw Error("invalid contact");map.set(c.id,c)}
 const seen=new Set();for(const c of acquire){if(!id(c?.id)||map.has(c.id)||seen.has(c.id)||typeof c.confirmed!=="boolean")throw Error("invalid acquisition");seen.add(c.id);if(c.confirmed)map.set(c.id,c)}
 if(map.size>32)return {status:"capacity",loads:[],checks:0,attempts:0};
 const requested=new Set();for(const r of release){if(!id(r?.id)||requested.has(r.id)||!contacts.some(c=>c.id===r.id)||!Number.isFinite(r.priority??0))throw Error("invalid release");requested.add(r.id)}
 let attempts=0,checks=0,seed=warmStart;
 const solve=()=>{attempts++;const r=planDynamicContactSupport({...feedback,contacts:[...map.values()],maxChecks:maxChecks-checks,warmStart:seed});checks+=r.diagnostic.checks;if(r.status==="complete")seed=r.warmStart;return r};
 if(maxAttempts===0)return {status:"budget",loads:[],checks,attempts};
 let result=solve();if(result.status!=="complete")return {status:result.status,loads:[],checks,attempts};
 const admitted=[],deferred=[];
 for(const r of [...release].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(attempts>=maxAttempts||checks>=maxChecks){deferred.push(r.id);continue}
  const old=map.get(r.id);map.delete(r.id);const next=solve();
  if(next.status==="complete"){admitted.push(r.id);result=next}else{map.set(r.id,old);deferred.push(r.id)}
 }
 return {status:"complete",contacts:[...map.keys()].sort(),admitted,deferred,loads:result.loads,warmStart:result.warmStart,checks,attempts};
}
