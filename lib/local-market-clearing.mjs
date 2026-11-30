// Posted buy/sell orders over explicitly allowed bilateral contacts.
// Atomic integer goods/cash settlement; opening sell stock only.
export function clearLocalMarket({accounts,orders,contacts,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(orders)||orders.length>100000||!Array.isArray(contacts)||contacts.length>1000000||!qty(maxChecks))throw Error("invalid market");
 const rows=new Map(),ids=new Set(),allowed=new Set(),offers=new Map(),bids=[],receipts=[];
 const pair=(a,b)=>JSON.stringify([a,b]);
 for(const a of accounts){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.cash)||!qty(a.reserve??0)||!Array.isArray(a.goods)||a.goods.length>10000)throw Error("invalid account");const goods=new Map();for(const g of a.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity)||!qty(g.reserve??0))throw Error("invalid good");goods.set(g.id,{...g})}rows.set(a.id,{...a,goods,opening:new Map([...goods].map(([id,g])=>[id,Math.max(0,g.quantity-(g.reserve??0))]))})}
 for(const c of contacts){if(!c||!rows.has(c.buyer)||!rows.has(c.seller)||c.buyer===c.seller)throw Error("invalid contact");allowed.add(pair(c.buyer,c.seller))}
 for(const o of orders){if(!o||!tag(o.id)||ids.has(o.id)||!rows.has(o.actor)||!tag(o.good)||!["buy","sell"].includes(o.kind)||!qty(o.quantity)||!qty(o.price)||!Number.isFinite(o.priority??0))throw Error("invalid order");ids.add(o.id);const copy={...o,left:o.quantity};if(o.kind==="buy")bids.push(copy);else{if(!offers.has(o.good))offers.set(o.good,[]);offers.get(o.good).push(copy)}}
 for(const list of offers.values())list.sort((a,b)=>a.price-b.price||(a.id<b.id?-1:1));
 let checks=0,stop=false;
 for(const b of bids.sort((a,b)=>(b.priority??0)-(a.priority??0)||b.price-a.price||(a.id<b.id?-1:1))){
  const buyer=rows.get(b.actor);
  for(const s of offers.get(b.good)??[]){
   if(!b.left||s.price>b.price||stop)break;if(checks>=maxChecks){stop=true;break}checks++;
   if(!s.left||!allowed.has(pair(b.actor,s.actor)))continue;
   const seller=rows.get(s.actor),available=seller.opening.get(s.good)??0,sg=seller.goods.get(s.good),bg=buyer.goods.get(b.good)??{id:b.good,quantity:0};
   const n=Math.min(b.left,s.left,available,s.price?Math.floor(Math.max(0,buyer.cash-(buyer.reserve??0))/s.price):Number.MAX_SAFE_INTEGER);
   if(!n)continue;const cost=n*s.price;if(!qty(seller.cash+cost)||!qty(bg.quantity+n))throw Error("market overflow");
   buyer.cash-=cost;seller.cash+=cost;sg.quantity-=n;bg.quantity+=n;buyer.goods.set(b.good,bg);seller.opening.set(s.good,available-n);b.left-=n;s.left-=n;
   receipts.push({buy:b.id,sell:s.id,buyer:b.actor,seller:s.actor,good:b.good,quantity:n,price:s.price,cost});
  }
 }
 const filled=[...bids,...[...offers.values()].flat()].map(o=>({id:o.id,filled:o.quantity-o.left,unfilled:o.left}));
 return {status:stop?"budget":"complete",accounts:[...rows.values()].map(({goods,opening,...a})=>({...a,goods:[...goods.values()]})),orders:filled,receipts,checks};
}
