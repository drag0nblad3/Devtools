// Found businesses by actual capital and stock contributions from consenting
// owners. Shares are integer contribution weights, not inferred market value.
export function formEnterprises({owners,businesses,proposals,maxNew=1000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(owners)||owners.length>100000||!Array.isArray(businesses)||businesses.length>100000||!Array.isArray(proposals)||proposals.length>100000||!qty(maxNew))throw Error("invalid enterprise formation");
 const rows=new Map(),existing=new Set(),ids=new Set(),founded=[],receipts=[];
 for(const b of businesses){if(!b||!tag(b.id)||existing.has(b.id))throw Error("invalid existing business");existing.add(b.id)}
 for(const o of owners){if(!o||!tag(o.id)||rows.has(o.id)||!qty(o.cash)||!qty(o.reserve??0)||!Array.isArray(o.goods)||o.goods.length>10000)throw Error("invalid owner");const goods=new Map();for(const g of o.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity))throw Error("invalid owner stock");goods.set(g.id,g.quantity)}rows.set(o.id,{...o,goods})}
 for(const p of proposals){
  if(!p||!tag(p.id)||ids.has(p.id)||!tag(p.business)||!tag(p.kind)||!qty(p.minimumCash)||!Array.isArray(p.contributions)||!p.contributions.length||p.contributions.length>10000)throw Error("invalid business proposal");ids.add(p.id);
  const seen=new Set(),stock=new Map();let cash=0,shares=0,consented=true,affordable=true;
  for(const c of p.contributions){
   if(!c||!rows.has(c.owner)||seen.has(c.owner)||!qty(c.cash)||!qty(c.shares)||!c.shares||typeof c.consents!=="boolean"||!Array.isArray(c.goods)||c.goods.length>10000)throw Error("invalid contribution");seen.add(c.owner);
   const o=rows.get(c.owner);consented&&=c.consents;affordable&&=c.cash<=Math.max(0,o.cash-(o.reserve??0));cash+=c.cash;shares+=c.shares;if(!qty(cash)||!qty(shares))throw Error("business capital overflow");
   const goods=new Set();for(const g of c.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity))throw Error("invalid contribution stock");goods.add(g.id);affordable&&=g.quantity<=(o.goods.get(g.id)??0);const v=(stock.get(g.id)??0)+g.quantity;if(!qty(v))throw Error("business stock overflow");stock.set(g.id,v)}
  }
  const status=existing.has(p.business)?"exists":!consented?"not_consented":!affordable||cash<p.minimumCash?"capital":founded.length>=maxNew?"budget":"founded";
  if(status==="founded"){
   for(const c of p.contributions){const o=rows.get(c.owner);o.cash-=c.cash;for(const g of c.goods)o.goods.set(g.id,(o.goods.get(g.id)??0)-g.quantity)}
   existing.add(p.business);founded.push({id:p.business,kind:p.kind,cash,goods:[...stock].map(([id,quantity])=>({id,quantity})),ownership:p.contributions.map(c=>({owner:c.owner,shares:c.shares})),state:"active"});
  }
  receipts.push({id:p.id,status});
 }
 return {owners:[...rows.values()].map(o=>({...o,goods:[...o.goods].map(([id,quantity])=>({id,quantity}))})),founded,receipts};
}
