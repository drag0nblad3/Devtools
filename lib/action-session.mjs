import {Random,fingerprint} from "./simulation.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const validId=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const uint=n=>Number.isSafeInteger(n)&&n>=0;
const copy=v=>{fingerprint(v);return structuredClone(v)};
// Trusted synchronous adapters. Rules own legality, information disclosure and state.
export class ActionSession{
 #adapter;#state;#rng;#revision=0;#history=[];#limit;#busy=false;
 constructor(adapter,initial,{seed=1,undoLimit=32,checkpoint=null}={}){
  if(!adapter||!validId(adapter.id)||!uint(adapter.version)||adapter.version<1||typeof adapter.validate!=="function"||typeof adapter.apply!=="function"||typeof adapter.invariant!=="function"||!uint(undoLimit)||undoLimit>256)throw Error("invalid action adapter");
  this.#adapter=adapter;this.#limit=undoLimit;this.#rng=new Random(seed);
  if(checkpoint!==null){
   const s=openCheckpoint(checkpoint,adapter.id,adapter.version);
   if(!uint(s.revision)||!uint(s.rng)||s.rng>4294967295)throw Error("invalid action checkpoint");
   this.#state=copy(s.state);this.#revision=s.revision;this.#rng.state=s.rng
  }else this.#state=copy(initial);
  this.#check(this.#state)
 }
 #check(state){fingerprint(state);if(this.#adapter.invariant(copy(state))!==true)throw Error("action invariant failed")}
 get revision(){return this.#revision}
 view(){return copy(this.#state)}
 #validate(command){
  const input=copy(command),result=this.#adapter.validate(copy(this.#state),copy(input));
  if(!result||typeof result.legal!=="boolean")throw Error("invalid legality receipt");
  return {command:input,validation:copy(result)}
 }
 // Preview never runs the stochastic execution path and does not expose RNG.
 preview(command){
  if(this.#busy)throw Error("action session busy");
  this.#busy=true;
  try{
   const {command:input,validation}=this.#validate(command);
   return {revision:this.#revision,command:input,commandHash:fingerprint(input),validation}
  }finally{this.#busy=false}
 }
 commit(command,{expectedRevision=this.#revision,preview=null}={}){
  if(this.#busy)throw Error("action session busy");
  if(expectedRevision!==this.#revision||preview!==null&&preview.revision!==this.#revision)return {status:"stale",revision:this.#revision};
  if(!uint(this.#revision+1))throw Error("revision exhausted");
  this.#busy=true;
  try{
   const {command:input,validation}=this.#validate(command);
   if(preview!==null&&preview.commandHash!==fingerprint(input))return {status:"preview_mismatch",revision:this.#revision};
   if(!validation.legal)return {status:"illegal",revision:this.#revision,validation};
   const rng=new Random(this.#rng.state);let draws=0,active=true;
   const ensure=()=>{if(!active)throw Error("random receipt expired");draws++};
   const random=Object.freeze({next:()=>{ensure();return rng.next()},int:max=>{ensure();return rng.int(max)}});
   let result;
   try{result=this.#adapter.apply(copy(this.#state),copy(input),random)}finally{active=false}
   if(!result||!Object.hasOwn(result,"state")||typeof result.revealed!=="boolean"||typeof result.reversible!=="boolean")throw Error("invalid action receipt");
   const state=copy(result.state);this.#check(state);
   const events=copy(result.events??[]);if(!Array.isArray(events)||events.length>10000)throw Error("invalid action events");
   // Any stochastic call or information disclosure forms an irreversible barrier,
   // including older undo entries. Adapter must report all non-RNG disclosures.
   const canUndo=result.reversible&&!result.revealed&&draws===0&&this.#limit>0;
   if(canUndo){this.#history.push({state:this.#state,rng:this.#rng.state});if(this.#history.length>this.#limit)this.#history.shift()}
   else this.#history=[];
   this.#state=state;this.#rng=rng;this.#revision++;
   return {status:"committed",revision:this.#revision,events,canUndo,randomCalls:draws,revealed:result.revealed}
  }finally{this.#busy=false}
 }
 undo(expectedRevision=this.#revision){
  if(this.#busy)throw Error("action session busy");
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  if(!this.#history.length)return {status:"unavailable",revision:this.#revision};
  if(!uint(this.#revision+1))throw Error("revision exhausted");
  const entry=this.#history.pop();this.#state=entry.state;this.#rng.state=entry.rng;this.#revision++;
  return {status:"undone",revision:this.#revision,canUndo:this.#history.length>0}
 }
 checkpoint(){if(this.#busy)throw Error("action session busy");return sealCheckpoint(this.#adapter.id,this.#adapter.version,{state:this.#state,rng:this.#rng.state,revision:this.#revision})}
}
