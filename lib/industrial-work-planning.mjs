// Assign competing recipe orders to compatible idle machine slots and local
// workers; reserve actual hours and materials. No execution or implicit wages.
export function planIndustrialWork({stations,workers,inventory,orders,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(stations)||stations.length>100000||!Array.isArray(workers)||workers.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(orders)||orders.length>100000||!qty(maxChecks))throw Error("invalid work planning");
 const sm=new Map(),wm=new Map(),stock=new Map(),ids=new Set(),receipts=[];
 for(const s of stations){if(!s||!tag(s.id)||sm.has(s.id)||!qty(s.hours)||typeof s.busy!=="boolean"||!Array.isArray(s.tags)||s.tags.length>256||!s.tags.every(tag))throw Error("invalid station");sm.set(s.id,{...s,tags:new Set(s.tags)})}
 for(const w of workers){if(!w||!tag(w.id)||wm.has(w.id)||!qty(w.hours)||!Array.isArray(w.skills)||w.skills.length>256||!w.skills.every(tag))throw Error("invalid worker");wm.set(w.id,{...w,skills:new Set(w.skills)})}
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const o of orders){if(!o||!tag(o.id)||ids.has(o.id)||!qty(o.machineHours)||!o.machineHours||!qty(o.workerHours)||!o.workerHours||!Array.isArray(o.tags)||o.tags.length>256||!o.tags.every(tag)||!Array.isArray(o.skills)||o.skills.length>256||!o.skills.every(tag)||!Array.isArray(o.inputs)||o.inputs.length>1000||!Number.isFinite(o.priority??0))throw Error("invalid order");ids.add(o.id);const seen=new Set();for(const g of o.inputs){if(!g||!tag(g.id)||seen.has(g.id)||!qty(g.quantity)||!g.quantity)throw Error("invalid input");seen.add(g.id)}}
 let checks=0,stopped=false;
 const machines=[...sm.values()].sort((a,b)=>a.hours-b.hours||(a.id<b.id?-1:1)),labor=[...wm.values()].sort((a,b)=>a.skills.size-b.skills.size||(a.id<b.id?-1:1));
 for(const o of [...orders].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(stopped)break;if(o.inputs.some(g=>g.quantity>(stock.get(g.id)??0))){receipts.push({id:o.id,status:"stock"});continue}
  let station=null;
  for(const s of machines){if(checks>=maxChecks){stopped=true;break}checks++;if(!s.busy&&s.hours>=o.machineHours&&o.tags.every(t=>s.tags.has(t))){station=s;break}}
  if(stopped)break;if(!station){receipts.push({id:o.id,status:"station"});continue}
  let needed=o.workerHours;const assignments=[];
  for(const w of labor){if(!needed)break;if(checks>=maxChecks){stopped=true;break}checks++;if(!w.hours||!o.skills.every(t=>w.skills.has(t)))continue;const hours=Math.min(needed,w.hours);needed-=hours;assignments.push({worker:w.id,hours})}
  if(stopped)break;if(needed){receipts.push({id:o.id,status:"labor"});continue}
  station.busy=true;for(const a of assignments)wm.get(a.worker).hours-=a.hours;for(const g of o.inputs)stock.set(g.id,stock.get(g.id)-g.quantity);
  receipts.push({id:o.id,status:"planned",station:station.id,assignments,inputs:o.inputs.map(g=>({...g}))});
 }
 return {status:stopped?"budget":"complete",receipts,stations:[...sm.values()].map(s=>({id:s.id,busy:s.busy})),workers:[...wm.values()].map(w=>({id:w.id,hours:w.hours})),uncommittedStock:[...stock].map(([id,quantity])=>({id,quantity})),checks};
}
