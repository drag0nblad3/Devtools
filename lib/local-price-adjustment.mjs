// Local adaptive posted prices from observed orders and realized sales.
// No equilibrium assumption; integers, explicit price floor/ceiling.
export function adjustLocalPrices({goods,response=.15,maxChange=.25}){
 if(!Array.isArray(goods)||goods.length>100000||!Number.isFinite(response)||response<0||response>1||!Number.isFinite(maxChange)||maxChange<0||maxChange>1)throw Error("invalid price policy");
 const qty=v=>Number.isSafeInteger(v)&&v>=0,seen=new Set();
 return goods.map(g=>{
  if(!g||typeof g.id!=="string"||!g.id||seen.has(g.id)||![g.price,g.min,g.max,g.requested,g.sold,g.stock,g.target].every(qty)||g.min>g.price||g.price>g.max||g.sold>g.requested)throw Error("invalid local price");seen.add(g.id);
  const shortage=g.requested?(g.requested-g.sold)/g.requested:0,excess=g.stock>g.target?(g.stock-g.target)/Math.max(1,g.stock):0;
  const change=Math.max(-maxChange,Math.min(maxChange,response*(shortage-excess))),raw=g.price*(1+change)+(g.carry??0);
  if(!Number.isFinite(g.carry??0)||Math.abs(g.carry??0)>=1||!Number.isFinite(raw))throw Error("invalid price carry");
  const price=Math.max(g.min,Math.min(g.max,Math.round(raw))),carry=price===g.min||price===g.max?0:raw-price;
  return {...g,price,carry,shortage,excess};
 });
}
