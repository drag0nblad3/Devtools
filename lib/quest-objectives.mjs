// Persistent dependency-ordered objective progress from authoritative
// observed events. Opening completion snapshot prevents same-event cascades.
export function advanceQuestObjectives({objectives,events,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(objectives)||objectives.length>100000||!Array.isArray(events)||events.length>100000||!q(maxChecks))throw Error("invalid quest");
 const rows=new Map(),byKind=new Map(),ids=new Set(),receipts=[];let checks=0;
 for(const o of objectives){if(!o||!t(o.id)||rows.has(o.id)||!t(o.kind)||!q(o.goal)||!o.goal||!q(o.progress)||o.progress>o.goal||!Array.isArray(o.requires)||o.requires.length>1000||new Set(o.requires).size!==o.requires.length)throw Error("invalid objective");rows.set(o.id,{...o,requires:o.requires.slice()});if(!byKind.has(o.kind))byKind.set(o.kind,[]);byKind.get(o.kind).push(o.id)}
 const incoming=new Map(),children=new Map([...rows.keys()].map(k=>[k,[]]));for(const o of rows.values()){incoming.set(o.id,o.requires.length);for(const p of o.requires){if(!rows.has(p)||p===o.id)throw Error("invalid prerequisite");children.get(p).push(o.id)}}
 const queue=[...incoming].filter(([,n])=>!n).map(([k])=>k);for(let i=0;i<queue.length;i++)for(const c of children.get(queue[i])){incoming.set(c,incoming.get(c)-1);if(!incoming.get(c))queue.push(c)}if(queue.length!==rows.size)throw Error("cyclic objective graph");
 for(const e of events){if(!e||!t(e.id)||ids.has(e.id)||!t(e.kind)||!q(e.quantity))throw Error("invalid quest event");ids.add(e.id);const updates=[];
  for(const id of byKind.get(e.kind)??[]){const o=rows.get(id);if(checks+1+o.requires.length>maxChecks)return {status:"budget",objectives:[...rows.values()],receipts,checks,remaining:events.slice(ids.size-1).map(x=>x.id)};checks+=1+o.requires.length;if(o.progress<o.goal&&o.requires.every(p=>rows.get(p).progress===rows.get(p).goal))updates.push({id,quantity:Math.min(e.quantity,o.goal-o.progress)})}
  for(const u of updates){const o=rows.get(u.id);o.progress+=u.quantity;u.complete=o.progress===o.goal}receipts.push({id:e.id,updates})
 }
 return {status:"complete",objectives:[...rows.values()],receipts,checks,remaining:[]};
}
