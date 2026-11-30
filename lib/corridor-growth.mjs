import {terrainNetworkCandidates} from './terrain-network.mjs';

// Ordered projects; discounts apply to previously built edges only, never adjacent cells.
export function growCorridors({projects,existing=[],reuseFactor=.15,budget=Infinity,maxExpansions=1000000,maxPathCells=2000000,...terrain}){
 if(!Array.isArray(projects)||projects.length>10000||!Array.isArray(existing)||!Number.isFinite(reuseFactor)||reuseFactor<=0||reuseFactor>1||!(budget===Infinity||Number.isFinite(budget)&&budget>=0)||!Number.isSafeInteger(maxExpansions)||maxExpansions<0||!Number.isSafeInteger(maxPathCells)||maxPathCells<0||terrain.edgeFactors!==undefined||terrain.pairs!==undefined)throw Error("invalid corridor settings");
 const {width,height,costs,sites,elevations=null,cellSize=1,gradePenalty=0,maxGrade=Infinity,diagonal=true}=terrain,n=width*height;
 // Validate terrain and all projects before processing.
 terrainNetworkCandidates({...terrain,pairs:[],maxExpansions:0,maxPathCells:0});
 for(const p of projects)if(!Array.isArray(p)||p.length!==2||p[0]===p[1]||p.some(i=>!Number.isInteger(i)||i<0||i>=sites.length))throw Error("invalid corridor project");
 const factors=new Map(),built=[],rejected=[];let expanded=0,pathCells=0,totalCost=0,newConstructionCost=0,stop=null,existingCells=0;
 const key=(a,b)=>Math.min(a,b)+":"+Math.max(a,b);
 function cost(a,b){
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=n||b>=n||!costs[a]||!costs[b])throw Error("invalid existing corridor");
  const dx=Math.abs(a%width-b%width),dy=Math.abs(Math.floor(a/width)-Math.floor(b/width));
  if(Math.max(dx,dy)!==1||dx&&dy&&(!diagonal||!costs[Math.floor(a/width)*width+b%width]||!costs[Math.floor(b/width)*width+a%width]))throw Error("invalid corridor step");
  const length=cellSize*(dx&&dy?Math.SQRT2:1),grade=elevations===null?0:Math.abs(elevations[a]-elevations[b])/length;
  if(grade>maxGrade)throw Error("existing corridor exceeds grade");
  const c=length*(costs[a]/2+costs[b]/2)*(1+gradePenalty*grade);if(!Number.isFinite(c)||c<=0)throw Error("invalid corridor cost");return c;
 }
 for(const p of existing){if(!Array.isArray(p)||p.length<2||(existingCells+=p.length)>2000000)throw Error("invalid existing paths");for(let j=1;j<p.length;j++){cost(p[j-1],p[j]);factors.set(key(p[j-1],p[j]),reuseFactor)}}
 for(let i=0;i<projects.length;i++){
  const pair=projects[i],r=terrainNetworkCandidates({...terrain,pairs:[pair],edgeFactors:factors,maxExpansions:maxExpansions-expanded,maxPathCells:maxPathCells-pathCells});expanded+=r.expanded;pathCells+=r.pathCells;
  if(r.status==="budget"){stop=r.stop;break}
  if(!r.edges.length){rejected.push({index:i,reason:"unreachable"});continue}
  const e=r.edges[0];if(e.buildCost>budget-totalCost){rejected.push({index:i,reason:"cost"});continue}
  let newCost=0,newEdges=0,reusedEdges=0;
  for(let j=1;j<e.path.length;j++){const a=e.path[j-1],b=e.path[j],k=key(a,b);if(factors.has(k)){reusedEdges++;continue}newCost+=cost(a,b);newEdges++;factors.set(k,reuseFactor)}
  totalCost+=e.buildCost;newConstructionCost+=newCost;built.push({...e,index:i,newCost,newEdges,reusedEdges});
 }
 return {status:stop?"budget":"complete",stop,built,rejected,pending:projects.length-built.length-rejected.length,totalCost,newConstructionCost,uniqueEdges:factors.size,expanded,pathCells};
}
