// Knowing a technique does not install it. Atomic conversion of assets
// consumes actual capital goods and skilled hours. New capabilities are explicit.
export function adoptTechnology({known,assets,orders,inventory,hours}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(known)||!known.every(tag)||!Array.isArray(assets)||assets.length>100000||!Array.isArray(orders)||orders.length>100000||!Array.isArray(inventory)||inventory.length>100000||!qty(hours))throw Error("invalid adoption");
 const knowledge=new Set(known),rows=new Map(),stock=new Map(),ids=new Set(),receipts=[];
 for(const a of assets){if(!a||!tag(a.id)||rows.has(a.id)||!Array.isArray(a.tech)||!a.tech.every(tag)||new Set(a.tech).size!==a.tech.length)throw Error("invalid adoption asset");rows.set(a.id,{...a,tech:[...a.tech]})}
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const o of orders){if(!o||!tag(o.id)||ids.has(o.id)||!rows.has(o.asset)||!tag(o.tech)||!Array.isArray(o.requires??[])||!(o.requires??[]).every(tag)||!qty(o.hours)||!Array.isArray(o.materials)||o.materials.length>1000)throw Error("invalid adoption order");ids.add(o.id);const s=new Set();for(const m of o.materials){if(!m||!tag(m.id)||s.has(m.id)||!qty(m.quantity)||!m.quantity)throw Error("invalid adoption bill");s.add(m.id)}}
 let hoursLeft=hours;
 for(const o of orders){const a=rows.get(o.asset);const status=a.tech.includes(o.tech)?"already_installed":!knowledge.has(o.tech)?"unknown":(o.requires??[]).some(t=>!a.tech.includes(t))?"prerequisite":o.hours>hoursLeft||o.materials.some(m=>m.quantity>(stock.get(m.id)??0))?"resources":"installed";
  if(status==="installed"){hoursLeft-=o.hours;for(const m of o.materials)stock.set(m.id,stock.get(m.id)-m.quantity);a.tech.push(o.tech)}
  receipts.push({id:o.id,asset:o.asset,tech:o.tech,status});
 }
 return {assets:[...rows.values()],inventory:[...stock].map(([id,quantity])=>({id,quantity})),hoursLeft,receipts};
}
