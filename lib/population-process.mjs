// Independent integer population transition step. Consumer supplies rates,
// capacities and a deterministic random source. No species or agent model.
// Simultaneous proposals prevent iteration order from changing stock counts.
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
export function populationStep({groups,transitions,maxUnits=1000000},rng){
 if(!Array.isArray(groups)||!groups.length||groups.length>4096||!Array.isArray(transitions)||transitions.length>16384||!integer(maxUnits,1,10000000)||!rng||typeof rng.next!=="function")throw Error("invalid population step");
 const rows=new Map(),outgoing=new Map(),seen=new Set();
 for(const g of groups){
  if(!label(g?.id)||rows.has(g.id)||!integer(g.count,0,1000000)||!integer(g.capacity,g.count,1000000)||!integer(g.births??0,0,1000000))throw Error("invalid population group");
  rows.set(g.id,{id:g.id,count:g.count,capacity:g.capacity,births:g.births??0});outgoing.set(g.id,[])
 }
 for(const t of transitions){
  if(!label(t?.id)||seen.has(t.id)||!rows.has(t.from)||t.to!==null&&!rows.has(t.to)||t.to===t.from||!Number.isFinite(t.probability)||t.probability<0||t.probability>1)throw Error("invalid population transition");
  seen.add(t.id);outgoing.get(t.from).push({...t})
 }
 let total=0;
 const ordered=[...rows.values()].sort((a,b)=>a.id<b.id?-1:1);
 for(const g of ordered){
  total+=g.count;const list=outgoing.get(g.id);list.sort((a,b)=>a.id<b.id?-1:1);
  if(list.reduce((s,t)=>s+t.probability,0)>1)throw Error("transition probability exceeds one")
 }
 if(total>maxUnits)return {status:"budget",groups:null,units:total};
 const requested=new Map(),departures=new Map(),incoming=new Map();
 let deaths=0;
 for(const g of ordered){
  const list=outgoing.get(g.id),thresholds=[];let sum=0;
  for(const t of list){sum+=t.probability;thresholds.push(sum);requested.set(t.id,{...t,requested:0,accepted:0})}
  // Binary search cumulative categorical probabilities; one draw per initial
  // unit with possible transitions, no sequential cascade within a step.
  if(!list.length)continue;
  for(let i=0;i<g.count;i++){
   const u=rng.next();if(!Number.isFinite(u)||u<0||u>=1)throw Error("invalid random receipt");
   let lo=0,hi=thresholds.length;
   while(lo<hi){const mid=(lo+hi)>>1;if(u<thresholds[mid])hi=mid;else lo=mid+1}
   if(lo===list.length)continue;
   requested.get(list[lo].id).requested++
  }
 }
 // Deaths always execute. Transfers use destination capacity at the start
 // after deaths, not space vacated by other transfers in the same step.
 // This conservative policy prevents order-dependent cycles and overflow.
 for(const t of requested.values())if(t.to===null){t.accepted=t.requested;deaths+=t.accepted;departures.set(t.from,(departures.get(t.from)??0)+t.accepted)}
 const free=new Map(ordered.map(g=>[g.id,g.capacity-g.count+(departures.get(g.id)??0)]));
 for(const t of [...requested.values()].sort((a,b)=>a.id<b.id?-1:1))if(t.to!==null){
  t.accepted=Math.min(t.requested,free.get(t.to));free.set(t.to,free.get(t.to)-t.accepted);
  departures.set(t.from,(departures.get(t.from)??0)+t.accepted);incoming.set(t.to,(incoming.get(t.to)??0)+t.accepted)
 }
 let births=0,rejectedBirths=0;
 const next=ordered.map(g=>{
  const count=g.count-(departures.get(g.id)??0)+(incoming.get(g.id)??0),added=Math.min(g.births,g.capacity-count);
  births+=added;rejectedBirths+=g.births-added;return {id:g.id,count:count+added,capacity:g.capacity}
 });
 return {status:"complete",groups:next,transitions:[...requested.values()].sort((a,b)=>a.id<b.id?-1:1).map(({id,from,to,requested,accepted})=>({id,from,to,requested,accepted})),before:total,after:total+births-deaths,births,deaths,rejectedBirths,units:total}
}
