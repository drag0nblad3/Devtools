// Explicit delayed freight arrival and loss receipts. Shipments hold stock
// outside inventories until arrival. Caller persists results, not inputs.
export function advanceFreight({locations,shipments,ticks=1,losses=[]}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(locations)||locations.length>100000||!Array.isArray(shipments)||shipments.length>1000000||!qty(ticks)||!Array.isArray(losses)||losses.length>1000000)throw Error("invalid transit");
 const stock=new Map(),ids=new Set(),loss=new Map();
 for(const l of locations){
  if(!l||typeof l.id!=="string"||!l.id||stock.has(l.id)||!Array.isArray(l.goods)||l.goods.length>10000)throw Error("invalid depot");
  const goods=new Map();for(const g of l.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity)||!qty(g.reserve??0))throw Error("invalid depot stock");goods.set(g.id,{...g})}stock.set(l.id,goods);
 }
 for(const s of shipments){if(!s||typeof s.id!=="string"||!s.id||ids.has(s.id)||!stock.has(s.to)||typeof s.good!=="string"||!s.good||!qty(s.quantity)||!qty(s.remaining))throw Error("invalid shipment");ids.add(s.id)}
 for(const l of losses){if(!l||!ids.has(l.id)||loss.has(l.id)||!qty(l.quantity))throw Error("invalid freight loss");loss.set(l.id,l.quantity)}
 const pending=[],receipts=[];
 for(const s of shipments){
  const lost=Math.min(s.quantity,loss.get(s.id)??0),quantity=s.quantity-lost,remaining=Math.max(0,s.remaining-ticks);
  if(quantity>0&&remaining>0){pending.push({...s,quantity,remaining});if(lost)receipts.push({id:s.id,good:s.good,lost,delivered:0,status:"transit"});continue}
  if(quantity>0){const goods=stock.get(s.to),g=goods.get(s.good)??{id:s.good,quantity:0,reserve:0};const next=g.quantity+quantity;if(!qty(next))throw Error("delivery overflow");goods.set(s.good,{...g,quantity:next})}
  receipts.push({id:s.id,good:s.good,lost,delivered:quantity,status:quantity?"arrived":"lost"});
 }
 return {locations:[...stock].map(([id,g])=>({id,goods:[...g.values()]})),shipments:pending,receipts};
}
