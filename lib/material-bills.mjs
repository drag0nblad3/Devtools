// Aggregate planned material bills without consuming stock. Allocate physical
// on-hand and inbound supply in explicit priority order; report shortages.
export function forecastMaterialBills({jobs,inventory,inbound=[],maxTerms=2000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(jobs)||jobs.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(inbound)||inbound.length>100000||!qty(maxTerms))throw Error("invalid material forecast");
 const stocks=new Map(),transit=new Map(),seen=new Set(),results=[],summary=new Map();let terms=0;
 function read(list,table){for(const g of list){if(!g||typeof g.id!=="string"||!g.id||table.has(g.id)||!qty(g.quantity))throw Error("invalid forecast stock");table.set(g.id,g.quantity)}}
 read(inventory,stocks);read(inbound,transit);
 for(const j of jobs){
  if(!j||typeof j.id!=="string"||!j.id||seen.has(j.id)||!qty(j.batches)||!Array.isArray(j.materials)||j.materials.length>10000||!Number.isFinite(j.priority??0))throw Error("invalid forecast job");seen.add(j.id);
  const goods=new Set();for(const m of j.materials){if(!m||typeof m.id!=="string"||!m.id||goods.has(m.id)||!qty(m.quantity)||m.quantity===0||!qty(m.quantity*j.batches))throw Error("invalid material bill");goods.add(m.id);terms++}
 }
 if(terms>maxTerms)return {status:"budget",jobs:[],materials:[],terms};
 for(const j of [...jobs].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0))){
  const materials=[];
  for(const m of j.materials){
   const demand=m.quantity*j.batches,onHand=Math.min(demand,stocks.get(m.id)??0),incoming=Math.min(demand-onHand,transit.get(m.id)??0),shortage=demand-onHand-incoming;
   stocks.set(m.id,(stocks.get(m.id)??0)-onHand);transit.set(m.id,(transit.get(m.id)??0)-incoming);
   const line={id:m.id,demand,onHand,inbound:incoming,shortage};materials.push(line);
   const s=summary.get(m.id)??{id:m.id,demand:0,onHand:0,inbound:0,shortage:0};
   for(const k of ["demand","onHand","inbound","shortage"]){s[k]+=line[k];if(!qty(s[k]))throw Error("forecast overflow")}summary.set(m.id,s);
  }
  results.push({id:j.id,materials,ready:materials.every(m=>m.onHand===m.demand),covered:materials.every(m=>m.shortage===0)});
 }
 return {status:"complete",jobs:results,materials:[...summary.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),terms};
}
