// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function transitionRegion({region,proposal,now,allocate,aggregate}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!region||!id(region.id)||!u(region.revision)||!u(region.changedAt)||!u(now)||now<region.changedAt||!["aggregate","individual"].includes(region.mode)||!Array.isArray(region.roster)||region.roster.length>100000||!Array.isArray(region.records)||!region.totals||typeof region.totals!=="object"||Array.isArray(region.totals)||typeof allocate!=="function"||typeof aggregate!=="function"||!proposal||proposal.id!==region.id||!u(proposal.expectedRevision)||!["aggregate","individual"].includes(proposal.to)||!["aggregate","individual"].includes(proposal.from)||proposal.from===proposal.to)throw Error("invalid region transition");
 if(proposal.expectedRevision!==region.revision||proposal.from!==region.mode)return {status:"stale"};
 if(region.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const keys=Object.keys(region.totals).sort(),ids=new Map();
 if(keys.length>128||keys.some(k=>!u(region.totals[k])))throw Error("invalid totals");
 for(const r of region.roster){if(!id(r?.id)||ids.has(r.id)||typeof r.pinned!=="boolean"||!r.weights||typeof r.weights!=="object"||Array.isArray(r.weights)||Object.keys(r.weights).some(k=>!Object.hasOwn(region.totals,k)||!u(r.weights[k])))throw Error("invalid roster");ids.set(r.id,r)}
 const pinned=region.roster.filter(r=>r.pinned).length,expected=region.mode==="individual"?ids.size:pinned,seen=new Set();
 if(region.records.length!==expected)throw Error("invalid record count");
 for(const r of region.records){if(!ids.has(r?.id)||seen.has(r.id)||region.mode==="aggregate"&&!ids.get(r.id).pinned||!r.values||Object.keys(r.values).length!==keys.length||keys.some(k=>!Object.hasOwn(r.values,k)||!u(r.values[k])))throw Error("invalid record");seen.add(r.id)}
 const sum=aggregate(structuredClone(region.records),keys);
 if(!sum||sum.count!==expected||keys.some(k=>!u(sum.totals?.[k])||sum.totals[k]>region.totals[k]||region.mode==="individual"&&sum.totals[k]!==region.totals[k]))throw Error("opening conservation failure");
 let records;
 if(proposal.to==="aggregate")records=region.records.filter(r=>ids.get(r.id).pinned);
 else{
  const fixed=new Map(region.records.map(r=>[r.id,r.values]));
  const result=allocate({totals:{...region.totals},members:region.roster.map(r=>({id:r.id,weights:{...r.weights},fixed:fixed.has(r.id)?{...fixed.get(r.id)}:{}}))});
  if(!result||typeof result.status!=="string")throw Error("invalid allocation");
  if(result.status!=="complete")return {status:result.status};
  records=result.members;
  if(!Array.isArray(records)||records.length!==ids.size||new Set(records.map(r=>r.id)).size!==ids.size||records.some(r=>!ids.has(r.id)))throw Error("invalid refined roster");
  const check=aggregate(structuredClone(records),keys);
  if(check.count!==ids.size||keys.some(k=>check.totals[k]!==region.totals[k])||records.some(r=>fixed.has(r.id)&&keys.some(k=>r.values[k]!==fixed.get(r.id)[k])))throw Error("refinement conservation failure");
 }
 const delta=proposal.to==="individual"?ids.size-pinned:pinned-ids.size;
 if(proposal.delta!==delta)return {status:"delta_mismatch"};
 return {status:"committed",region:{...structuredClone(region),mode:proposal.to,revision:region.revision+1,changedAt:now,records:structuredClone(records)},delta};
}
