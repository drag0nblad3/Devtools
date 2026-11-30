// Explicit voluntary relocation proposals with destination job and housing
// reservations. Opening capacity only; movement execution is separate.
export function reserveLaborMobility({households,destinations,offers,maxMoves=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(households)||households.length>100000||!Array.isArray(destinations)||destinations.length>100000||!Array.isArray(offers)||offers.length>1000000||!q(maxMoves))throw Error("invalid mobility");
 const hs=new Map(),ds=new Map(),ids=new Set(),moved=new Set(),reservations=[];
 for(const h of households){if(!h||!t(h.id)||hs.has(h.id)||!t(h.at)||!q(h.people)||!h.people||!q(h.workers)||h.workers>h.people||!q(h.cash)||!q(h.reserve??0))throw Error("invalid household");hs.set(h.id,h)}
 for(const d of destinations){if(!d||!t(d.id)||ds.has(d.id)||!q(d.housing)||!q(d.jobs))throw Error("invalid destination");ds.set(d.id,{...d})}
 for(const o of offers){if(!o||!t(o.id)||ids.has(o.id)||!hs.has(o.household)||!ds.has(o.to)||hs.get(o.household).at===o.to||!q(o.cost)||!Number.isFinite(o.benefit)||typeof o.known!=="boolean"||typeof o.consents!=="boolean")throw Error("invalid move");ids.add(o.id)}
 for(const o of [...offers].sort((a,b)=>b.benefit-a.benefit||(a.id<b.id?-1:1))){if(reservations.length>=maxMoves)break;const h=hs.get(o.household),d=ds.get(o.to);if(!o.known||!o.consents||o.benefit<=0||moved.has(h.id)||o.cost>Math.max(0,h.cash-(h.reserve??0))||h.people>d.housing||h.workers>d.jobs)continue;d.housing-=h.people;d.jobs-=h.workers;moved.add(h.id);reservations.push({id:o.id,household:h.id,from:h.at,to:d.id,people:h.people,workers:h.workers,cost:o.cost})}
 return {destinations:[...ds.values()],reservations};
}
