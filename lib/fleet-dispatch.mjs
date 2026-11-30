// Dispatch whole cargo jobs onto available vehicles at their pickup depot.
// Travel duration is explicit. Vehicle state remains busy until completion.
export function dispatchFleet({vehicles,jobs,tick,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(vehicles)||vehicles.length>100000||!Array.isArray(jobs)||jobs.length>100000||!qty(tick)||!qty(maxChecks))throw Error("invalid fleet dispatch");
 const fleet=new Map(),seen=new Set(),receipts=[],arrivals=[],adj=new Map(),tripIds=new Set();
 for(const v of vehicles){
  if(!v||typeof v.id!=="string"||!v.id||fleet.has(v.id)||typeof v.at!=="string"||!v.at||!qty(v.capacity)||!qty(v.availableAt)||!Array.isArray(v.tags??[])||(v.tags??[]).length>256||(v.tags??[]).some(s=>typeof s!=="string"))throw Error("invalid vehicle");
  const copy={...v,tags:[...(v.tags??[])]};
  if(v.trip!=null){
   if(typeof v.trip.job!=="string"||!v.trip.job||tripIds.has(v.trip.job)||typeof v.trip.to!=="string"||!v.trip.to||!qty(v.trip.arrival)||v.availableAt!==v.trip.arrival||!qty(v.trip.load)||v.trip.load===0||v.trip.load>v.capacity)throw Error("invalid active trip");
   tripIds.add(v.trip.job);
   if(v.trip.arrival<=tick){copy.at=v.trip.to;arrivals.push({vehicle:v.id,...v.trip});copy.trip=null}
  }
  fleet.set(v.id,copy);
  if(!copy.trip&&copy.availableAt<=tick){if(!adj.has(copy.at))adj.set(copy.at,[]);adj.get(copy.at).push(copy)}
 }
 for(const j of jobs){if(!j||typeof j.id!=="string"||!j.id||seen.has(j.id)||typeof j.from!=="string"||typeof j.to!=="string"||j.from===j.to||!qty(j.load)||!j.load||!qty(j.duration)||!j.duration||!qty(tick+j.duration)||!Array.isArray(j.requires??[])||(j.requires??[]).length>256||(j.requires??[]).some(s=>typeof s!=="string")||!Number.isFinite(j.priority??0))throw Error("invalid fleet job");seen.add(j.id)}
 for(const list of adj.values())list.sort((a,b)=>a.capacity-b.capacity||(a.id<b.id?-1:1));
 const active=new Set([...fleet.values()].filter(v=>v.trip).map(v=>v.trip.job));for(const a of arrivals)active.add(a.job);
 let checks=0,stop=false;
 for(const j of [...jobs].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(active.has(j.id)){receipts.push({id:j.id,status:"already_dispatched"});continue}
  let chosen=null;
  for(const v of adj.get(j.from)??[]){
   if(stop||checks>=maxChecks){stop=true;break}checks++;
   if(!v.trip&&v.capacity>=j.load&&(j.requires??[]).every(s=>v.tags.includes(s))){chosen=v;break}
  }
  if(!chosen){receipts.push({id:j.id,status:stop?"budget":"unavailable"});continue}
  chosen.availableAt=tick+j.duration;chosen.trip={job:j.id,to:j.to,arrival:chosen.availableAt,load:j.load};active.add(j.id);
  receipts.push({id:j.id,status:"dispatched",vehicle:chosen.id,arrival:chosen.availableAt});
 }
 return {status:stop?"budget":"complete",vehicles:[...fleet.values()],receipts,arrivals,checks};
}
