// Merge selected routed paths into a unique undirected cell-edge graph.
// Split at explicit terminals, dead ends and junctions; closed cycles are retained.
export function networkSegments({width,height,paths,terminals=[]}){
 const n=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||!Array.isArray(paths)||!Array.isArray(terminals))throw Error("invalid network");
 const valid=i=>Number.isSafeInteger(i)&&i>=0&&i<n,adj=new Map(),edges=new Map();
 function node(i){if(!adj.has(i))adj.set(i,[])}
 for(const i of terminals){if(!valid(i))throw Error("invalid terminal");node(i)}
 let pathCells=0;
 for(const p of paths){
  if(!Array.isArray(p)||!p.length||p.some(i=>!valid(i))||(pathCells+=p.length)>2000000)throw Error("invalid path");
  node(p[0]);
  for(let j=1;j<p.length;j++){
   const a=p[j-1],b=p[j],dx=Math.abs(a%width-b%width),dy=Math.abs(Math.floor(a/width)-Math.floor(b/width));
   if(Math.max(dx,dy)!==1)throw Error("nonadjacent path cells");
   node(b);const lo=Math.min(a,b),hi=Math.max(a,b),key=lo+":"+hi;
   if(edges.has(key))continue;
   const e={a:lo,b:hi,used:false};edges.set(key,e);adj.get(a).push(e);adj.get(b).push(e);
  }
 }
 const stops=new Set(terminals);for(const [i,es] of adj)if(es.length!==2)stops.add(i);
 const segments=[];
 function walk(start,e){
  const cells=[start];let at=start;
  while(e&&!e.used){e.used=true;at=e.a===at?e.b:e.a;cells.push(at);if(stops.has(at)||at===start)break;e=adj.get(at).find(next=>!next.used)}
  segments.push({from:start,to:at,cells,closed:at===start});
 }
 for(const i of [...stops].sort((a,b)=>a-b))for(const e of adj.get(i))if(!e.used)walk(i,e);
 // A pure cycle has no topological stop.
 for(const e of edges.values())if(!e.used){stops.add(e.a);walk(e.a,e)}
 // Crossing diagonals may intersect geometrically without sharing a cell.
 const crossings=[];
 for(const e of edges.values()){
  const x=e.a%width,y=Math.floor(e.a/width),bx=e.b%width,by=Math.floor(e.b/width);
  if(by===y+1&&bx===x+1&&edges.has((e.a+1)+":"+(e.b-1)))crossings.push([e.a,e.a+1,e.b-1,e.b]);
 }
 return {nodes:[...stops].sort((a,b)=>a-b).map(cell=>({cell,degree:adj.get(cell).length})),segments,edgeCount:edges.size,occupiedCells:adj.size,crossings};
}
