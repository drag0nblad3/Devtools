// Local deduplication and bounded store-and-forward proposals. Origin IDs
// remain stable through hops; provenance does not authenticate a claim.
export function receiveAndForward({agent,inbox,delivered,neighbors,tick,capacity=1000,maxForwards=1000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!tag(agent)||!Array.isArray(inbox)||inbox.length>100000||!Array.isArray(delivered)||delivered.length>100000||!Array.isArray(neighbors)||neighbors.length>10000||!neighbors.every(tag)||new Set(neighbors).size!==neighbors.length||neighbors.includes(agent)||!qty(tick)||!qty(capacity)||capacity>100000||!qty(maxForwards))throw Error("invalid inbox");
 const seen=new Map(),accepted=[],forwards=[];let duplicate=0,expired=0,omitted=0;
 function valid(m){return m&&tag(m.originId)&&tag(m.topic)&&tag(m.payload)&&m.payload.length<=16384&&qty(m.expires)&&qty(m.hops)&&qty(m.units)&&m.units>0&&tag(m.from)}
 for(const m of inbox){if(!valid(m)||seen.has(m.originId))throw Error("invalid stored message");if(m.expires>tick)seen.set(m.originId,{...m})}
 if(seen.size>capacity)throw Error("inbox capacity exceeded");
 for(const m of delivered){
  if(!valid(m)||m.to!==agent)throw Error("invalid delivered envelope");
  if(m.expires<=tick){expired++;continue}
  if(seen.has(m.originId)){duplicate++;continue}
  if(seen.size>=capacity){omitted++;continue}
  const copy={...m};seen.set(m.originId,copy);accepted.push(copy);
  if(m.hops>0)for(const to of neighbors){
   if(to===m.from)continue;
   if(forwards.length>=maxForwards)break;
   forwards.push({id:JSON.stringify([m.originId,agent,to]),originId:m.originId,from:agent,to,topic:m.topic,payload:m.payload,expires:m.expires,hops:m.hops-1,units:m.units,priority:m.priority??0});
  }
 }
 return {inbox:[...seen.values()],accepted,forwards,duplicate,expired,omitted};
}
