// Voluntary occupancy contracts over explicit housing units. Opening occupants
// and existing contracts are respected; no implicit eviction or rent payment.
export function allocateHousing({units,households,requests,tick,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(units)||units.length>100000||!Array.isArray(households)||households.length>100000||!Array.isArray(requests)||requests.length>1000000||!qty(tick)||!qty(maxChecks))throw Error("invalid housing");
 const hs=new Map(),us=new Map(),occupied=new Set(),ids=new Set(),receipts=[];
 for(const h of households){if(!h||!tag(h.id)||hs.has(h.id)||!qty(h.people)||!h.people||!qty(h.budget))throw Error("invalid household");hs.set(h.id,h)}
 for(const u of units){if(!u||!tag(u.id)||us.has(u.id)||!qty(u.capacity)||!qty(u.rent)||u.occupant!==null&&!hs.has(u.occupant)||!qty(u.until)||typeof u.habitable!=="boolean")throw Error("invalid unit");const copy={...u};if(copy.until<=tick)copy.occupant=null;if(copy.occupant!==null){if(occupied.has(copy.occupant))throw Error("duplicate occupancy");occupied.add(copy.occupant)}us.set(u.id,copy)}
 for(const q of requests){if(!q||!tag(q.id)||ids.has(q.id)||!hs.has(q.household)||!us.has(q.unit)||!qty(q.term)||!q.term||!qty(tick+q.term)||!Number.isFinite(q.preference)||typeof q.accepted!=="boolean")throw Error("invalid housing request");ids.add(q.id)}
 let checks=0;
 for(const q of [...requests].sort((a,b)=>b.preference-a.preference||(a.id<b.id?-1:1))){
  if(checks>=maxChecks)break;checks++;
  const h=hs.get(q.household),u=us.get(q.unit);
  const status=!q.accepted?"declined":occupied.has(h.id)?"already_housed":u.occupant!==null?"occupied":!u.habitable||h.people>u.capacity?"unsuitable":u.rent>h.budget?"budget":"allocated";
  if(status==="allocated"){u.occupant=h.id;u.until=tick+q.term;occupied.add(h.id)}
  receipts.push({id:q.id,status,household:h.id,unit:u.id,rent:status==="allocated"?u.rent:0});
 }
 return {status:checks<requests.length?"budget":"complete",units:[...us.values()],unhoused:[...hs.keys()].filter(id=>!occupied.has(id)),receipts,checks};
}
