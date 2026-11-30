// Explicit archive maintenance preserves stored records independently of
// living memory. Neglect causes deterministic condition decay.
export function maintainArchives({archives,orders,inventory,hours,dt=1}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(archives)||archives.length>100000||!Array.isArray(orders)||orders.length>100000||!Array.isArray(inventory)||inventory.length>100000||!qty(hours)||!Number.isFinite(dt)||dt<0||dt>1e9)throw Error("invalid archives");
 const rows=new Map(),stock=new Map(),ids=new Set(),receipts=[];
 for(const a of archives){if(!a||!tag(a.id)||rows.has(a.id)||!unit(a.condition)||!unit(a.threshold)||!Number.isFinite(a.decay)||a.decay<0||a.decay>1e6)throw Error("invalid archive");rows.set(a.id,{...a,condition:a.condition*Math.exp(-a.decay*dt)})}
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!rows.has(o.archive)||!qty(o.hours)||!o.hours||!unit(o.gain)||!o.gain||!Array.isArray(o.materials)||o.materials.length>1000)throw Error("invalid preservation");ids.add(o.id);
  const seen=new Set();for(const m of o.materials){if(!m||!tag(m.id)||seen.has(m.id)||!qty(m.quantity)||!m.quantity)throw Error("invalid preservation bill");seen.add(m.id)}
  const a=rows.get(o.archive),status=a.condition>=1?"full":o.hours>hours||o.materials.some(m=>m.quantity>(stock.get(m.id)??0))?"resources":"maintained";
  if(status==="maintained"){hours-=o.hours;for(const m of o.materials)stock.set(m.id,stock.get(m.id)-m.quantity);a.condition=Math.min(1,a.condition+o.gain)}
  receipts.push({id:o.id,status});
 }
 return {archives:[...rows.values()].map(a=>({...a,readable:a.condition>=a.threshold})),inventory:[...stock].map(([id,quantity])=>({id,quantity})),hoursLeft:hours,receipts};
}
