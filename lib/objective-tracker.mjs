import {fingerprint} from "./simulation.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const scalar=x=>x===null||typeof x==="string"||typeof x==="boolean"||typeof x==="number"&&Number.isFinite(x);
// Ordered objectives over explicit observed events. No gameplay mutations.
export class ObjectiveTracker{
 #defs;#hash;#progress=[];#index=0;#dismissed=false;#last=0;
 constructor(definitions){
  if(!Array.isArray(definitions)||!definitions.length||definitions.length>256)throw Error("invalid objectives");
  const seen=new Set();
  this.#defs=definitions.map(d=>{
   if(!id(d?.id)||seen.has(d.id)||!id(d.event)||!count(d.count??1)||(d.count??1)<1||(d.count??1)>100000||typeof(d.optional??false)!=="boolean")throw Error("invalid objective");
   const match=d.match??{};
   if(!match||Object.getPrototypeOf(match)!==Object.prototype||Object.keys(match).length>32||Object.entries(match).some(([k,v])=>!id(k)||!scalar(v)))throw Error("invalid event predicate");
   seen.add(d.id);return {id:d.id,event:d.event,count:d.count??1,optional:d.optional??false,match:structuredClone(match)}
  });
  this.#hash=fingerprint(this.#defs);this.#progress=this.#defs.map(()=>0)
 }
 view(){return {status:this.#dismissed?"dismissed":this.#index===this.#defs.length?"complete":"active",current:this.#defs[this.#index]?.id??null,progress:this.#progress.slice(),lastSequence:this.#last}}
 observe(sequence,event,payload={}){
  if(!count(sequence)||sequence<1||!id(event)||!payload||Object.getPrototypeOf(payload)!==Object.prototype)return {status:"invalid"};
  if(sequence<=this.#last)return {status:"duplicate",...{lastSequence:this.#last}};
  this.#last=sequence;
  if(this.#dismissed||this.#index===this.#defs.length)return this.view();
  const d=this.#defs[this.#index];
  if(event!==d.event||Object.entries(d.match).some(([k,v])=>!Object.hasOwn(payload,k)||payload[k]!==v))return this.view();
  this.#progress[this.#index]++;
  if(this.#progress[this.#index]<d.count)return this.view();
  this.#index++;
  return {...this.view(),completed:d.id}
 }
 skip(){
  const d=this.#defs[this.#index];if(this.#dismissed||!d?.optional)return {status:"unavailable"};
  this.#index++;return {...this.view(),skipped:d.id}
 }
 dismiss(){this.#dismissed=true;return this.view()}
 restart(){this.#index=0;this.#progress.fill(0);this.#dismissed=false;return this.view()}
 checkpoint(){return {version:1,definitions:this.#hash,index:this.#index,progress:this.#progress.slice(),dismissed:this.#dismissed,last:this.#last}}
 restore(s){
  if(s?.version!==1||s.definitions!==this.#hash||!count(s.index)||s.index>this.#defs.length||typeof s.dismissed!=="boolean"||!count(s.last)||!Array.isArray(s.progress)||s.progress.length!==this.#defs.length)return false;
  for(let i=0;i<this.#defs.length;i++){const n=s.progress[i],d=this.#defs[i];if(!count(n)||n>d.count||i<s.index&&!d.optional&&n!==d.count||i===s.index&&n>=d.count||i>s.index&&n!==0)return false}
  this.#index=s.index;this.#progress=s.progress.slice();this.#dismissed=s.dismissed;this.#last=s.last;return true
 }
}
