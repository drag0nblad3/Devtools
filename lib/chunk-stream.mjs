import {createHash} from "node:crypto";
const coord=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1000000000);
const key=p=>p.join(",");
const positive=n=>Number.isSafeInteger(n)&&n>0;
const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
const distance=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const order=(a,b)=>a.distance-b.distance||a.cell[0]-b.cell[0]||a.cell[1]-b.cell[1]||a.cell[2]-b.cell[2];
export function worldChunk(position,size){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(size)||size<=0)throw Error("invalid chunk coordinates");
 const result=position.map(v=>Math.floor(v/size));if(!coord(result))throw Error("chunk out of range");return result
}
// Stable generation seed independent of streaming request order and other random streams.
export function chunkSeed(seed,cell,namespace="terrain"){
 if(!Number.isSafeInteger(seed)||!coord(cell)||typeof namespace!=="string"||!namespace||namespace.length>160)throw Error("invalid chunk seed");
 return createHash("sha256").update(JSON.stringify([seed,cell,namespace])).digest().readUInt32LE(0)
}
// Logical residency coordinator. No hidden threads, I/O, or asset disposal.
export class ChunkStream{
 #loaded=new Map();#pending=new Map();#serial=0;#centers=[];#capacity;
 constructor({loadRadius=2,keepRadius=3,dimensions=2,capacity=4096,maxInFlight=8}={}){
  if(!nonnegative(loadRadius)||!nonnegative(keepRadius)||keepRadius<loadRadius||keepRadius>32||![2,3].includes(dimensions)||!positive(capacity)||capacity>100000||!positive(maxInFlight)||maxInFlight>capacity||(2*loadRadius+1)**dimensions>100000)throw Error("invalid stream settings");
  this.loadRadius=loadRadius;this.keepRadius=keepRadius;this.dimensions=dimensions;this.#capacity=capacity;this.maxInFlight=maxInFlight
 }
 #check(cell){if(!coord(cell)||this.dimensions===2&&cell[2]!==0)throw Error("invalid chunk cell")}
 #distance(cell){return this.#centers.reduce((d,p)=>Math.min(d,distance(cell,p)),Infinity)}
 update(centers,{maxLoads=4,maxUnloads=4,maxCancels=16}={}){
  if(!Array.isArray(centers)||centers.length>64||![maxLoads,maxUnloads,maxCancels].every(nonnegative)||centers.length*(2*this.loadRadius+1)**this.dimensions>200000)throw Error("invalid streaming update");
  for(const p of centers)this.#check(p);
  this.#centers=centers.map(p=>p.slice());
  const desired=new Map(),r=this.loadRadius;
  for(const c of this.#centers){
   for(let z=this.dimensions===2?0:-r;z<=(this.dimensions===2?0:r);z++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
    const cell=[c[0]+x,c[1]+y,c[2]+z];if(!coord(cell))continue;
    const k=key(cell),d=Math.max(Math.abs(x),Math.abs(y),Math.abs(z)),prev=desired.get(k);
    if(!prev||d<prev.distance)desired.set(k,{cell,distance:d})
   }
  }
  const unloads=[],cancellations=[],loads=[];
  const outside=[...this.#loaded.values()].map(cell=>({cell,distance:this.#distance(cell)})).filter(e=>e.distance>this.keepRadius).sort((a,b)=>b.distance-a.distance||order(a,b));
  for(const {cell} of outside.slice(0,maxUnloads)){this.#loaded.delete(key(cell));unloads.push(cell.slice())}
  const unwanted=[...this.#pending.values()].filter(e=>this.#distance(e.cell)>this.keepRadius);
  for(const e of unwanted.slice(0,maxCancels)){this.#pending.delete(key(e.cell));cancellations.push({token:e.token,cell:e.cell.slice()})}
  const missing=[...desired.values()].filter(e=>!this.#loaded.has(key(e.cell))&&!this.#pending.has(key(e.cell))).sort(order);
  for(const {cell} of missing){
   if(loads.length>=maxLoads||this.#pending.size>=this.maxInFlight||this.#pending.size+this.#loaded.size>=this.#capacity)break;
   if(!positive(this.#serial+1))throw Error("stream token exhausted");
   const e={cell,token:++this.#serial};this.#pending.set(key(cell),e);loads.push({cell:cell.slice(),token:e.token})
  }
  return {loads,unloads,cancellations,loaded:this.#loaded.size,inFlight:this.#pending.size,missing:missing.length-loads.length,capacityBlocked:this.#loaded.size+this.#pending.size>=this.#capacity&&missing.length>loads.length}
 }
 // A canceled/stale completion is never published. Caller must dispose its result.
 complete(cell,token,success){
  this.#check(cell);if(!positive(token)||typeof success!=="boolean")throw Error("invalid completion");
  const k=key(cell),e=this.#pending.get(k);
  if(!e||e.token!==token)return {status:"stale"};
  this.#pending.delete(k);
  if(!success)return {status:"failed"};
  if(this.#distance(cell)>this.keepRadius)return {status:"stale"};
  this.#loaded.set(k,e.cell);return {status:"loaded"}
 }
 resident(){return [...this.#loaded.values()].map(p=>p.slice()).sort((a,b)=>order({cell:a,distance:0},{cell:b,distance:0}))}
}
