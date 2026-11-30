// Multi-hop integer utility dispatch over capacity-limited directed or shared
// undirected links. Priority allocation, deterministic shortest-hop paths.
// No voltage, pressure, electrical losses or global optimum assumption.
export function dispatchUtility({nodes,links,sources,loads,maxSearches=100000,maxChecks=2000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(nodes)||nodes.length>100000||!Array.isArray(links)||links.length>1000000||!Array.isArray(sources)||sources.length>100000||!Array.isArray(loads)||loads.length>100000||!q(maxSearches)||!q(maxChecks))throw Error("invalid utility network");
 const adj=new Map(),edges=new Map(),supply=new Map(),ss=new Map(),ls=new Set(),receipts=[],results=[];
 for(const n of nodes){if(!t(n)||adj.has(n))throw Error("invalid node");adj.set(n,[]);supply.set(n,[])}
 for(const e of links){if(!e||!t(e.id)||edges.has(e.id)||!adj.has(e.from)||!adj.has(e.to)||e.from===e.to||!q(e.capacity)||typeof(e.directed??false)!=="boolean")throw Error("invalid utility link");const row={...e,left:e.capacity};edges.set(e.id,row);adj.get(e.to).push({node:e.from,edge:row});if(!e.directed)adj.get(e.from).push({node:e.to,edge:row})}
 for(const a of adj.values())a.sort((a,b)=>a.edge.id<b.edge.id?-1:1);
 for(const s of sources){if(!s||!t(s.id)||ss.has(s.id)||!adj.has(s.node)||!q(s.capacity))throw Error("invalid source");const a={...s,left:s.capacity};ss.set(s.id,a);supply.get(s.node).push(a)}
 for(const a of supply.values())a.sort((a,b)=>a.id<b.id?-1:1);
 for(const l of loads){if(!l||!t(l.id)||ls.has(l.id)||!adj.has(l.node)||!q(l.demand)||!Number.isFinite(l.priority??0))throw Error("invalid load");ls.add(l.id)}
 let searches=0,checks=0,stop=false;
 function path(start){
  if(searches>=maxSearches){stop=true;return null}searches++;
  const prev=new Map([[start,null]]),queue=[start];
  for(let i=0;i<queue.length;i++){
   const n=queue[i];
   for(const s of supply.get(n)){if(checks>=maxChecks){stop=true;return null}checks++;if(s.left){const path=[];let at=n;while(at!==start){const p=prev.get(at);path.push(p.edge);at=p.node}return {source:s,path}}}
   for(const p of adj.get(n)){if(checks>=maxChecks){stop=true;return null}checks++;if(p.edge.left&&!prev.has(p.node)){prev.set(p.node,{node:n,edge:p.edge});queue.push(p.node)}}
  }
  return null;
 }
 for(const l of [...loads].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  let left=l.demand;
  while(left&&!stop){const p=path(l.node);if(!p)break;let amount=Math.min(left,p.source.left);for(const e of p.path)amount=Math.min(amount,e.left);p.source.left-=amount;for(const e of p.path)e.left-=amount;left-=amount;receipts.push({load:l.id,source:p.source.id,quantity:amount,path:p.path.map(e=>e.id)})}
  results.push({id:l.id,served:l.demand-left,unmet:left});
 }
 return {status:stop?"budget":"complete",loads:results,sources:[...ss.values()].map(({left,...s})=>({...s,remaining:left})),links:[...edges.values()].map(({left,...e})=>({...e,used:e.capacity-left})),receipts,checks,searches};
}
