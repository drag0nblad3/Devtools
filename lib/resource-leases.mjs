import {EventAgenda} from "./event-agenda.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const tick=n=>Number.isSafeInteger(n)&&n>=0;
// World-authoritative exclusive reservations. No automatic assignment or shared agent knowledge.
export class ResourceLeases{
 #leases=new Map();#byResource=new Map();#agenda;#now=0;#capacity;#maxResources;
 constructor({capacity=10000,maxResources=32}={}){
  if(!tick(capacity)||capacity<1||capacity>100000||!tick(maxResources)||maxResources<1||maxResources>256||capacity*maxResources>2000000)throw Error("invalid lease capacity");
  this.#capacity=capacity;this.#maxResources=maxResources;this.#agenda=new EventAgenda(capacity)
 }
 get now(){return this.#now}
 get size(){return this.#leases.size}
 #ready(){const next=this.#agenda.peek();return !next||next.due>this.#now}
 #delete(lease){this.#leases.delete(lease.token);for(const id of lease.resources)this.#byResource.delete(id)}
 advance(now,budget=100){
  if(!tick(now)||now<this.#now||!tick(budget)||budget<1||budget>100000)throw Error("invalid lease time");
  const r=this.#agenda.drain(now,budget);this.#now=now;const expired=[];
  for(const e of r.events){const l=this.#leases.get(e.id);if(!l)throw Error("lease index mismatch");this.#delete(l);expired.push(structuredClone(l))}
  return {status:r.dueRemaining?"pending":"complete",expired,nextDue:r.nextDue}
 }
 claim(owner,resources,ttl){
  if(!label(owner)||!Array.isArray(resources)||!resources.length||resources.length>this.#maxResources||!resources.every(label)||new Set(resources).size!==resources.length||!tick(ttl)||ttl<1||!tick(this.#now+ttl))throw Error("invalid lease");
  if(!this.#ready())return {status:"expiry_pending"};
  if(resources.some(id=>this.#byResource.has(id)))return {status:"conflict"};
  if(this.#leases.size>=this.#capacity)return {status:"capacity"};
  const expires=this.#now+ttl,token=this.#agenda.add("expire",expires);
  if(token===null)throw Error("lease capacity mismatch");
  const l={token,owner,resources:resources.slice().sort(),expires};
  this.#leases.set(token,l);for(const id of l.resources)this.#byResource.set(id,token);
  return {status:"granted",lease:structuredClone(l)}
 }
 renew(owner,token,ttl){
  if(!label(owner)||!tick(token)||token<1||!tick(ttl)||ttl<1||!tick(this.#now+ttl))throw Error("invalid renewal");
  if(!this.#ready())return {status:"expiry_pending"};
  const l=this.#leases.get(token);if(!l||l.owner!==owner)return {status:"not_owned"};
  const expires=this.#now+ttl;if(!this.#agenda.reschedule(token,expires))throw Error("lease index mismatch");
  l.expires=expires;return {status:"renewed",lease:structuredClone(l)}
 }
 release(owner,token){
  if(!label(owner)||!tick(token)||token<1)throw Error("invalid release");
  if(!this.#ready())return {status:"expiry_pending"};
  const l=this.#leases.get(token);if(!l||l.owner!==owner)return {status:"not_owned"};
  if(!this.#agenda.cancel(token))throw Error("lease index mismatch");this.#delete(l);
  return {status:"released"}
 }
 // The consumer must authorize this read; policies should only see permitted receipts.
 inspect(resource){
  if(!label(resource))throw Error("invalid resource");
  if(!this.#ready())return {status:"expiry_pending"};
  const token=this.#byResource.get(resource);
  return token===undefined?{status:"free"}:{status:"reserved",lease:structuredClone(this.#leases.get(token))}
 }
 checkpoint(){return sealCheckpoint("resource-leases",1,{capacity:this.#capacity,maxResources:this.#maxResources,now:this.#now,agenda:this.#agenda.checkpoint(),leases:[...this.#leases.values()]})}
 static restore(packet){
  const s=openCheckpoint(packet,"resource-leases",1),l=new ResourceLeases(s);
  if(!tick(s.now)||!Array.isArray(s.leases)||s.leases.length>s.capacity)throw Error("invalid lease checkpoint");
  const agenda=EventAgenda.restore(s.agenda),data=s.agenda.state;
  if(data.capacity!==s.capacity||data.now!==s.now||data.events.length!==s.leases.length)throw Error("invalid expiry index");
  const events=new Map(data.events.map(e=>[e.id,e]));
  for(const v of s.leases){
   const e=events.get(v.token);
   if(!e||e.kind!=="expire"||e.due!==v.expires||!label(v.owner)||!Array.isArray(v.resources)||!v.resources.length||v.resources.length>s.maxResources||!v.resources.every(label)||l.#leases.has(v.token)||v.resources.some(id=>l.#byResource.has(id))||new Set(v.resources).size!==v.resources.length)throw Error("invalid saved lease");
   l.#leases.set(v.token,v);for(const id of v.resources)l.#byResource.set(id,v.token)
  }
  l.#agenda=agenda;l.#now=s.now;return l
 }
}
