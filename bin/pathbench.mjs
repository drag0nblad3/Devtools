import {performance} from "node:perf_hooks";
import {Grid,findPath,coarseRoute,flowField,randomGrid,verifyPath} from "../lib/pathfinding.mjs";
const cases=[["open",new Grid(160,160)],["weighted",randomGrid(730,160,160,.12)],["obstacles",randomGrid(812,160,160,.23)]];
for(const [name,g] of cases){
 const rows={};let baseline;
 for(const [id,run] of [["dijkstra",()=>findPath(g,0,g.n-1,{weight:0})],["astar",()=>findPath(g,0,g.n-1)],["weighted_astar",()=>findPath(g,0,g.n-1,{weight:1.5})],["coarse_corridor",()=>coarseRoute(g,0,g.n-1)],["guarded_corridor",()=>coarseRoute(g,0,g.n-1,{maxCostRatio:1.1})]]){
   run();const times=[];let r;for(let i=0;i<5;i++){const t=performance.now();r=run();times.push(performance.now()-t)}times.sort((a,b)=>a-b);
   if(id==="dijkstra")baseline=r;
   if(r.status!==baseline.status||r.status==="found"&&Math.abs(verifyPath(g,r.path,0,g.n-1)-r.cost)>1e-6)throw Error("path parity failed");
   if(id==="astar"&&r.cost!==null&&Math.abs(r.cost-baseline.cost)>1e-6)throw Error("A* optimality failed");
   if(id==="guarded_corridor"&&r.cost!==null&&r.cost>baseline.cost*1.1+1e-6)throw Error("guarded corridor quality failed");
   rows[id]={status:r.status,cost:r.cost,ratio:baseline.cost>0&&r.cost!==null?r.cost/baseline.cost:null,expanded:r.expanded,medianMs:times[2],strategy:r.strategy??id};
 }
 const field=flowField(g,[g.n-1]);rows.flow={expanded:field.expanded,reachable:field.dist.filter(Number.isFinite).length};
 console.log(JSON.stringify({case:name,cells:g.n,rows}));
}
