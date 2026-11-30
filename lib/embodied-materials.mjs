// Track consumed construction/maintenance bills as embodied stock or waste.
// Apply only trusted work receipts, exactly once via persistent receipt IDs.
export function applyMaterialReceipts({assets,receipts,applied=[],maxApplied=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(receipts)||receipts.length>100000||!Array.isArray(applied)||!qty(maxApplied)||applied.length>maxApplied)throw Error("invalid material history");
 const rows=new Map(),seen=new Set(applied),waste=new Map(),results=[];
 if(seen.size!==applied.length||applied.some(id=>typeof id!=="string"||!id))throw Error("invalid receipt history");
 for(const a of assets){
  if(!a||typeof a.id!=="string"||!a.id||rows.has(a.id)||!Array.isArray(a.materials)||a.materials.length>10000)throw Error("invalid asset materials");
  const m=new Map();for(const g of a.materials){if(!g||typeof g.id!=="string"||!g.id||m.has(g.id)||!qty(g.quantity)||!unit(g.recovery))throw Error("invalid embodied stock");m.set(g.id,{...g})}rows.set(a.id,{asset:a,m});
 }
 for(const q of receipts){
  if(!q||typeof q.id!=="string"||!q.id||!rows.has(q.asset)||!Array.isArray(q.materials)||q.materials.length>10000)throw Error("invalid material receipt");
  const ids=new Set();for(const g of q.materials){if(!g||typeof g.id!=="string"||!g.id||ids.has(g.id)||!qty(g.quantity)||!qty(g.embodied)||g.embodied>g.quantity||!unit(g.recovery))throw Error("invalid receipt material");ids.add(g.id)}
  if(seen.has(q.id)){results.push({id:q.id,status:"duplicate"});continue}
  if(seen.size>=maxApplied){results.push({id:q.id,status:"budget"});continue}
  const m=rows.get(q.asset).m;
  for(const g of q.materials){
   const prior=m.get(g.id),n=(prior?.quantity??0)+g.embodied,discard=(waste.get(g.id)??0)+g.quantity-g.embodied;
   if(!qty(n)||!qty(discard))throw Error("material overflow");
   if(g.embodied){if(prior&&prior.recovery!==g.recovery)throw Error("recovery class mismatch");m.set(g.id,{id:g.id,quantity:n,recovery:g.recovery})}
   waste.set(g.id,discard);
  }
  seen.add(q.id);results.push({id:q.id,status:"applied"});
 }
 return {assets:[...rows.values()].map(({asset,m})=>({...asset,materials:[...m.values()]})),applied:[...seen],waste:[...waste].map(([id,quantity])=>({id,quantity})),results};
}
