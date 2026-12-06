// See docs/locomotion-performance.md.
export function planLocomotionWork({actors,tick,budget,maxJobs=1000}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(actors)||actors.length>100000||!u(tick)||!u(budget)||!u(maxJobs))throw Error("invalid locomotion budget");
 const seen=new Set();for(const a of actors){if(typeof a?.id!=="string"||!a.id||seen.has(a.id)||!u(a.cost)||a.cost<1||!u(a.lastPlan)||a.lastPlan>tick||!u(a.interval)||a.interval<1||!Number.isFinite(a.importance)||typeof a.critical!=="boolean"||typeof a.dirty!=="boolean")throw Error("invalid actor");seen.add(a.id)}
 const due=actors.filter(a=>a.critical||a.dirty||tick-a.lastPlan>=a.interval).sort((a,b)=>Number(b.critical)-Number(a.critical)||Number(b.dirty)-Number(a.dirty)||(tick-b.lastPlan)/b.interval-(tick-a.lastPlan)/a.interval||b.importance-a.importance||(a.id<b.id?-1:1));
 let spent=0;const jobs=[],deferred=[];for(const a of due){if(jobs.length>=maxJobs||a.cost>budget-spent){deferred.push({id:a.id,critical:a.critical});continue}spent+=a.cost;jobs.push(a.id)}
 return {status:deferred.some(d=>d.critical)?"critical_overload":"complete",jobs,deferred,spent};
}
