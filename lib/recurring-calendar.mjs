// Generic recurring observances and institutional events on integer ticks.
// Half-open query [from,to); stable occurrence IDs; no hidden real calendar.
export function enumerateOccurrences({rules,from,to,maxEvents=100000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(rules)||rules.length>100000||!qty(from)||!qty(to)||to<from||!qty(maxEvents))throw Error("invalid calendar");
 const ids=new Set(),events=[];
 for(const r of rules){
  if(!r||!tag(r.id)||ids.has(r.id)||!tag(r.kind)||!qty(r.start)||!qty(r.period)||!r.period||r.end!==null&&!qty(r.end)||r.end!==null&&r.end<r.start)throw Error("invalid recurrence");ids.add(r.id);
  const first=Math.max(0,Math.ceil((from-r.start)/r.period)),last=Math.min(Math.floor((to-1-r.start)/r.period),r.end===null?Number.MAX_SAFE_INTEGER:Math.floor((r.end-r.start)/r.period));
  const count=Math.max(0,last-first+1);if(count>maxEvents-events.length)return {status:"budget",events:[]};
  for(let i=first;i<=last;i++){const tick=r.start+i*r.period;events.push({id:JSON.stringify([r.id,i]),rule:r.id,kind:r.kind,tick})}
 }
 events.sort((a,b)=>a.tick-b.tick||(a.rule<b.rule?-1:1));return {status:"complete",events};
}
