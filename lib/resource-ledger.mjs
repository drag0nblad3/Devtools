import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=v=>typeof v==="string"&&v.length>0&&v.length<=160;
const amount=v=>Number.isSafeInteger(v)&&v>=0;
const positive=v=>amount(v)&&v>0;
const key=(owner,resource)=>JSON.stringify([owner,resource]);
// Authoritative integer resource balances, atomic multi-party transactions.
export class ResourceLedger {
 #accounts=new Map();#revision=0;#capacity;
 constructor({capacity=100000}={}){if(!positive(capacity)||capacity>1000000)throw Error("invalid ledger capacity");this.#capacity=capacity}
 get revision(){return this.#revision}
 define(owner,resource,{balance=0,limit=Number.MAX_SAFE_INTEGER}={}){
  if(!label(owner)||!label(resource)||!amount(balance)||!amount(limit)||balance>limit)throw Error("invalid account");
  const k=key(owner,resource);if(this.#accounts.has(k)||this.#accounts.size>=this.#capacity)return false;
  this.#accounts.set(k,{owner,resource,balance,limit});this.#revision++;return true
 }
 get(owner,resource){const a=this.#accounts.get(key(owner,resource));return a?{...a}:null}
 // Explicit signed legs. By default each resource must sum to zero.
 // Supply allowExternal only for trusted production/consumption adapters.
 transact(legs,{expectedRevision=this.#revision,allowExternal=false}={}){
  if(!Array.isArray(legs)||!legs.length||legs.length>10000||!amount(expectedRevision)||typeof allowExternal!=="boolean")throw Error("invalid transaction");
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  const changes=new Map(),totals=new Map();
  for(const l of legs){
   if(!label(l.owner)||!label(l.resource)||!Number.isSafeInteger(l.delta)||l.delta===0)throw Error("invalid transaction leg");
   const k=key(l.owner,l.resource),a=this.#accounts.get(k);
   if(!a)return {status:"unknown_account",owner:l.owner,resource:l.resource,revision:this.#revision};
   changes.set(k,(changes.get(k)??0n)+BigInt(l.delta));
   totals.set(l.resource,(totals.get(l.resource)??0n)+BigInt(l.delta))
  }
  if(!allowExternal&&[...totals.values()].some(v=>v!==0n))return {status:"unbalanced",revision:this.#revision};
  const next=[];
  for(const [k,d] of changes){
   const a=this.#accounts.get(k),b=BigInt(a.balance)+d;
   if(b<0n)return {status:"insufficient",owner:a.owner,resource:a.resource,revision:this.#revision};
   if(b>BigInt(a.limit))return {status:"capacity",owner:a.owner,resource:a.resource,revision:this.#revision};
   if(d!==0n)next.push([a,Number(b)])
  }
  if(next.length){for(const [a,b] of next)a.balance=b;this.#revision++}
  return {status:"committed",revision:this.#revision,changed:next.length}
 }
 transfer(from,to,resource,quantity,options={}){
  if(!positive(quantity)||from===to)throw Error("invalid transfer");
  return this.transact([{owner:from,resource,delta:-quantity},{owner:to,resource,delta:quantity}],options)
 }
 snapshot(){return [...this.#accounts.values()].map(a=>({...a}))}
 checkpoint(){return sealCheckpoint("resource-ledger",1,{capacity:this.#capacity,revision:this.#revision,accounts:this.snapshot()})}
 static restore(packet){
  const s=openCheckpoint(packet,"resource-ledger",1),l=new ResourceLedger({capacity:s.capacity});
  if(!amount(s.revision)||!Array.isArray(s.accounts)||s.accounts.length>s.capacity||s.revision<s.accounts.length)throw Error("invalid ledger checkpoint");
  for(const a of s.accounts)if(!l.define(a.owner,a.resource,a))throw Error("duplicate account");
  l.#revision=s.revision;return l
 }
}
