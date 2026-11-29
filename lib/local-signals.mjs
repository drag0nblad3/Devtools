import {SpatialHash} from "./spatial.mjs";
// A world-side proximity event adapter. Only caller-authored percepts are delivered.
export class LocalSignals {
 #index; #listeners=new Map(); #time=0;
 constructor({cellSize=4,capacity=10000}={}){if(!Number.isSafeInteger(capacity)||capacity<1)throw Error("invalid capacity");this.capacity=capacity;this.#index=new SpatialHash(cellSize)}
 put(id,x,y,receive){
  if(typeof id!=="string"||!id||typeof receive!=="function")throw Error("invalid listener");
  if(!this.#listeners.has(id)&&this.#listeners.size>=this.capacity)return false;
  this.#index.put(id,x,y);this.#listeners.set(id,receive);return true
 }
 remove(id){this.#index.remove(id);return this.#listeners.delete(id)}
 emit({x,y,range,now,payload,source=null},{maxChecks=1000,maxDeliveries=1000,transmission=()=>1}={}){
  if(!Number.isFinite(now)||now<this.#time||![maxChecks,maxDeliveries].every(n=>Number.isSafeInteger(n)&&n>=1)||typeof transmission!=="function")throw Error("invalid signal");
  // Validate and detach payload before any callback. Source is for exclusion only.
  const copy=structuredClone(payload),q=this.#index.radius(x,y,range);
  this.#time=now;
  const candidates=q.hits.filter(h=>h.id!==source).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0));
  let checks=0;const delivered=[],failed=[];
  for(const hit of candidates){
   if(checks>=maxChecks||delivered.length+failed.length>=maxDeliveries)break;
   checks++;
   const strength=transmission({x,y,distance:hit.distance,listener:hit.id,listenerX:hit.x,listenerY:hit.y});
   if(!Number.isFinite(strength)||strength<0||strength>1)throw Error("invalid transmission");
   if(strength===0)continue;
   const receive=this.#listeners.get(hit.id);if(!receive)continue;
   try{receive({now,strength,payload:structuredClone(copy)});delivered.push(hit.id)}
   catch(error){failed.push({id:hit.id,message:String(error?.message??error).slice(0,200)})}
  }
  return {status:checks<candidates.length?"budget":"complete",checks,examined:q.examined,candidates:candidates.length,delivered,failed}
 }
}
