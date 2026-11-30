// Exact integer reconciliation of stock across custodians, including
// work in progress and freight. Conversion/source/sink legs must be explicit.
export function reconcileInventory({opening,closing,changes}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(opening)||opening.length>1000000||!Array.isArray(closing)||closing.length>1000000||!Array.isArray(changes)||changes.length>1000000)throw Error("invalid inventory reconciliation");
 const rows=new Map(),ids=new Set(),key=(owner,good)=>JSON.stringify([owner,good]);
 function row(owner,good){const k=key(owner,good);if(!rows.has(k))rows.set(k,{owner,good,opening:0n,closing:0n,delta:0n});return rows.get(k)}
 for(const [field,list] of [["opening",opening],["closing",closing]]){const seen=new Set();for(const g of list){if(!g||!tag(g.owner)||!tag(g.good)||!qty(g.quantity)||seen.has(key(g.owner,g.good)))throw Error("invalid balance");seen.add(key(g.owner,g.good));row(g.owner,g.good)[field]=BigInt(g.quantity)}}
 for(const c of changes){if(!c||!tag(c.id)||ids.has(c.id)||!tag(c.good)||!qty(c.quantity)||!c.quantity||c.from!==null&&!tag(c.from)||c.to!==null&&!tag(c.to)||c.from===c.to)throw Error("invalid stock change");ids.add(c.id);const n=BigInt(c.quantity);if(c.from!==null)row(c.from,c.good).delta-=n;if(c.to!==null)row(c.to,c.good).delta+=n}
 const safe=n=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n< -BigInt(Number.MAX_SAFE_INTEGER))throw Error("inventory overflow");return Number(n)};
 const balances=[...rows.values()].map(r=>({owner:r.owner,good:r.good,opening:safe(r.opening),closing:safe(r.closing),delta:safe(r.delta),residual:safe(r.opening+r.delta-r.closing)}));
 return {balanced:balances.every(b=>!b.residual),balances};
}
