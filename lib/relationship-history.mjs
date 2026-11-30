// Directed individual/group relationships updated from explicit encounters.
// Trust and affinity are independent. No hidden moral/religious scoring.
export function updateRelationships({relationships,events,tick,decay=0,maxEdges=1000000}){
 const tag=v=>typeof v==="string"&&v.length>0,unit=v=>Number.isFinite(v)&&v>=-1&&v<=1,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(relationships)||relationships.length>maxEdges||!Array.isArray(events)||events.length>100000||!qty(tick)||!Number.isFinite(decay)||decay<0||decay>1||!qty(maxEdges))throw Error("invalid relationships");
 const key=(a,b)=>JSON.stringify([a,b]),rows=new Map(),ids=new Set(),receipts=[];
 for(const r of relationships){if(!r||!tag(r.from)||!tag(r.to)||r.from===r.to||rows.has(key(r.from,r.to))||!unit(r.trust)||!unit(r.affinity)||!qty(r.updated)||r.updated>tick)throw Error("invalid relationship");rows.set(key(r.from,r.to),{...r})}
 for(const e of events){
  if(!e||!tag(e.id)||ids.has(e.id)||!tag(e.from)||!tag(e.to)||e.from===e.to||!unit(e.trust)||!unit(e.affinity)||!Number.isFinite(e.weight)||e.weight<0||e.weight>1)throw Error("invalid encounter");ids.add(e.id);
  const k=key(e.from,e.to),old=rows.get(k);
  if(!old&&rows.size>=maxEdges){receipts.push({id:e.id,status:"budget"});continue}
  const r=old??{from:e.from,to:e.to,trust:0,affinity:0,updated:tick},factor=(1-decay)**(tick-r.updated);
  const trust=r.trust*factor,affinity=r.affinity*factor;
  rows.set(k,{...r,trust:trust+(e.trust-trust)*e.weight,affinity:affinity+(e.affinity-affinity)*e.weight,updated:tick});receipts.push({id:e.id,status:"updated"});
 }
 return {relationships:[...rows.values()],receipts};
}
