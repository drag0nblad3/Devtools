// Incremental broadphase: maintain fat AABB candidate pairs across small moves.
// Exact overlap is checked at query time; fat bounds are only a conservative cache.
import {Spatial3D} from "./spatial-3d.mjs";
const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const contains=(a,b)=>a.min.every((v,i)=>v<=b.min[i]&&a.max[i]>=b.max[i]);
const overlap=(a,b)=>a.min.every((v,i)=>v<=b.max[i]&&a.max[i]>=b.min[i]);
const order=(a,b)=>a<b?-1:a>b?1:0;
export class PersistentBroadphase{
 #index;#items=new Map();#adj=new Map();#margin;#capacity;#pairCount=0;#maxPairs;#revision=0;
 constructor({margin=.5,cellSize=4,capacity=10000,maxPairs=200000,maxCells=4096}={}){
  if(!Number.isFinite(margin)||margin<0||!Number.isSafeInteger(capacity)||capacity<1||capacity>100000||!Number.isSafeInteger(maxPairs)||maxPairs<1||maxPairs>2000000)throw Error("invalid broadphase settings");
  this.#margin=margin;this.#capacity=capacity;this.#maxPairs=maxPairs;this.#index=new Spatial3D({cellSize,capacity,maxCells})
 }
 get revision(){return this.#revision}
 #detach(id){for(const other of this.#adj.get(id)??[]){this.#adj.get(other).delete(id);this.#pairCount--}this.#adj.delete(id)}
 put(id,min,max){
  if(!label(id)||!valid(min)||!valid(max)||min.some((v,i)=>v>max[i]))throw Error("invalid box");
  const old=this.#items.get(id),box={min:min.slice(),max:max.slice()};
  if(old&&contains(old.fat,box)){old.box=box;this.#revision++;return {status:"updated",reindexed:false,checks:0}}
  if(!old&&this.#items.size>=this.#capacity)return {status:"capacity"};
  const fat={min:min.map(v=>v-this.#margin),max:max.map(v=>v+this.#margin)};
  const q=this.#index.box(fat.min,fat.max,{maxChecks:this.#capacity,maxHits:this.#capacity,maxVisits:10000000});
  if(q.status!=="complete")return {status:"budget"};
  const neighbors=q.hits.filter(h=>h.id!==id).map(h=>h.id);
  if(this.#pairCount-(this.#adj.get(id)?.size??0)+neighbors.length>this.#maxPairs)return {status:"pair_capacity"};
  // The query and put share the same cell-range validation; no mutation before checks.
  if(!this.#index.put(id,fat.min,fat.max))return {status:"capacity"};
  if(old)this.#detach(id);
  const set=new Set(neighbors);this.#adj.set(id,set);
  for(const other of set){this.#adj.get(other).add(id);this.#pairCount++}
  this.#items.set(id,{box,fat});this.#revision++;
  return {status:"updated",reindexed:true,checks:q.checks}
 }
 remove(id){
  if(!this.#items.has(id))return false;
  this.#detach(id);this.#items.delete(id);this.#index.remove(id);this.#revision++;return true
 }
 pairs({maxChecks=2000000,maxPairs=2000000}={}){
  if(![maxChecks,maxPairs].every(n=>Number.isSafeInteger(n)&&n>0))throw Error("invalid pair budget");
  const pairs=[];let checks=0;
  const result=status=>({status,pairs,checks,candidates:this.#pairCount,revision:this.#revision});
  for(const id of [...this.#items.keys()].sort(order))for(const other of [...this.#adj.get(id)].sort(order)){
   if(order(id,other)>=0)continue;
   if(checks>=maxChecks)return result("budget");checks++;
   if(overlap(this.#items.get(id).box,this.#items.get(other).box)){
    if(pairs.length>=maxPairs)return result("budget");
    pairs.push([id,other])
   }
  }
  return result("complete")
 }
}
