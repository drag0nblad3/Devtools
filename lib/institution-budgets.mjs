// Allocate actual institution resources among independent programs.
// Cash and goods are committed, not spent; return reservations and shortages.
export function budgetInstitution({cash,inventory,programs,reserve=0}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!qty(cash)||!qty(reserve)||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(programs)||programs.length>100000)throw Error("invalid budget");
 const stock=new Map(),ids=new Set(),receipts=[];
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const p of programs){
  if(!p||!tag(p.id)||ids.has(p.id)||!qty(p.units)||!qty(p.cash)||!Number.isFinite(p.priority)||!Array.isArray(p.materials)||p.materials.length>1000)throw Error("invalid program");ids.add(p.id);const seen=new Set();for(const m of p.materials){if(!m||!tag(m.id)||seen.has(m.id)||!qty(m.quantity)||!m.quantity)throw Error("invalid material");seen.add(m.id)}
 }
 let available=Math.max(0,cash-reserve);
 for(const p of [...programs].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))){
  let count=Math.min(p.units,p.cash?Math.floor(available/p.cash):p.units);
  for(const m of p.materials)count=Math.min(count,Math.floor((stock.get(m.id)??0)/m.quantity));
  available-=count*p.cash;const materials=p.materials.map(m=>({id:m.id,quantity:count*m.quantity}));
  for(const m of materials)stock.set(m.id,(stock.get(m.id)??0)-m.quantity);
  receipts.push({id:p.id,units:count,unmet:p.units-count,cash:count*p.cash,materials});
 }
 return {reservations:receipts,uncommittedCash:available,uncommittedStock:[...stock].map(([id,quantity])=>({id,quantity}))};
}
