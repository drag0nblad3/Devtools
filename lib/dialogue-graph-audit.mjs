// Static reachability audit for explicit branching dialogue. Conditions are
// caller-resolved; this reports structural reachability, not narrative truth.
export function auditDialogue({nodes,start,maxEdges=1000000}){
 const t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(nodes)||nodes.length>100000||!t(start)||!Number.isSafeInteger(maxEdges)||maxEdges<0)throw Error("invalid dialogue");
 const map=new Map(),rev=new Map();let edges=0;
 for(const n of nodes){if(!n||!t(n.id)||map.has(n.id)||typeof n.terminal!=="boolean"||!Array.isArray(n.choices)||n.choices.length>10000)throw Error("invalid node");map.set(n.id,n);rev.set(n.id,[])}if(!map.has(start))throw Error("unknown start");
 for(const n of nodes){const ids=new Set();for(const c of n.choices){if(!c||!t(c.id)||ids.has(c.id)||!map.has(c.to)||typeof c.enabled!=="boolean")throw Error("invalid choice");ids.add(c.id);if(c.enabled){edges++;if(edges>maxEdges)return {status:"budget",edges};rev.get(c.to).push(n.id)}}}
 const reach=new Set([start]),queue=[start];for(let i=0;i<queue.length;i++)for(const c of map.get(queue[i]).choices)if(c.enabled&&!reach.has(c.to)){reach.add(c.to);queue.push(c.to)}
 const canEnd=new Set(nodes.filter(n=>n.terminal).map(n=>n.id)),back=[...canEnd];for(let i=0;i<back.length;i++)for(const p of rev.get(back[i]))if(!canEnd.has(p)){canEnd.add(p);back.push(p)}
 return {status:"complete",reachable:[...reach].sort(),unreachable:nodes.filter(n=>!reach.has(n.id)).map(n=>n.id).sort(),noEnding:[...reach].filter(id=>!canEnd.has(id)).sort(),deadEnds:[...reach].filter(id=>!map.get(id).terminal&&!map.get(id).choices.some(c=>c.enabled)).sort(),edges};
}
