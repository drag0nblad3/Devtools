// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function proposeStoryObjectives({threads,templates,capabilities,existing=[],limit=20}){
 if(!Array.isArray(threads)||threads.length>1000||!Array.isArray(templates)||templates.length>1000||!Array.isArray(capabilities)||!Array.isArray(existing)||!Number.isSafeInteger(limit)||limit<0||limit>1000)throw Error("invalid objective query");
 const str=s=>typeof s==="string"&&s.length>0&&s.length<=160,strings=a=>Array.isArray(a)&&a.length<=128&&a.every(str)&&new Set(a).size===a.length;
 if(!capabilities.every(str)||!existing.every(str))throw Error("invalid capability or existing id");
 const caps=new Set(capabilities),used=new Set(existing),ids=new Set(),out=[];
 for(const t of templates){if(!str(t?.id)||ids.has(t.id)||!str(t.anchorKind)||!strings(t.requiresKinds)||!strings(t.requiresCapabilities)||!str(t.action)||!Number.isFinite(t.priority))throw Error("invalid template");ids.add(t.id)}
 const ranked=[...templates].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1));
 for(const thread of threads){
  if(!str(thread?.anchor)||!Array.isArray(thread.events)||thread.events.length>10000||thread.events.some(e=>!str(e?.id)||!str(e.kind)))throw Error("invalid thread");
  const anchor=thread.events.find(e=>e.id===thread.anchor);if(!anchor)throw Error("missing anchor");
  const kinds=new Set(thread.events.map(e=>e.kind));
  for(const t of ranked){if(out.length>=limit)return out;if(t.anchorKind!==anchor.kind||!t.requiresKinds.every(k=>kinds.has(k))||!t.requiresCapabilities.every(k=>caps.has(k)))continue;
   const id=JSON.stringify([thread.anchor,t.id]);if(used.has(id))continue;used.add(id);out.push({id,anchor:thread.anchor,template:t.id,action:t.action,evidence:thread.events.filter(e=>e.id===thread.anchor||t.requiresKinds.includes(e.kind)).map(e=>e.id)})}
 }
 return out;
}
