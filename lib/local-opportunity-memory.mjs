// Local actor estimates from observed successes and failures. Unobserved
// opportunities are not automatically visible; estimates age toward uncertainty.
export function updateOpportunityMemory({memory,observations,tick,learning=.25,maxRecords=100000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(memory)||memory.length>maxRecords||!Array.isArray(observations)||observations.length>100000||!qty(tick)||!qty(maxRecords)||!Number.isFinite(learning)||learning<0||learning>1)throw Error("invalid opportunity memory");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const m of memory){if(!m||!tag(m.id)||rows.has(m.id)||!Number.isFinite(m.estimate)||Math.abs(m.estimate)>1e12||!qty(m.samples)||!qty(m.updated)||m.updated>tick)throw Error("invalid memory");rows.set(m.id,{...m})}
 for(const o of observations){
  if(!o||!tag(o.id)||ids.has(o.id)||!tag(o.opportunity)||!Number.isFinite(o.value)||Math.abs(o.value)>1e12||!qty(o.observed)||o.observed>tick)throw Error("invalid opportunity observation");ids.add(o.id);
  const m=rows.get(o.opportunity);
  if(m&&o.observed<m.updated){receipts.push({id:o.id,status:"stale"});continue}
  if(!m&&rows.size>=maxRecords){receipts.push({id:o.id,status:"budget"});continue}
  const samples=(m?.samples??0)+1;if(!qty(samples))throw Error("sample overflow");
  rows.set(o.opportunity,{id:o.opportunity,estimate:m?m.estimate+(o.value-m.estimate)*learning:o.value,samples,updated:o.observed});receipts.push({id:o.id,status:"learned"});
 }
 return {memory:[...rows.values()],receipts};
}
