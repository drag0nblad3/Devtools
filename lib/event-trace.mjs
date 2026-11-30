// Bounded, causal, opt-in world-side diagnostic journal. Not agent memory.
const label=v=>typeof v==="string"&&v.length>0&&v.length<=160;
const int=v=>Number.isSafeInteger(v)&&v>=0;
export class EventTrace {
 #ring;#serial=0;#time=0;#counts=new Map();#capacity;#maxKinds;#maxPayloadBytes;
 constructor({capacity=1024,maxKinds=128,maxPayloadBytes=4096}={}){
  if(![capacity,maxKinds,maxPayloadBytes].every(v=>int(v)&&v>0)||capacity>100000||maxKinds>10000||maxPayloadBytes>1000000)throw Error("invalid trace settings");
  this.#capacity=capacity;this.#maxKinds=maxKinds;this.#maxPayloadBytes=maxPayloadBytes;this.#ring=new Array(capacity);
 }
 record({time,kind,actor=null,parent=null,payload=null}){
  if(!Number.isFinite(time)||time<this.#time||!label(kind)||actor!==null&&!label(actor)||parent!==null&&(!int(parent)||parent<1||parent>this.#serial))throw Error("invalid event");
  // Only JSON data: snapshot detaches caller state; no implicit world dump.
  const encode=(v,seen=new Set(),depth=0)=>{
   if(depth>64)throw Error("trace nesting too deep");
   if(v===null||typeof v==="boolean"||typeof v==="string"||typeof v==="number"&&Number.isFinite(v))return v;
   if(!v||typeof v!=="object"||seen.has(v)||!Array.isArray(v)&&![Object.prototype,null].includes(Object.getPrototypeOf(v)))throw Error("non-JSON event");
   seen.add(v);let out;
   if(Array.isArray(v)){out=[];for(let i=0;i<v.length;i++){if(!Object.hasOwn(v,i))throw Error("sparse event array");out.push(encode(v[i],seen,depth+1))}}
   else out=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x,seen,depth+1)]));
   seen.delete(v);return out
  };
  const data=encode(payload);if(Buffer.byteLength(JSON.stringify(data),"utf8")>this.#maxPayloadBytes)throw Error("event payload too large");
  this.#time=time;const id=++this.#serial,entry={id,time,kind,actor,parent,payload:data};
  this.#ring[(id-1)%this.#capacity]=entry;
  if(this.#counts.has(kind)||this.#counts.size<this.#maxKinds)this.#counts.set(kind,(this.#counts.get(kind)??0)+1);
  else this.#counts.set(null,(this.#counts.get(null)??0)+1);
  return id
 }
 #get(id){if(!int(id)||id<1||id>this.#serial||id<=this.#serial-this.#capacity)return null;return this.#ring[(id-1)%this.#capacity]}
 query({after=0,actor=null,kind=null,limit=100}={}){
  if(!int(after)||!int(limit)||limit<1||limit>100000||actor!==null&&!label(actor)||kind!==null&&!label(kind))throw Error("invalid trace query");
  const first=Math.max(1,this.#serial-this.#capacity+1),events=[];let cursor=Math.max(first-1,after);
  while(cursor<this.#serial&&events.length<limit){const e=this.#get(++cursor);if((actor===null||e.actor===actor)&&(kind===null||e.kind===kind))events.push(structuredClone(e))}
  return {events,cursor,more:cursor<this.#serial,truncated:after<first-1}
 }
 lineage(id,{limit=32}={}){
  if(!int(id)||id<1||id>this.#serial||!int(limit)||limit<1||limit>100000)throw Error("invalid lineage");
  const events=[];let cursor=id;
  while(cursor!==null&&events.length<limit){const e=this.#get(cursor);if(!e)return {status:"evicted",events,missing:cursor};events.push(structuredClone(e));cursor=e.parent}
  return {status:cursor===null?"complete":"budget",events,next:cursor}
 }
 summary(){return {recorded:this.#serial,retained:Math.min(this.#serial,this.#capacity),evicted:Math.max(0,this.#serial-this.#capacity),kinds:Object.fromEntries([...this.#counts].filter(([k])=>k!==null)),other:this.#counts.get(null)??0}}
}
