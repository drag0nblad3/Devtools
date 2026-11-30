// Discrete local communication with per-link bandwidth and delay. Each
// envelope is one hop; recipients decide whether to forward. No global gossip.
export function advanceMessages({agents,links,messages,tick,maxStarts=100000,maxPending=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(agents)||agents.length>100000||!agents.every(tag)||new Set(agents).size!==agents.length||!Array.isArray(links)||links.length>1000000||!Array.isArray(messages)||messages.length>maxPending||!qty(tick)||!qty(maxStarts)||!qty(maxPending))throw Error("invalid message network");
 const nodes=new Set(agents),edges=new Map(),ids=new Set(),pending=[],delivered=[],receipts=[];
 for(const l of links){if(!l||!nodes.has(l.from)||!nodes.has(l.to)||l.from===l.to||!qty(l.capacity)||!qty(l.delay)||!l.delay||!qty(tick+l.delay))throw Error("invalid message link");const key=JSON.stringify([l.from,l.to]);if(edges.has(key))throw Error("duplicate message link");edges.set(key,{...l,left:l.capacity})}
 for(const m of messages){
  if(!m||!tag(m.id)||ids.has(m.id)||!nodes.has(m.from)||!nodes.has(m.to)||m.from===m.to||!tag(m.topic)||!tag(m.payload)||m.payload.length>16384||!qty(m.expires)||!qty(m.units)||!m.units||!Number.isFinite(m.priority??0)||m.arrival!=null&&!qty(m.arrival))throw Error("invalid message");ids.add(m.id);
 }
 let starts=0;
 for(const m of [...messages].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(m.arrival!=null&&m.arrival<=tick&&m.arrival<=m.expires){delivered.push({...m});receipts.push({id:m.id,status:"delivered"});continue}
  if(m.expires<=tick){receipts.push({id:m.id,status:"expired"});continue}
  if(m.arrival!=null){pending.push({...m});continue}
  const e=edges.get(JSON.stringify([m.from,m.to]));
  if(!e||m.units>e.left||starts>=maxStarts){pending.push({...m});receipts.push({id:m.id,status:"waiting"});continue}
  e.left-=m.units;starts++;pending.push({...m,arrival:tick+e.delay});receipts.push({id:m.id,status:"sent"});
 }
 return {pending,delivered,receipts,starts};
}
