import {fingerprint,Random} from "./simulation.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function sealCheckpoint(kind,version,state){
 if(!label(kind)||!int(version)||version<1)throw Error("invalid checkpoint format");
 const body={kind,version,state:structuredClone(state)};
 return {...body,hash:fingerprint(body)}
}
export function openCheckpoint(packet,kind,version){
 if(!packet||packet.kind!==kind||packet.version!==version||typeof packet.hash!=="string"||packet.hash!==fingerprint({kind:packet.kind,version:packet.version,state:packet.state}))throw Error("checkpoint format or integrity mismatch");
 return structuredClone(packet.state)
}
// Adapter owns all authoritative state; only checkpoint at completed step boundaries.
export class SimulationSession{
 #adapter;#rng;#state;#tick=0;#busy=false;
 constructor(adapter,seed,packet=null){
  if(!adapter||!label(adapter.id)||!int(adapter.version)||adapter.version<1||!["create","step","done"].every(k=>typeof adapter[k]==="function"))throw Error("invalid session adapter");
  this.#adapter=adapter;this.#rng=new Random(seed);
  if(packet!==null){
   const s=openCheckpoint(packet,adapter.id,adapter.version);
   if(!s||!int(s.tick)||!int(s.rng)||s.rng>4294967295||!Object.hasOwn(s,"state"))throw Error("invalid session state");
   this.#tick=s.tick;this.#rng.state=s.rng;this.#state=s.state;
  }else this.#state=adapter.create(this.#rng,seed);
  this.#validate(this.#state)
 }
 #validate(state){fingerprint(state);if(this.#adapter.invariant&&this.#adapter.invariant(structuredClone(state))!==true)throw Error("session invariant failed")}
 get tick(){return this.#tick}
 view(){return structuredClone(this.#state)}
 checkpoint(){if(this.#busy)throw Error("step in progress");return sealCheckpoint(this.#adapter.id,this.#adapter.version,{tick:this.#tick,rng:this.#rng.state,state:this.#state})}
 advance(budget=1){
  if(this.#busy||!int(budget)||budget<1||budget>1000000)throw Error("invalid session advance");
  let used=0;this.#busy=true;
  try{
   while(used<budget&&!this.#adapter.done(structuredClone(this.#state))){
    // A failed or rejected step does not change published state or RNG.
    const rng=new Random(this.#rng.state),candidate=this.#adapter.step(structuredClone(this.#state),rng);
    this.#validate(candidate);if(!int(rng.state)||rng.state>4294967295||!int(this.#tick+1))throw Error("invalid next state");
    this.#state=structuredClone(candidate);this.#rng=rng;this.#tick++;used++;
   }
   return {status:this.#adapter.done(structuredClone(this.#state))?"complete":"pending",used,tick:this.#tick}
  }finally{this.#busy=false}
 }
}
