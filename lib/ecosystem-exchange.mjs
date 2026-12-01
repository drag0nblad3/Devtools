// Explicit stock exchange across ecosystem boundaries: runoff, leaf litter,
// emergence, migration, etc. One opening-stock budget per source pool.
// Caller owns the meaning/units of each pool and habitat connectivity.
export function ecosystemExchange({habitats,links}){
 const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,tag=v=>typeof v==="string"&&v.length>0&&v.length<=160;
 if(!Array.isArray(habitats)||habitats.length>100000||!Array.isArray(links)||links.length>1000000)throw Error("invalid ecosystem exchange");
 const by=new Map(),next=new Map(),demand=new Map(),seen=new Set(),key=(id,pool)=>JSON.stringify([id,pool]);
 for(const h of habitats){if(!h||!tag(h.id)||by.has(h.id)||!h.stocks||Object.getPrototypeOf(h.stocks)!==Object.prototype||Object.keys(h.stocks).length>128||!Object.entries(h.stocks).every(([k,v])=>tag(k)&&qty(v)))throw Error("invalid habitat stocks");by.set(h.id,h.stocks);next.set(h.id,{...h.stocks})}
 for(const l of links){if(!l||!by.has(l.from)||!by.has(l.to)||!Object.hasOwn(by.get(l.from),l.source)||!Object.hasOwn(by.get(l.to),l.destination)||l.from===l.to&&l.source===l.destination||!qty(l.request))throw Error("invalid exchange link");const k=JSON.stringify([l.from,l.source,l.to,l.destination]);if(seen.has(k))throw Error("duplicate exchange");seen.add(k);const id=key(l.from,l.source);demand.set(id,(demand.get(id)??0)+l.request)}
 const transfers=[];
 for(const l of links){const stock=by.get(l.from)[l.source],total=demand.get(key(l.from,l.source)),amount=l.request*(total>stock?stock/total:1);next.get(l.from)[l.source]-=amount;next.get(l.to)[l.destination]+=amount;transfers.push({...l,amount})}
 for(const v of next.values())for(const k of Object.keys(v)){if(v[k]<0&&v[k]>-1e-6)v[k]=0;if(!qty(v[k]))throw Error("exchange overflow")}
 const sum=map=>[...map.values()].reduce((a,s)=>a+Object.values(s).reduce((b,v)=>b+v,0),0);
 return {habitats:habitats.map(h=>({id:h.id,stocks:next.get(h.id)})),transfers,residual:sum(by)-sum(next)};
}
