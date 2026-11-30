import {fingerprint} from "./simulation.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
export class Progression{
 #nodes=new Map();#unlocked=new Set();#order=[];#revision=0;#hash;
 constructor(definitions){
  if(!Array.isArray(definitions)||definitions.length>10000)throw Error("invalid progression graph");
  for(const d of definitions){
   if(!id(d?.id)||this.#nodes.has(d.id)||!Array.isArray(d.requires??[])||(d.requires??[]).length>256||(d.requires??[]).some(x=>!id(x))||new Set(d.requires??[]).size!==(d.requires??[]).length||!uint(d.cost??0))throw Error("invalid progression node");
   this.#nodes.set(d.id,{id:d.id,requires:[...(d.requires??[])].sort(),cost:d.cost??0})
  }
  const indegree=new Map(),children=new Map();for(const key of this.#nodes.keys()){indegree.set(key,0);children.set(key,[])}
  for(const n of this.#nodes.values())for(const p of n.requires){if(!this.#nodes.has(p))throw Error("missing prerequisite "+p);indegree.set(n.id,indegree.get(n.id)+1);children.get(p).push(n.id)}
  const ready=[...this.#nodes.keys()].filter(k=>indegree.get(k)===0);
  for(let i=0;i<ready.length;i++){const key=ready[i];this.#order.push(key);for(const child of children.get(key)){const n=indegree.get(child)-1;indegree.set(child,n);if(!n)ready.push(child)}}
  if(this.#order.length!==this.#nodes.size)throw Error("cyclic progression graph");
  this.#hash=fingerprint([...this.#nodes.values()].sort((a,b)=>a.id<b.id?-1:1))
 }
 get revision(){return this.#revision}
 has(key){return this.#unlocked.has(key)}
 inspect(key){const n=this.#nodes.get(key);if(!n)return {status:"unknown"};const missing=n.requires.filter(p=>!this.has(p));return {status:this.has(key)?"unlocked":missing.length?"blocked":"ready",missing,cost:n.cost,revision:this.#revision}}
 available(){return this.#order.filter(k=>this.inspect(k).status==="ready")}
 // Cost is metadata; consumer proves payment in a larger candidate transaction.
 unlock(key,expectedRevision=this.#revision){
  if(expectedRevision!==this.#revision)return {status:"stale",revision:this.#revision};
  const p=this.inspect(key);if(p.status!=="ready")return p;
  if(!uint(this.#revision+1))throw Error("revision exhausted");
  this.#unlocked.add(key);this.#revision++;return {status:"unlocked",id:key,revision:this.#revision,cost:p.cost}
 }
 checkpoint(){return {version:1,definitions:this.#hash,revision:this.#revision,unlocked:this.#order.filter(k=>this.has(k)).sort()}}
 restore(s){
  if(s?.version!==1||s.definitions!==this.#hash||!uint(s.revision)||!Array.isArray(s.unlocked)||s.unlocked.length>this.#nodes.size||s.revision<s.unlocked.length)return false;
  const next=new Set(s.unlocked);if(next.size!==s.unlocked.length)return false;
  for(const key of next){const n=this.#nodes.get(key);if(!n||n.requires.some(p=>!next.has(p)))return false}
  this.#unlocked=next;this.#revision=s.revision;return true
 }
}
