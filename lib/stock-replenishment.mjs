// Inventory position = on hand + inbound - committed. Explicit reorder
// thresholds, targets, local reserve and priority; no automatic purchases.
export function planReplenishment({locations,policies}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(locations)||locations.length>100000||!Array.isArray(policies)||policies.length>1000000)throw Error("invalid replenishment");
 const rows=new Map(),seen=new Set(),requests=[],surplus=[];
 for(const l of locations){
  if(!l||typeof l.id!=="string"||!l.id||rows.has(l.id)||!Array.isArray(l.goods)||l.goods.length>10000)throw Error("invalid location");
  const goods=new Map();for(const g of l.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||![g.onHand,g.inbound??0,g.committed??0].every(qty)||!qty(g.onHand+(g.inbound??0)))throw Error("invalid inventory position");goods.set(g.id,g)}rows.set(l.id,goods);
 }
 for(const p of policies){
  if(!p||!rows.has(p.location)||typeof p.good!=="string"||!p.good||![p.reorder,p.target,p.reserve].every(qty)||p.target<p.reorder||p.reorder<p.reserve||!Number.isFinite(p.priority??0))throw Error("invalid stock policy");
  const key=JSON.stringify([p.location,p.good]);if(seen.has(key))throw Error("duplicate stock policy");seen.add(key);
  const g=rows.get(p.location).get(p.good)??{onHand:0,inbound:0,committed:0},committed=g.committed??0,position=g.onHand+(g.inbound??0)-committed;
  const demand=position<p.reorder?p.target-position:0,available=Math.max(0,g.onHand-committed-p.reserve);
  if(!qty(demand))throw Error("replenishment overflow");
  if(demand)requests.push({id:key,to:p.location,good:p.good,quantity:demand,priority:p.priority??0});
  if(available)surplus.push({location:p.location,good:p.good,quantity:available});
 }
 requests.sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:a.id>b.id?1:0));
 return {requests,surplus};
}
