// Funded purchase contracts with escrow and physical cargo custody.
// Trusted dispatch/arrival receipts bridge a routing or vehicle simulator.
// Contract and shipment records persist, including closed IDs.
export function advanceDeliveryContracts({accounts,contracts=[],shipments=[],actions,maxActions=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(contracts)||contracts.length>100000||!Array.isArray(shipments)||shipments.length>1000000||!Array.isArray(actions)||actions.length>maxActions||!qty(maxActions))throw Error("invalid delivery state");
 const rows=new Map(),book=new Map(),cargo=new Map(),seen=new Set(),receipts=[];
 function credit(a,id,n){const v=(a.goods.get(id)??0)+n;if(!qty(v))throw Error("stock overflow");a.goods.set(id,v)}
 function pay(a,n){if(!qty(a.cash+n))throw Error("cash overflow");a.cash+=n}
 for(const a of accounts){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.cash)||!qty(a.reserve??0)||!Array.isArray(a.goods)||a.goods.length>10000)throw Error("invalid delivery account");const goods=new Map(),reserves=new Map();for(const g of a.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity)||!qty(g.reserve??0))throw Error("invalid delivery stock");goods.set(g.id,g.quantity);reserves.set(g.id,g.reserve??0)}rows.set(a.id,{...a,goods,reserves})}
 function validate(c){return c&&tag(c.id)&&rows.has(c.buyer)&&rows.has(c.seller)&&c.buyer!==c.seller&&tag(c.good)&&qty(c.quantity)&&c.quantity>0&&qty(c.price)&&qty(c.price*c.quantity)&&["remaining","inTransit","delivered","lost","cancelled","escrow"].every(k=>qty(c[k]))&&BigInt(c.remaining)+BigInt(c.inTransit)+BigInt(c.delivered)+BigInt(c.lost)+BigInt(c.cancelled)===BigInt(c.quantity)&&c.escrow===(c.remaining+c.inTransit)*c.price}
 for(const c of contracts){if(!validate(c)||book.has(c.id))throw Error("invalid contract");book.set(c.id,{...c})}
 const transit=new Map(),deliveredHistory=new Map(),lostHistory=new Map();
 for(const s of shipments){if(!s||!tag(s.id)||cargo.has(s.id)||!book.has(s.contract)||!qty(s.quantity)||!s.quantity||!["in_transit","resolved"].includes(s.state)||s.state==="resolved"&&(!qty(s.delivered)||!qty(s.lost)||s.delivered+s.lost!==s.quantity))throw Error("invalid shipment");cargo.set(s.id,{...s});if(s.state==="in_transit"){const n=(transit.get(s.contract)??0)+s.quantity;if(!qty(n))throw Error("cargo overflow");transit.set(s.contract,n)}else{const d=(deliveredHistory.get(s.contract)??0)+s.delivered,l=(lostHistory.get(s.contract)??0)+s.lost;if(!qty(d)||!qty(l))throw Error("cargo history overflow");deliveredHistory.set(s.contract,d);lostHistory.set(s.contract,l)}}
 for(const c of book.values())if(c.inTransit!==(transit.get(c.id)??0)||c.delivered!==(deliveredHistory.get(c.id)??0)||c.lost!==(lostHistory.get(c.id)??0))throw Error("cargo mismatch");
 for(const a of actions){
  if(!a||!tag(a.id)||seen.has(a.id)||!["open","dispatch","resolve","cancel"].includes(a.kind))throw Error("invalid delivery action");seen.add(a.id);
  let status="committed";
  if(a.kind==="open"){
   if(!tag(a.contract)||!rows.has(a.buyer)||!rows.has(a.seller)||a.buyer===a.seller||!tag(a.good)||!qty(a.quantity)||!a.quantity||!qty(a.price)||!qty(a.quantity*a.price)||typeof a.accepted!=="boolean")throw Error("invalid purchase");
   const buyer=rows.get(a.buyer),cost=a.quantity*a.price;
   status=book.has(a.contract)?"exists":!a.accepted?"declined":cost>Math.max(0,buyer.cash-(buyer.reserve??0))?"cash":"committed";
   if(status==="committed"){buyer.cash-=cost;book.set(a.contract,{id:a.contract,buyer:a.buyer,seller:a.seller,good:a.good,quantity:a.quantity,price:a.price,remaining:a.quantity,inTransit:0,delivered:0,lost:0,cancelled:0,escrow:cost})}
  }else if(a.kind==="resolve"){
   if(!tag(a.shipment)||!qty(a.delivered)||!qty(a.lost))throw Error("invalid arrival");
   const s=cargo.get(a.shipment);
   if(!s)status="unknown_shipment";else if(s.state==="resolved")status="already_resolved";else if(BigInt(a.delivered)+BigInt(a.lost)!==BigInt(s.quantity))throw Error("incomplete arrival accounting");
   else{const c=book.get(s.contract),buyer=rows.get(c.buyer),seller=rows.get(c.seller);credit(buyer,c.good,a.delivered);pay(seller,a.delivered*c.price);pay(buyer,a.lost*c.price);c.inTransit-=s.quantity;c.delivered+=a.delivered;c.lost+=a.lost;c.escrow-=s.quantity*c.price;s.state="resolved";s.delivered=a.delivered;s.lost=a.lost}
  }else{
   if(!tag(a.contract))throw Error("invalid contract action");const c=book.get(a.contract);if(!c)status="unknown_contract";
   if(a.kind==="dispatch"){
    if(!tag(a.shipment)||!qty(a.quantity)||!a.quantity)throw Error("invalid dispatch");
    if(c){const seller=rows.get(c.seller),available=Math.max(0,(seller.goods.get(c.good)??0)-(seller.reserves.get(c.good)??0));status=cargo.has(a.shipment)?"already_dispatched":a.quantity>c.remaining?"contract_quantity":a.quantity>available?"stock":"committed";
     if(status==="committed"){seller.goods.set(c.good,seller.goods.get(c.good)-a.quantity);c.remaining-=a.quantity;c.inTransit+=a.quantity;cargo.set(a.shipment,{id:a.shipment,contract:c.id,quantity:a.quantity,state:"in_transit"})}}
   }else if(c){if(!c.remaining)status="nothing_to_cancel";else{const n=c.remaining;pay(rows.get(c.buyer),n*c.price);c.escrow-=n*c.price;c.remaining=0;c.cancelled+=n}}
  }
  receipts.push({id:a.id,status});
 }
 return {accounts:[...rows.values()].map(({goods,reserves,...a})=>({...a,goods:[...goods].map(([id,quantity])=>({id,quantity,reserve:reserves.get(id)??0}))})),contracts:[...book.values()],shipments:[...cargo.values()],receipts};
}
