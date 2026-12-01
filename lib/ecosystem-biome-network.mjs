import {ecologicalBiome} from "./ecosystem-biomes.mjs";
import {ecosystemExchange} from "./ecosystem-exchange.mjs";
// Directed ecological corridors. No automatic global migration or mixing.
// Climate forcing and transport coefficients remain scenario inputs.
export function exchangeBiomeNetwork({updates,edges}){
 if(!Array.isArray(updates)||updates.length>100000||!Array.isArray(edges)||edges.length>1000000)throw Error("invalid biome network");
 const by=new Map();for(const u of updates){if(!u?.patch||!u.conditions||!u.metrics||by.has(u.patch.id))throw Error("invalid patch update");by.set(u.patch.id,{...u,kind:ecologicalBiome(u.patch.biome).kind})}
 const links=[],seen=new Set();
 for(const e of edges){
  if(!e||!by.has(e.from)||!by.has(e.to)||e.from===e.to||!["land","runoff","water","shore"].includes(e.kind)||!Number.isFinite(e.rate)||e.rate<0||e.rate>1)throw Error("invalid biome corridor");
  const k=JSON.stringify([e.from,e.to,e.kind]);if(seen.has(k))throw Error("duplicate biome corridor");seen.add(k);
  const a=by.get(e.from),b=by.get(e.to),s=a.patch.stock,t=b.patch.stock,aw=a.kind==="aquatic",bw=b.kind==="aquatic";
  const add=(source,destination,factor=1)=>{if(Object.hasOwn(s,source)&&Object.hasOwn(t,destination))links.push({from:e.from,source,to:e.to,destination,request:s[source]*e.rate*factor})};
  if(e.kind==="land"&&!aw&&!bw){
   if(a.kind===b.kind)for(const seed of a.kind==="forest"?["seeds"]:["herbSeeds","shrubSeeds"])add(seed,seed,.2);
   add("herbivores","herbivores",.12);add("predators","predators",.08);
  }else if(e.kind==="runoff"&&!aw&&bw){
   const runoff=Math.min(1,Math.max(0,a.metrics.runoff??0)/5),cover=Math.min(1,Math.max(0,a.metrics.cover??0));
   add("nutrients","nutrients",runoff*(1-.75*cover));add("litter","detritus",.15+runoff*.35);
  }else if(e.kind==="water"&&aw&&bw){
   if(a.conditions.depth<=0||b.conditions.depth<=0)continue;
   const compatibility=Math.max(0,1-Math.abs(a.conditions.salinity-b.conditions.salinity)/25);
   for(const pool of ["nutrients","detritus"])add(pool,pool);
   for(const pool of ["algae","fish","invertebrates","predators"])add(pool,pool,compatibility*(pool==="algae"?.5:.15));
  }else if(e.kind==="shore"&&aw&&!bw){
   if(a.conditions.depth>0)add("invertebrates","herbivores",.15);
  }else throw Error("corridor incompatible with habitats");
 }
 const result=ecosystemExchange({habitats:updates.map(u=>({id:u.patch.id,stocks:u.patch.stock})),links});
 const stocks=new Map(result.habitats.map(h=>[h.id,h.stocks]));
 return {patches:updates.map(u=>({...u.patch,stock:stocks.get(u.patch.id)})),transfers:result.transfers,residual:result.residual};
}
