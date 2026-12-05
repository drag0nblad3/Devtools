// See docs/advanced-game-systems-stage6.md.
export function migrateRegionMember({from,to,memberId,quantities=null,fromRevision,toRevision,authorize}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!id(memberId)||!u(fromRevision)||!u(toRevision)||typeof authorize!=="function"||!from||!to||from.id===to.id)throw Error("invalid transfer");
 function inspect(r){
  if(!id(r.id)||!u(r.revision)||!["aggregate","individual"].includes(r.mode)||!r.totals||typeof r.totals!=="object"||Array.isArray(r.totals)||!Array.isArray(r.roster)||r.roster.length>100000||!Array.isArray(r.records))throw Error("invalid region");
  const keys=Object.keys(r.totals).sort();if(keys.length>128||keys.some(k=>!u(r.totals[k])))throw Error("invalid totals");
  const roster=new Map(),records=new Map(),sum=new Map(keys.map(k=>[k,0]));
  for(const m of r.roster){if(!id(m?.id)||roster.has(m.id)||typeof m.pinned!=="boolean"||!m.weights||typeof m.weights!=="object"||Array.isArray(m.weights)||Object.entries(m.weights).some(([k,v])=>!Object.hasOwn(r.totals,k)||!u(v)))throw Error("invalid roster");roster.set(m.id,m)}
  const expected=r.mode==="individual"?roster.size:r.roster.filter(m=>m.pinned).length;
  if(r.records.length!==expected)throw Error("invalid record count");
  for(const a of r.records){if(!roster.has(a?.id)||records.has(a.id)||r.mode==="aggregate"&&!roster.get(a.id).pinned||!a.values||typeof a.values!=="object"||Array.isArray(a.values)||Object.keys(a.values).length!==keys.length||keys.some(k=>!Object.hasOwn(a.values,k)||!u(a.values[k])))throw Error("invalid record");records.set(a.id,a);for(const k of keys){const next=sum.get(k)+a.values[k];if(!u(next)||next>r.totals[k])throw Error("stock overflow");sum.set(k,next)}}
  if((r.mode==="individual"||expected===roster.size)&&keys.some(k=>sum.get(k)!==r.totals[k]))throw Error("unallocated stock");
  return {keys,roster,records,sum};
 }
 const a=inspect(from),b=inspect(to);
 if(from.revision!==fromRevision||to.revision!==toRevision)return {status:"stale"};
 if(from.revision===Number.MAX_SAFE_INTEGER||to.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 if(a.keys.length!==b.keys.length||a.keys.some((k,i)=>k!==b.keys[i]))return {status:"schema_mismatch"};
 if([...a.roster.keys()].some(k=>b.roster.has(k)))return {status:"duplicate_identity"};
 const member=a.roster.get(memberId);if(!member)return {status:"unknown_member"};
 if(b.roster.size>=100000)return {status:"capacity"};
 const record=a.records.get(memberId);
 if(record&&quantities!==null)return {status:"authoritative_record"};
 const values=record?.values??quantities;
 if(!values||typeof values!=="object"||Array.isArray(values)||Object.keys(values).length!==a.keys.length||a.keys.some(k=>!Object.hasOwn(values,k)||!u(values[k])))return {status:"quantity_required"};
 if(!record&&a.keys.some(k=>values[k]>from.totals[k]-a.sum.get(k)))return {status:"insufficient_residual"};
 const sourceTotals=Object.fromEntries(a.keys.map(k=>[k,from.totals[k]-values[k]])),targetTotals=Object.fromEntries(a.keys.map(k=>[k,to.totals[k]+values[k]]));
 if(a.keys.some(k=>!u(sourceTotals[k])||!u(targetTotals[k])))return {status:"quantity_range"};
 const x=structuredClone(from),y=structuredClone(to);
 x.roster=x.roster.filter(m=>m.id!==memberId);x.records=x.records.filter(m=>m.id!==memberId);
 y.roster.push(structuredClone(member));if(y.mode==="individual"||member.pinned)y.records.push(structuredClone(record??{id:memberId,values}));
 x.totals=sourceTotals;y.totals=targetTotals;x.revision++;y.revision++;
 if(x.records.length===x.roster.length&&a.keys.some(k=>sourceTotals[k]!==x.records.reduce((s,r)=>s+r.values[k],0)))return {status:"unallocated_residual"};
 inspect(x);inspect(y);
 const receipt={memberId,from:from.id,to:to.id,quantities:structuredClone(values),pinned:member.pinned};
 if(authorize(structuredClone(receipt))!==true)return {status:"unauthorized"};
 return {status:"committed",from:x,to:y,receipt};
}
