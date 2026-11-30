// Sparse next-wake selection for independent actors. Explicit external
// invalidations wake affected actors early. This reference scans the supplied
// actor list once; use an event agenda to avoid scanning all actors per tick.
export function planActorWakes({actors,invalidations,tick,maxReady=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(actors)||actors.length>1000000||!Array.isArray(invalidations)||invalidations.length>1000000||!qty(tick)||!qty(maxReady))throw Error("invalid wakes");
 const rows=new Map(),changed=new Set();
 for(const a of actors){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.nextWake)||!Number.isFinite(a.priority??0))throw Error("invalid actor");rows.set(a.id,{...a})}
 for(const id of invalidations){if(!rows.has(id))throw Error("unknown invalidated actor");changed.add(id)}
 const ready=[],pending=[];
 for(const a of rows.values()){if(changed.has(a.id)||a.nextWake<=tick)ready.push(a);else pending.push(a)}
 ready.sort((a,b)=>(b.priority??0)-(a.priority??0)||a.nextWake-b.nextWake||(a.id<b.id?-1:1));
 const chosen=ready.slice(0,maxReady),deferred=ready.slice(maxReady);let nextTick=null;
 for(const a of pending)nextTick=nextTick===null?a.nextWake:Math.min(nextTick,a.nextWake);
 if(deferred.length)nextTick=tick;
 return {status:deferred.length?"budget":"complete",ready:chosen.map(a=>a.id),deferred:deferred.map(a=>a.id),nextTick,scanned:actors.length};
}
