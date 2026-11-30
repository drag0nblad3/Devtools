// Rank settlement founding proposals from local knowledge and then allocate
// explicitly willing founders, startup goods and cash. No population creation.
export function foundSettlements({sources,sites,proposals,maxFoundings=1000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(sources)||sources.length>100000||!Array.isArray(sites)||sites.length>100000||!Array.isArray(proposals)||proposals.length>100000||!qty(maxFoundings))throw Error("invalid founding");
 const src=new Map(),land=new Map(),seen=new Set(),ranked=[];
 for(const s of sources){
  if(!s||typeof s.id!=="string"||!s.id||src.has(s.id)||!qty(s.population)||!qty(s.willing)||s.willing>s.population||!qty(s.cash)||!Array.isArray(s.goods)||s.goods.length>10000)throw Error("invalid founder source");
  const goods=new Map();for(const g of s.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity))throw Error("invalid founder goods");goods.set(g.id,g.quantity)}
  src.set(s.id,{...s,goods});
 }
 for(const s of sites){if(!s||typeof s.id!=="string"||!s.id||land.has(s.id)||typeof s.occupied!=="boolean"||!qty(s.capacity))throw Error("invalid founding site");land.set(s.id,{...s})}
 for(const p of proposals){
  if(!p||typeof p.id!=="string"||!p.id||seen.has(p.id)||!src.has(p.source)||!land.has(p.site)||!qty(p.people)||!p.people||!qty(p.cash)||!unit(p.suitability)||!unit(p.risk)||!Array.isArray(p.goods)||p.goods.length>10000)throw Error("invalid founding proposal");seen.add(p.id);
  const goods=new Set();for(const g of p.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity))throw Error("invalid founding bill");goods.add(g.id)}
  ranked.push({...p,score:p.suitability-p.risk});
 }
 const founded=[],receipts=[];
 for(const p of ranked.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1))){
  const s=src.get(p.source),l=land.get(p.site);
  const reason=l.occupied?"occupied":p.score<=0?"unattractive":p.people>l.capacity||p.people>s.willing?"people_or_capacity":p.cash>s.cash||p.goods.some(g=>g.quantity>(s.goods.get(g.id)??0))?"supplies":founded.length>=maxFoundings?"budget":null;
  if(reason){receipts.push({id:p.id,status:reason});continue}
  s.population-=p.people;s.willing-=p.people;s.cash-=p.cash;for(const g of p.goods)s.goods.set(g.id,(s.goods.get(g.id)??0)-g.quantity);
  l.occupied=true;founded.push({id:p.site,source:p.source,population:p.people,cash:p.cash,goods:p.goods.map(g=>({...g}))});receipts.push({id:p.id,status:"founded"});
 }
 return {sources:[...src.values()].map(s=>({...s,goods:[...s.goods].map(([id,quantity])=>({id,quantity}))})),sites:[...land.values()],founded,receipts};
}
