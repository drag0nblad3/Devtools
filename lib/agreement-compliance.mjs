// Evaluate observable agreement clauses without inferring motive or imposing
// enforcement. Unknown evidence is not a breach.
export function assessAgreements({agreements,observations,maxChecks=1000000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(agreements)||agreements.length>100000||!Array.isArray(observations)||observations.length>1000000||!qty(maxChecks))throw Error("invalid agreement");
 const obs=new Map(),ids=new Set(),results=[];const key=(party,metric)=>JSON.stringify([party,metric]);
 for(const o of observations){if(!o||!tag(o.party)||!tag(o.metric)||!Number.isFinite(o.value)||obs.has(key(o.party,o.metric)))throw Error("invalid observation");obs.set(key(o.party,o.metric),o.value)}
 for(const a of agreements){if(!a||!tag(a.id)||ids.has(a.id)||!Array.isArray(a.clauses)||a.clauses.length>10000)throw Error("invalid agreement clauses");ids.add(a.id);const cs=new Set();for(const c of a.clauses){if(!c||!tag(c.id)||cs.has(c.id)||!tag(c.party)||!tag(c.metric)||!Number.isFinite(c.min)||!Number.isFinite(c.max)||c.min>c.max)throw Error("invalid clause");cs.add(c.id)}}
 let checks=0;
 for(const a of agreements){if(a.clauses.length>maxChecks-checks)return {status:"budget",results,checks};const clauses=a.clauses.map(c=>{checks++;const value=obs.get(key(c.party,c.metric));return {id:c.id,status:value===undefined?"unknown":value<c.min||value>c.max?"breach":"met"}});results.push({id:a.id,status:clauses.some(c=>c.status==="breach")?"breach":clauses.some(c=>c.status==="unknown")?"unknown":"met",clauses})}
 return {status:"complete",results,checks};
}
