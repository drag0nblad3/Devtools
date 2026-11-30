import {fingerprint} from "./simulation.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const uint=n=>Number.isSafeInteger(n)&&n>=0;
const copy=v=>structuredClone(v);
const order=(a,b)=>a.priority-b.priority||a.token-b.token||a.index-b.index;
export class EffectSet{
 #defs=new Map();#effects=new Map();#time=0;#serial=0;#capacity;#hash;
 constructor(definitions,{capacity=256}={}){
  if(!Array.isArray(definitions)||definitions.length>10000||!uint(capacity)||capacity<1||capacity>10000)throw Error("invalid effect configuration");
  this.#capacity=capacity;
  for(const d of definitions){
   if(!d||!id(d.id)||this.#defs.has(d.id)||!["reject","refresh","stack","replace"].includes(d.policy)||!uint(d.maxStacks??1)||(d.maxStacks??1)<1||(d.maxStacks??1)>capacity||!Number.isSafeInteger(d.priority??0)||!Array.isArray(d.modifiers??[])||(d.modifiers??[]).length>128||!Array.isArray(d.triggers??[])||(d.triggers??[]).length>128)throw Error("invalid effect definition");
   const mods=(d.modifiers??[]).map(m=>{
    if(!id(m?.stat)||!["add","multiply","set","min","max"].includes(m.op)||!Number.isFinite(m.value))throw Error("invalid modifier");
    return {stat:m.stat,op:m.op,value:m.value}
   });
   const triggers=(d.triggers??[]).map(t=>{if(!id(t?.event)||!id(t.action))throw Error("invalid trigger");return {event:t.event,action:t.action}});
   this.#defs.set(d.id,{id:d.id,policy:d.policy,maxStacks:d.policy==="stack"?(d.maxStacks??1):1,priority:d.priority??0,modifiers:mods,triggers})
  }
  this.#hash=fingerprint([...this.#defs.values()].sort((a,b)=>a.id<b.id?-1:1));
 }
 get time(){return this.#time}
 get size(){return this.#effects.size}
 advance(now){
  if(!uint(now)||now<this.#time)throw Error("invalid effect time");
  this.#time=now;const expired=[];
  for(const [token,e] of this.#effects)if(e.expires!==null&&e.expires<=now){this.#effects.delete(token);expired.push(copy(e))}
  return expired
 }
 apply(definition,{duration=null,source=null}={}){
  const d=this.#defs.get(definition);
  if(!d||source!==null&&!id(source)||duration!==null&&(!uint(duration)||duration<1||!uint(this.#time+duration)))throw Error("invalid effect application");
  const expires=duration===null?null:this.#time+duration,existing=[...this.#effects.values()].filter(e=>e.definition===definition);
  if(existing.length){
   if(d.policy==="reject")return {status:"duplicate"};
   if(d.policy==="refresh"){const e=existing[0];e.expires=expires;e.source=source;return {status:"refreshed",effect:copy(e)}}
   if(d.policy==="stack"&&existing.length>=d.maxStacks)return {status:"stack_limit"};
  }
  const removed=d.policy==="replace"?existing:[];
  if(this.#effects.size-removed.length>=this.#capacity)return {status:"capacity"};
  if(!uint(this.#serial+1))throw Error("effect token exhausted");
  for(const e of removed)this.#effects.delete(e.token);
  const e={token:++this.#serial,definition,source,applied:this.#time,expires};
  this.#effects.set(e.token,e);return {status:"applied",effect:copy(e),removed:copy(removed)}
 }
 remove(token){const e=this.#effects.get(token);if(!e)return null;this.#effects.delete(token);return copy(e)}
 view(){return copy([...this.#effects.values()])}
 evaluate(stat,base){
  if(!id(stat)||!Number.isFinite(base))throw Error("invalid base stat");
  const terms=[];
  for(const e of this.#effects.values()){
   const d=this.#defs.get(e.definition);
   d.modifiers.forEach((m,index)=>{if(m.stat===stat)terms.push({...m,priority:d.priority,token:e.token,index})})
  }
  terms.sort(order);let value=base;
  for(const m of terms){
   if(m.op==="add")value+=m.value;
   else if(m.op==="multiply")value*=m.value;
   else if(m.op==="set")value=m.value;
   else if(m.op==="min")value=Math.min(value,m.value);
   else value=Math.max(value,m.value);
   if(!Number.isFinite(value))throw Error("modifier overflow")
  }
  return {value,terms}
 }
 // No trigger execution, recursion, or authoritative mutation. Caller dispatches
 // explicit receipts once and defines event legality/ordering.
 triggers(event){
  if(!id(event))throw Error("invalid event");
  const out=[];
  for(const e of this.#effects.values()){
   const d=this.#defs.get(e.definition);
   d.triggers.forEach((t,index)=>{if(t.event===event)out.push({token:e.token,definition:e.definition,source:e.source,action:t.action,priority:d.priority,index})})
  }
  return out.sort(order)
 }
 checkpoint(){return sealCheckpoint("effect-set",1,{definitions:this.#hash,capacity:this.#capacity,time:this.#time,serial:this.#serial,effects:this.view()})}
 restore(packet){
  const s=openCheckpoint(packet,"effect-set",1);
  if(s.definitions!==this.#hash||s.capacity!==this.#capacity||!uint(s.time)||!uint(s.serial)||!Array.isArray(s.effects)||s.effects.length>this.#capacity)throw Error("invalid effect checkpoint");
  const next=new Map(),counts=new Map();let previous=0;
  for(const e of s.effects){
   const d=this.#defs.get(e?.definition);
   if(!d||!uint(e.token)||e.token<=previous||e.token>s.serial||!uint(e.applied)||e.applied>s.time||e.expires!==null&&(!uint(e.expires)||e.expires<=s.time)||e.source!==null&&!id(e.source))throw Error("invalid saved effect");
   const n=(counts.get(e.definition)??0)+1;if(n>d.maxStacks)throw Error("invalid stack count");
   counts.set(e.definition,n);previous=e.token;next.set(e.token,copy(e))
  }
  this.#effects=next;this.#time=s.time;this.#serial=s.serial;return true
 }
}
