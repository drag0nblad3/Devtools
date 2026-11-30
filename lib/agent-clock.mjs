import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
// Deterministic due-time scheduling. Callbacks are trusted and must bound their own work.
const validTime=t=>Number.isSafeInteger(t)&&t>=0;
const positive=t=>Number.isSafeInteger(t)&&t>0;
const before=(a,b)=>a.due<b.due||a.due===b.due&&a.order<b.order;
export class AgentClock {
 #heap=[]; #entries=new Map(); #now=0; #serial=0; #running=false;
 constructor(capacity=10000){if(!positive(capacity))throw Error("invalid capacity");this.capacity=capacity}
 #swap(i,j){const h=this.#heap;[h[i],h[j]]=[h[j],h[i]];h[i].index=i;h[j].index=j}
 #up(i){while(i>0){const p=(i-1)>>1;if(!before(this.#heap[i],this.#heap[p]))break;this.#swap(i,p);i=p}}
 #down(i){const h=this.#heap;for(;;){let c=i*2+1;if(c>=h.length)break;if(c+1<h.length&&before(h[c+1],h[c]))c++;if(!before(h[c],h[i]))break;this.#swap(i,c);i=c}}
 #push(e){e.index=this.#heap.length;this.#heap.push(e);this.#up(e.index)}
 #remove(e){const h=this.#heap,i=e.index,last=h.pop();if(last!==e){h[i]=last;last.index=i;this.#up(i);this.#down(last.index)}e.index=-1}
 add(id,{due=this.#now,interval=1,step}={}){
  if(typeof id!=="string"||!id||this.#entries.has(id)||!validTime(due)||due<this.#now||!positive(interval)||typeof step!=="function")throw Error("invalid agent task");
  if(this.#entries.size>=this.capacity)return false;
  const e={id,due,interval,step,order:++this.#serial,index:-1};this.#entries.set(id,e);this.#push(e);return true
 }
 cancel(id){const e=this.#entries.get(id);if(!e)return false;this.#entries.delete(id);if(e.index>=0)this.#remove(e);return true}
 wake(id,due=this.#now){
  if(!validTime(due)||due<this.#now)throw Error("invalid wake time");
  const e=this.#entries.get(id);if(!e||e.index<0||due>=e.due)return false;
  e.due=due;this.#up(e.index);return true
 }
 checkpoint(){
  if(this.#running)throw Error("clock running");
  const entries=[...this.#entries.values()].sort((a,b)=>a.order-b.order).map(({id,due,interval,order})=>({id,due,interval,order}));
  return sealCheckpoint("agent-clock",1,{capacity:this.capacity,now:this.#now,serial:this.#serial,entries})
 }
 static restore(packet,resolve){
  const s=openCheckpoint(packet,"agent-clock",1),clock=new AgentClock(s.capacity),orders=new Set();
  if(!validTime(s.now)||!validTime(s.serial)||!Array.isArray(s.entries)||s.entries.length>s.capacity||typeof resolve!=="function")throw Error("invalid clock checkpoint");
  clock.#now=s.now;clock.#serial=s.serial;
  for(const entry of s.entries){
   const {id,due,interval,order}=entry;
   if(typeof id!=="string"||!id||clock.#entries.has(id)||!validTime(due)||!positive(interval)||!positive(order)||order>s.serial||orders.has(order))throw Error("invalid clock entry");
   const step=resolve(id);if(typeof step!=="function")throw Error("missing restored task "+id);
   const e={id,due,interval,order,step,index:-1};orders.add(order);clock.#entries.set(id,e);clock.#push(e)
  }
  return clock
 }
 run(now,{budget=100}={}){
  if(this.#running||!validTime(now)||now<this.#now||!positive(budget))throw Error("invalid clock run");
  this.#now=now;this.#running=true;const records=[];
  try{while(records.length<budget&&this.#heap.length&&this.#heap[0].due<=now){
   const e=this.#heap[0],due=e.due;this.#remove(e);
   try{
    const result=e.step({id:e.id,now,due,lateBy:now-due});
    const delay=result?.delay??e.interval;
    if(!positive(delay)||!validTime(now+delay))throw Error("invalid next delay");
    records.push({id:e.id,due,lateBy:now-due,status:result?.done===true?"done":"ran"});
    if(this.#entries.get(e.id)===e){if(result?.done===true)this.#entries.delete(e.id);else{e.due=now+delay;e.order=++this.#serial;this.#push(e)}}
   }catch(error){if(this.#entries.get(e.id)===e)this.#entries.delete(e.id);records.push({id:e.id,due,lateBy:now-due,status:"failed",message:String(error?.message??error).slice(0,200)})}
  }}finally{this.#running=false}
  return {records,pending:this.#entries.size,dueRemaining:!!this.#heap.length&&this.#heap[0].due<=now,nextDue:this.#heap[0]?.due??null}
 }
}
