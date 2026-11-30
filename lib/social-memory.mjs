import {sealCheckpoint,openCheckpoint} from "./checkpoint-format.mjs";
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const time=x=>Number.isFinite(x)&&x>=0&&x<=1e12;
// Private discounted evidence about a peer in a named context. Only explicit
// verified receipts update reliability; receiving a claim is not verification.
export class SocialMemory{
 #rows=new Map();#now=0;#config;
 constructor({capacity=128,halfLife=100,prior=0.5,priorWeight=2,maxAge=1000}={}){
  if(!Number.isSafeInteger(capacity)||capacity<1||capacity>10000||!time(halfLife)||halfLife<=0||!unit(prior)||!Number.isFinite(priorWeight)||priorWeight<=0||priorWeight>10000||!time(maxAge))throw Error("invalid social settings");
  this.#config={capacity,halfLife,prior,priorWeight,maxAge}
 }
 #advance(now){
  if(!time(now)||now<this.#now)throw Error("invalid social time");this.#now=now;
  // Entries are maintained in update order, allowing expiration by prefix.
  for(const [k,r] of this.#rows){if(now-r.at<=this.#config.maxAge)break;this.#rows.delete(k)}
 }
 #key(peer,context){if(!label(peer)||!label(context))throw Error("invalid social key");return JSON.stringify([peer,context])}
 #evidence(r){const d=r?2**(-(this.#now-r.at)/this.#config.halfLife):0;return [r?r.good*d:0,r?r.bad*d:0]}
 inspect(peer,context,now){
  const k=this.#key(peer,context);this.#advance(now);
  const [good,bad]=this.#evidence(this.#rows.get(k)),c=this.#config;
  return {peer,context,trust:(c.prior*c.priorWeight+good)/(c.priorWeight+good+bad),evidence:good+bad}
 }
 verify(peer,context,quality,now,weight=1){
  const k=this.#key(peer,context);if(!unit(quality)||!Number.isFinite(weight)||weight<=0||weight>1000)throw Error("invalid verified outcome");
  this.#advance(now);
  let [good,bad]=this.#evidence(this.#rows.get(k));good+=quality*weight;bad+=(1-quality)*weight;
  // Bound effective sample size while preserving its ratio.
  const scale=Math.min(1,1000000/(good+bad));good*=scale;bad*=scale;
  this.#rows.delete(k);this.#rows.set(k,{peer,context,good,bad,at:now});
  if(this.#rows.size>this.#config.capacity)this.#rows.delete(this.#rows.keys().next().value);
  return this.inspect(peer,context,now)
 }
 checkpoint(){return sealCheckpoint("social-memory",1,{config:this.#config,now:this.#now,rows:[...this.#rows.values()]})}
 static restore(packet){
  const s=openCheckpoint(packet,"social-memory",1),m=new SocialMemory(s.config);
  if(!time(s.now)||!Array.isArray(s.rows)||s.rows.length>m.#config.capacity)throw Error("invalid social checkpoint");
  let previous=0;
  for(const r of s.rows){
   const key=m.#key(r.peer,r.context);
   if(m.#rows.has(key)||!time(r.at)||r.at<previous||r.at>s.now||s.now-r.at>m.#config.maxAge||![r.good,r.bad].every(v=>Number.isFinite(v)&&v>=0)||r.good+r.bad<=0||r.good+r.bad>1000000.000001)throw Error("invalid social row");
   previous=r.at;m.#rows.set(key,{peer:r.peer,context:r.context,good:r.good,bad:r.bad,at:r.at})
  }
  m.#now=s.now;return m
 }
}
