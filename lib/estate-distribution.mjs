// Explicit inheritance of integer cash/material holdings. Debt and legal
// eligibility must be resolved by caller before a distributable estate.
export function distributeEstates({estates,distributions}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(estates)||estates.length>100000||!Array.isArray(distributions)||distributions.length>100000)throw Error("invalid estates");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const e of estates){if(!e||!tag(e.id)||rows.has(e.id)||!Array.isArray(e.goods)||e.goods.length>10000||typeof e.cleared!=="boolean")throw Error("invalid estate");const goods=new Map();for(const g of e.goods){if(!g||!tag(g.id)||goods.has(g.id)||!qty(g.quantity))throw Error("invalid estate stock");goods.set(g.id,g.quantity)}rows.set(e.id,{...e,goods})}
 for(const d of distributions){if(!d||!tag(d.id)||ids.has(d.id)||!rows.has(d.estate)||!Array.isArray(d.heirs)||!d.heirs.length||d.heirs.length>10000||typeof d.approved!=="boolean")throw Error("invalid distribution");ids.add(d.id);const seen=new Set();for(const h of d.heirs){if(!h||!tag(h.id)||seen.has(h.id)||!qty(h.weight)||!h.weight)throw Error("invalid heir");seen.add(h.id)}}
 for(const d of distributions){
  const e=rows.get(d.estate);if(!e.cleared||!d.approved||e.distributed){receipts.push({id:d.id,status:e.distributed?"already_distributed":"blocked"});continue}
  const total=d.heirs.reduce((s,h)=>s+BigInt(h.weight),0n),allocations=d.heirs.map(h=>({heir:h.id,goods:[]}));
  for(const [id,n] of e.goods){
   const parts=d.heirs.map((h,i)=>{const product=BigInt(n)*BigInt(h.weight);return {i,n:Number(product/total),rem:product%total}});
   let left=n-parts.reduce((s,p)=>s+p.n,0);
   parts.sort((a,b)=>a.rem>b.rem?-1:a.rem<b.rem?1:d.heirs[a.i].id<d.heirs[b.i].id?-1:1);
   for(const p of parts){if(left){p.n++;left--}if(p.n)allocations[p.i].goods.push({id,quantity:p.n})}e.goods.set(id,0);
  }
  e.distributed=true;receipts.push({id:d.id,status:"distributed",allocations});
 }
 return {estates:[...rows.values()].map(e=>({...e,goods:[...e.goods].map(([id,quantity])=>({id,quantity}))})),receipts};
}
