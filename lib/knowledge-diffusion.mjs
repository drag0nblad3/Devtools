// Explicit directed teaching contacts, using opening knowledge only.
// Effort and receptivity are abstract units; no automatic global discovery.
export function diffuseKnowledge({agents,contacts,maxChecks=1000000}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(agents)||agents.length>100000||!Array.isArray(contacts)||contacts.length>1000000||!qty(maxChecks))throw Error("invalid knowledge diffusion");
 const rows=new Map(),seen=new Set();
 for(const a of agents){
  if(!a||typeof a.id!=="string"||!a.id||rows.has(a.id)||!qty(a.effort)||!Array.isArray(a.knowledge)||a.knowledge.length>10000)throw Error("invalid knowledge agent");
  const k=new Map();for(const x of a.knowledge){if(!x||typeof x.id!=="string"||!x.id||k.has(x.id)||!unit(x.level))throw Error("invalid knowledge");k.set(x.id,x.level)}
  rows.set(a.id,{...a,opening:k,next:new Map(k),left:a.effort});
 }
 for(const c of contacts){if(!c||typeof c.id!=="string"||!c.id||seen.has(c.id)||!rows.has(c.from)||!rows.has(c.to)||c.from===c.to||typeof c.topic!=="string"||!c.topic||!qty(c.effort)||c.effort===0||!unit(c.rate)||!Number.isFinite(c.priority??0))throw Error("invalid teaching contact");seen.add(c.id)}
 const receipts=[];let checks=0;
 for(const c of [...contacts].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(checks>=maxChecks)break;checks++;
  const a=rows.get(c.from),b=rows.get(c.to),source=a.opening.get(c.topic)??0,target=b.next.get(c.topic)??0;
  if(source<=target||c.effort>a.left||c.rate===0){receipts.push({id:c.id,effort:0,gain:0});continue}
  a.left-=c.effort;const gain=(source-target)*c.rate;b.next.set(c.topic,target+gain);receipts.push({id:c.id,effort:c.effort,gain});
 }
 return {status:checks<contacts.length?"budget":"complete",agents:[...rows.values()].map(({opening,next,left,...a})=>({...a,effort:left,knowledge:[...next].map(([id,level])=>({id,level}))})),receipts,checks};
}
