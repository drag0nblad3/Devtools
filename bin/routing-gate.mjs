import {Grid,findPath,verifyPath,coarseRoute} from "../lib/pathfinding.mjs";
import {RouteService} from "../lib/route-service.mjs";
import {SpatialHash} from "../lib/spatial.mjs";
import {compareReports} from "../lib/regression.mjs";
const g=new Grid(160,160),a=findPath(g,0,g.n-1),c=coarseRoute(g,0,g.n-1,{maxCostRatio:1});
if(a.status!=="found"||c.status!=="found"||Math.abs(verifyPath(g,a.path,0,g.n-1)-159*Math.SQRT2)>1e-8||Math.abs(c.cost-a.cost)>1e-8)throw Error("route correctness failure");
const s=new RouteService({width:128,height:128});let expanded=0;
for(let i=0;i<200;i++){const r=s.query(i%20*64,16383);if(r.status!=="found")throw Error("cached route failure");expanded+=r.expanded}
const points=new SpatialHash(4);for(let x=0;x<100;x++)for(let y=0;y<100;y++)points.put(x*100+y,x*2,y*2);
const q=points.radius(100,100,5);
const identity={case:"routing-gate",workload:"v1-open-grid-160-and-repeat-128-and-spatial-100",engine:"portable-js",configuration:"default-exact"};
const baseline={...identity,metrics:{astar:160,corridor:500,repeated:9047,hits:180,candidates:64,spatialHits:21}};
const current={...identity,metrics:{astar:a.expanded,corridor:c.expanded,repeated:expanded,hits:s.stats().routeHits,candidates:q.examined,spatialHits:q.hits.length}};
const rules=[{metric:"astar",limit:160},{metric:"corridor",limit:500},{metric:"repeated",relative:.02},{metric:"hits",direction:"higher"},{metric:"candidates"},{metric:"spatialHits",direction:"equal"}];
const result=compareReports(baseline,current,rules);console.log(JSON.stringify(result));if(!result.ok)process.exitCode=1;
