// Ordered balanced cash transfers for wages, taxes, purchases or grants.
// Each obligation may be partial or all-or-nothing; unpaid amounts are explicit.
export function settleTreasury({accounts,obligations,maxTransfers=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(obligations)||obligations.length>1000000||!qty(maxTransfers))throw Error("invalid treasury");
 const cash=new Map(),seen=new Set();
 for(const a of accounts){if(!a||typeof a.id!=="string"||!a.id||cash.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid treasury account");cash.set(a.id,{...a,reserve:a.reserve??0})}
 for(const o of obligations){if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||!cash.has(o.from)||!cash.has(o.to)||o.from===o.to||!qty(o.amount)||!Number.isFinite(o.priority??0)||typeof(o.partial??false)!=="boolean")throw Error("invalid obligation");seen.add(o.id)}
 let transfers=0;const receipts=[];
 for(const o of [...obligations].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  const from=cash.get(o.from),to=cash.get(o.to),available=Math.max(0,from.cash-from.reserve);
  let paid=o.partial?Math.min(o.amount,available):available>=o.amount?o.amount:0;
  const budget=paid>0&&transfers>=maxTransfers;if(budget)paid=0;
  if(!qty(to.cash+paid))throw Error("treasury overflow");
  if(paid){from.cash-=paid;to.cash+=paid;transfers++}
  receipts.push({id:o.id,from:o.from,to:o.to,paid,unpaid:o.amount-paid,status:paid===o.amount?"complete":budget?"budget":paid?"partial":"insufficient"});
 }
 return {accounts:[...cash.values()],receipts,transfers};
}
