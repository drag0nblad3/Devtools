import {Grid,findPath} from "../lib/pathfinding.mjs";
import {RouteService} from "../lib/route-service.mjs";
const grid=new Grid(128,128);
const service=new RouteService({width:grid.width,height:grid.height,revision:1});
const queries=Array.from({length:200},(_,i)=>[i%20*64,grid.n-1]);
let direct=0,cached=0;
for(const [a,b] of queries){
 const x=findPath(grid,a,b),y=service.query(a,b);
 if(Math.abs(x.cost-y.cost)>1e-8)throw Error("cost mismatch");
 direct+=x.expanded;cached+=y.expanded;
}
console.log(JSON.stringify({queries:queries.length,uniqueQueries:20,directExpansions:direct,cachedExpansions:cached,stats:service.stats()}));
