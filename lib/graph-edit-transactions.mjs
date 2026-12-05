// Typed directed acyclic graph authoring, atomic revisioned edge edits.
// Nodes/ports are explicit and immutable during this operation.
export function editGraphEdges({nodes,edges,revision,expected,changes,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(nodes)||nodes.length>10000||!Array.isArray(edges)||edges.length>100000||!Array.isArray(changes)||changes.length>100000||!q(revision)||!q(expected)||!q(maxChecks))throw Error("invalid graph");
 const map=new Map(),book=new Map(),ids=new Set();let checks=0;
 for(const n of nodes){if(!n||!t(n.id)||map.has(n.id)||!Array.isArray(n.ports)||n.ports.length>1000)throw Error("invalid node");const ports=new Map();for(const p of n.ports){if(!p||!t(p.id)||ports.has(p.id)||!t(p.type)||!["in","out"].includes(p.direction)||!q(p.capacity))throw Error("invalid port");ports.set(p.id,p)}map.set(n.id,ports)}
 function edge(e){if(!e||!t(e.id)||!map.has(e.from)||!map.has(e.to)||e.from===e.to||!map.get(e.from).has(e.output)||!map.get(e.to).has(e.input))throw Error("invalid edge");const a=map.get(e.from).get(e.output),b=map.get(e.to).get(e.input);if(a.direction!=="out"||b.direction!=="in"||a.type!==b.type)throw Error("incompatible ports");return {...e}}
 for(const e of edges){const v=edge(e);if(book.has(v.id))throw Error("duplicate edge");book.set(v.id,v)}
 function validate(rows){const counts=new Map(),degree=new Map(nodes.map(n=>[n.id,0])),children=new Map(nodes.map(n=>[n.id,[]])),pairs=new Set();
  for(const e of rows.values()){if(checks>=maxChecks)return "budget";checks++;const pair=JSON.stringify([e.from,e.output,e.to,e.input]);if(pairs.has(pair))return "duplicate_connection";pairs.add(pair);for(const [id,port] of [[e.from,e.output],[e.to,e.input]]){const key=JSON.stringify([id,port]),count=(counts.get(key)??0)+1;if(count>map.get(id).get(port).capacity)return "capacity";counts.set(key,count)}degree.set(e.to,degree.get(e.to)+1);children.get(e.from).push(e.to)}
  const queue=[...degree].filter(([,n])=>!n).map(([id])=>id);for(let i=0;i<queue.length;i++)for(const c of children.get(queue[i])){if(checks>=maxChecks)return "budget";checks++;degree.set(c,degree.get(c)-1);if(!degree.get(c))queue.push(c)}return queue.length===nodes.length?"valid":"cycle"
 }
 const original=validate(book);if(original==="budget")return {status:"budget",revision,edges,checks};if(original!=="valid")throw Error("invalid opening graph: "+original);
 if(revision!==expected)return {status:"stale",revision,edges,checks};const next=new Map(book);
 for(const c of changes){if(!c||!t(c.id)||ids.has(c.id)||!["add","remove"].includes(c.kind))throw Error("invalid change");ids.add(c.id);if(c.kind==="add"){const e=edge(c.edge);if(next.has(e.id))return {status:"exists",revision,edges,checks};next.set(e.id,e)}else{if(!t(c.edge)||!next.delete(c.edge))return {status:"missing",revision,edges,checks}}}
 const status=validate(next);if(status!=="valid")return {status,revision,edges,checks};if(changes.length&&!q(revision+1))throw Error("revision overflow");return {status:"committed",revision:revision+Number(changes.length>0),edges:[...next.values()],checks};
}
