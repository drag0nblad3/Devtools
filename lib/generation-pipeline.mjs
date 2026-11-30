import {generationSeed,generationIdentity} from "./generation-seeds.mjs";
import {fingerprint} from "./simulation.mjs";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(x);
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const copy=x=>structuredClone(x);
const plain=x=>x!==null&&typeof x==="object"&&Object.getPrototypeOf(x)===Object.prototype;
// Optional bounded in-memory cache of validated stage results. Keys are exact
// serialized inputs (hash plus order/signed-zero-sensitive signature); the
// version contract remains caller-owned. Byte caps count payloads and keys,
// not VM object overhead.
export class GenerationCache{
 #map=new Map();#bytes=0;#hits=0;#misses=0;#evictions=0;#maxBytes;#capacity;
 constructor({maxBytes=32*1024*1024,capacity=256}={}){
  if(!int(maxBytes,1,128*1024*1024)||!int(capacity,1,10000))throw Error("invalid generation cache");
  this.#maxBytes=maxBytes;this.#capacity=capacity
 }
 lookup(key){
  const entry=this.#map.get(key);if(!entry){this.#misses++;return {hit:false}}
  this.#hits++;this.#map.delete(key);this.#map.set(key,entry);return {hit:true,content:copy(entry.content)}
 }
 store(key,content){
  if(typeof key!=="string")throw Error("invalid cache key");fingerprint(content);
  const bytes=Buffer.byteLength(key)+Buffer.byteLength(JSON.stringify(content));
  if(bytes>this.#maxBytes)return false;
  this.remove(key);
  while(this.#map.size>=this.#capacity||this.#bytes+bytes>this.#maxBytes){
   this.remove(this.#map.keys().next().value);this.#evictions++
  }
  this.#map.set(key,{content:copy(content),bytes});this.#bytes+=bytes;return true
 }
 remove(key){const e=this.#map.get(key);if(!e)return false;this.#bytes-=e.bytes;return this.#map.delete(key)}
 clear(){this.#map.clear();this.#bytes=0}
 stats(){return {entries:this.#map.size,bytes:this.#bytes,hits:this.#hits,misses:this.#misses,evictions:this.#evictions}}
}
// Trusted synchronous offline stage functions. Stable stage IDs define seed streams.
// Only declared dependency outputs are visible; independent stages can be reordered.
export class GenerationPipeline{
 #stages=new Map();#order=[];#identity;
 constructor(name,version,stages){
  if(!id(name)||!int(version,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(stages)||!stages.length||stages.length>128)throw Error("invalid generation pipeline");
  this.#identity={name,version};
  for(const s of stages){
   if(!id(s?.id)||this.#stages.has(s.id)||!int(s.version??1,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.requires??[])||new Set(s.requires??[]).size!==(s.requires??[]).length||typeof s.generate!=="function"||typeof(s.validate??(()=>true))!=="function")throw Error("invalid stage");
   this.#stages.set(s.id,{id:s.id,version:s.version??1,requires:[...(s.requires??[])].sort(),generate:s.generate,validate:s.validate??(()=>true)})
  }
  const pending=new Set(this.#stages.keys()),done=new Set();
  while(pending.size){
   const ready=[...pending].filter(k=>this.#stages.get(k).requires.every(d=>done.has(d))).sort();
   if(!ready.length)throw Error("cyclic or missing stage dependency");
   for(const key of ready){pending.delete(key);done.add(key);this.#order.push(key)}
  }
 }
 run(seed,config,{maxBytes=16*1024*1024,cache=null}={}){
  if(!Number.isSafeInteger(seed)||!plain(config)||!int(maxBytes,1,128*1024*1024)||Object.keys(config).some(k=>!this.#stages.has(k))||cache!==null&&!(cache instanceof GenerationCache))throw Error("invalid pipeline request");
  fingerprint(config);
  const outputs=new Map(),receipts=[];let bytes=0;
  const fail=(stage,status,reason)=>({status,stage,reason,receipts,content:null,bytes});
  for(const key of this.#order){
   const s=this.#stages.get(key),localSeed=generationSeed(seed,["pipeline",this.#identity.name,key]),localConfig=copy(Object.hasOwn(config,key)?config[key]:{}),deps=Object.fromEntries(s.requires.map(k=>[k,copy(outputs.get(k))]));
   // JSON value semantics: input order is included conservatively because a
   // trusted callback may enumerate keys. Signed zero is explicitly preserved.
   const exact=v=>{
    const zeros=[];function visit(x,path){if(Object.is(x,-0)){zeros.push(path);return}if(x!==null&&typeof x==="object")for(const k of Object.keys(x))visit(x[k],[...path,k])}
    visit(v,[]);return JSON.stringify([v,zeros])
   };
   const inputs={pipeline:this.#identity,stage:key,version:s.version,seed:localSeed,config:localConfig,dependencies:deps};
   const cacheKey=cache?fingerprint(inputs)+":"+exact(inputs):null;
   const cached=cache?cache.lookup(cacheKey):{hit:false};
   const result=cached.hit?{status:"complete",content:cached.content}:s.generate({seed:localSeed,config:copy(localConfig),dependencies:copy(deps)});
   if(!result||result.status!=="complete"||!Object.hasOwn(result,"content"))return fail(key,"generation_failed",String(result?.status??"invalid").slice(0,160));
   const content=result.content,hash=fingerprint(content),size=Buffer.byteLength(JSON.stringify(content));
   if(size>maxBytes-bytes)return fail(key,"budget","output bytes");
   const validation=s.validate(copy(content),{config:copy(localConfig),dependencies:copy(deps)});
   if(validation!==true){if(cache&&cached.hit)cache.remove(cacheKey);return fail(key,"validation_failed",typeof validation==="string"?validation.slice(0,160):"invalid")}
   if(cache&&!cached.hit)cache.store(cacheKey,content);
   outputs.set(key,copy(content));bytes+=size;
   receipts.push({id:key,version:s.version,seed:localSeed,hash,bytes:size,dependencies:s.requires.map(id=>({id,hash:receipts.find(r=>r.id===id).hash}))})
  }
  const content=Object.fromEntries(outputs),identity=generationIdentity(this.#identity.name,this.#identity.version,seed,{config,stages:receipts.map(({id,version,dependencies})=>({id,version,requires:dependencies.map(d=>d.id)}))});
  return {status:"complete",identity,seed,receipts,bytes,content,hash:fingerprint(content)}
 }
}
