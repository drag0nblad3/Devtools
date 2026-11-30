// Presentation-only timeline. No automatic callbacks or simulation changes.
const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const clone=x=>JSON.parse(JSON.stringify(x));
export class PresentationQueue{
 #items=[];#cursor=0;#elapsed=0;#speed=1;#capacity;#serial=0;#started=false;
 constructor(capacity=256){if(!Number.isInteger(capacity)||capacity<1||capacity>10000)throw Error("invalid queue capacity");this.#capacity=capacity}
 get size(){return this.#items.length-this.#cursor}
 setSpeed(speed){if(!finite(speed)||speed<0||speed>16)return false;this.#speed=speed;return true}
 enqueue(entries){
  if(!Array.isArray(entries)||!entries.length||entries.length>this.#capacity-this.size||!Number.isSafeInteger(this.#serial+entries.length))return null;
  const next=[];
  for(const e of entries){if(!id(e?.kind)||!finite(e.duration)||e.duration<0||e.duration>3600)return null;const payload=clone(e.payload??null);next.push({kind:e.kind,duration:e.duration,payload})}
  if(this.#cursor){this.#items=this.#items.slice(this.#cursor);this.#cursor=0}
  const ids=[];for(const e of next){e.id=++this.#serial;ids.push(e.id);this.#items.push(e)}return ids
 }
 #complete(out,skipped){const e=this.#items[this.#cursor++];out.push({kind:"finish",id:e.id,event:e.kind,skipped});this.#elapsed=0;this.#started=false}
 advance(dt,{budget=32,skip=false}={}){
  if(!finite(dt)||dt<0||dt>3600||!Number.isInteger(budget)||budget<1||budget>10000)return {status:"invalid",events:[],unused:0};
  let remaining=dt*this.#speed,used=0;const events=[];
  while(this.size&&used<budget){
   const e=this.#items[this.#cursor];
   if(!this.#started){events.push({kind:"start",id:e.id,event:e.kind,payload:clone(e.payload),skipped:skip});this.#started=true}
   if(skip){this.#complete(events,true);used++;continue}
   const need=e.duration-this.#elapsed;
   const taken=Math.min(need,remaining);this.#elapsed+=taken;remaining-=taken;
   if(this.#elapsed>=e.duration){this.#complete(events,false);used++;continue}
   break
  }
  const active=this.size&&this.#started?{id:this.#items[this.#cursor].id,progress:this.#items[this.#cursor].duration===0?1:this.#elapsed/this.#items[this.#cursor].duration}:null;
  return {status:this.size?"pending":"complete",events,completed:used,unused:remaining,active}
 }
 cancel(){const ids=this.#items.slice(this.#cursor).map(e=>e.id);this.#items=[];this.#cursor=0;this.#elapsed=0;this.#started=false;return ids}
}
