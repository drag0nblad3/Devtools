// Bounded deterministic reaction queue, explicit causal parent and depth.
// Effects are supplied by the consumer; no implicit gameplay mutations.
export function resolveTriggers({pending,rules,maxEvents=1000,maxDepth=32}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(pending)||pending.length>100000||!Array.isArray(rules)||rules.length>100000||!q(maxEvents)||maxEvents>100000||!q(maxDepth)||maxDepth>100)throw Error("invalid triggers");
 const map=new Map(),ids=new Set(),ruleIds=new Set(),queue=[],resolved=[];
 for(const r of rules){if(!r||!t(r.id)||ruleIds.has(r.id)||!t(r.on)||!t(r.emit)||!Number.isFinite(r.priority??0))throw Error("invalid rule");ruleIds.add(r.id);if(!map.has(r.on))map.set(r.on,[]);map.get(r.on).push(r)}
 for(const l of map.values())l.sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1));
 for(const p of pending){if(!p||!t(p.id)||ids.has(p.id)||!t(p.kind)||!q(p.depth)||p.depth>maxDepth)throw Error("invalid event");ids.add(p.id);queue.push({...p})}
 let cursor=0,depthLimited=false;
 while(cursor<queue.length&&resolved.length<maxEvents){
  const p=queue[cursor],matching=map.get(p.kind)??[];
  if(p.depth<maxDepth&&queue.length-cursor-1+matching.length>100000)return {status:"budget",resolved,pending:queue.slice(cursor),depthLimited};
  cursor++;resolved.push(p);
  for(const r of matching){if(p.depth>=maxDepth){depthLimited=true;continue}
   const id=p.id+"|"+r.id.length+":"+r.id;if(ids.has(id))throw Error("trigger ID collision");ids.add(id);queue.push({id,kind:r.emit,depth:p.depth+1,parent:p.id,rule:r.id});
  }
 }
 return {status:cursor<queue.length?"budget":depthLimited?"depth_limit":"complete",resolved,pending:queue.slice(cursor),depthLimited};
}
