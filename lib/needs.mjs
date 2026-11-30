import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=v=>typeof v==="string"&&v.length>0&&v.length<=120;
const finite=Number.isFinite;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Independent bounded continuous meters with threshold hysteresis and explicit effects.
export class Needs {
 #meters=new Map();#time=0;
 constructor(definitions){
  if(!Array.isArray(definitions)||!definitions.length||definitions.length>256)throw Error("invalid needs");
  for(const d of definitions){
   const {id,min=0,max=1,value=max,rate=0,low=min,high=max}=d;
   if(!label(id)||this.#meters.has(id)||![min,max,value,rate,low,high].every(finite)||min>=max||value<min||value>max||low<min||high>max||low>=high)throw Error("invalid need");
   this.#meters.set(id,{id,min,max,value,rate,low,high,urgent:value<=low})
  }
 }
 #update(now,effects){
  if(!finite(now)||now<this.#time||!Array.isArray(effects)||effects.length>10000)throw Error("invalid need update");
  const sums=new Map();
  for(const e of effects){if(!this.#meters.has(e.id)||!finite(e.delta))throw Error("invalid need effect");const total=(sums.get(e.id)??0)+e.delta;if(!finite(total))throw Error("need effect overflow");sums.set(e.id,total)}
  const next=[],events=[];
  for(const m of this.#meters.values()){
   const raw=m.value+m.rate*(now-this.#time);
   if(!finite(raw))throw Error("need integration overflow");
   // Time integration first, then an explicit simultaneous effect at the endpoint.
   const endpoint=clamp(raw,m.min,m.max)+(sums.get(m.id)??0);
   if(!finite(endpoint))throw Error("need effect overflow");
   const value=clamp(endpoint,m.min,m.max),urgent=m.urgent?value<m.high:value<=m.low;
   if(urgent!==m.urgent)events.push({id:m.id,urgent,time:now});
   next.push([m,value,urgent])
  }
  for(const [m,value,urgent] of next){m.value=value;m.urgent=urgent}
  this.#time=now;return events
 }
 advance(now){return this.#update(now,[])}
 apply(now,effects){return this.#update(now,effects)}
 view(){return [...this.#meters.values()].map(m=>({...m,deficit:1-(m.value-m.min)/(m.max-m.min)}))}
 checkpoint(){return sealCheckpoint("needs",1,{time:this.#time,meters:[...this.#meters.values()]})}
 static restore(packet){
  const s=openCheckpoint(packet,"needs",1),n=new Needs(s.meters);
  if(!finite(s.time)||s.time<0)throw Error("invalid need time");
  for(const m of s.meters){
   if(typeof m.urgent!=="boolean"||m.value<=m.low&&!m.urgent||m.value>=m.high&&m.urgent)throw Error("invalid urgent state");
   n.#meters.get(m.id).urgent=m.urgent
  }
  n.#time=s.time;return n
 }
}
