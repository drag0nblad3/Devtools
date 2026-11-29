import {Heap} from "./pathfinding.mjs";
import {LRU} from "./spatial.mjs";

export class Graph {
 constructor(nodes,edges){
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>200000||!Array.isArray(edges)||edges.length>2000000)throw Error("invalid graph size");
  this.nodes=nodes.map((n,i)=>{
   if(!Array.isArray(n.at)||n.at.length!==3||!n.at.every(Number.isFinite)||!Number.isSafeInteger(n.region))throw Error("invalid node "+i);
   return {at:n.at.slice(),region:n.region};
  });
  this.out=nodes.map(()=>[]);this.edges=[];this.scale=Infinity;
  for(const e of edges){
   const {from,to,cost}=e;
   if(!this.valid(from)||!this.valid(to)||from===to||!Number.isFinite(cost)||cost<=0||cost>1e12)throw Error("invalid edge");
   const id=this.edges.length;this.edges.push({id,from,to,cost});this.out[from].push(id);
   const d=this.distance(from,to);if(d>0)this.scale=Math.min(this.scale,cost/d);
  }
  if(!Number.isFinite(this.scale))this.scale=0;
 }
 valid(id){return Number.isInteger(id)&&id>=0&&id<this.nodes.length}
 distance(a,b){const x=this.nodes[a].at,y=this.nodes[b].at;return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])}
 heuristic(a,b){return this.scale===0?0:this.scale*this.distance(a,b)}
}
function reconstruct(graph,parents,start,goal){
 const edges=[];let id=goal;
 while(id!==start){const e=graph.edges[parents[id]];if(!e||edges.length>=graph.nodes.length)throw Error("invalid predecessor chain");edges.push(e.id);id=e.from}
 return edges.reverse();
}
export function verifyGraphPath(graph,start,goal,edges){
 if(!graph.valid(start)||!graph.valid(goal)||!Array.isArray(edges))return null;
 let at=start,cost=0;for(const id of edges){const e=graph.edges[id];if(!e||e.from!==at)return null;at=e.to;cost+=e.cost}
 return at===goal?cost:null;
}
export function graphRoute(graph,start,goal,{weight=1,maxExpansions=Infinity}={}){
 if(!Number.isFinite(weight)||weight<0||weight>5||!(maxExpansions===Infinity||Number.isSafeInteger(maxExpansions)&&maxExpansions>=0))throw Error("invalid options");
 if(!graph.valid(start)||!graph.valid(goal))return {status:"invalid",edges:[],cost:null,expanded:0};
 const g=new Float64Array(graph.nodes.length).fill(Infinity),parent=new Int32Array(graph.nodes.length).fill(-1),heap=new Heap();
 g[start]=0;heap.push(start,0,graph.heuristic(start,goal)*weight);let expanded=0;
 while(heap.a.length){
  const {id,g:cost}=heap.pop();if(cost!==g[id])continue;
  if(expanded>=maxExpansions)return {status:"budget",edges:[],cost:null,expanded};
  expanded++;
  if(id===goal)return {status:"found",edges:reconstruct(graph,parent,start,goal),cost,expanded};
  for(const i of graph.out[id]){const e=graph.edges[i],n=cost+e.cost;if(n<g[e.to]){g[e.to]=n;parent[e.to]=i;heap.push(e.to,n,graph.heuristic(e.to,goal)*weight)}}
 }
 return {status:"unreachable",edges:[],cost:null,expanded};
}

// A local search records exact distances to all outgoing portal nodes and all
// reachable nodes in its region. Sparse maps keep the cache proportional to
// the region, rather than allocating a whole-world distance array per portal.
function local(graph,start){
 const region=graph.nodes[start].region,dist=new Map([[start,0]]),parent=new Map(),heap=new Heap();heap.push(start,0,0);let expanded=0;
 while(heap.a.length){
  const {id,g}=heap.pop();if(g!==dist.get(id))continue;expanded++;
  for(const i of graph.out[id]){const e=graph.edges[i];if(graph.nodes[e.to].region!==region)continue;
   const n=g+e.cost;if(n<(dist.get(e.to)??Infinity)){dist.set(e.to,n);parent.set(e.to,i);heap.push(e.to,n,0)}
  }
 }
 return {dist,parent,expanded};
}
function localPath(graph,tree,start,goal){
 const edges=[];let at=goal;while(at!==start){const i=tree.parent.get(at),e=graph.edges[i];if(!e||edges.length>=tree.dist.size)throw Error("invalid local path");edges.push(i);at=e.from}return edges.reverse();
}
export class PortalRouter{
 #graph;#exits;#cache;#revision;
 constructor(nodes,edges,{revision=0,capacity=128}={}){
  if(!Number.isSafeInteger(revision)||revision<0)throw Error("invalid revision");
  this.#graph=new Graph(nodes,edges);this.#revision=revision;this.#cache=new LRU(capacity);this.#exits=new Map();
  for(const e of this.#graph.edges){
   const a=this.#graph.nodes[e.from].region,b=this.#graph.nodes[e.to].region;
   if(a!==b){if(!this.#exits.has(a))this.#exits.set(a,new Set());this.#exits.get(a).add(e.from)}
  }
 }
 // Fixed topology and positive edge costs. Local trees depend only on
 // intra-region edges; changing a cross-region edge needs no local invalidation.
 updateCosts(changes,revision){
  if(!Number.isSafeInteger(revision)||revision<=this.#revision||!Array.isArray(changes)||changes.length>2000000)throw Error("invalid route update");
  const seen=new Set(),dirty=new Set();let changed=0;
  for(const item of changes){
   if(!item||!Number.isSafeInteger(item.id)||!this.#graph.edges[item.id]||seen.has(item.id)||!Number.isFinite(item.cost)||item.cost<=0||item.cost>1e12)throw Error("invalid edge update");
   seen.add(item.id);
  }
  for(const item of changes){
   const e=this.#graph.edges[item.id];if(e.cost===item.cost)continue;
   e.cost=item.cost;changed++;
   const a=this.#graph.nodes[e.from].region,b=this.#graph.nodes[e.to].region;
   if(a===b)dirty.add(a)
  }
  // The portal search uses Dijkstra, not the graph's construction-time heuristic.
  // Keep cached local trees in all unaffected regions, including cost decreases.
  let evicted=0;
  for(const node of this.#cache.map.keys())if(dirty.has(this.#graph.nodes[node].region)){this.#cache.map.delete(node);evicted++}
  this.#revision=revision;
  return {revision,changed,dirtyRegions:[...dirty].sort((a,b)=>a-b),evicted,retained:this.#cache.map.size}
 }
 query(start,goal){
  const graph=this.#graph,revision=this.#revision;
  if(!graph.valid(start)||!graph.valid(goal))return {status:"invalid",cost:null,edges:[],revision};
  const dist=new Map([[start,0]]),parent=new Map(),heap=new Heap();heap.push(start,0,0);
  let expanded=0,localExpanded=0,hits=0,misses=0;
  const relax=(from,to,cost,segment)=>{if(cost<(dist.get(to)??Infinity)){dist.set(to,cost);parent.set(to,{from,segment});heap.push(to,cost,0)}};
  while(heap.a.length){
   const {id,g}=heap.pop();if(g!==dist.get(id))continue;expanded++;
   if(id===goal){
    const segments=[];let at=goal;while(at!==start){const p=parent.get(at);if(!p||segments.length>graph.nodes.length)throw Error("portal chain");segments.push(p.segment);at=p.from}
    const edges=segments.reverse().flat(),cost=verifyGraphPath(graph,start,goal,edges);if(cost===null||Math.abs(cost-g)>1e-8*Math.max(1,g))throw Error("portal reconstruction mismatch");
    return {status:"found",cost,edges,revision,expanded,localExpanded,hits,misses};
   }
   let tree=this.#cache.get(id);if(tree){hits++}else{tree=local(graph,id);localExpanded+=tree.expanded;misses++;this.#cache.set(id,tree)}
   const region=graph.nodes[id].region;
   // Every region departure is represented explicitly. Never connect two
   // same-region portals merely because they share a region label.
   for(const to of this.#exits.get(region)??[]){if(to!==id&&tree.dist.has(to))relax(id,to,g+tree.dist.get(to),localPath(graph,tree,id,to))}
   if(graph.nodes[goal].region===region&&tree.dist.has(goal))relax(id,goal,g+tree.dist.get(goal),localPath(graph,tree,id,goal));
   for(const i of graph.out[id]){const e=graph.edges[i];if(graph.nodes[e.to].region!==region)relax(id,e.to,g+e.cost,[i])}
  }
  return {status:"unreachable",cost:null,edges:[],revision,expanded,localExpanded,hits,misses};
 }
}
