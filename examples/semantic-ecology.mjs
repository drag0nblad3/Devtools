import {GenerationPipeline} from "../lib/generation-pipeline.mjs";
import {ProceduralFields} from "../lib/procedural-fields.mjs";
import {allocateHabitat} from "../lib/habitat-allocation.mjs";
import {matchCapacity} from "../lib/capacity-matching.mjs";
import {sampleParameters} from "../lib/parametric-content.mjs";
import {generationSeed} from "../lib/generation-seeds.mjs";
import {generateRelationships} from "../lib/semantic-network.mjs";
import {generateObjectiveNetwork} from "../lib/objective-network.mjs";
import {ResourceLedger} from "../lib/resource-ledger.mjs";
const complete=content=>({status:"complete",content});
// Synthetic content composition, not a species model, mission rule or game.
export const semanticEcology=new GenerationPipeline("semantic-ecology",1,[
 {id:"environment",generate:({seed})=>{
  const field=new ProceduralFields(seed,[{id:"moisture",frequency:.11,octaves:3},{id:"exposure",frequency:.07,octaves:2}]);
  return complete(Array.from({length:36},(_,i)=>({id:"site-"+String(i).padStart(2,"0"),at:[i%6,Math.floor(i/6)],capacity:8,fields:field.sample(i%6,Math.floor(i/6)).fields})))
 }},
 {id:"stocks",requires:["environment"],generate:({seed,dependencies:{environment:sites}})=>{
  const types=[{id:"stock-a",count:48,units:2,ranges:[{field:"moisture",ideal:.65}]},{id:"stock-b",count:24,units:1,ranges:[{field:"exposure",ideal:.35}]}],r=allocateHabitat({sites,types,seed});
  return r.status==="complete"?complete(r):{status:r.status}
 }},
 {id:"inhabitants",generate:({seed})=>{
  return complete(Array.from({length:6},(_,i)=>{
   const id="individual-"+i,role=i<2?"coordinator":"member",params=sampleParameters([{id:"patience",kind:"integer",min:1,max:9},{id:"curiosity",kind:"integer",min:1,max:9},{id:"tendency",kind:"derived",terms:[{parameter:"patience",scale:.5},{parameter:"curiosity",scale:.5}]}],{seed:generationSeed(seed,["individual",i])});
   return {id,role,tags:[role],params}
  }))
 }},
 {id:"ties",requires:["inhabitants"],generate:({seed,dependencies:{inhabitants}})=>{
  const types=[{id:"guidance",fromAll:["coordinator"],toAll:["member"],forward:"guides",reverse:"consults"},{id:"peer",symmetric:true,fromAll:["member"],toAll:["member"]}];
  const quotas=[...inhabitants.filter(x=>x.role==="member").map(x=>({entity:x.id,type:"guidance",min:1,max:1})),...inhabitants.filter(x=>x.role==="coordinator").map(x=>({entity:x.id,type:"guidance",min:1,max:3})),{type:"peer",min:2,max:2}];
  const r=generateRelationships({entities:inhabitants,types,quotas},{seed,maxWork:1000000});return r.status==="solved"?complete(r.relationships):{status:r.status}
 }},
 {id:"assignments",requires:["stocks","inhabitants"],generate:({dependencies:{stocks,inhabitants}})=>{
  const supplies=stocks.allocations.filter(a=>a.type==="stock-a").map(a=>({id:a.site,quantity:a.count})),demands=inhabitants.map(i=>({id:i.id,quantity:2})),links=supplies.flatMap(s=>demands.map(d=>({supply:s.id,demand:d.id,capacity:2})));
  const r=matchCapacity({supplies,demands,links});
  if(r.status!=="complete")return {status:r.status};
  // Transfer the initialized quantity on a fresh ledger candidate, preserving
  // all stock-a across site and individual accounts.
  const ledger=new ResourceLedger();
  for(const s of supplies)ledger.define(s.id,"stock-a",{balance:s.quantity});
  for(const d of demands)ledger.define(d.id,"stock-a",{balance:0,limit:d.quantity});
  const legs=r.allocations.flatMap(a=>[{owner:a.supply,resource:"stock-a",delta:-a.quantity},{owner:a.demand,resource:"stock-a",delta:a.quantity}]);
  if(ledger.transact(legs).status!=="committed")return {status:"ledger_failed"};
  return complete({allocations:r.allocations,balances:ledger.snapshot()})
 }},
 {id:"private-observations",requires:["inhabitants","ties","assignments"],generate:({dependencies:{inhabitants,ties,assignments}})=>{
  // Explicit projection: only incident relationships and own allocations.
  return complete(inhabitants.map(i=>({id:i.id,observations:[
   ...ties.filter(t=>t.from===i.id||t.to===i.id).map(t=>({kind:"relationship",other:t.from===i.id?t.to:t.from,label:t.from===i.id?t.forward:t.reverse})),
   ...assignments.allocations.filter(a=>a.demand===i.id).map(a=>({kind:"allocation",site:a.supply,quantity:a.quantity}))
  ]})))
 }},
 {id:"objectives",requires:["assignments"],generate:({seed,dependencies:{assignments}})=>{
  const initial=assignments.balances.filter(a=>a.owner.startsWith("individual-")&&a.balance===2).map(a=>"allocated-"+a.owner);
  const tasks=[{id:"prepare",requires:initial,grants:["prepared"],cost:2},{id:"verify",requires:["prepared"],grants:["verified"],cost:1},{id:"report",requires:["verified"],grants:["done"],cost:1}];
  const r=generateObjectiveNetwork({tasks,initial,goals:["done"],budget:4,seed});return r.status==="complete"?complete(r):{status:r.status}
 }}
]);
