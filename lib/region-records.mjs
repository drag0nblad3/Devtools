// Partition sparse coordinate records into independent save components.
// Region keys are safe filenames, not arbitrary caller paths. No I/O.
const q=Number.isSafeInteger;
export function partitionRegionRecords({records,regionSize,dimensions=2,maxRegions=100000}){
 if(!Array.isArray(records)||records.length>1000000||!q(regionSize)||regionSize<1||![2,3].includes(dimensions)||!q(maxRegions)||maxRegions<0)throw Error("invalid region partition");
 const groups=new Map(),seen=new Set();
 for(const row of records){if(!Array.isArray(row)||row.length!==dimensions+1||!row.slice(0,dimensions).every(v=>q(v)&&Math.abs(v)<=100000000)||!q(row[dimensions]))throw Error("invalid record");
  const coords=row.slice(0,dimensions),key=coords.join(":");if(seen.has(key))throw Error("duplicate record");seen.add(key);
  const region=coords.map(v=>Math.floor(v/regionSize)),id=region.join("_");
  if(!groups.has(id)){if(groups.size>=maxRegions)return {status:"budget",regions:[]};groups.set(id,{id,region,records:[]})}
  groups.get(id).records.push(row.slice());
 }
 const compare=(a,b)=>{for(let i=dimensions-1;i>=0;i--)if(a[i]!==b[i])return a[i]-b[i];return 0};
 return {status:"complete",regions:[...groups.values()].sort((a,b)=>compare(a.region,b.region)).map(g=>({...g,records:g.records.sort(compare)}))};
}
