import {Heap} from './pathfinding.mjs';

// Deterministic ordered, splittable demand assignment with capacity and load pricing.
export function assignNetworkDemand({nodeCount,edges,demands,batchSize=100,maxSearches=10000,maxExpansions=1000000,congestion=0}){
 if(!Number.isSafeInteger(nodeCount)||nodeCount<1||nodeCount>100000||!Array.isArray(edges)||edges.length>1000000||!Array.isArray(demands)||demands.length>100000||!Number.isSafeInteger(batchSize)||batchSize<1||!Number.isSafeInteger(maxSearches)||maxSearches<0||!Number.isSafeInteger(maxExpansions)||maxExpansions<0||!Number.isFinite(congestion)||congestion<0||congestion>1e6)throw Error("invalid demand settings");
 const valid=i=>Number.isInteger(i)&&i>=0&&i<nodeCount,adj=Array.from({length:nodeCount},()=>[]),load=new Float64Array(edges.length);
 for(let i=0;i<edges.length;i++){
  const e=edges[i];if(!e||!valid(e.a)||!valid(e.b)||e.a===e.b||!Number.isFinite(e.cost)||e.cost<=0||e.cost>1e12||!Number.isSafeInteger(e.capacity)||e.capacity<0||typeof(e.directed??false)!=="boolean")throw Error("invalid demand edge");
  adj[e.a].push([e.b,i]);if(!e.directed)adj[e.b].push([e.a,i]);
 }
 let total=0;
 for(const d of demands){if(!d||!valid(d.from)||!valid(d.to)||!Number.isSafeInteger(d.quantity)||d.quantity<0||!Number.isSafeInteger(total+=d.quantity))throw Error("invalid demand")}
 let searches=0,expanded=0,stop=false,served=0;const results=[];
 function route(a,b){
  const dist=new Map([[a,0]]),parent=new Map(),heap=new Heap();heap.push(a,0,0);
  while(heap.a.length){
   const {id,g}=heap.pop();if(g!==dist.get(id))continue;
   if(expanded>=maxExpansions)return null;expanded++;
   if(id===b){const path=[];let at=b;while(at!==a){const p=parent.get(at);path.push(p.i);at=p.from}return path.reverse()}
   for(const [v,i] of adj[id]){
    const e=edges[i];if(load[i]>=e.capacity)continue;
    const next=g+e.cost*(1+congestion*load[i]/e.capacity);
    if(next<(dist.get(v)??Infinity)){dist.set(v,next);parent.set(v,{from:id,i});heap.push(v,next,0)}
   }
  }return false;
 }
 for(const d of demands){
  let delivered=0,reason=null;
  if(d.from===d.to&&!stop)delivered=d.quantity;
  while(delivered<d.quantity&&!stop){
   if(searches>=maxSearches){stop=true;break}searches++;
   const path=route(d.from,d.to);
   if(path===null){stop=true;break}
   if(path===false){reason="capacity_or_route";break}
   let quantity=Math.min(batchSize,d.quantity-delivered);for(const i of path)quantity=Math.min(quantity,edges[i].capacity-load[i]);
   for(const i of path)load[i]+=quantity;delivered+=quantity;
  }
  served+=delivered;
  results.push({delivered,unmet:d.quantity-delivered,reason:delivered===d.quantity?null:stop?"budget":reason});
 }
 return {status:stop?"budget":"complete",served,unmet:total-served,loads:Array.from(load),results,searches,expanded};
}
