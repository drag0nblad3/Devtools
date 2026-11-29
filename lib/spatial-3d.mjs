const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const pos=n=>Number.isSafeInteger(n)&&n>0;
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const validBox=(min,max)=>vec(min)&&vec(max)&&min.every((v,i)=>v<=max[i]);
const overlap=(a,b)=>a.min.every((x,i)=>x<=b.max[i]&&b.min[i]<=a.max[i]);
const distance=(p,b)=>Math.hypot(...p.map((v,i)=>Math.max(b.min[i]-v,0,v-b.max[i])));
const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
// Multi-cell dynamic AABB index. Exact geometry tests remain the consumer's responsibility.
export class Spatial3D{
 #cells=new Map();#items=new Map();#size;#capacity;#maxCells;
 constructor({cellSize=4,capacity=100000,maxCells=4096}={}){
  if(!Number.isFinite(cellSize)||cellSize<=0||!pos(capacity)||capacity>1000000||!pos(maxCells)||maxCells>100000)throw Error("invalid spatial index");
  this.#size=cellSize;this.#capacity=capacity;this.#maxCells=maxCells
 }
 get size(){return this.#items.size}
 #range(min,max){
  if(!validBox(min,max))throw Error("invalid bounds");
  const a=min.map(v=>Math.floor(v/this.#size)),b=max.map(v=>Math.floor(v/this.#size)),n=a.reduce((s,v,i)=>s*(b[i]-v+1),1);
  if(![...a,...b,n].every(Number.isSafeInteger)||n>this.#maxCells)throw Error("cell range too large");
  return {a,b,n}
 }
 *#keys({a,b}){for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++)yield x+":"+y+":"+z}
 put(id,min,max){
  if(!label(id))throw Error("invalid spatial ID");
  const range=this.#range(min,max),old=this.#items.get(id);
  if(!old&&this.#items.size>=this.#capacity)return false;
  const keys=[...this.#keys(range)];
  if(old){const keep=new Set(keys);for(const k of old.keys)if(!keep.has(k)){const cell=this.#cells.get(k);cell.delete(id);if(!cell.size)this.#cells.delete(k)}}
  for(const k of keys){let c=this.#cells.get(k);if(!c){c=new Set();this.#cells.set(k,c)}c.add(id)}
  this.#items.set(id,{id,min:min.slice(),max:max.slice(),keys});return true
 }
 remove(id){
  const old=this.#items.get(id);if(!old)return false;
  for(const k of old.keys){const c=this.#cells.get(k);c.delete(id);if(!c.size)this.#cells.delete(k)}
  this.#items.delete(id);return true
 }
 get(id){const p=this.#items.get(id);return p?{id,min:p.min.slice(),max:p.max.slice()}:null}
 #query(min,max,accept,{maxChecks=100000,maxVisits=1000000,maxHits=100000}={}){
  if(![maxChecks,maxVisits,maxHits].every(pos))throw Error("invalid query budget");
  const range=this.#range(min,max),seen=new Set(),hits=[];let cells=0,checks=0,visits=0;
  const result=status=>({status,hits:hits.sort(order),cells,checks,visits});
  for(const k of this.#keys(range)){cells++;
   for(const id of this.#cells.get(k)??[]){
    if(visits>=maxVisits)return result("budget");visits++;
    if(seen.has(id))continue;
    if(checks>=maxChecks)return result("budget");
    seen.add(id);checks++;
    const p=this.#items.get(id),extra=accept(p);
    if(extra!==null){if(hits.length>=maxHits)return result("budget");hits.push({id,min:p.min.slice(),max:p.max.slice(),...extra})}
   }
  }
  return result("complete")
 }
 box(min,max,options={}){return this.#query(min,max,p=>overlap(p,{min,max})?{}:null,options)}
 sphere(center,radius,options={}){
  if(!vec(center)||!Number.isFinite(radius)||radius<0)throw Error("invalid sphere");
  return this.#query(center.map(v=>v-radius),center.map(v=>v+radius),p=>{const d=distance(center,p);return d<=radius?{distance:d}:null},options)
 }
}
// Segment vs AABB slab test; t in [0,1]. Starting inside is t=0.
export function segmentBox(start,end,min,max){
 if(!vec(start)||!vec(end)||!validBox(min,max))throw Error("invalid segment");
 let enter=0,exit=1;
 for(let i=0;i<3;i++){
  const d=end[i]-start[i];if(d===0){if(start[i]<min[i]||start[i]>max[i])return null;continue}
  let a=(min[i]-start[i])/d,b=(max[i]-start[i])/d;if(a>b)[a,b]=[b,a];
  enter=Math.max(enter,a);exit=Math.min(exit,b);if(enter>exit)return null
 }
 return {enter,exit}
}
