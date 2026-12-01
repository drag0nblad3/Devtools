// Reverse typed-reference impact from the existing validated content registry.
// This is a snapshot diagnostic, not an automatic cascade-delete operation.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160;
const key=(type,id)=>JSON.stringify([type,id]),cmp=(a,b)=>a<b?-1:a>b?1:0;
export function contentImpact({registry,changed,maxRecords=100000,maxEdges=500000,maxVisits=100000}){
 if(!registry||typeof registry.snapshot!=="function"||typeof registry.references!=="function"||typeof registry.resolve!=="function"||!Array.isArray(changed)||changed.length>maxRecords||![maxRecords,maxEdges,maxVisits].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000))throw Error("invalid content impact");
 const snapshot=registry.snapshot(),reverse=new Map(),records=new Map();
 for(const g of snapshot.groups)for(const r of g.records){if(records.size>=maxRecords)return {status:"budget",phase:"records",revision:snapshot.revision};const k=key(g.type,r.id);records.set(k,{type:g.type,id:r.id});reverse.set(k,[])}
 let edges=0;
 for(const [from,r] of records){for(const ref of registry.references(r.type,r.id)){
  if(++edges>maxEdges)return {status:"budget",phase:"edges",revision:snapshot.revision};
  const target=key(ref.type,ref.resolved);if(!reverse.has(target))throw Error("unresolved live reference");
  reverse.get(target).push({from,field:ref.field,referencedAs:ref.id});
 }}
 const roots=new Set();
 for(const c of changed){if(!c||!tag(c.type)||!tag(c.id))throw Error("invalid changed content");const resolved=registry.resolve(c.type,c.id);if(resolved===null)throw Error("unknown changed content");roots.add(key(c.type,resolved))}
 const queue=[...roots].sort(cmp),distance=new Map(queue.map(k=>[k,0])),via=new Map();let visits=0;
 for(let i=0;i<queue.length;i++){
  const k=queue[i];
  for(const ref of reverse.get(k).sort((a,b)=>cmp(a.from,b.from)||cmp(a.field,b.field)||cmp(a.referencedAs,b.referencedAs))){
   if(++visits>maxVisits)return {status:"budget",phase:"walk",revision:snapshot.revision};
   if(distance.has(ref.from))continue;distance.set(ref.from,distance.get(k)+1);queue.push(ref.from);via.set(ref.from,{target:records.get(k),field:ref.field,referencedAs:ref.referencedAs});
  }
 }
 return {status:"complete",revision:snapshot.revision,roots:[...roots].sort(cmp).map(k=>records.get(k)),affected:queue.filter(k=>!roots.has(k)).map(k=>({...records.get(k),distance:distance.get(k),via:via.get(k)})),edges,visits};
}
