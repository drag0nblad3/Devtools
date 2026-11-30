// Deterministic fictional tradition profiles from explicit trait catalogs.
// Category constraints and exclusions are caller-defined, not real-world stereotypes.
export function generateTraditions({categories,traits,forbidden=[],seed=1,count=10,maxChecks=1000000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(categories)||!categories.length||categories.length>32||!Array.isArray(traits)||traits.length>10000||!Array.isArray(forbidden)||forbidden.length>100000||!Number.isSafeInteger(seed)||!qty(count)||count>10000||!qty(maxChecks))throw Error("invalid tradition catalog");
 const groups=new Map(),ids=new Set(),blocked=new Map();
 for(const c of categories){if(!tag(c)||groups.has(c))throw Error("invalid category");groups.set(c,[])}
 for(const t of traits){if(!t||!tag(t.id)||ids.has(t.id)||!groups.has(t.category)||!Number.isFinite(t.weight)||t.weight<=0||t.weight>1e6)throw Error("invalid trait");ids.add(t.id);groups.get(t.category).push(t);blocked.set(t.id,new Set())}
 for(const p of forbidden){if(!Array.isArray(p)||p.length!==2||p[0]===p[1]||!p.every(x=>ids.has(x)))throw Error("invalid exclusion");blocked.get(p[0]).add(p[1]);blocked.get(p[1]).add(p[0])}
 for(const g of groups.values())g.sort((a,b)=>a.id<b.id?-1:1);
 let state=(seed>>>0)^Math.imul(Math.floor(seed/4294967296),0x9e3779b1);const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296};
 const profiles=[],seen=new Set();let checks=0,attempts=0;
 // Bounded rejection sampling, not exhaustive constraint solving.
 while(profiles.length<count&&checks<maxChecks&&attempts<Math.max(100,count*100)){
  attempts++;const chosen=[];let failed=false;
  for(const category of categories){
   const options=[];let sum=0;
   for(const t of groups.get(category)){
    if(checks>=maxChecks)return {status:"budget",profiles,checks,attempts};checks++;
    if(chosen.some(x=>blocked.get(t.id).has(x)))continue;sum+=t.weight;options.push({id:t.id,limit:sum});
   }
   if(!options.length){failed=true;break}const draw=rnd()*sum;chosen.push(options.find(t=>draw<t.limit)?.id??options.at(-1).id);
  }
  if(failed)continue;const id=JSON.stringify(chosen);if(seen.has(id))continue;seen.add(id);profiles.push({id,traits:chosen});
 }
 return {status:profiles.length===count?"complete":checks>=maxChecks?"budget":"shortfall",profiles,checks,attempts};
}
