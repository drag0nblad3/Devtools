// Allocate indivisible work batches against shared service, labor and input
// budgets. All requirements for a batch must be met before reserving it.
export function gateServiceWork({resources,orders,maxBatches=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(resources)||resources.length>100000||!Array.isArray(orders)||orders.length>100000||!q(maxBatches))throw Error("invalid service gating");
 const stock=new Map(),ids=new Set(),receipts=[];
 for(const r of resources){if(!r||!t(r.id)||stock.has(r.id)||!q(r.quantity))throw Error("invalid resource");stock.set(r.id,r.quantity)}
 for(const o of orders){if(!o||!t(o.id)||ids.has(o.id)||!q(o.batches)||!Array.isArray(o.requires)||!o.requires.length||o.requires.length>1000||!Number.isFinite(o.priority??0))throw Error("invalid work");ids.add(o.id);const seen=new Set();for(const r of o.requires){if(!r||!t(r.id)||seen.has(r.id)||!q(r.quantity)||!r.quantity)throw Error("invalid work requirement");seen.add(r.id)}}
 let used=0;
 for(const o of [...orders].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  let batches=Math.min(o.batches,maxBatches-used);for(const r of o.requires)batches=Math.min(batches,Math.floor((stock.get(r.id)??0)/r.quantity));const limiting=o.requires.filter(r=>Math.floor((stock.get(r.id)??0)/r.quantity)===batches).map(r=>r.id);
  const reserved=o.requires.map(r=>({id:r.id,quantity:batches*r.quantity}));for(const r of reserved)stock.set(r.id,(stock.get(r.id)??0)-r.quantity);used+=batches;receipts.push({id:o.id,batches,unmet:o.batches-batches,reserved,limiting});
 }
 return {resources:[...stock].map(([id,quantity])=>({id,quantity})),receipts,used};
}
