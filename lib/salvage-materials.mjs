// Explicit decommissioning/recycling receipts. Integer recoverable stock
// from material embodied in assets; no replacement or repair is implicit.
export function salvageAssets({assets,requests}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(requests)||requests.length>100000)throw Error("invalid salvage");
 const table=new Map(),seen=new Set(),recovered=new Map(),waste=new Map(),receipts=[];
 for(const a of assets){
  if(!a||typeof a.id!=="string"||!a.id||table.has(a.id)||!unit(a.condition)||!Array.isArray(a.materials)||a.materials.length>10000)throw Error("invalid salvage asset");
  const ids=new Set();for(const m of a.materials){if(!m||typeof m.id!=="string"||!m.id||ids.has(m.id)||!qty(m.quantity)||!unit(m.recovery))throw Error("invalid embodied material");ids.add(m.id)}
  table.set(a.id,a);
 }
 function add(map,id,value){const next=(map.get(id)??0)+value;if(!qty(next))throw Error("salvage overflow");map.set(id,next)}
 for(const q of requests){
  if(!q||typeof q.id!=="string"||!q.id||seen.has(q.id)||typeof q.asset!=="string"||!unit(q.efficiency))throw Error("invalid salvage request");seen.add(q.id);
  const a=table.get(q.asset);if(!a){receipts.push({id:q.id,asset:q.asset,status:"missing"});continue}
  const materials=a.materials.map(m=>{const usable=Math.floor(m.quantity*m.recovery*q.efficiency*a.condition);add(recovered,m.id,usable);add(waste,m.id,m.quantity-usable);return {id:m.id,recovered:usable,waste:m.quantity-usable}});
  table.delete(q.asset);receipts.push({id:q.id,asset:q.asset,status:"removed",materials});
 }
 const list=m=>[...m].map(([id,quantity])=>({id,quantity}));
 return {assets:[...table.values()],receipts,recovered:list(recovered),waste:list(waste)};
}
