// Explicit closure of a debt-cleared business. Distribute integer holdings
// to existing owners by exact share weights. No hidden stock or job deletion.
export function liquidateBusiness({business,owners,approved}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!business||!tag(business.id)||!["active","distressed","closed"].includes(business.state)||!qty(business.cash)||!qty(business.liabilities)||!qty(business.activeJobs)||!Array.isArray(business.goods)||business.goods.length>10000||!Array.isArray(owners)||!owners.length||owners.length>10000||typeof approved!=="boolean")throw Error("invalid liquidation");
 const ids=new Set(),goods=new Set();
 for(const o of owners){if(!o||!tag(o.id)||ids.has(o.id)||!qty(o.shares)||!o.shares)throw Error("invalid owner");ids.add(o.id)}
 for(const g of business.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity))throw Error("invalid holding");goods.add(g.id)}
 const status=business.state==="closed"?"closed":!approved?"authority":business.liabilities||business.activeJobs?"unsettled":"liquidated";
 if(status!=="liquidated")return {status,business:{...business},distributions:[]};
 const total=owners.reduce((n,o)=>n+BigInt(o.shares),0n),distributions=owners.map(o=>({id:o.id,cash:0,goods:[]}));
 function split(n,apply){const parts=owners.map((o,i)=>{const p=BigInt(n)*BigInt(o.shares);return {i,amount:Number(p/total),remainder:p%total}});let left=n-parts.reduce((s,p)=>s+p.amount,0);parts.sort((a,b)=>a.remainder>b.remainder?-1:a.remainder<b.remainder?1:owners[a.i].id<owners[b.i].id?-1:1);for(const p of parts){if(left){p.amount++;left--}apply(distributions[p.i],p.amount)}}
 split(business.cash,(d,n)=>d.cash=n);for(const g of business.goods)split(g.quantity,(d,n)=>{if(n)d.goods.push({id:g.id,quantity:n})});
 return {status,business:{...business,state:"closed",cash:0,goods:business.goods.map(g=>({...g,quantity:0}))},distributions};
}
