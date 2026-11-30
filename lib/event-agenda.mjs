import {sealCheckpoint,openCheckpoint} from "./checkpoint-format.mjs";
const int=n=>Number.isSafeInteger(n)&&n>=0;
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const before=(a,b)=>a.due<b.due||a.due===b.due&&(a.priority>b.priority||a.priority===b.priority&&a.id<b.id);
// Serializable delayed simulation commands, without callback or wall-clock state.
export class EventAgenda {
 #heap=[];#index=new Map();#now=0;#serial=0;#capacity;
 constructor(capacity=10000){if(!int(capacity)||capacity<1||capacity>1000000)throw Error("invalid agenda capacity");this.#capacity=capacity}
 #swap(i,j){const h=this.#heap;[h[i],h[j]]=[h[j],h[i]];this.#index.set(h[i].id,i);this.#index.set(h[j].id,j)}
 #up(i){while(i>0){const p=(i-1)>>1;if(!before(this.#heap[i],this.#heap[p]))break;this.#swap(i,p);i=p}}
 #down(i){const h=this.#heap;while(i*2+1<h.length){let c=i*2+1;if(c+1<h.length&&before(h[c+1],h[c]))c++;if(!before(h[c],h[i]))break;this.#swap(i,c);i=c}}
 #push(e){const i=this.#heap.length;this.#heap.push(e);this.#index.set(e.id,i);this.#up(i)}
 #remove(i){const h=this.#heap,e=h[i],last=h.pop();this.#index.delete(e.id);if(i<h.length){h[i]=last;this.#index.set(last.id,i);this.#up(i);this.#down(this.#index.get(last.id))}return e}
 add(kind,due,payload=null,{priority=0}={}){
  if(!label(kind)||!int(due)||due<this.#now||!Number.isSafeInteger(priority)||!int(this.#serial+1))throw Error("invalid event");
  if(this.#heap.length>=this.#capacity)return null;
  // Verify JSON compatibility and detach data, including nested payloads.
  const data=sealCheckpoint("event-payload",1,payload).state;
  const id=++this.#serial;this.#push({id,kind,due,priority,payload:data});return id
 }
 cancel(id){if(!this.#index.has(id))return false;this.#remove(this.#index.get(id));return true}
 reschedule(id,due,{priority}={}){
  if(!int(due)||due<this.#now||priority!==undefined&&!Number.isSafeInteger(priority))throw Error("invalid reschedule");
  if(!this.#index.has(id))return false;
  const e=this.#remove(this.#index.get(id));e.due=due;if(priority!==undefined)e.priority=priority;this.#push(e);return true
 }
 peek(){return this.#heap.length?structuredClone(this.#heap[0]):null}
 drain(now,budget=100){
  if(!int(now)||now<this.#now||!int(budget)||budget<1)throw Error("invalid drain");
  this.#now=now;const events=[];
  while(events.length<budget&&this.#heap.length&&this.#heap[0].due<=now)events.push(this.#remove(0));
  return {events,pending:this.#heap.length,dueRemaining:!!this.#heap.length&&this.#heap[0].due<=now,nextDue:this.#heap[0]?.due??null}
 }
 checkpoint(){return sealCheckpoint("event-agenda",1,{now:this.#now,serial:this.#serial,capacity:this.#capacity,events:[...this.#heap].sort((a,b)=>a.id-b.id)})}
 static restore(packet){
  const s=openCheckpoint(packet,"event-agenda",1),a=new EventAgenda(s.capacity);
  if(!int(s.now)||!int(s.serial)||!Array.isArray(s.events)||s.events.length>s.capacity)throw Error("invalid agenda checkpoint");
  a.#now=s.now;a.#serial=s.serial;
  for(const e of s.events){if(!int(e.id)||e.id<1||e.id>s.serial||a.#index.has(e.id)||!label(e.kind)||!int(e.due)||!Number.isSafeInteger(e.priority)||!Object.hasOwn(e,"payload"))throw Error("invalid restored event");a.#push(e)}
  return a
 }
}
