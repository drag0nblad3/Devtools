// Prioritized per-capita essential consumption with conserved integer stock.
// Each requirement is a distinct need; duplicate goods can serve multiple needs.
export function consumeEssentials({population,inventory,needs}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!qty(population)||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(needs)||needs.length>100000)throw Error("invalid consumption");
 const stock=new Map(),seen=new Set(),receipts=[];
 for(const g of inventory){if(!g||typeof g.id!=="string"||!g.id||stock.has(g.id)||!qty(g.quantity))throw Error("invalid consumption stock");stock.set(g.id,g.quantity)}
 for(const n of needs){if(!n||typeof n.id!=="string"||!n.id||seen.has(n.id)||typeof n.good!=="string"||!n.good||!qty(n.perPerson)||!qty(n.perPerson*population)||!Number.isFinite(n.priority??0)||!Number.isFinite(n.weight??1)||(n.weight??1)<=0||(n.weight??1)>1e6)throw Error("invalid need");seen.add(n.id)}
 let sum=0,weight=0,minimum=1;
 for(const n of [...needs].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0))){
  const demand=n.perPerson*population,used=Math.min(demand,stock.get(n.good)??0),coverage=demand?used/demand:1;
  stock.set(n.good,(stock.get(n.good)??0)-used);
  receipts.push({id:n.id,good:n.good,demand,used,unmet:demand-used,coverage});
  minimum=Math.min(minimum,coverage);sum+=coverage*(n.weight??1);weight+=n.weight??1;
 }
 return {inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,coverage:weight?sum/weight:1,minimum};
}
