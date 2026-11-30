import {Heap} from './pathfinding.mjs';

// Priority freight dispatch over an explicit directed/undirected graph.
// Entire-route capacity is charged to this dispatch window. Delivery is separate.
export function dispatchSupplies({locations,edges,requests,dispatchId,maxSearches=10000,maxExpansions=1000000,maxShipments=100000,maxRouteEdges=2000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(locations)||!locations.length||locations.length>100000||!Array.isArray(edges)||edges.length>1000000||!Array.isArray(requests)||requests.length>100000||typeof dispatchId!=="string"||!dispatchId||![maxSearches,maxExpansions,maxShipments,maxRouteEdges].every(qty))throw Error("invalid dispatch");
 const stock=new Map(),adj=new Map(),loads=new Float64Array(edges.length),ids=new Set(),edgeIds=new Set();
 for(const l of locations){
  if(!l||typeof l.id!=="string"||!l.id||stock.has(l.id)||!Array.isArray(l.goods)||l.goods.length>10000)throw Error("invalid freight location");
  const goods=new Map();for(const g of l.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity)||!qty(g.reserve??0))throw Error("invalid freight stock");goods.set(g.id,{...g,reserve:g.reserve??0})}stock.set(l.id,goods);adj.set(l.id,[]);
 }
 for(let i=0;i<edges.length;i++){
  const e=edges[i];if(!e||typeof e.id!=="string"||!e.id||edgeIds.has(e.id)||!stock.has(e.from)||!stock.has(e.to)||e.from===e.to||!qty(e.capacity)||!Number.isFinite(e.cost)||e.cost<=0||e.cost>1e12||!qty(e.ticks)||e.ticks===0||e.ticks>1e9||typeof(e.directed??false)!=="boolean")throw Error("invalid freight edge");
  edgeIds.add(e.id);adj.get(e.from).push({to:e.to,i});if(!e.directed)adj.get(e.to).push({to:e.from,i});
 }
 for(const q of requests){if(!q||typeof q.id!=="string"||!q.id||ids.has(q.id)||!stock.has(q.to)||typeof q.good!=="string"||!q.good||!qty(q.quantity)||!Number.isFinite(q.priority??0)||!qty(q.unitLoad??1)||(q.unitLoad??1)===0)throw Error("invalid freight request");ids.add(q.id)}
 let searches=0,expanded=0,routeEdges=0,stop=false;
 const shipments=[],results=[];
 const available=(id,good)=>{const g=stock.get(id).get(good);return g?Math.max(0,g.quantity-g.reserve):0};
 // Multi-source Dijkstra starts only at depots with exportable stock.
 function route(q){
  const heap=new Heap(),dist=new Map(),parent=new Map();
  for(const id of [...stock.keys()].sort())if(id!==q.to&&available(id,q.good)>0){dist.set(id,0);heap.push(id,0,0)}
  while(heap.a.length){
   const {id,g}=heap.pop();if(g!==dist.get(id))continue;
   if(expanded>=maxExpansions)return null;expanded++;
   if(id===q.to){let at=id;const path=[];while(parent.has(at)){const p=parent.get(at);path.push(p.i);at=p.from}return {from:at,path:path.reverse()}}
   for(const {to,i} of adj.get(id)){const e=edges[i];if(e.capacity-loads[i]<(q.unitLoad??1))continue;const d=g+e.cost;if(d<(dist.get(to)??Infinity)){dist.set(to,d);parent.set(to,{from:id,i});heap.push(to,d,0)}}
  }return false;
 }
 const ordered=[...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0));
 for(const q of ordered){
  let sent=0,reason=null;
  while(sent<q.quantity&&!stop){
   if(searches>=maxSearches||shipments.length>=maxShipments){stop=true;break}searches++;
   const p=route(q);if(p===null){stop=true;break}if(p===false){reason="stock_or_route";break}
   if(routeEdges+p.path.length>maxRouteEdges){stop=true;break}
   const unit=q.unitLoad??1;let amount=Math.min(q.quantity-sent,available(p.from,q.good)),ticks=0,cost=0;
   for(const i of p.path){const e=edges[i];amount=Math.min(amount,Math.floor((e.capacity-loads[i])/unit));ticks+=e.ticks;cost+=e.cost}
   if(!qty(ticks)||!Number.isFinite(cost)||amount<=0)throw Error("freight route invariant");
   stock.get(p.from).get(q.good).quantity-=amount;for(const i of p.path)loads[i]+=amount*unit;
   routeEdges+=p.path.length;sent+=amount;
   shipments.push({id:JSON.stringify([dispatchId,shipments.length]),request:q.id,from:p.from,to:q.to,good:q.good,quantity:amount,remaining:ticks,path:p.path.map(i=>edges[i].id),unitLoad:unit,cost,priority:q.priority??0});
  }
  results.push({id:q.id,sent,unmet:q.quantity-sent,reason:sent===q.quantity?null:stop?"budget":reason});
 }
 return {status:stop?"budget":"complete",locations:[...stock].map(([id,g])=>({id,goods:[...g.values()]})),shipments,results,loads,searches,expanded,routeEdges};
}
