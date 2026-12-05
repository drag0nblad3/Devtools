// Portable reference kernel; see docs/advanced-game-systems.md.
export function observedStoryThreads({observations,now,maxDepth=8,maxThreads=20}){
 if(!Array.isArray(observations)||observations.length>10000||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>64||!Number.isSafeInteger(maxThreads)||maxThreads<0||maxThreads>1000)throw Error("invalid story query");
 const byId=new Map();for(const e of observations){if(typeof e?.id!=="string"||!e.id||byId.has(e.id)||!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>now||typeof e.kind!=="string"||!Array.isArray(e.causes)||e.causes.length>32||e.causes.some(c=>typeof c!=="string")||new Set(e.causes).size!==e.causes.length||!Number.isFinite(e.salience)||e.salience<0||typeof e.open!=="boolean")throw Error("invalid observation");byId.set(e.id,e)}
 for(const e of byId.values())for(const c of e.causes){const p=byId.get(c);if(p&&(p.tick>=e.tick))throw Error("nonpreceding cause")}
 const ordered=[...byId.values()].filter(e=>e.open).sort((a,b)=>b.salience-a.salience||b.tick-a.tick||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,maxThreads);
 return ordered.map(e=>{const seen=new Set(),queue=[[e.id,0]],events=[],missing=new Set();let truncated=false;
  for(let i=0;i<queue.length;i++){const [id,d]=queue[i];if(seen.has(id))continue;seen.add(id);const v=byId.get(id);if(!v){missing.add(id);continue}events.push({id:v.id,kind:v.kind,tick:v.tick});if(d+1>=maxDepth){if(v.causes.length)truncated=true;continue}for(const c of v.causes)if(!seen.has(c))queue.push([c,d+1])}
  return {anchor:e.id,events:events.sort((a,b)=>a.tick-b.tick||(a.id<b.id?-1:a.id>b.id?1:0)),unobservedCauseCount:missing.size,truncated};
 });
}
