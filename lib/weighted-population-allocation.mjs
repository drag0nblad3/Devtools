// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function allocatePopulationQuantities({totals,members}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160,plain=o=>o&&typeof o==="object"&&!Array.isArray(o);
 if(!plain(totals)||Object.keys(totals).length>128||!Array.isArray(members)||members.length>100000||Object.values(totals).some(v=>!uint(v)))throw Error("invalid population allocation");
 const keys=Object.keys(totals).sort(),seen=new Set(),rows=[];
 for(const m of members){if(!id(m?.id)||seen.has(m.id)||!plain(m.weights)||!plain(m.fixed)||Object.keys(m.weights).some(k=>!Object.hasOwn(totals,k)||!uint(m.weights[k]))||Object.keys(m.fixed).some(k=>!Object.hasOwn(totals,k)||!uint(m.fixed[k])))throw Error("invalid member");seen.add(m.id);rows.push({m,values:new Map()})}
 rows.sort((a,b)=>a.m.id<b.m.id?-1:1);
 for(const k of keys){
  let remaining=BigInt(totals[k]),weight=0n;const eligible=[];
  for(const r of rows){if(Object.hasOwn(r.m.fixed,k)){const v=r.m.fixed[k];remaining-=BigInt(v);r.values.set(k,v)}else{const w=BigInt(Object.hasOwn(r.m.weights,k)?r.m.weights[k]:0);weight+=w;eligible.push({r,w})}}
  if(remaining<0n)return {status:"fixed_exceeds_total",quantity:k,members:[]};
  if(weight===0n&&remaining>0n)return {status:"unallocated",quantity:k,members:[]};
  let leftover=remaining;
  for(const a of eligible){const product=remaining*a.w,v=weight===0n?0n:product/weight;a.rem=weight===0n?0n:product%weight;a.r.values.set(k,Number(v));leftover-=v}
  eligible.sort((a,b)=>a.rem>b.rem?-1:a.rem<b.rem?1:a.r.m.id<b.r.m.id?-1:1);
  for(let j=0;leftover>0n;j++,leftover--)eligible[j].r.values.set(k,eligible[j].r.values.get(k)+1);
 }
 return {status:"complete",members:rows.map(r=>({id:r.m.id,values:Object.fromEntries(r.values)}))};
}
