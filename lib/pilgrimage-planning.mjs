// Voluntary journeys to cultural, civic or religious destinations.
// Scores use personal estimates and known routes; reserves money/time only.
export function planPilgrimages({travelers,sites,options,maxChecks=1000000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(travelers)||travelers.length>100000||!Array.isArray(sites)||sites.length>100000||!Array.isArray(options)||options.length>1000000||!qty(maxChecks))throw Error("invalid journey planning");
 const people=new Map(),places=new Map(),ids=new Set();
 for(const p of travelers){if(!p||!tag(p.id)||people.has(p.id)||!qty(p.cash)||!qty(p.reserve??0)||!qty(p.hours))throw Error("invalid traveler");people.set(p.id,{...p})}
 for(const s of sites){if(!s||!tag(s.id)||places.has(s.id)||!qty(s.capacity))throw Error("invalid site");places.set(s.id,{...s,left:s.capacity})}
 for(const o of options){if(!o||!tag(o.id)||ids.has(o.id)||!people.has(o.person)||!places.has(o.site)||!qty(o.cost)||!qty(o.hours)||!o.hours||!Number.isFinite(o.value)||typeof o.willing!=="boolean"||typeof o.known!=="boolean")throw Error("invalid journey option");ids.add(o.id)}
 const reservations=[],accepted=new Set();let checks=0;
 for(const o of [...options].sort((a,b)=>b.value-a.value||(a.id<b.id?-1:1))){
  if(checks>=maxChecks)break;checks++;
  const p=people.get(o.person),s=places.get(o.site);
  if(!o.willing||!o.known||o.value<=0||accepted.has(p.id)||!s.left||o.cost>Math.max(0,p.cash-(p.reserve??0))||o.hours>p.hours)continue;
  s.left--;accepted.add(p.id);reservations.push({id:o.id,person:p.id,site:s.id,cost:o.cost,hours:o.hours});
 }
 return {status:checks<options.length?"budget":"complete",reservations,sites:[...places.values()].map(({left,...s})=>({...s,unreserved:left})),checks};
}
