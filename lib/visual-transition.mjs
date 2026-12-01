// Interruptible presentation-only numeric channels. Transitions begin at
// the currently sampled value, never at the previous requested target.
const id=v=>typeof v==="string"&&v.length>0&&v.length<=100;
const finite=Number.isFinite;
const channels=v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length<=128&&Object.entries(v).every(([k,x])=>id(k)&&finite(x));
export class VisualTransition{
 #from;#to;#start=0;#duration=0;#now=0;#ease="smooth";
 constructor(initial){if(!channels(initial))throw Error("invalid visual channels");this.#from={...initial};this.#to={...initial}}
 #sample(now){const t=this.#duration?Math.max(0,Math.min(1,(now-this.#start)/this.#duration)):1,w=this.#ease==="smooth"?t*t*(3-2*t):t;
  return {values:Object.fromEntries(Object.keys(this.#to).map(k=>[k,this.#from[k]*(1-w)+this.#to[k]*w])),finished:t===1};
 }
 sample(now){if(!finite(now)||now<this.#now)throw Error("nonmonotonic visual clock");const r=this.#sample(now);this.#now=now;return r}
 retarget({now,values,duration=.2,ease="smooth"}){
  if(!channels(values)||Object.keys(values).some(k=>!Object.hasOwn(this.#to,k))||!finite(duration)||duration<0||!["linear","smooth"].includes(ease))throw Error("invalid visual transition");
  const current=this.sample(now).values;this.#from=current;this.#to={...this.#to,...values};this.#start=now;this.#duration=duration;this.#ease=ease;return this.#sample(now);
 }
}
