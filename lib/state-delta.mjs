import {fingerprint} from "./simulation.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const rev=n=>Number.isSafeInteger(n)&&n>=0;
const copy=v=>{fingerprint(v);return structuredClone(v)};
// Revisioned record map with bounded atomic transaction history.
// Each stream ID identifies a single authoritative lineage; no automatic conflict merge.
export class StateDelta {
 #records=new Map();#history=[];#head=0;#revision=0;#stream;#capacity;#historyLimit;
 constructor(stream,{capacity=100000,historyLimit=256}={}){
  if(!label(stream)||!rev(capacity)||capacity<1||capacity>1000000||!rev(historyLimit)||historyLimit<1||historyLimit>10000)throw Error("invalid delta store");
  this.#stream=stream;this.#capacity=capacity;this.#historyLimit=historyLimit
 }
 get revision(){return this.#revision}
 get size(){return this.#records.size}
 get(id){return this.#records.has(id)?structuredClone(this.#records.get(id)):undefined}
 #validate(ops,projected){
  if(!Array.isArray(ops)||!ops.length||ops.length>100000)throw Error("invalid operation batch");
  const seen=new Set(),out=[];
  for(const op of ops){
   if(!op||!label(op.id)||seen.has(op.id)||!["set","delete"].includes(op.type))throw Error("invalid record operation");
   seen.add(op.id);
   if(op.type==="set"){const value=copy(op.value);if(!projected.has(op.id))projected.add(op.id);out.push({type:"set",id:op.id,value})}
   else{if(!projected.delete(op.id))throw Error("unknown record");out.push({type:"delete",id:op.id})}
  }
  if(projected.size>this.#capacity)throw Error("record capacity");
  return out
 }
 #remember(batch){
  this.#history.push(batch);this.#revision=batch.revision;
  if(this.#history.length-this.#head>this.#historyLimit)this.#head++;
  if(this.#head>=this.#historyLimit){this.#history=this.#history.slice(this.#head);this.#head=0}
 }
 #publish(ops){for(const op of ops)if(op.type==="set")this.#records.set(op.id,op.value);else this.#records.delete(op.id)}
 transact(ops,{expectedRevision=this.#revision}={}){
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  if(!rev(this.#revision+1))throw Error("revision exhausted");
  // Track only touched membership, not a clone of the entire table.
  let size=this.#records.size;const present=new Map(),projected={
   has:id=>present.has(id)?present.get(id):this.#records.has(id),
   add:id=>{if(!projected.has(id))size++;present.set(id,true)},
   delete:id=>{if(!projected.has(id))return false;present.set(id,false);size--;return true},
   get size(){return size}
  };
  const changes=this.#validate(ops,projected);
  this.#publish(changes);this.#remember({revision:this.#revision+1,ops:changes});
  return {status:"committed",revision:this.#revision}
 }
 snapshot(){return {stream:this.#stream,revision:this.#revision,records:[...this.#records].sort((a,b)=>a[0]<b[0]?-1:1).map(([id,value])=>[id,structuredClone(value)])}}
 static fromSnapshot(snapshot,options={}){
  const s=new StateDelta(snapshot.stream,options);
  if(!rev(snapshot.revision)||!Array.isArray(snapshot.records)||snapshot.records.length>s.#capacity)throw Error("invalid snapshot");
  for(const pair of snapshot.records){if(!Array.isArray(pair)||pair.length!==2||!label(pair[0])||s.#records.has(pair[0]))throw Error("invalid snapshot record");s.#records.set(pair[0],copy(pair[1]))}
  s.#revision=snapshot.revision;return s
 }
 since(base,{maxBatches=256}={}){
  if(!rev(base)||base>this.#revision||!rev(maxBatches)||maxBatches<1||maxBatches>10000)throw Error("invalid delta request");
  const oldest=this.#history[this.#head]?.revision??this.#revision+1;
  if(base<oldest-1)return {status:"snapshot_required",stream:this.#stream,revision:this.#revision};
  const batches=this.#history.slice(this.#head).filter(b=>b.revision>base).slice(0,maxBatches);
  const to=batches.at(-1)?.revision??base;
  return {status:"delta",stream:this.#stream,base,to,batches:structuredClone(batches),more:to<this.#revision}
 }
 apply(delta){
  if(!delta||delta.status!=="delta"||delta.stream!==this.#stream||delta.base!==this.#revision)return {status:"stale_or_wrong_stream",revision:this.#revision};
  if(!rev(delta.to)||delta.to<delta.base||!Array.isArray(delta.batches)||delta.batches.length>10000||delta.to-delta.base!==delta.batches.length)throw Error("invalid delta range");
  let size=this.#records.size;const present=new Map(),projected={
   has:id=>present.has(id)?present.get(id):this.#records.has(id),
   add:id=>{if(!projected.has(id))size++;present.set(id,true)},
   delete:id=>{if(!projected.has(id))return false;present.set(id,false);size--;return true},
   get size(){return size}
  };
  // Validate the entire message before publishing any batch.
  const validated=delta.batches.map((b,i)=>{if(b.revision!==delta.base+i+1)throw Error("noncontiguous revisions");return {revision:b.revision,ops:this.#validate(b.ops,projected)}});
  for(const b of validated){this.#publish(b.ops);this.#remember(b)}
  return {status:"applied",revision:this.#revision}
 }
}
