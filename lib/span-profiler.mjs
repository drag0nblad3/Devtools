// Caller-clocked nested spans, exclusive cost and bounded recent samples.
// Single synchronous stack; not a concurrent task tracer.
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const pos=n=>Number.isSafeInteger(n)&&n>0;
const q=(sorted,p)=>sorted.length?sorted[Math.max(0,Math.ceil(p*sorted.length)-1)]:null;
export class SpanProfiler{
 #stack=[];#groups=new Map();#last=0;#serial=0;#limit;#samples;#depth;#rootTime=0;
 constructor({maxGroups=256,samplesPerGroup=256,maxDepth=64}={}){
  if(![maxGroups,samplesPerGroup,maxDepth].every(pos)||maxGroups>10000||samplesPerGroup>10000||maxDepth>1000||maxGroups*samplesPerGroup>1000000)throw Error("invalid profiler");
  this.#limit=maxGroups;this.#samples=samplesPerGroup;this.#depth=maxDepth
 }
 #time(now){if(!Number.isFinite(now)||now<this.#last)throw Error("nonmonotonic profile clock");this.#last=now}
 begin(name,now){
  if(!label(name)||this.#stack.length>=this.#depth||!Number.isSafeInteger(this.#serial+1))throw Error("invalid span");
  this.#time(now);const token=++this.#serial;
  // Once the named group budget is full, aggregate new names under null.
  const group=this.#groups.has(name)||this.#groups.size-(this.#groups.has(null)?1:0)<this.#limit?name:null;
  if(!this.#groups.has(group))this.#groups.set(group,{count:0,total:0,self:0,max:0,ring:[],cursor:0});
  this.#stack.push({token,group,start:now,child:0});return token
 }
 end(token,now){
  const span=this.#stack.at(-1);if(!span||span.token!==token)throw Error("span order mismatch");
  this.#time(now);const elapsed=now-span.start,exclusive=Math.max(0,elapsed-span.child),g=this.#groups.get(span.group);
  if(![elapsed,exclusive,g.total+elapsed,g.self+exclusive].every(Number.isFinite))throw Error("profile overflow");
  this.#stack.pop();g.count++;g.total+=elapsed;g.self+=exclusive;g.max=Math.max(g.max,elapsed);
  if(g.ring.length<this.#samples)g.ring.push(elapsed);else{g.ring[g.cursor]=elapsed;g.cursor=(g.cursor+1)%this.#samples}
  if(this.#stack.length)this.#stack.at(-1).child+=elapsed;else this.#rootTime+=elapsed;
  return {elapsed,exclusive}
 }
 report(){
  if(this.#stack.length)throw Error("open spans");
  const groups=[...this.#groups].map(([name,g])=>{
   const samples=g.ring.slice().sort((a,b)=>a-b);
   return {name,count:g.count,inclusive:g.total,exclusive:g.self,max:g.max,mean:g.count?g.total/g.count:null,samples:samples.length,p50:q(samples,.5),p95:q(samples,.95),p99:q(samples,.99),exclusiveShare:this.#rootTime?g.self/this.#rootTime:0}
  }).sort((a,b)=>b.exclusive-a.exclusive||(String(a.name)<String(b.name)?-1:String(a.name)>String(b.name)?1:0));
  return {rootTime:this.#rootTime,groups}
 }
}
