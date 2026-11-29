import {Heap} from "./pathfinding.mjs";
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1000000000);
const key=p=>p.join(",");
const positive=n=>Number.isSafeInteger(n)&&n>0;
const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
// Sparse personal map. Unknown cells never become traversable by assumption.
export class SpatialMemory {
 #cells=new Map(); #time=0; #revision=0;
 constructor({capacity=4096,maxAge=Infinity,dimensions=2}={}){
  if(!positive(capacity)||capacity>100000||!(maxAge===Infinity||Number.isFinite(maxAge)&&maxAge>=0)||![2,3].includes(dimensions))throw Error("invalid memory");
  this.capacity=capacity;this.maxAge=maxAge;this.dimensions=dimensions;
 }
 #check(p){if(!valid(p)||this.dimensions===2&&p[2]!==0)throw Error("invalid cell")}
 #advance(now){if(!Number.isFinite(now)||now<this.#time)throw Error("nonmonotonic memory time");this.#time=now}
 #fresh(c){return c&&this.#time-c.observedAt<=this.maxAge}
 #neighbors(p){return directions.slice(0,this.dimensions*2).map(d=>p.map((v,i)=>v+d[i])).filter(valid)}
 observe(observations,now){
  if(!Array.isArray(observations)||observations.length>100000)throw Error("invalid observations");
  for(const o of observations){this.#check(o.cell);if(!Number.isFinite(o.cost)||o.cost<0||o.cost>1e9)throw Error("invalid terrain cost")}
  this.#advance(now);
  for(const o of observations){const k=key(o.cell);this.#cells.delete(k);this.#cells.set(k,{cell:o.cell.slice(),cost:o.cost,observedAt:now});if(this.#cells.size>this.capacity)this.#cells.delete(this.#cells.keys().next().value);this.#revision++}
 }
 sample(p,now){this.#check(p);this.#advance(now);const c=this.#cells.get(key(p));return this.#fresh(c)?{...c,cell:c.cell.slice()}:null}
 snapshot(now){this.#advance(now);return [...this.#cells.values()].filter(c=>this.#fresh(c)).map(c=>({...c,cell:c.cell.slice()}))}
 get revision(){return this.#revision}
 // Uniform-cost search over known free cells, with nearest reachable frontier as optional goal.
 route(start,goal,now,{maxExpansions=1000}={}){
  this.#check(start);if(goal!==null)this.#check(goal);
  if(!positive(maxExpansions)||maxExpansions>100000)throw Error("invalid route budget");
  this.#advance(now);
  const get=p=>{const c=this.#cells.get(key(p));return this.#fresh(c)?c:null};
  const first=get(start),target=goal===null?null:key(goal),heap=new Heap(),parents=new Map(),dist=new Map();
  const result=(status,expanded,path=[],cost=null,unknown=[])=>({status,expanded,path,cost,unknown,revision:this.#revision,asOf:now});
  if(!first||first.cost===0)return result("unknown_start",0);
  if(goal!==null){const g=get(goal);if(!g)return result("unknown_goal",0);if(g.cost===0)return result("unreachable",0)}
  const s=key(start);dist.set(s,0);parents.set(s,null);heap.push(s,0,0);let expanded=0;
  while(heap.a.length){
   const {id,g}=heap.pop();if(g!==dist.get(id))continue;
   if(expanded>=maxExpansions)return result("budget",expanded);expanded++;
   const p=this.#cells.get(id).cell,neighbors=this.#neighbors(p),unknown=goal===null?neighbors.filter(n=>!get(n)):[];
   if(id===target||goal===null&&unknown.length){
    const path=[];for(let k=id;k!==null;k=parents.get(k))path.push(this.#cells.get(k).cell.slice());
    return result("found",expanded,path.reverse(),g,unknown)
   }
   for(const n of neighbors){const c=get(n);if(!c||c.cost===0)continue;const k=key(n),cost=g+c.cost;if(cost<(dist.get(k)??Infinity)){dist.set(k,cost);parents.set(k,id);heap.push(k,cost,0)}}
  }
  return result("unreachable",expanded)
 }
}
