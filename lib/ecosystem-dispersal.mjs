// Simultaneous local movement/seed transport on caller-defined habitat links.
// Destination capacity is opening free space; no same-tick reuse of departures.
export function disperseStock({sites,links}){
 const valid=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!Array.isArray(sites)||sites.length>1000000||!Array.isArray(links)||links.length>2000000)throw Error("invalid dispersal");
 const n=sites.length,stock=new Float64Array(n),free=new Float64Array(n),out=new Float64Array(n),incoming=new Float64Array(n),delta=new Float64Array(n),seen=new Set();
 for(let i=0;i<n;i++){const s=sites[i];if(!s||!valid(s.stock)||!valid(s.capacity)||s.stock>s.capacity)throw Error("invalid site");stock[i]=s.stock;free[i]=s.capacity-s.stock}
 for(const l of links){if(!l||![l.from,l.to].every(i=>Number.isInteger(i)&&i>=0&&i<n)||l.from===l.to||!valid(l.request))throw Error("invalid movement");const k=l.from+":"+l.to;if(seen.has(k))throw Error("duplicate movement");seen.add(k);out[l.from]+=l.request}
 const proposals=links.map(l=>{const amount=l.request*(out[l.from]>stock[l.from]?stock[l.from]/out[l.from]:1);incoming[l.to]+=amount;return {...l,amount}});
 let moved=0;for(const p of proposals){p.amount*=incoming[p.to]>free[p.to]?free[p.to]/incoming[p.to]:1;delta[p.from]-=p.amount;delta[p.to]+=p.amount;moved+=p.amount}
 const next=Float64Array.from(stock,(v,i)=>Math.max(0,v+delta[i])),sum=a=>a.reduce((s,v)=>s+v,0);
 return {stock:next,transfers:proposals,moved,residual:sum(stock)-sum(next)};
}
