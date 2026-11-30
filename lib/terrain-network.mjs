import {Heap} from './pathfinding.mjs';

// Explicit candidate pairs; one terrain search per source, symmetric edge cost.
// Costs are per unit distance, zero is blocked. Elevations and cell size share units.
export function terrainNetworkCandidates({width,height,costs,sites,pairs,elevations=null,cellSize=1,maxGrade=Infinity,gradePenalty=0,diagonal=true,maxExpansions=1000000,maxPathCells=2000000,edgeFactors=null}){
 const n=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||n>2000000||costs?.length!==n||elevations!==null&&elevations.length!==n||!Array.isArray(sites)||!sites.length||sites.length>10000||!Array.isArray(pairs)||pairs.length>100000||!Number.isFinite(cellSize)||cellSize<=0||!(maxGrade===Infinity||Number.isFinite(maxGrade)&&maxGrade>=0)||!Number.isFinite(gradePenalty)||gradePenalty<0||typeof diagonal!=="boolean"||!Number.isSafeInteger(maxExpansions)||maxExpansions<0||!Number.isSafeInteger(maxPathCells)||maxPathCells<0)throw Error("invalid terrain network settings");
 for(let i=0;i<n;i++)if(!Number.isFinite(costs[i])||costs[i]<0||costs[i]>1e9||elevations!==null&&!Number.isFinite(elevations[i]))throw Error("invalid terrain cell");
 const valid=i=>Number.isInteger(i)&&i>=0&&i<n;
 if(sites.some(i=>!valid(i)||costs[i]===0)||new Set(sites).size!==sites.length)throw Error("invalid sites");
 if(edgeFactors!==null&&!(edgeFactors instanceof Map))throw Error('invalid edge factors');
 if(edgeFactors!==null)for(const [key,factor] of edgeFactors){const [a,b]=typeof key==='string'?key.split(':').map(Number):[];if(!valid(a)||!valid(b)||a>=b||key!==a+':'+b||Math.max(Math.abs(a%width-b%width),Math.abs(Math.floor(a/width)-Math.floor(b/width)))!==1||!Number.isFinite(factor)||factor<=0||factor>1e6)throw Error('invalid edge factor')}
 const groups=new Map(),seen=new Set();
 for(const pair of pairs){
  if(!Array.isArray(pair)||pair.length!==2||!pair.every(i=>Number.isInteger(i)&&i>=0&&i<sites.length)||pair[0]===pair[1])throw Error("invalid site pair");
  const a=Math.min(...pair),b=Math.max(...pair),key=a+":"+b;
  if(seen.has(key))throw Error("duplicate pair");seen.add(key);
  if(!groups.has(a))groups.set(a,[]);groups.get(a).push(b);
 }
 const edges=[],unreachable=[];let expanded=0,pathCells=0,stop=null;
 const directions=diagonal?[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1]];
 outer:for(const a of [...groups.keys()].sort((a,b)=>a-b)){
  const targets=new Map(groups.get(a).map(b=>[sites[b],b])),source=sites[a],dist=new Float64Array(n).fill(Infinity),parent=new Int32Array(n).fill(-1),heap=new Heap();
  dist[source]=0;heap.push(source,0,0);
  while(heap.a.length&&targets.size){
   const {id,g}=heap.pop();if(g!==dist[id])continue;
   if(expanded>=maxExpansions){stop="expansions";break outer}expanded++;
   if(targets.has(id)){
    const b=targets.get(id),path=[];let at=id;
    while(at!==-1){if(pathCells+path.length>=maxPathCells){stop="path_cells";break outer}path.push(at);at=parent[at]}
    path.reverse();pathCells+=path.length;targets.delete(id);
    edges.push({a,b,buildCost:g,travelCost:g,path});
    if(!targets.size)break;
   }
   const x=id%width,y=Math.floor(id/width);
   for(const [dx,dy] of directions){
    const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;
    const to=ny*width+nx;if(costs[to]===0)continue;
    if(dx&&dy&&(costs[y*width+nx]===0||costs[ny*width+x]===0))continue;
    const length=cellSize*(dx&&dy?Math.SQRT2:1),grade=elevations===null?0:Math.abs(elevations[to]-elevations[id])/length;
    if(grade>maxGrade)continue;
    const factor=edgeFactors?.get(Math.min(id,to)+':'+Math.max(id,to))??1;
    const cost=length*(costs[id]/2+costs[to]/2)*(1+gradePenalty*grade)*factor,next=g+cost;
    if(!Number.isFinite(next)||cost<=0)throw Error("terrain cost overflow or underflow");
    if(next<dist[to]){dist[to]=next;parent[to]=id;heap.push(to,next,0)}
   }
  }
  for(const b of targets.values())unreachable.push({a,b});
 }
 edges.sort((a,b)=>a.a-b.a||a.b-b.b);unreachable.sort((a,b)=>a.a-b.a||a.b-b.b);
 return {status:stop?"budget":"complete",stop,edges,unreachable,expanded,pathCells,pending:pairs.length-edges.length-unreachable.length};
}
