// Actual funded owner dividends. Integer share weights and largest
// remainders; protect working capital and conserve cash.
export function distributeDividends({accounts,holdings,orders,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(holdings)||holdings.length>1000000||!Array.isArray(orders)||orders.length>100000||!qty(maxChecks))throw Error("invalid dividends");
 const cash=new Map(),byFirm=new Map(),pairs=new Set(),ids=new Set(),receipts=[];
 for(const a of accounts){if(!a||!tag(a.id)||cash.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid account");cash.set(a.id,{...a})}
 for(const h of holdings){if(!h||!cash.has(h.firm)||!cash.has(h.owner)||h.firm===h.owner||!qty(h.shares)||!h.shares)throw Error("invalid dividend holding");const k=JSON.stringify([h.firm,h.owner]);if(pairs.has(k))throw Error("duplicate dividend holding");pairs.add(k);if(!byFirm.has(h.firm))byFirm.set(h.firm,[]);byFirm.get(h.firm).push(h)}
 let checks=0;
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!cash.has(o.firm)||!qty(o.amount)||typeof o.approved!=="boolean")throw Error("invalid dividend order");ids.add(o.id);
  const firm=cash.get(o.firm),owners=byFirm.get(o.firm)??[];
  const status=!o.approved?"not_approved":!owners.length?"no_owners":checks+owners.length>maxChecks?"budget":"settled";
  if(status!=="settled"){receipts.push({id:o.id,status,paid:0,payments:[]});continue}
  checks+=owners.length;const amount=Math.min(o.amount,Math.max(0,firm.cash-(firm.reserve??0))),total=owners.reduce((n,h)=>n+BigInt(h.shares),0n);
  const parts=owners.map(h=>{const p=BigInt(amount)*BigInt(h.shares);return {owner:h.owner,amount:Number(p/total),rem:p%total}});
  let left=amount-parts.reduce((s,p)=>s+p.amount,0);parts.sort((a,b)=>a.rem>b.rem?-1:a.rem<b.rem?1:a.owner<b.owner?-1:1);
  for(const p of parts){if(left){p.amount++;left--}if(!qty(cash.get(p.owner).cash+p.amount))throw Error("dividend overflow")}
  firm.cash-=amount;for(const p of parts)cash.get(p.owner).cash+=p.amount;
  receipts.push({id:o.id,status:amount===o.amount?"settled":"partial",paid:amount,payments:parts.filter(p=>p.amount).map(({owner,amount})=>({owner,amount}))});
 }
 return {accounts:[...cash.values()],receipts,checks};
}
