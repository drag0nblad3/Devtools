// Ordered integer production recipes using only opening inventory.
// Outputs become available next tick; reject overflow and retain unspent inputs.
export function productionTick({inventory,recipes,maxBatches=1000000}){
 if(!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(recipes)||recipes.length>100000||!Number.isSafeInteger(maxBatches)||maxBatches<0)throw Error("invalid production");
 const qty=v=>Number.isSafeInteger(v)&&v>=0,stock=new Map(),produced=new Map(),ids=new Set();
 for(const s of inventory){if(!s||typeof s.id!=="string"||!s.id||stock.has(s.id)||!qty(s.quantity))throw Error("invalid inventory");stock.set(s.id,s.quantity)}
 function validate(list){if(!Array.isArray(list)||list.length>10000)throw Error("invalid recipe list");const seen=new Set();for(const a of list){if(!a||typeof a.id!=="string"||!a.id||seen.has(a.id)||!qty(a.quantity)||a.quantity===0)throw Error("invalid recipe material");seen.add(a.id)}}
 for(const r of recipes){if(!r||typeof r.id!=="string"||!r.id||ids.has(r.id)||!qty(r.batches))throw Error("invalid recipe");ids.add(r.id);validate(r.inputs);validate(r.outputs);if(!r.inputs.length)throw Error("explicit source required")}
 let used=0;const receipts=[];
 for(const r of recipes){
  let count=Math.min(r.batches,maxBatches-used);for(const a of r.inputs)count=Math.min(count,Math.floor((stock.get(a.id)??0)/a.quantity));
  for(const a of r.inputs)stock.set(a.id,(stock.get(a.id)??0)-count*a.quantity);
  for(const a of r.outputs){const v=(produced.get(a.id)??0)+count*a.quantity;if(!qty(v))throw Error("production overflow");produced.set(a.id,v)}
  used+=count;receipts.push({id:r.id,batches:count,unmet:r.batches-count});
 }
 for(const [id,v] of produced){const next=(stock.get(id)??0)+v;if(!qty(next))throw Error("inventory overflow");stock.set(id,next)}
 return {inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,used,budgetExhausted:used===maxBatches&&receipts.some(r=>r.unmet>0)};
}
