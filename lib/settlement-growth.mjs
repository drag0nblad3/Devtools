import {Heap} from './pathfinding.mjs';

// Connected, priority-driven expansion from explicit seed cells; no terrain mutation.
export function growSettlement({width,height,costs,suitability,seeds,roadDistance=null,roadWeight=0,area,budget=Infinity,maxChecks=2000000}){
 const n=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||n>2000000||costs?.length!==n||suitability?.length!==n||roadDistance!==null&&roadDistance.length!==n||!Array.isArray(seeds)||!seeds.length||new Set(seeds).size!==seeds.length||!Number.isSafeInteger(area)||area<seeds.length||area>n||!Number.isFinite(roadWeight)||roadWeight<0||!(budget===Infinity||Number.isFinite(budget)&&budget>=0)||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid settlement settings");
 for(let i=0;i<n;i++)if(!Number.isFinite(costs[i])||costs[i]<0||costs[i]>1e12||!Number.isFinite(suitability[i])||Math.abs(suitability[i])>1e12||roadDistance!==null&&!(roadDistance[i]===Infinity||Number.isFinite(roadDistance[i])&&roadDistance[i]>=0))throw Error("invalid settlement cell");
 if(seeds.some(i=>!Number.isInteger(i)||i<0||i>=n||costs[i]===0))throw Error("invalid seed");
 const occupied=new Uint8Array(n),queued=new Uint8Array(n),heap=new Heap(),cells=seeds.slice();let totalCost=0,checks=0;
 function push(i){if(occupied[i]||queued[i]||costs[i]===0)return;queued[i]=1;
  const distance=roadDistance===null||roadWeight===0?0:roadDistance[i]*roadWeight;
  const priority=costs[i]-suitability[i]+distance;if(priority!==Infinity&&!Number.isFinite(priority))throw Error("priority overflow");
  heap.push(i,priority,0);
 }
 function expand(i){const x=i%width,y=Math.floor(i/width);if(x>0)push(i-1);if(x+1<width)push(i+1);if(y>0)push(i-width);if(y+1<height)push(i+width)}
 for(const i of seeds)occupied[i]=1;
 for(const i of seeds)expand(i);
 while(cells.length<area&&heap.a.length&&checks<maxChecks){
  const {id}=heap.pop();checks++;
  if(costs[id]>budget-totalCost)continue;
  occupied[id]=1;cells.push(id);totalCost+=costs[id];expand(id);
 }
 return {status:cells.length===area?"complete":heap.a.length&&checks>=maxChecks?"budget":"shortfall",cells,occupied,totalCost,checks};
}
