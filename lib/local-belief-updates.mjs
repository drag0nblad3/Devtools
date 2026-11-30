// Private confidence in arbitrary propositions, including cultural or
// religious propositions. This is a game mechanic, not a truth detector.
export function updateLocalBeliefs({beliefs,reports,trust,tick,maxReports=100000}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(beliefs)||beliefs.length>100000||!Array.isArray(reports)||reports.length>100000||!Array.isArray(trust)||trust.length>100000||!qty(tick)||!qty(maxReports))throw Error("invalid beliefs");
 const rows=new Map(),sources=new Map(),seen=new Set(),receipts=[];
 for(const b of beliefs){if(!b||!tag(b.topic)||rows.has(b.topic)||!unit(b.confidence))throw Error("invalid belief");rows.set(b.topic,{...b})}
 for(const t of trust){if(!t||!tag(t.source)||sources.has(t.source)||!unit(t.weight))throw Error("invalid trust");sources.set(t.source,t.weight)}
 for(const r of reports){if(!r||!tag(r.id)||seen.has(r.id)||!tag(r.source)||!tag(r.topic)||!unit(r.claim)||!unit(r.reliability)||!qty(r.observed)||r.observed>tick||!qty(r.expires)||r.expires<r.observed)throw Error("invalid report");seen.add(r.id)}
 let processed=0;
 for(const r of [...reports].sort((a,b)=>a.observed-b.observed||(a.id<b.id?-1:1))){
  if(processed>=maxReports)break;processed++;
  if(r.expires<tick){receipts.push({id:r.id,status:"expired"});continue}
  const w=(sources.get(r.source)??0)*r.reliability;if(!w){receipts.push({id:r.id,status:"untrusted"});continue}
  const b=rows.get(r.topic)??{topic:r.topic,confidence:.5};
  const confidence=b.confidence+(r.claim-b.confidence)*w;rows.set(r.topic,{...b,confidence,updated:tick});receipts.push({id:r.id,status:"accepted",topic:r.topic});
 }
 return {beliefs:[...rows.values()],receipts,processed,pending:reports.length-processed};
}
