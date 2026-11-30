// Business evaluates recipes using its own price, labor and demand estimates.
// Greedy expected contribution ranking; reserve cash and stock explicitly.
export function planEnterprise({cash,reserve=0,hours,stock,prices,recipes,maxBatches=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(![cash,reserve,hours,maxBatches].every(qty)||!Array.isArray(stock)||stock.length>100000||!Array.isArray(prices)||prices.length>100000||!Array.isArray(recipes)||recipes.length>10000)throw Error("invalid enterprise");
 const goods=new Map(),quotes=new Map(),seen=new Set(),candidates=[],excluded=[];
 for(const g of stock){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity))throw Error("invalid enterprise stock");goods.set(g.id,g.quantity)}
 for(const p of prices){if(!p||typeof p.id!=="string"||!p.id||quotes.has(p.id)||!qty(p.buy)||!qty(p.sell)||!qty(p.demand))throw Error("invalid enterprise price");quotes.set(p.id,{...p})}
 function bill(list){if(!Array.isArray(list)||list.length>10000)throw Error("invalid recipe bill");const s=new Set();for(const g of list){if(!g||typeof g.id!=="string"||!g.id||s.has(g.id)||!qty(g.quantity)||!g.quantity)throw Error("invalid recipe item");s.add(g.id)}}
 for(const r of recipes){
  if(!r||typeof r.id!=="string"||!r.id||seen.has(r.id)||!qty(r.limit)||!qty(r.hours)||!r.hours||!qty(r.wage))throw Error("invalid enterprise recipe");seen.add(r.id);bill(r.inputs);bill(r.outputs);if(!r.inputs.length||!r.outputs.length)throw Error("explicit inputs and outputs required");
  if([...r.inputs,...r.outputs].some(g=>!quotes.has(g.id))){excluded.push({id:r.id,reason:"unknown_price"});continue}
  const labor=r.hours*r.wage,input=r.inputs.reduce((s,g)=>s+g.quantity*quotes.get(g.id).buy,0),revenue=r.outputs.reduce((s,g)=>s+g.quantity*quotes.get(g.id).sell,0);
  if(![labor,input,revenue,labor+input].every(qty))throw Error("enterprise value overflow");
  const margin=revenue-input-labor;
  if(margin<=0){excluded.push({id:r.id,reason:"unprofitable"});continue}
  candidates.push({...r,margin,labor,revenue});
 }
 candidates.sort((a,b)=>b.margin/b.hours-a.margin/a.hours||(a.id<b.id?-1:1));
 let budget=Math.max(0,cash-reserve),remaining=hours,used=0;const plans=[];
 for(const r of candidates){
  let count=Math.min(r.limit,maxBatches-used,Math.floor(remaining/r.hours),r.labor?Math.floor(budget/r.labor):maxBatches);
  for(const g of r.inputs)count=Math.min(count,Math.floor((goods.get(g.id)??0)/g.quantity));
  for(const g of r.outputs)count=Math.min(count,Math.floor(quotes.get(g.id).demand/g.quantity));
  if(!count){excluded.push({id:r.id,reason:"capacity_stock_demand_or_cash"});continue}
  if(!qty(count*r.margin)||!qty(count*r.revenue))throw Error("enterprise plan overflow");
  for(const g of r.inputs)goods.set(g.id,goods.get(g.id)-count*g.quantity);
  for(const g of r.outputs)quotes.get(g.id).demand-=count*g.quantity;
  budget-=count*r.labor;remaining-=count*r.hours;used+=count;
  plans.push({id:r.id,batches:count,hours:count*r.hours,wages:count*r.labor,expectedMargin:count*r.margin,expectedRevenue:count*r.revenue});
 }
 return {plans,excluded,hoursLeft:remaining,uncommittedBudget:budget,used};
}
