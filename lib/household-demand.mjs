// Private household budget and price observations produce purchase intentions.
// No purchase, stock mutation, or access to market supply is implicit.
export function planHouseholdDemand({cash,reserve=0,inventory,needs,prices}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!qty(cash)||!qty(reserve)||!Array.isArray(inventory)||inventory.length>10000||!Array.isArray(needs)||needs.length>10000||!Array.isArray(prices)||prices.length>10000)throw Error("invalid household demand");
 const stock=new Map(),quotes=new Map(),seen=new Set();
 for(const g of inventory){if(!g||typeof g.id!=="string"||!g.id||stock.has(g.id)||!qty(g.quantity))throw Error("invalid household stock");stock.set(g.id,g.quantity)}
 for(const p of prices){if(!p||typeof p.id!=="string"||!p.id||quotes.has(p.id)||!qty(p.price))throw Error("invalid price observation");quotes.set(p.id,p.price)}
 for(const n of needs){if(!n||typeof n.id!=="string"||!n.id||seen.has(n.id)||typeof n.good!=="string"||!n.good||!qty(n.target)||!Number.isFinite(n.priority)||!qty(n.maxPrice))throw Error("invalid household need");seen.add(n.id)}
 let budget=Math.max(0,cash-reserve);const orders=[],unmet=[];
 for(const n of [...needs].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))){
  const missing=Math.max(0,n.target-(stock.get(n.good)??0)),price=quotes.get(n.good);
  if(!missing)continue;
  const quantity=price===undefined||price>n.maxPrice?0:Math.min(missing,price?Math.floor(budget/price):missing);
  if(quantity){const spend=quantity*price;budget-=spend;stock.set(n.good,(stock.get(n.good)??0)+quantity);orders.push({id:n.id,good:n.good,quantity,maxPrice:price,spend})}
  if(quantity<missing)unmet.push({id:n.id,quantity:missing-quantity,reason:price===undefined?"unknown_price":price>n.maxPrice?"price":"budget"});
 }
 return {orders,unmet,uncommittedBudget:budget};
}
