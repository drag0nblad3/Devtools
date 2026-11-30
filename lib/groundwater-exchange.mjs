// Conservative explicit head-driven exchange across an undirected pore network.
// Conductance and storage are supplied by the consumer; no pressure solver.
export function groundwaterStep({nodes,edges,dt=1}){
 if(!Array.isArray(nodes)||nodes.length>1000000||!Array.isArray(edges)||edges.length>2000000||!Number.isFinite(dt)||dt<0||dt>1e6)throw Error("invalid groundwater");
 const n=nodes.length,head=new Float64Array(n),stock=new Float64Array(n),out=new Float64Array(n),delta=new Float64Array(n),proposals=[];
 let before=0;
 for(let i=0;i<n;i++){const a=nodes[i];if(!a||!Number.isFinite(a.water)||a.water<0||a.water>1e12||!Number.isFinite(a.storage)||a.storage<=0||a.storage>1e12||!Number.isFinite(a.base)||Math.abs(a.base)>1e12)throw Error("invalid pore node");stock[i]=a.water;head[i]=a.base+a.water/a.storage;if(!Number.isFinite(head[i]))throw Error("head overflow");before+=a.water}
 const seen=new Set();
 for(const e of edges){
  if(!e||![e.a,e.b].every(i=>Number.isInteger(i)&&i>=0&&i<n)||e.a===e.b||!Number.isFinite(e.conductance)||e.conductance<0||e.conductance>1e12)throw Error("invalid pore edge");
  const key=Math.min(e.a,e.b)+":"+Math.max(e.a,e.b);if(seen.has(key))throw Error("duplicate pore edge");seen.add(key);
  const from=head[e.a]>=head[e.b]?e.a:e.b,to=from===e.a?e.b:e.a;
  const amount=Math.abs(head[from]-head[to])*e.conductance*dt;
  if(!Number.isFinite(amount)||!Number.isFinite(out[from]+amount))throw Error("flux overflow");
  proposals.push({from,to,amount});out[from]+=amount;
 }
 const scale=Float64Array.from(out,(v,i)=>v>stock[i]?stock[i]/v:1);
 let moved=0;
 for(const p of proposals){p.amount*=scale[p.from];delta[p.from]-=p.amount;delta[p.to]+=p.amount;moved+=p.amount}
 const water=Float64Array.from(stock,(v,i)=>Math.max(0,v+delta[i])),after=water.reduce((s,v)=>s+v,0);
 return {water,head,flows:proposals,moved,before,after,residual:before-after};
}
