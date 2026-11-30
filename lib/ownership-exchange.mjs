// Transfer existing shares for existing cash; explicit bilateral acceptance.
// Each firm's share total is conserved. No implicit valuation or dividend.
export function exchangeOwnership({accounts,holdings,orders}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(holdings)||holdings.length>1000000||!Array.isArray(orders)||orders.length>100000)throw Error("invalid exchange");
 const cash=new Map(),shares=new Map(),ids=new Set(),receipts=[];
 const key=(firm,owner)=>JSON.stringify([firm,owner]);
 for(const a of accounts){if(!a||!tag(a.id)||cash.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid account");cash.set(a.id,{...a})}
 for(const h of holdings){if(!h||!tag(h.firm)||!cash.has(h.owner)||!qty(h.shares)||shares.has(key(h.firm,h.owner)))throw Error("invalid holding");shares.set(key(h.firm,h.owner),{...h})}
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!tag(o.firm)||!cash.has(o.seller)||!cash.has(o.buyer)||o.seller===o.buyer||!qty(o.shares)||!o.shares||!qty(o.price)||!qty(o.shares*o.price)||typeof o.accepted!=="boolean")throw Error("invalid share order");ids.add(o.id);
  const a=cash.get(o.seller),b=cash.get(o.buyer),from=shares.get(key(o.firm,o.seller)),to=shares.get(key(o.firm,o.buyer))??{firm:o.firm,owner:o.buyer,shares:0},payment=o.shares*o.price;
  const status=!o.accepted?"declined":o.shares>(from?.shares??0)?"shares":payment>Math.max(0,b.cash-(b.reserve??0))?"cash":"settled";
  if(status==="settled"){if(!qty(a.cash+payment)||!qty(to.shares+o.shares))throw Error("ownership overflow");a.cash+=payment;b.cash-=payment;from.shares-=o.shares;to.shares+=o.shares;shares.set(key(o.firm,o.buyer),to)}
  receipts.push({id:o.id,status,shares:status==="settled"?o.shares:0,payment:status==="settled"?payment:0});
 }
 return {accounts:[...cash.values()],holdings:[...shares.values()],receipts};
}
