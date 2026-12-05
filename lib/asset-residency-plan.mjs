// Deterministic, dependency-aware working-set planner. Byte estimates are
// caller-provided resident estimates, not measured GPU memory. No I/O.
const id=v=>typeof v==="string"&&v.length>0&&v.length<=160;
const uint=v=>Number.isSafeInteger(v)&&v>=0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function planAssetResidency({assets,requests,resident=[],capacity,maxAssets=20000,maxEdges=100000,maxVisits=1000000}){
 if(![capacity,maxAssets,maxEdges,maxVisits].every(uint)||maxAssets>100000||maxEdges>1000000||maxVisits>10000000||!Array.isArray(assets)||assets.length>maxAssets||!Array.isArray(requests)||requests.length>maxAssets||!Array.isArray(resident)||resident.length>maxAssets)throw Error("invalid residency plan");
 const by=new Map(),incoming=new Map(),dependents=new Map();let edges=0;
 for(const a of assets){if(!a||!id(a.id)||by.has(a.id)||!uint(a.bytes)||!Array.isArray(a.dependencies??[])||new Set(a.dependencies??[]).size!==(a.dependencies??[]).length)throw Error("invalid asset");by.set(a.id,{...a,dependencies:[...(a.dependencies??[])].sort(cmp)});incoming.set(a.id,(a.dependencies??[]).length);dependents.set(a.id,[]);edges+=(a.dependencies??[]).length;if(edges>maxEdges)throw Error("asset edge budget")}
 for(const a of by.values())for(const d of a.dependencies){if(!by.has(d)||d===a.id)throw Error("invalid asset dependency");dependents.get(d).push(a.id)}
 // One canonical topological order, independent of input order.
 const queue=[...by.keys()].filter(k=>incoming.get(k)===0).sort(cmp),order=[];
 for(let i=0;i<queue.length;i++){const k=queue[i];order.push(k);for(const d of dependents.get(k).sort(cmp)){const count=incoming.get(d)-1;incoming.set(d,count);if(count===0)queue.push(d)}}
 if(order.length!==by.size)return {status:"cycle",unresolved:[...by.keys()].filter(k=>incoming.get(k)>0).sort(cmp)};
 if(new Set(resident).size!==resident.length||resident.some(k=>!by.has(k)))throw Error("invalid resident set");
 const ids=new Set();for(const r of requests){if(!r||!id(r.id)||ids.has(r.id)||!by.has(r.id)||!Number.isFinite(r.priority??0)||r.required!==undefined&&typeof r.required!=="boolean")throw Error("invalid asset request");ids.add(r.id)}
 const selected=new Set(),accepted=[],deferred=[];let used=0,visits=0;
 for(const r of [...requests].sort((a,b)=>Number(!!b.required)-Number(!!a.required)||(b.priority??0)-(a.priority??0)||cmp(a.id,b.id))){
  const closure=new Set(),stack=[r.id];let extra=0;
  while(stack.length){if(++visits>maxVisits)return {status:"budget",visits};const k=stack.pop();if(selected.has(k)||closure.has(k))continue;closure.add(k);const a=by.get(k);extra+=a.bytes;if(!Number.isSafeInteger(extra))throw Error("asset byte overflow");for(const d of a.dependencies)stack.push(d)}
  if(extra>capacity-used){if(r.required)return {status:"required_overflow",id:r.id,requiredBytes:extra,availableBytes:capacity-used};deferred.push({id:r.id,additionalBytes:extra});continue}
  for(const k of closure)selected.add(k);used+=extra;accepted.push(r.id);
 }
 const existing=new Set(resident),keep=order.filter(k=>selected.has(k)&&existing.has(k)),load=order.filter(k=>selected.has(k)&&!existing.has(k)),evict=order.filter(k=>existing.has(k)&&!selected.has(k)).reverse();
 // Evict in reverse dependency order, then load in dependency order.
 // Consumers must pin assets held by live scenes via required requests.
 return {status:"planned",bytes:used,capacity,keep,load,evict,accepted,deferred,visits};
}
