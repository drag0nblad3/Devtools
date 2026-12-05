// Turn observed shared events into eligible quest seed records, without
// inferring truth, participant motives or unseen event knowledge.
export function deriveHistoryQuestSeeds({events,observations,templates,actor,tick,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(events)||events.length>100000||!Array.isArray(observations)||observations.length>100000||!Array.isArray(templates)||templates.length>10000||!t(actor)||!q(tick)||!q(maxChecks))throw Error("invalid history quest request");
 const known=new Map(),book=new Map(),ids=new Set(),out=[];let checks=0;
 for(const e of events){if(!e||!t(e.id)||book.has(e.id)||!t(e.kind)||!t(e.location)||!q(e.tick)||!Array.isArray(e.participants)||e.participants.length>1000||!e.participants.every(t))throw Error("invalid event");book.set(e.id,e)}
 for(const o of observations){if(!o||!t(o.actor)||!book.has(o.event)||!q(o.observed)||!q(o.confidenceBps)||o.confidenceBps>10000||o.observed<book.get(o.event).tick||o.knownParticipants!==undefined&&(!Array.isArray(o.knownParticipants)||new Set(o.knownParticipants).size!==o.knownParticipants.length||!o.knownParticipants.every(p=>book.get(o.event).participants.includes(p))))throw Error("invalid observation");if(o.actor===actor&&o.observed<=tick){const old=known.get(o.event);if(!old||old.observed<o.observed||old.observed===o.observed&&old.confidenceBps<o.confidenceBps)known.set(o.event,o)}}
 for(const a of templates){if(!a||!t(a.id)||ids.has(a.id)||!t(a.kind)||!t(a.objective)||!q(a.minConfidenceBps)||a.minConfidenceBps>10000||!q(a.maxAge)||!q(a.goal)||!a.goal)throw Error("invalid template");ids.add(a.id)}
 for(const [id,o] of [...known].sort((a,b)=>a[0]<b[0]?-1:1)){const e=book.get(id);for(const a of templates){if(checks>=maxChecks)return {status:"budget",seeds:out,checks};checks++;if(e.kind!==a.kind||tick-e.tick>a.maxAge||o.confidenceBps<a.minConfidenceBps)continue;out.push({id:JSON.stringify([actor,id,a.id]),actor,event:id,location:e.location,template:a.id,objective:{kind:a.objective,goal:a.goal,progress:0},confidenceBps:o.confidenceBps,participants:(o.knownParticipants??[]).slice()})}}
 return {status:"complete",seeds:out,checks};
}
