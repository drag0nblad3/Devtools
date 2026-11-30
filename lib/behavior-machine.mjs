import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=120;
const tick=n=>Number.isSafeInteger(n)&&n>=0;
// Declarative transitions, externally evaluated guards, no hidden action execution.
export class BehaviorMachine{
 #spec;#states;#state;#entered=0;#now=0;#serial=0;#pending=null;
 constructor(spec){
  if(!spec||!label(spec.id)||!Number.isSafeInteger(spec.version)||spec.version<1||!label(spec.initial)||!Array.isArray(spec.states)||!spec.states.length||spec.states.length>1000)throw Error("invalid machine");
  this.#spec=structuredClone(spec);this.#states=new Map();
  for(const s of this.#spec.states){
   if(!label(s.id)||this.#states.has(s.id)||!Array.isArray(s.transitions)||s.transitions.length>1000)throw Error("invalid state");
   const ids=new Set();for(const t of s.transitions){
    if(!label(t.id)||ids.has(t.id)||!label(t.to)||t.guard!==null&&!label(t.guard)||!tick(t.minAge??0))throw Error("invalid transition");ids.add(t.id)
   }
   this.#states.set(s.id,s)
  }
  if(!this.#states.has(spec.initial)||[...this.#states.values()].some(s=>s.transitions.some(t=>!this.#states.has(t.to))))throw Error("unknown target state");
  this.#state=spec.initial
 }
 #advance(now){if(!tick(now)||now<this.#now)throw Error("invalid machine time");this.#now=now}
 view(){return {state:this.#state,enteredAt:this.#entered,now:this.#now,age:this.#now-this.#entered,pending:this.#pending?{...this.#pending}:null}}
 propose(now,guard){
  if(typeof guard!=="function")throw Error("missing guard");
  this.#advance(now);if(this.#pending)return {status:"awaiting_receipt",...this.#pending};
  const view=this.view();
  for(const t of this.#states.get(this.#state).transitions){
   if(view.age<(t.minAge??0))continue;
   if(t.guard!==null&&guard(t.guard,structuredClone(view))!==true)continue;
   if(!tick(this.#serial+1))throw Error("token exhausted");
   this.#pending={token:++this.#serial,transition:t.id,from:this.#state,to:t.to};
   return {status:"proposed",...this.#pending}
  }
  return {status:"idle",state:this.#state}
 }
 acknowledge(token,success,now){
  if(!this.#pending||token!==this.#pending.token||typeof success!=="boolean")return false;
  this.#advance(now);
  if(success){this.#state=this.#pending.to;this.#entered=now}
  this.#pending=null;return true
 }
 checkpoint(){return sealCheckpoint("behavior-machine",1,{spec:this.#spec,view:this.view(),serial:this.#serial})}
 static restore(packet,expectedSpec){
  const s=openCheckpoint(packet,"behavior-machine",1),m=new BehaviorMachine(expectedSpec);
  // Version alone is insufficient if the actual state graph was edited.
  const expected=sealCheckpoint("behavior-spec",1,m.#spec).hash,actual=sealCheckpoint("behavior-spec",1,s.spec).hash;
  if(actual!==expected||!s.view||!m.#states.has(s.view.state)||!tick(s.view.now)||!tick(s.view.enteredAt)||s.view.enteredAt>s.view.now||!tick(s.serial))throw Error("invalid machine checkpoint");
  m.#state=s.view.state;m.#now=s.view.now;m.#entered=s.view.enteredAt;m.#serial=s.serial;
  if(s.view.pending!==null){const p=s.view.pending;
   if(!p||p.token!==s.serial||s.serial<1||p.from!==m.#state||!m.#states.get(m.#state).transitions.some(t=>t.id===p.transition&&t.to===p.to))throw Error("invalid transition receipt");
   m.#pending={...p}
  }
  return m
 }
}
