// Greedy integer regional commodity exchange over explicit allowed links.
// Each trade conserves stock and cash; freight goes to an explicit carrier.
export function settleRegionalTrade({accounts,links,maxTrades=100000}){
 if(!Array.isArray(accounts)||!accounts.length||accounts.length>100000||!Array.isArray(links)||links.length>1000000||!Number.isSafeInteger(maxTrades)||maxTrades<0)throw Error("invalid trade settings");
 const integer=v=>Number.isSafeInteger(v)&&v>=0,goods=new Map(),byId=new Map();
 for(const a of accounts){
  if(!a||typeof a.id!=="string"||!a.id||byId.has(a.id)||!integer(a.cash)||!Array.isArray(a.goods)||a.goods.length>10000)throw Error("invalid account");
  const stock=new Map();
  for(const g of a.goods){
   if(!g||typeof g.id!=="string"||!g.id||stock.has(g.id)||!integer(g.stock)||!integer(g.reserve)||!integer(g.target)||g.target<g.reserve||!integer(g.ask)||!integer(g.bid))throw Error("invalid commodity");
   stock.set(g.id,{...g});goods.set(g.id,(goods.get(g.id)??0)+1);
  }
  byId.set(a.id,{id:a.id,cash:a.cash,stock});
 }
 const candidates=[],seen=new Set();
 for(const l of links){
  const s=byId.get(l?.seller),b=byId.get(l?.buyer),c=byId.get(l?.carrier),g=l?.good;
  if(!s||!b||!c||s===b||!s.stock.has(g)||!b.stock.has(g)||!integer(l.freight)||!integer(l.capacity))throw Error("invalid trade link");
  const key=JSON.stringify([l.seller,l.buyer,l.carrier,g]);if(seen.has(key))throw Error("duplicate trade link");seen.add(key);
  const price=s.stock.get(g).ask,landed=price+l.freight;if(!Number.isSafeInteger(landed))throw Error("price overflow");
  const surplus=b.stock.get(g).bid-landed;
  if(surplus>=0)candidates.push({...l,price,landed,surplus});
 }
 candidates.sort((a,b)=>b.surplus-a.surplus||a.landed-b.landed||(a.seller<b.seller?-1:a.seller>b.seller?1:0)||(a.buyer<b.buyer?-1:a.buyer>b.buyer?1:0)||(a.good<b.good?-1:a.good>b.good?1:0)||(a.carrier<b.carrier?-1:a.carrier>b.carrier?1:0));
 const trades=[];let checked=0,stop=false;
 for(const l of candidates){
  const s=byId.get(l.seller),b=byId.get(l.buyer),c=byId.get(l.carrier),sg=s.stock.get(l.good),bg=b.stock.get(l.good);
  const unitCash=l.price+l.freight;
  const qty=Math.min(l.capacity,Math.max(0,sg.stock-sg.reserve),Math.max(0,bg.target-bg.stock),unitCash?Math.floor(b.cash/unitCash):Number.MAX_SAFE_INTEGER);
  checked++;if(!qty)continue;
  if(trades.length>=maxTrades){stop=true;break}
  const payment=qty*l.price,freight=qty*l.freight,debit=payment+freight;
  const deltas=new Map();for(const [id,v] of [[b.id,-debit],[s.id,payment],[c.id,freight]])deltas.set(id,(deltas.get(id)??0)+v);
  for(const [id,v] of deltas)if(!integer(byId.get(id).cash+v))throw Error("cash overflow");
  if(!integer(bg.stock+qty))throw Error("stock overflow");
  for(const [id,v] of deltas)byId.get(id).cash+=v;
  sg.stock-=qty;bg.stock+=qty;trades.push({seller:s.id,buyer:b.id,carrier:c.id,good:l.good,quantity:qty,payment,freight});
 }
 return {status:stop?"budget":"complete",accounts:[...byId.values()].map(a=>({id:a.id,cash:a.cash,goods:[...a.stock.values()]})),trades,checked};
}
