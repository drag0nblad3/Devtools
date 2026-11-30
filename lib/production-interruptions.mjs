// Cancel explicitly authorized work-in-progress after machinery failure.
// Recover only caller-defined fractions of inputs; remainder is waste.
export function interruptProduction({jobs,inventory,orders}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(jobs)||jobs.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(orders)||orders.length>100000)throw Error("invalid interruption");
 const active=new Map(),stock=new Map(),ids=new Set(),receipts=[];
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const j of jobs){if(!j||!tag(j.id)||active.has(j.id)||!Array.isArray(j.inputs)||j.inputs.length>10000)throw Error("invalid work in progress");const s=new Set();for(const g of j.inputs){if(!g||!tag(g.id)||s.has(g.id)||!qty(g.quantity)||!g.quantity)throw Error("invalid consumed input");s.add(g.id)}active.set(j.id,j)}
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!tag(o.job)||!unit(o.recovery)||typeof o.approved!=="boolean")throw Error("invalid cancellation");ids.add(o.id);
  const j=active.get(o.job),status=!j?"missing":!o.approved?"authority":"cancelled",recovered=[],waste=[];
  if(status==="cancelled"){for(const g of j.inputs){const n=Math.floor(g.quantity*o.recovery),v=(stock.get(g.id)??0)+n;if(!qty(v))throw Error("recovery overflow");stock.set(g.id,v);recovered.push({id:g.id,quantity:n});waste.push({id:g.id,quantity:g.quantity-n})}active.delete(j.id)}
  receipts.push({id:o.id,job:o.job,status,recovered,waste});
 }
 return {jobs:[...active.values()].map(j=>({...j})),inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts};
}
