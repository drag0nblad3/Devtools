import {generationStream,weightedIndex} from "./generation-seeds.mjs";
import {WeightedTree} from "./weighted-tree.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const finite=x=>typeof x==="number"&&Number.isFinite(x);
// Allocate discrete populations or resource stocks to suitable sites. A
// shared capacity unit and demand costs are defined by the consumer.
export function allocateHabitat({sites,types,seed=1,maxChecks=200000,selection="linear"}){
 if(!Array.isArray(sites)||!sites.length||sites.length>10000||!Array.isArray(types)||!types.length||types.length>256||!int(maxChecks,1,10000000)||!["linear","tree"].includes(selection))throw Error("invalid habitat specification");
 const ids=new Set(),typeIds=new Set(),remaining=new Map(),rows=[];
 for(const s of sites){
  if(!id(s?.id)||ids.has(s.id)||!int(s.capacity,0,1000000)||!s.fields||Object.getPrototypeOf(s.fields)!==Object.prototype||Object.keys(s.fields).length>64||Object.entries(s.fields).some(([k,v])=>!id(k)||!finite(v)||v<0||v>1))throw Error("invalid habitat site");
  ids.add(s.id);remaining.set(s.id,s.capacity)
 }
 for(const t of types){
  if(!id(t?.id)||typeIds.has(t.id)||!int(t.count,0,100000)||!int(t.units??1,1,1000000)||!Array.isArray(t.ranges??[])||(t.ranges??[]).length>64)throw Error("invalid habitat type");
  const seen=new Set();
  for(const a of t.ranges??[]){
   if(!id(a?.field)||seen.has(a.field)||!finite(a.min??0)||!finite(a.max??1)||!finite(a.ideal??((a.min??0)+(a.max??1))/2)||(a.min??0)<0||(a.max??1)>1||(a.min??0)>(a.max??1)||(a.ideal??((a.min??0)+(a.max??1))/2)<(a.min??0)||(a.ideal??((a.min??0)+(a.max??1))/2)>(a.max??1))throw Error("invalid suitability range");
   seen.add(a.field)
  }
  typeIds.add(t.id);rows.push({id:t.id,count:t.count,units:t.units??1,ranges:t.ranges??[]})
 }
 const order=[...sites].sort((a,b)=>a.id<b.id?-1:1),eligible=new Map(),allocations=new Map(),counts=new Map();let checks=0;
 function spend(){if(checks>=maxChecks)return false;checks++;return true}
 function charge(n){if(n>maxChecks-checks)return false;checks+=n;return true}
 const result=status=>({status,allocations:[...allocations.values()].sort((a,b)=>a.type<b.type?-1:a.type>b.type?1:a.site<b.site?-1:1),remaining:order.map(s=>({site:s.id,capacity:remaining.get(s.id)})),shortfalls:rows.map(t=>({type:t.id,missing:t.count-(counts.get(t.id)??0)})).filter(t=>t.missing>0).sort((a,b)=>a.type<b.type?-1:1),checks});
 rows.sort((a,b)=>a.id<b.id?-1:1);
 for(const t of rows){
  const candidates=[];
  for(const s of order){
   if(!spend())return result("budget");
   if(s.capacity<t.units)continue;
   let score=1,ok=true;
   for(const a of t.ranges){
    if(!spend())return result("budget");
    const lo=a.min??0,hi=a.max??1,ideal=a.ideal??(lo+hi)/2,v=Object.hasOwn(s.fields,a.field)?s.fields[a.field]:null;
    if(v===null||v<lo||v>hi){ok=false;break}
    const span=v<ideal?ideal-lo:hi-ideal;
    score*=span===0?1:Math.max(0,1-Math.abs(v-ideal)/span)
   }
   if(ok)candidates.push({site:s.id,weight:1+Math.floor(score*999)})
  }
  eligible.set(t.id,candidates)
 }
 // Scarce niches first; deterministic local RNG for each type. No claim
 // of optimal matching: a feasible distribution may require backtracking.
 rows.sort((a,b)=>eligible.get(a.id).length-eligible.get(b.id).length||(a.id<b.id?-1:1));
 for(const t of rows){
  const rng=generationStream(seed,"habitat",t.id),candidates=eligible.get(t.id).slice();
  if(selection==="tree"){
   if(!candidates.length)continue;
   if(!charge(candidates.length))return result("budget");
   const tree=new WeightedTree(candidates.map(c=>remaining.get(c.site)>=t.units?c.weight:0));
   for(let n=0;n<t.count&&tree.total>0;n++){
    // Conservative upper bound on binary-lifting search and possible update.
    // Reserve both before applying the allocation, preserving atomic units.
    if(!charge(tree.maxVisits*2))return result("budget");
    const i=tree.draw(rng),c=candidates[i],key=JSON.stringify([t.id,c.site]),old=allocations.get(key);
    if(old)old.count++;else allocations.set(key,{type:t.id,site:c.site,count:1,units:t.units});
    remaining.set(c.site,remaining.get(c.site)-t.units);counts.set(t.id,(counts.get(t.id)??0)+1);
    if(remaining.get(c.site)<t.units)tree.set(i,0)
   }
   continue
  }
  for(let n=0;n<t.count;n++){
   const weights=[];
   for(let i=candidates.length-1;i>=0;i--){
    if(!spend())return result("budget");
    if(remaining.get(candidates[i].site)<t.units)candidates.splice(i,1)
   }
   if(!candidates.length)break;
   for(const c of candidates)weights.push(c.weight);
   const c=candidates[weightedIndex(rng,weights)],key=JSON.stringify([t.id,c.site]),old=allocations.get(key);
   if(old)old.count++;else allocations.set(key,{type:t.id,site:c.site,count:1,units:t.units});
   remaining.set(c.site,remaining.get(c.site)-t.units);counts.set(t.id,(counts.get(t.id)??0)+1)
  }
 }
 const out=result("complete");if(out.shortfalls.length)out.status="shortfall";return out
}
