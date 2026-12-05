// Seeded fictional character histories from shared event templates.
// One event instance updates all participants; observations are not inferred.
export function generateCharacterHistory({people,templates,periods,seed=1,maxChecks=1000000,maxEvents=10000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(templates)||templates.length>10000||!Array.isArray(periods)||periods.length>10000||!periods.every(q)||new Set(periods).size!==periods.length||!Number.isSafeInteger(seed)||!q(maxChecks)||!q(maxEvents))throw Error("invalid history");
 const rows=new Map(),ids=new Set(),events=[],histories=new Map(),byLocation=new Map();
 for(const p of people){if(!p||!t(p.id)||rows.has(p.id)||!t(p.location)||!q(p.born)||p.died!==null&&(!q(p.died)||p.died<=p.born)||!Array.isArray(p.traits)||p.traits.length>1000||!p.traits.every(t))throw Error("invalid person");rows.set(p.id,p);histories.set(p.id,[]);if(!byLocation.has(p.location))byLocation.set(p.location,[]);byLocation.get(p.location).push(p)}
 for(const a of templates){if(!a||!t(a.id)||ids.has(a.id)||!t(a.kind)||!t(a.location)||!q(a.minimumAge)||!q(a.participants)||!a.participants||a.participants>32||!Array.isArray(a.requires)||a.requires.length>100||!a.requires.every(t)||!q(a.weight)||!a.weight||a.weight>1000000)throw Error("invalid history template");ids.add(a.id)}
 for(const a of byLocation.values())a.sort((a,b)=>a.id<b.id?-1:1);
 let rng=seed>>>0,checks=0;const pick=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(rng/4294967296*n)};
 function result(status){return {status,events,histories:[...histories].map(([id,events])=>({id,events})),checks}}
 for(const tick of [...periods].sort((a,b)=>a-b)){const eligible=[];let total=0;for(const a of [...templates].sort((a,b)=>a.id<b.id?-1:1)){const matches=[];for(const p of byLocation.get(a.location)??[]){if(checks>=maxChecks)return result("budget");checks++;if(tick>=p.born&&tick-p.born>=a.minimumAge&&(p.died===null||tick<p.died)&&a.requires.every(k=>p.traits.includes(k)))matches.push(p.id)}if(matches.length>=a.participants){eligible.push({a,matches});total+=a.weight}}
  if(!eligible.length)continue;if(events.length>=maxEvents)return result("budget");let x=pick(total),selected=eligible.at(-1);for(const e of eligible){x-=e.a.weight;if(x<0){selected=e;break}}const pool=selected.matches.slice(),participants=[];for(let i=0;i<selected.a.participants;i++)participants.push(pool.splice(pick(pool.length),1)[0]);participants.sort();const id=JSON.stringify([tick,selected.a.id]);events.push({id,tick,kind:selected.a.kind,location:selected.a.location,participants,template:selected.a.id});for(const p of participants)histories.get(p).push(id);
 }
 return result("complete");
}
