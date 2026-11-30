import {Random} from "./simulation.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
function neighbors(i,w,h){const x=i%w,y=Math.floor(i/w);return [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1].filter(j=>j>=0)}
export function generateTopology({width,height,rooms,loops=0,seed=1}){
 if(!int(width,1,256)||!int(height,1,256)||!int(rooms,1,Math.min(width*height,4096))||!int(loops,0,8192))throw Error("invalid topology settings");
 const rng=new Random(seed),start=rng.int(width*height),occupied=new Set([start]),frontier=[],edges=[],seen=new Set();
 const expand=i=>{for(const j of neighbors(i,width,height))if(!occupied.has(j))frontier.push([i,j])};
 const edge=(a,b)=>{const x=Math.min(a,b),y=Math.max(a,b);edges.push([x,y]);seen.add(x+":"+y)};
 expand(start);
 while(occupied.size<rooms&&frontier.length){
  const k=rng.int(frontier.length),[a,b]=frontier[k];frontier[k]=frontier.at(-1);frontier.pop();
  if(occupied.has(b))continue;
  occupied.add(b);edge(a,b);expand(b)
 }
 const extras=[];
 for(const a of occupied)for(const b of neighbors(a,width,height))if(a<b&&occupied.has(b)&&!seen.has(a+":"+b))extras.push([a,b]);
 let added=0;while(added<loops&&extras.length){const k=rng.int(extras.length),[a,b]=extras[k];extras[k]=extras.at(-1);extras.pop();edge(a,b);added++}
 const ids=[...occupied].sort((a,b)=>a-b);edges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 return {width,height,start,rooms:ids,edges,loops:added,status:added===loops?"complete":"loop_shortfall"}
}
// Validate the entire undirected room graph once; IDs are integer cell indices.
export function topologyIndex(graph){
 const {width:w,height:h,rooms,edges,start}=graph??{};
 if(!int(w,1,256)||!int(h,1,256)||!Array.isArray(rooms)||!rooms.length||rooms.length>4096||!Array.isArray(edges)||edges.length>8192)throw Error("invalid topology");
 const adj=new Map();for(const id of rooms){if(!int(id,0,w*h-1)||adj.has(id))throw Error("invalid room");adj.set(id,[])}
 if(!adj.has(start))throw Error("invalid start");
 const seen=new Set();for(const e of edges){if(!Array.isArray(e)||e.length!==2)throw Error("invalid edge");const [a,b]=e,k=Math.min(a,b)+":"+Math.max(a,b);if(!adj.has(a)||!adj.has(b)||!neighbors(a,w,h).includes(b)||seen.has(k))throw Error("invalid edge");seen.add(k);adj.get(a).push(b);adj.get(b).push(a)}
 const distances=source=>{if(!adj.has(source))throw Error("unknown room");const d=new Map([[source,0]]),q=[source];for(let i=0;i<q.length;i++)for(const b of adj.get(q[i]))if(!d.has(b)){d.set(b,d.get(q[i])+1);q.push(b)}return d};
 if(distances(start).size!==adj.size)throw Error("disconnected topology");
 return {distances,rooms:[...adj.keys()].sort((a,b)=>a-b)}
}
// Greedy farthest placement with exact shortest-path distance, bounded BFS calls.
// Shortfall is not proof of infeasibility. No retries or invented geometry.
export function placeRooms(graph,{count=1,minDistance=1,excluded=[],anchors=[],seed=1,maxChecks=128}={}){
 const idx=topologyIndex(graph);
 if(!int(count,0,128)||!int(minDistance,0,4096)||!int(maxChecks,0,256)||!Array.isArray(excluded)||!Array.isArray(anchors)||anchors.length>128||excluded.length>4096||[...excluded,...anchors].some(x=>!idx.rooms.includes(x))||new Set(anchors).size!==anchors.length)throw Error("invalid placements");
 const rng=new Random(seed),blocked=new Set([...excluded,...anchors]),distance=new Map(idx.rooms.map(i=>[i,Infinity])),chosen=[];let checks=0;
 function incorporate(i){if(checks>=maxChecks)return false;checks++;for(const [j,d] of idx.distances(i))distance.set(j,Math.min(distance.get(j),d));return true}
 for(const a of anchors)if(!incorporate(a))return {status:"budget",selected:chosen,checks};
 while(chosen.length<count){
  let best=-1,ties=[];
  for(const i of idx.rooms){const d=distance.get(i);if(blocked.has(i)||d<minDistance)continue;if(d>best){best=d;ties=[i]}else if(d===best)ties.push(i)}
  if(!ties.length)return {status:"shortfall",selected:chosen,checks};
  const pick=ties[rng.int(ties.length)];chosen.push(pick);blocked.add(pick);
  if(chosen.length<count&&!incorporate(pick))return {status:"budget",selected:chosen,checks}
 }
 return {status:"complete",selected:chosen,checks}
}
