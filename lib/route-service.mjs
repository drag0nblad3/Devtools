import {Grid,findPath,flowField,verifyPath,coarseRoute} from "./pathfinding.mjs";
import {LRU} from "./spatial.mjs";

// Connectivity is symmetric for the grid's occupancy/diagonal rules even when costs are asymmetric.
export function components(grid){
 const labels=new Int32Array(grid.n).fill(-1),queue=new Int32Array(grid.n);
 let count=0,walkable=0;
 for(let start=0;start<grid.n;start++){
  if(!grid.pass(start)||labels[start]!==-1)continue;
  let head=0,tail=1;queue[0]=start;labels[start]=count;
  while(head<tail){
   const id=queue[head++];walkable++;
   grid.neighbors(id,next=>{if(labels[next]===-1){labels[next]=count;queue[tail++]=next}});
  }
  count++;
 }
 return {labels,count,walkable};
}

// Consumers supply a new revision after any change in occupancy or costs.
// Private grid copy prevents mutation through the caller's input arrays.
export class RouteService{
 #grid;#components;#routes;#fields;#revision;#stats;
 constructor({width,height,costs=null,diagonal=true,revision=0,routeCapacity=256,fieldCapacity=4}){
  if(!Number.isSafeInteger(revision)||revision<0)throw Error("invalid revision");
  this.#grid=new Grid(width,height,costs,diagonal);
  this.#components=components(this.#grid);
  this.#routes=new LRU(routeCapacity);this.#fields=new LRU(fieldCapacity);
  this.#revision=revision;this.#stats={queries:0,disconnected:0,searches:0,expansions:0,fieldsBuilt:0};
 }
 get revision(){return this.#revision}
 stats(){return {...this.#stats,components:this.#components.count,walkable:this.#components.walkable,routeHits:this.#routes.hits,routeMisses:this.#routes.misses,fieldHits:this.#fields.hits,fieldMisses:this.#fields.misses}}
 connected(a,b){const l=this.#components.labels;return this.#grid.pass(a)&&this.#grid.pass(b)&&l[a]===l[b]}
 query(start,goal,{strategy="exact",weight=1,maxExpansions=Infinity,factor=4,halo=1,maxCostRatio=null}={}){
  this.#stats.queries++;
  if(!["exact","weighted","corridor"].includes(strategy)||!Number.isFinite(weight)||weight<0||weight>5||!(maxExpansions===Infinity||Number.isInteger(maxExpansions)&&maxExpansions>=0)||!Number.isInteger(factor)||factor<2||factor>64||!Number.isInteger(halo)||halo<0||halo>16)throw Error("invalid query options");
  if(maxCostRatio!==null&&(!Number.isFinite(maxCostRatio)||maxCostRatio<1))throw Error("invalid route cost ratio");
  if(!this.connected(start,goal)){this.#stats.disconnected++;return {revision:this.#revision,status:"unreachable",path:[],cost:null,expanded:0,cache:"connectivity"}}
  const key=JSON.stringify([start,goal,strategy,weight,factor,halo,maxCostRatio]);
  const cached=this.#routes.get(key);
  if(cached)return {...cached,path:cached.path.slice(),expanded:0,cache:"hit"};
  this.#stats.searches++;
  const r=strategy==="corridor"?coarseRoute(this.#grid,start,goal,{factor,halo,maxExpansions,maxCostRatio}):findPath(this.#grid,start,goal,{weight:strategy==="exact"?1:weight,maxExpansions});
  this.#stats.expansions+=r.expanded;
  const out={...r,revision:this.#revision,cache:"miss"};
  // Budget failure is not an unreachable result and is never cached.
  if(r.status==="found"||r.status==="unreachable")this.#routes.set(key,{...out,path:out.path.slice()});
  return out;
 }
 routeToAny(start,goals){
  if(!Array.isArray(goals)||!goals.length||goals.some(g=>!this.#grid.pass(g)))throw Error("invalid goals");
  if(!this.#grid.pass(start))return {status:"unreachable",path:[],cost:null,revision:this.#revision};
  goals=[...new Set(goals)].sort((a,b)=>a-b);const key=goals.join(",");
  let f=this.#fields.get(key);if(!f){f=flowField(this.#grid,goals);this.#fields.set(key,f);this.#stats.fieldsBuilt++}
  if(!Number.isFinite(f.dist[start]))return {status:"unreachable",path:[],cost:null,revision:this.#revision};
  const path=[start];let i=start;while(f.next[i]!==-1){i=f.next[i];path.push(i);if(path.length>this.#grid.n)throw Error("flow cycle")}
  const cost=verifyPath(this.#grid,path,start,path.at(-1));if(cost===null)throw Error("invalid flow path");
  return {status:"found",path,cost,revision:this.#revision};
 }
}
