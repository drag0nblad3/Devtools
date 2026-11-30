// Unique parcels and explicit sale/lease transactions. Cash and titles
// change only after consent, authority and affordability are checked.
export function transactLand({parcels,accounts,orders,tick}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(parcels)||parcels.length>100000||!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(orders)||orders.length>100000||!qty(tick))throw Error("invalid land");
 const cash=new Map(),land=new Map(),seen=new Set(),receipts=[];
 for(const a of accounts){if(!a||!tag(a.id)||cash.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid account");cash.set(a.id,{...a})}
 for(const p of parcels){
  if(!p||!tag(p.id)||land.has(p.id)||!cash.has(p.owner)||p.lease!=null&&(!cash.has(p.lease.tenant)||p.lease.tenant===p.owner||!qty(p.lease.until)))throw Error("invalid parcel");
  land.set(p.id,{...p,lease:p.lease&&p.lease.until>tick?{...p.lease}:null});
 }
 for(const o of orders){
  if(!o||!tag(o.id)||seen.has(o.id)||!land.has(o.parcel)||!cash.has(o.seller)||!cash.has(o.buyer)||o.seller===o.buyer||!["sale","lease"].includes(o.kind)||!qty(o.price)||typeof o.accepted!=="boolean"||o.kind==="lease"&&(!qty(o.until)||o.until<=tick))throw Error("invalid land order");seen.add(o.id);
  const p=land.get(o.parcel),a=cash.get(o.seller),b=cash.get(o.buyer);
  const status=!o.accepted?"declined":p.owner!==o.seller?"authority":p.lease?"encumbered":o.price>Math.max(0,b.cash-(b.reserve??0))?"cash":"settled";
  if(status==="settled"){
   if(!qty(a.cash+o.price))throw Error("cash overflow");a.cash+=o.price;b.cash-=o.price;
   if(o.kind==="sale")p.owner=o.buyer;else p.lease={tenant:o.buyer,until:o.until};
  }
  receipts.push({id:o.id,parcel:p.id,status,paid:status==="settled"?o.price:0});
 }
 return {parcels:[...land.values()],accounts:[...cash.values()],receipts};
}
