// Persistent work-in-progress production. Consume actual inputs at start,
// output only on completion; no capacity reuse within one tick.
export function advanceProductionJobs({inventory,jobs,orders,stations,tick,maxStarts=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(jobs)||jobs.length>100000||!Array.isArray(orders)||orders.length>100000||!Array.isArray(stations)||stations.length>100000||!qty(tick)||!qty(maxStarts))throw Error("invalid production jobs");
 const stock=new Map(),slots=new Map(),seen=new Set(),active=[],completed=[],receipts=[],busy=new Set();
 function bill(list){if(!Array.isArray(list)||list.length>10000)throw Error("invalid bill");const ids=new Set();for(const g of list){if(!g||!tag(g.id)||ids.has(g.id)||!qty(g.quantity)||!g.quantity)throw Error("invalid bill item");ids.add(g.id)}}
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const s of stations){if(!s||!tag(s.id)||slots.has(s.id)||!qty(s.hours))throw Error("invalid station");slots.set(s.id,s.hours)}
 for(const j of jobs){if(!j||!tag(j.id)||seen.has(j.id)||!slots.has(j.station)||busy.has(j.station)||!qty(j.finish))throw Error("invalid active job");bill(j.outputs);seen.add(j.id);busy.add(j.station)}
 for(const j of jobs){if(j.finish>tick){active.push({...j});continue}for(const g of j.outputs){const n=(stock.get(g.id)??0)+g.quantity;if(!qty(n))throw Error("output overflow");stock.set(g.id,n)}completed.push(j.id)}
 const ids=new Set();let starts=0;
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!slots.has(o.station)||!qty(o.duration)||!o.duration||!qty(tick+o.duration)||!qty(o.hours)||!o.hours)throw Error("invalid production order");ids.add(o.id);bill(o.inputs);bill(o.outputs);if(!o.inputs.length||!o.outputs.length)throw Error("explicit materials required");
  const status=seen.has(o.id)?"already_started":busy.has(o.station)?"busy":o.hours>slots.get(o.station)||o.inputs.some(g=>g.quantity>(stock.get(g.id)??0))?"resources":starts>=maxStarts?"budget":"started";
  if(status==="started"){for(const g of o.inputs)stock.set(g.id,stock.get(g.id)-g.quantity);busy.add(o.station);seen.add(o.id);starts++;active.push({id:o.id,station:o.station,finish:tick+o.duration,inputs:o.inputs.map(g=>({...g})),outputs:o.outputs.map(g=>({...g}))})}
  receipts.push({id:o.id,status});
 }
 return {inventory:[...stock].map(([id,quantity])=>({id,quantity})),jobs:active,completed,receipts,starts};
}
