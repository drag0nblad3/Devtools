import {ActionSession} from "./action-session.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
const u=n=>Number.isSafeInteger(n)&&n>=0;
const copy=x=>{fingerprint(x);return structuredClone(x)};
// Privileged diagnostic history only. Never wire this to player-visible undo.
// Replay invokes trusted deterministic consumer adapters; external side effects
// are forbidden in adapters used here.
function replay(adapter,checkpoint,rows,first,last){
 const session=new ActionSession(adapter,null,{checkpoint,undoLimit:0});
 for(let i=first;i<last;i++){
  const row=rows[i];
  if(!row||row.step!==i+1||typeof row.hash!=="string"||typeof row.receiptHash!=="string")throw Error("invalid trace row");
  let receipt;try{receipt=session.commit(copy(row.command),{preview:session.preview(copy(row.command))})}catch(e){return {status:"diverged",step:i+1,reason:String(e?.message??e).slice(0,500)}}
  if(fingerprint(receipt)!==row.receiptHash||fingerprint(session.checkpoint())!==row.hash)return {status:"diverged",step:i+1,reason:"receipt_or_state_changed"};
 }
 return {status:"complete",session,replayed:last-first};
}
export class ActionTimeline{
 #adapter;#session;#initial;#rows=[];#snapshots=new Map();#interval;#limit;#maxSnapshots;#origin;#busy=false;
 constructor(adapter,initial,{seed=1,checkpoint=null,checkpointEvery=32,maxCommands=10000,maxSnapshots=128,origin=null}={}){
  if(!u(checkpointEvery)||checkpointEvery<1||!u(maxCommands)||maxCommands<1||maxCommands>100000||!u(maxSnapshots)||maxSnapshots<1||maxSnapshots>256)throw Error("invalid timeline");
  this.#adapter=adapter;this.#interval=checkpointEvery;this.#limit=maxCommands;this.#maxSnapshots=maxSnapshots;this.#origin=copy(origin);
  this.#session=new ActionSession(adapter,initial,{seed,checkpoint,undoLimit:0});this.#initial=this.#session.checkpoint();this.#snapshots.set(0,this.#initial);
 }
 get length(){return this.#rows.length}
 append(command){
  if(this.#busy)throw Error("timeline busy");if(this.#rows.length>=this.#limit)return {status:"capacity"};
  this.#busy=true;
  try{
   const input=copy(command),receipt=this.#session.commit(input,{preview:this.#session.preview(input)});
   if(!["committed","illegal"].includes(receipt.status))throw Error("unexpected timeline receipt");
   const checkpoint=this.#session.checkpoint(),step=this.#rows.length+1,row={step,command:input,receiptHash:fingerprint(receipt),hash:fingerprint(checkpoint)};
   this.#rows.push(row);
   if(step%this.#interval===0&&this.#maxSnapshots>1){
    this.#snapshots.set(step,checkpoint);
    if(this.#snapshots.size>this.#maxSnapshots)this.#snapshots.delete([...this.#snapshots.keys()][1]);
   }
   return {status:receipt.status,step,hash:row.hash,receipt:copy(receipt)};
  }finally{this.#busy=false}
 }
 #seek(step){
  if(this.#busy||!u(step)||step>this.#rows.length)throw Error("invalid seek");
  let opening=0;for(const k of this.#snapshots.keys())if(k<=step&&k>opening)opening=k;
  this.#busy=true;try{return replay(this.#adapter,this.#snapshots.get(opening),this.#rows,opening,step)}finally{this.#busy=false}
 }
 inspect(step){const r=this.#seek(step);if(r.status!=="complete")return r;return {status:"complete",step,state:r.session.view(),checkpoint:r.session.checkpoint(),replayed:r.replayed}}
 fork(step){
  const r=this.#seek(step);if(r.status!=="complete")return r;
  const checkpoint=r.session.checkpoint();
  return {status:"complete",timeline:new ActionTimeline(this.#adapter,null,{checkpoint,checkpointEvery:this.#interval,maxCommands:this.#limit,maxSnapshots:this.#maxSnapshots,origin:{step,hash:fingerprint(checkpoint)}})};
 }
 recording(){if(this.#busy)throw Error("timeline busy");return copy({version:1,origin:this.#origin,initial:this.#initial,rows:this.#rows})}
}
export function inspectActionRecording(adapter,recording,{step=recording?.rows?.length??0,maxCommands=100000}={}){
 if(recording?.version!==1||!Array.isArray(recording.rows)||!u(maxCommands)||maxCommands>100000||recording.rows.length>maxCommands||!u(step)||step>recording.rows.length)throw Error("invalid action recording");
 const r=replay(adapter,copy(recording.initial),recording.rows,0,step);if(r.status!=="complete")return r;
 return {status:"complete",step,state:r.session.view(),checkpoint:r.session.checkpoint(),replayed:r.replayed};
}
