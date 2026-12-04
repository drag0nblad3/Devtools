// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function planWearableLayers({items,regions,maxItems=128}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(items)||items.length>10000||!Array.isArray(regions)||regions.length>128||!uint(maxItems))throw Error("invalid clothing plan");
 const limits=new Map();
 for(const r of regions){if(!id(r?.id)||limits.has(r.id)||!uint(r.maxThickness)||!uint(r.maxLayer))throw Error("invalid body region");limits.set(r.id,{...r,used:0,layers:new Set()})}
 const seen=new Set(),selected=[],rejected=[];
 for(const i of items){if(!id(i?.id)||seen.has(i.id)||!Number.isFinite(i.priority)||!uint(i.layer)||!Array.isArray(i.coverage)||!i.coverage.length||i.coverage.length>128)throw Error("invalid wearable");seen.add(i.id);const covered=new Set();for(const c of i.coverage){if(!limits.has(c?.region)||covered.has(c.region)||!uint(c.thickness)||c.thickness===0)throw Error("invalid coverage");covered.add(c.region)}}
 for(const i of [...items].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))){
  if(selected.length>=maxItems){rejected.push({id:i.id,reason:"limit"});continue}
  const fail=i.coverage.find(c=>{const r=limits.get(c.region);return i.layer>r.maxLayer||r.layers.has(i.layer)||c.thickness>r.maxThickness-r.used});
  if(fail){rejected.push({id:i.id,reason:"coverage",region:fail.region});continue}
  for(const c of i.coverage){const r=limits.get(c.region);r.layers.add(i.layer);r.used+=c.thickness}
  selected.push({id:i.id,layer:i.layer});
 }
 return {selected:selected.sort((a,b)=>a.layer-b.layer||(a.id<b.id?-1:1)),rejected,regions:[...limits].map(([id,r])=>({id,thickness:r.used,layers:[...r.layers].sort((a,b)=>a-b)}))};
}
