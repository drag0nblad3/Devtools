// Persistent gameplay material fatigue. Load ratios are caller-provided, not inferred stress.
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const nonnegative=n=>Number.isFinite(n)&&n>=0;
const unit=n=>nonnegative(n)&&n<=1;
export class FatigueTracker{
 #parts=new Map();#revision=0;#capacity;
 constructor({capacity=10000}={}){
  if(!Number.isSafeInteger(capacity)||capacity<1||capacity>1000000)throw Error("invalid fatigue capacity");
  this.#capacity=capacity
 }
 get revision(){return this.#revision}
 add(id,{endurance=.5,rate=.01,exponent=2,damage=0}={}){
  if(!label(id)||!nonnegative(endurance)||endurance>=1||!nonnegative(rate)||!Number.isFinite(exponent)||exponent<1||exponent>8||!unit(damage))throw Error("invalid fatigue material");
  if(this.#parts.has(id)||this.#parts.size>=this.#capacity)return false;
  this.#parts.set(id,{id,endurance,rate,exponent,damage});this.#revision++;return true
 }
 get(id){const p=this.#parts.get(id);return p?{...p,remaining:1-p.damage,failed:p.damage===1}:null}
 remove(id){if(!this.#parts.delete(id))return false;this.#revision++;return true}
 apply(loads,{duration=1,expectedRevision=this.#revision}={}){
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  if(!Array.isArray(loads)||loads.length>1000000||!nonnegative(duration))throw Error("invalid loading interval");
  const seen=new Set(),next=[];
  for(const l of loads){
   if(!l||!this.#parts.has(l.id)||seen.has(l.id)||!nonnegative(l.ratio))throw Error("invalid load ratio");
   seen.add(l.id);
   const p=this.#parts.get(l.id),excess=Math.max(0,(l.ratio-p.endurance)/(1-p.endurance));
   let damage=p.damage;
   if(duration>0&&damage<1){
    // Overload >= remaining nominal strength is immediate failure.
    if(l.ratio>=1-p.damage)damage=1;
    else if(p.rate>0&&excess>0)damage=Math.min(1,damage+p.rate*duration*excess**p.exponent)
   }
   next.push([p,damage])
  }
  const failed=[],changed=[];
  for(const [p,damage] of next)if(p.damage!==damage){if(damage===1)failed.push(p.id);p.damage=damage;changed.push(p.id)}
  if(changed.length)this.#revision++;
  return {status:"complete",revision:this.#revision,changed,failed}
 }
 repair(id,amount){
  if(!unit(amount))throw Error("invalid repair");
  const p=this.#parts.get(id);if(!p||p.damage===1)return false;
  const next=Math.max(0,p.damage-amount);if(next!==p.damage){p.damage=next;this.#revision++}return true
 }
 checkpoint(){return sealCheckpoint("fatigue",1,{capacity:this.#capacity,revision:this.#revision,parts:[...this.#parts.values()]})}
 static restore(packet){
  const s=openCheckpoint(packet,"fatigue",1),f=new FatigueTracker({capacity:s.capacity});
  if(!Array.isArray(s.parts)||s.parts.length>s.capacity||!Number.isSafeInteger(s.revision)||s.revision<s.parts.length)throw Error("invalid fatigue checkpoint");
  for(const p of s.parts)if(!f.add(p.id,p))throw Error("duplicate fatigue part");
  f.#revision=s.revision;return f
 }
}
