import {EventAgenda} from "./event-agenda.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint-format.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const clone=x=>{fingerprint(x);return structuredClone(x)};
// Logical-time coordinator. Each system owns only its own JSON state.
// A dependency exposes its last committed detached snapshot and tick.
export class MultirateSystems{
 #defs=new Map();#states=new Map();#agenda;#now=0;#halt=null;#busy=false;#identity;
 constructor(definitions,{checkpoint=null}={}){
  if(!Array.isArray(definitions)||!definitions.length||definitions.length>10000)throw Error("invalid systems");
  for(const d of definitions){
   if(!id(d?.id)||this.#defs.has(d.id)||!u(d.version)||d.version<1||!u(d.period)||d.period<1||!u(d.start??0)||!Array.isArray(d.requires??[])||typeof d.step!=="function"||!Object.hasOwn(d,"initial"))throw Error("invalid system");
   const req=d.requires??[],seen=new Set();for(const r of req){if(!id(r?.id)||seen.has(r.id)||!u(r.maxAge))throw Error("invalid requirement");seen.add(r.id)}
   this.#defs.set(d.id,{...d,start:d.start??0,requires:clone(req),children:[],rank:0});this.#states.set(d.id,{tick:null,state:clone(d.initial)});
  }
  let edges=0;for(const d of this.#defs.values())for(const r of d.requires){const parent=this.#defs.get(r.id);if(!parent||r.id===d.id||++edges>100000)throw Error("invalid dependency");parent.children.push(d.id)}
  const degree=new Map([...this.#defs].map(([k,d])=>[k,d.requires.length])),queue=[...this.#defs.keys()].filter(k=>degree.get(k)===0).sort();
  for(let i=0;i<queue.length;i++){const d=this.#defs.get(queue[i]);for(const k of d.children.sort()){const child=this.#defs.get(k);child.rank=Math.max(child.rank,d.rank+1);const n=degree.get(k)-1;degree.set(k,n);if(!n)queue.push(k)}}
  if(queue.length!==this.#defs.size)throw Error("system dependency cycle");
  this.#identity=fingerprint([...this.#defs.values()].sort((a,b)=>a.id<b.id?-1:1).map(({id,version,period,start,requires})=>({id,version,period,start,requires})));
  this.#agenda=new EventAgenda(this.#defs.size);
  if(checkpoint===null){for(const k of [...this.#defs.keys()].sort()){const d=this.#defs.get(k);this.#agenda.add("system",d.start,{id:k},{priority:-d.rank})}}
  else{
   const s=openCheckpoint(checkpoint,"multirate-systems",1);
   if(s.identity!==this.#identity||!u(s.now)||!Array.isArray(s.states)||s.states.length!==this.#defs.size)throw Error("incompatible coordinator");
   this.#now=s.now;this.#halt=s.halt;this.#states=new Map(s.states);
   if(this.#states.size!==this.#defs.size||[...this.#defs.keys()].some(k=>!this.#states.has(k)))throw Error("invalid state IDs");
   for(const v of this.#states.values())if(v.tick!==null&&(!u(v.tick)||v.tick>this.#now))throw Error("invalid state tick");
   this.#agenda=EventAgenda.restore(s.agenda);
   const a=openCheckpoint(s.agenda,"event-agenda",1),scheduled=new Set();
   for(const e of a.events){const d=this.#defs.get(e.payload?.id);if(!d||e.kind!=="system"||scheduled.has(d.id)||e.priority!==-d.rank||e.due<this.#now)throw Error("invalid schedule");scheduled.add(d.id)}
   if(this.#halt===null&&scheduled.size!==this.#defs.size)throw Error("missing system schedule");
  }
 }
 get now(){return this.#now}
 view(id){if(!this.#states.has(id))throw Error("unknown system");return clone(this.#states.get(id))}
 checkpoint(){if(this.#busy)throw Error("coordinator busy");return sealCheckpoint("multirate-systems",1,{identity:this.#identity,now:this.#now,halt:this.#halt,states:[...this.#states].sort(([a],[b])=>a<b?-1:1),agenda:this.#agenda.checkpoint()})}
 advance(until,{maxJobs=1000}={}){
  if(this.#busy||!u(until)||until<this.#now||!u(maxJobs)||maxJobs>100000)throw Error("invalid advance");
  if(this.#halt!==null)return {status:"halted",now:this.#now,jobs:0,failure:clone(this.#halt)};
  let jobs=0;const receipts=[];this.#busy=true;
  try{while(jobs<maxJobs){
   const event=this.#agenda.peek();if(!event||event.due>until)break;
   const d=this.#defs.get(event.payload.id),due=event.due;
   const dependencies=Object.create(null);
   for(const r of d.requires){const value=this.#states.get(r.id);if(value.tick===null||due-value.tick>r.maxAge){this.#halt={system:d.id,tick:due,reason:"dependency_stale",dependency:r.id};break}dependencies[r.id]=clone(value)}
   if(this.#halt!==null)break;
   let next;
   try{if(!u(due+d.period))throw Error("tick exhausted");next=clone(d.step({tick:due,state:clone(this.#states.get(d.id).state),dependencies}));if(d.invariant&&d.invariant(clone(next))!==true)throw Error("system invariant")}
   catch(e){this.#halt={system:d.id,tick:due,reason:String(e?.message??e).slice(0,500)};break}
   this.#agenda.drain(due,1);this.#agenda.add("system",due+d.period,{id:d.id},{priority:-d.rank});
   this.#states.set(d.id,{tick:due,state:next});this.#now=due;jobs++;receipts.push({system:d.id,tick:due});
  }}finally{this.#busy=false}
  const pending=this.#agenda.peek()?.due??null;
  if(this.#halt!==null)return {status:"halted",now:this.#now,jobs,receipts,failure:clone(this.#halt)};
  if(pending===null||pending>until){this.#now=until;return {status:"complete",now:this.#now,jobs,receipts,nextDue:pending}}
  return {status:"budget",now:this.#now,jobs,receipts,nextDue:pending};
 }
}
