// See docs/advanced-game-systems-stage5.md.
export function updateRegionStock({region,key,delta,expectedRevision,allocate,aggregate}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!region||!u(region.revision)||!u(expectedRevision)||!["aggregate","individual"].includes(region.mode)||typeof key!=="string"||!region.totals||!Object.hasOwn(region.totals,key)||!Number.isSafeInteger(delta)||!Array.isArray(region.roster)||!Array.isArray(region.records)||typeof allocate!=="function"||typeof aggregate!=="function")throw Error("invalid stock update");
 if(expectedRevision!==region.revision)return {status:"stale"};
 if(region.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const keys=Object.keys(region.totals).sort();
 if(keys.length>128||keys.some(k=>!u(region.totals[k]))||region.roster.length>100000)throw Error("invalid stock totals");
 const roster=new Map();for(const r of region.roster){if(typeof r?.id!=="string"||!r.id||roster.has(r.id)||typeof r.pinned!=="boolean"||!r.weights||typeof r.weights!=="object"||Array.isArray(r.weights)||Object.entries(r.weights).some(([k,v])=>!Object.hasOwn(region.totals,k)||!u(v)))throw Error("invalid roster");roster.set(r.id,r)}
 const pinned=region.roster.filter(r=>r.pinned).length,seen=new Set(),fixed=new Map();
 if(region.records.length!==(region.mode==="individual"?roster.size:pinned))throw Error("invalid record count");
 for(const r of region.records){if(!roster.has(r?.id)||seen.has(r.id)||region.mode==="aggregate"&&!roster.get(r.id).pinned||!r.values||Object.keys(r.values).length!==keys.length||keys.some(k=>!Object.hasOwn(r.values,k)||!u(r.values[k])))throw Error("invalid record");seen.add(r.id);if(roster.get(r.id).pinned)fixed.set(r.id,r.values)}
 const opening=aggregate(region.records,keys);
 if(opening.count!==seen.size||keys.some(k=>!u(opening.totals?.[k])||opening.totals[k]>region.totals[k]||region.mode==="individual"&&opening.totals[k]!==region.totals[k]))throw Error("invalid opening stock");
 const next=region.totals[key]+delta;
 if(!u(next))return {status:"quantity_range"};
 const reserved=[...fixed.values()].reduce((a,v)=>a+v[key],0);
 if(next<reserved)return {status:"pinned_floor"};
 const totals={...region.totals,[key]:next};
 let records=region.records;
 // Only the changed quantity is redistributed, leaving other individual state intact.
 if(region.mode==="individual"){
  const result=allocate({totals:{[key]:next},members:region.roster.map(r=>({id:r.id,weights:{[key]:Object.hasOwn(r.weights,key)?r.weights[key]:0},fixed:r.pinned?{[key]:fixed.get(r.id)[key]}:{}}))});
  if(result.status!=="complete")return {status:result.status};
  const quantities=new Map(result.members.map(r=>[r.id,r.values[key]]));
  if(quantities.size!==roster.size||[...roster.keys()].some(k=>!u(quantities.get(k)))||[...fixed].some(([k,v])=>quantities.get(k)!==v[key]))throw Error("invalid allocation");
  records=records.map(r=>({...r,values:{...r.values,[key]:quantities.get(r.id)}}));
  const check=aggregate(records,keys);
  if(check.count!==roster.size||keys.some(k=>check.totals[k]!==totals[k]))throw Error("conservation failure");
 }else if(roster.size===pinned&&next!==reserved)return {status:"unallocated"};
 return {status:"committed",region:{...structuredClone(region),revision:region.revision+1,totals,records:structuredClone(records)},receipt:{key,delta,opening:region.totals[key],closing:next}};
}
