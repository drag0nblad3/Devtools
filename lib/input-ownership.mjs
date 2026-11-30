const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
// Modal stack with explicit input generation. Never infer scene hit testing.
export class InputOwnership{
 #stack=[];#generation=0;#serial=0;#capacity;
 constructor(capacity=32){if(!Number.isInteger(capacity)||capacity<1||capacity>256)throw Error("invalid modal capacity");this.#capacity=capacity}
 get generation(){return this.#generation}
 get owner(){return this.#stack.at(-1)?.owner??null}
 push(owner,{back="close"}={}){
  if(!id(owner)||!["close","consume","delegate"].includes(back)||this.#stack.length>=this.#capacity||!Number.isSafeInteger(this.#serial+1))return null;
  const token=++this.#serial;this.#stack.push({token,owner,back});this.#generation++;return token
 }
 pop(token){if(this.#stack.at(-1)?.token!==token)return false;this.#stack.pop();this.#generation++;return true}
 clear(){if(this.#stack.length){this.#stack=[];this.#generation++}}
 allows(owner,generation=this.#generation){return generation===this.#generation&&owner===this.owner}
 back(){const top=this.#stack.at(-1);if(!top)return {status:"unhandled"};if(top.back==="close"){this.pop(top.token);return {status:"closed",...top}}return {status:top.back==="consume"?"consumed":"delegated",...top}}
 view(){return this.#stack.map(x=>({...x}))}
}
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],length=p=>Math.hypot(...p);
const center=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// All times are monotonic ms; coordinates are logical pixels.
export class GestureTracker{
 #points=new Map();#mode="idle";#time=0;#slop;#hold;#generation=0;
 constructor({slop=10,holdMs=450}={}){if(!Number.isFinite(slop)||slop<=0||!Number.isFinite(holdMs)||holdMs<=0)throw Error("invalid gesture settings");this.#slop=slop;this.#hold=holdMs}
 #tick(now){if(!Number.isFinite(now)||now<this.#time)throw Error("invalid input time");this.#time=now}
 cancel(now=this.#time){this.#tick(now);const mode=this.#mode;this.#points.clear();this.#mode="idle";return mode==="idle"?[]:[{kind:"cancel",mode}]}
 sync(generation,now=this.#time){this.#tick(now);if(!Number.isSafeInteger(generation)||generation<0)throw Error("invalid input generation");if(generation===this.#generation)return [];this.#generation=generation;return this.cancel(now)}
 down(id,p,now){this.#tick(now);if(!Number.isSafeInteger(id)||!point(p)||this.#points.has(id)||this.#points.size>=2||this.#mode==="suppressed")return [];
  this.#points.set(id,{start:p.slice(),pos:p.slice(),time:now});
  if(this.#points.size===1){this.#mode="pending";return []}
  const old=this.#mode;this.#mode="pinch";return [...(old==="drag"||old==="hold"?[{kind:"cancel",mode:old}]:[]),{kind:"pinch_start"}]
 }
 move(id,p,now){this.#tick(now);const current=this.#points.get(id);if(!current||!point(p))return [];
  const previous=current.pos;current.pos=p.slice();
  if(this.#mode==="pinch"){
   const other=[...this.#points].find(([k])=>k!==id)?.[1].pos;if(!other)return [];
   const before=length(sub(other,previous)),after=length(sub(other,p));
   return [{kind:"pinch",center:center(p,other),delta:sub(center(p,other),center(previous,other)),scale:before>1e-6&&after>1e-6?after/before:1,rotation:before>1e-6&&after>1e-6?wrap(angle(p,other)-angle(previous,other)):0}]
  }
  if(this.#mode==="pending"&&length(sub(p,current.start))>=this.#slop){this.#mode="drag";return [{kind:"drag_start",position:current.start.slice()},{kind:"drag",position:p.slice(),delta:sub(p,current.start)}]}
  return this.#mode==="drag"?[{kind:"drag",position:p.slice(),delta:sub(p,previous)}]:[]
 }
 advance(now){this.#tick(now);if(this.#mode!=="pending")return [];const p=this.#points.values().next().value;if(now-p.time<this.#hold)return [];this.#mode="hold";return [{kind:"hold",position:p.pos.slice()}]}
 up(id,p,now){this.#tick(now);if(!this.#points.has(id)||!point(p))return [];const out=this.move(id,p,now);if(this.#mode==="pending")out.push(...this.advance(now));const mode=this.#mode;this.#points.delete(id);
  if(mode==="pinch"){this.#mode=this.#points.size?"suppressed":"idle";return [...out,{kind:"pinch_end"}]}
  this.#mode=this.#points.size?"suppressed":"idle";
  if(mode==="drag")out.push({kind:"drag_end",position:p.slice()});
  else if(mode==="pending")out.push({kind:"tap",position:p.slice()});
  return out
 }
}
