const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
// Exact integral maximum flow on a bipartite compatibility graph. The reverse
// residual edges allow earlier assignments to be reallocated, unlike greedy
// placement. Units are interchangeable; no per-unit score optimization.
export function matchCapacity({supplies,demands,links,maxChecks=1000000}){
 if(!Array.isArray(supplies)||supplies.length>512||!Array.isArray(demands)||demands.length>512||!Array.isArray(links)||links.length>32768||!int(maxChecks,1,10000000))throw Error("invalid capacity matching");
 function validate(rows){
  const seen=new Set();
  for(const r of rows){if(!id(r?.id)||seen.has(r.id)||!int(r.quantity,0,1000000))throw Error("invalid capacity endpoint");seen.add(r.id)}
  return [...rows].sort(order)
 }
 const s=validate(supplies),d=validate(demands),sn=new Map(s.map((v,i)=>[v.id,i+1])),dn=new Map(d.map((v,i)=>[v.id,i+s.length+1])),sink=s.length+d.length+1,adj=Array.from({length:sink+1},()=>[]),pairs=new Set(),edges=[];
 function connect(a,b,capacity){
  const e={to:b,rev:adj[b].length,left:capacity,capacity},rev={to:a,rev:adj[a].length,left:0,capacity:0};
  adj[a].push(e);adj[b].push(rev);return e
 }
 const inEdges=s.map(v=>connect(0,sn.get(v.id),v.quantity)),outEdges=d.map(v=>connect(dn.get(v.id),sink,v.quantity));
 for(const l of links){
  if(!l||!sn.has(l.supply)||!dn.has(l.demand)||!int(l.capacity??1000000,0,1000000))throw Error("invalid capacity link");
  const key=JSON.stringify([l.supply,l.demand]);if(pairs.has(key))throw Error("duplicate capacity link");pairs.add(key)
 }
 const sorted=[...links].sort((a,b)=>a.supply<b.supply?-1:a.supply>b.supply?1:a.demand<b.demand?-1:1);
 for(const l of sorted)edges.push({supply:l.supply,demand:l.demand,edge:connect(sn.get(l.supply),dn.get(l.demand),l.capacity??1000000)});
 const totalDemand=d.reduce((n,v)=>n+v.quantity,0);let flow=0,checks=0,augmentations=0;
 function result(status,reachable=null){
  const allocations=edges.filter(e=>e.edge.capacity>e.edge.left).map(e=>({supply:e.supply,demand:e.demand,quantity:e.edge.capacity-e.edge.left}));
  const remaining=s.map((v,i)=>({id:v.id,quantity:inEdges[i].left})),unmet=d.map((v,i)=>({id:v.id,quantity:outEdges[i].left})).filter(x=>x.quantity>0);
  let cut=null;
  if(reachable){
   let capacity=0;
   for(let a=0;a<adj.length;a++)if(reachable[a])for(const e of adj[a])if(!reachable[e.to])capacity+=e.capacity;
   cut={capacity,supplies:s.filter(v=>reachable[sn.get(v.id)]).map(v=>v.id),demands:d.filter(v=>reachable[dn.get(v.id)]).map(v=>v.id)}
  }
  return {status,flow,totalDemand,allocations,remaining,unmet,checks,augmentations,cut}
 }
 while(flow<totalDemand){
  const parent=new Int32Array(adj.length).fill(-1),edgeIndex=new Int32Array(adj.length),q=[0];parent[0]=0;
  for(let cursor=0;cursor<q.length&&parent[sink]<0;cursor++){
   const a=q[cursor];
   for(let i=0;i<adj[a].length;i++){
    if(checks>=maxChecks)return result("budget");checks++;
    const e=adj[a][i];if(e.left<=0||parent[e.to]>=0)continue;
    parent[e.to]=a;edgeIndex[e.to]=i;q.push(e.to);if(e.to===sink)break
   }
  }
  if(parent[sink]<0)return result("shortfall",Array.from(parent,x=>x>=0));
  let amount=totalDemand-flow;
  for(let b=sink;b!==0;b=parent[b])amount=Math.min(amount,adj[parent[b]][edgeIndex[b]].left);
  for(let b=sink;b!==0;b=parent[b]){const e=adj[parent[b]][edgeIndex[b]];e.left-=amount;adj[b][e.rev].left+=amount}
  flow+=amount;augmentations++
 }
 return result("complete")
}
