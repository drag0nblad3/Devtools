// Portable reference kernel; see docs/advanced-game-systems.md.
export function refineAggregate({count,totals,pinned=[],newIds}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0, validId=x=>typeof x==="string"&&x.length>0&&x.length<=160;
 if(!uint(count)||count>100000||!totals||typeof totals!=="object"||Array.isArray(totals)||!Array.isArray(pinned)||!Array.isArray(newIds)||pinned.length+newIds.length!==count)throw Error("invalid aggregate");
 const keys=Object.keys(totals).sort(),remaining=new Map(keys.map(k=>[k,totals[k]]));if(keys.length>128||[...remaining.values()].some(v=>!uint(v)))throw Error("invalid totals");
 const seen=new Set(),records=[];
 for(const row of pinned){if(!validId(row?.id)||seen.has(row.id)||!row.values||Object.keys(row.values).length!==keys.length)throw Error("invalid pinned entity");seen.add(row.id);for(const k of keys){const v=row.values[k];if(!Object.prototype.hasOwnProperty.call(row.values,k)||!uint(v)||v>remaining.get(k))throw Error("pinned total exceeded");remaining.set(k,remaining.get(k)-v)}records.push({id:row.id,values:Object.fromEntries(keys.map(k=>[k,row.values[k]]))})}
 for(const id of newIds){if(!validId(id)||seen.has(id))throw Error("duplicate or invalid identity");seen.add(id)}
 if(!newIds.length&&[...remaining.values()].some(Boolean))throw Error("unallocated residual");
 const sorted=[...newIds].sort(),n=sorted.length;
 for(let i=0;i<n;i++)records.push({id:sorted[i],values:Object.fromEntries(keys.map(k=>{const v=remaining.get(k);return [k,Math.floor(v/n)+(i<v%n?1:0)]}))});
 return records;
}

export function aggregateIndividuals(records,keys){
 if(!Array.isArray(records)||records.length>100000||!Array.isArray(keys)||keys.length>128||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=="string"))throw Error("invalid aggregation");
 const totals=new Map(keys.map(k=>[k,0])),ids=new Set();
 for(const r of records){if(typeof r?.id!=="string"||!r.id||ids.has(r.id)||!r.values||Object.keys(r.values).length!==keys.length)throw Error("invalid individual");ids.add(r.id);for(const k of keys){const v=r.values[k],sum=totals.get(k)+v;if(!Object.prototype.hasOwnProperty.call(r.values,k)||!Number.isSafeInteger(v)||v<0||!Number.isSafeInteger(sum))throw Error("invalid quantity");totals.set(k,sum)}}
 return {count:records.length,totals:Object.fromEntries(totals)};
}
