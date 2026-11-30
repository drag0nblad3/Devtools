// Independent bounded bilateral proposal lifecycle. No ledger, global
// matching, transport or automatic resource transfer. Authority routes views.
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const tick=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>structuredClone(x);
export class LocalOffers{
 #rows=new Map();#now=0;#serial=0;#capacity;#maxLegs;
 constructor({capacity=1024,maxLegs=16}={}){
  if(!tick(capacity)||capacity<1||capacity>10000||!tick(maxLegs)||maxLegs<1||maxLegs>64)throw Error("invalid offer capacity");
  this.#capacity=capacity;this.#maxLegs=maxLegs
 }
 #terms(terms){
  if(!Array.isArray(terms)||!terms.length||terms.length>this.#maxLegs)throw Error("invalid offer terms");
  const seen=new Set();return terms.map(t=>{
   if(!label(t?.resource)||!["give","take"].includes(t.direction)||!tick(t.quantity)||t.quantity===0)throw Error("invalid offer leg");
   const k=JSON.stringify([t.direction,t.resource]);if(seen.has(k))throw Error("duplicate offer leg");seen.add(k);
   return {resource:t.resource,direction:t.direction,quantity:t.quantity}
  })
 }
 advance(now){
  if(!tick(now)||now<this.#now)throw Error("invalid offer time");this.#now=now;
  // Capacity is explicitly small; scan includes no user callbacks.
  // Accepted offers remain pending settlement until resolved or expired.
  const expired=[];
  for(const [id,o] of this.#rows)if(o.expires<=now){expired.push({id,from:o.from,to:o.to,status:o.status});this.#rows.delete(id)}
  return expired
 }
 propose(from,to,terms,ttl){
  if(!label(from)||!label(to)||from===to||!tick(ttl)||ttl<1||!tick(this.#now+ttl)||!tick(this.#serial+1))throw Error("invalid offer");
  const legs=this.#terms(terms);if(this.#rows.size>=this.#capacity)return {status:"capacity"};
  const id=++this.#serial,o={id,from,to,terms:legs,expires:this.#now+ttl,status:"offered"};
  this.#rows.set(id,o);return {status:"offered",offer:copy(o)}
 }
 // Only participants see the terms, not every offer in the world.
 inspect(actor,id){
  if(!label(actor)||!tick(id))throw Error("invalid offer access");
  const o=this.#rows.get(id);return o&&(o.from===actor||o.to===actor)?copy(o):null
 }
 respond(actor,id,accept){
  if(typeof accept!=="boolean"||!label(actor)||!tick(id))throw Error("invalid offer response");
  const o=this.#rows.get(id);
  if(!o||o.to!==actor||o.status!=="offered")return {status:"unavailable"};
  if(!accept){this.#rows.delete(id);return {status:"declined"}}
  o.status="accepted";return {status:"accepted",offer:copy(o)}
 }
 withdraw(actor,id){
  if(!label(actor)||!tick(id))throw Error("invalid withdrawal");
  const o=this.#rows.get(id);if(!o||o.from!==actor||o.status!=="offered")return false;
  return this.#rows.delete(id)
 }
 // Trusted authority calls after its own atomic transaction. Not a policy
 // method. Never imply that acceptance itself transfers any resource.
 settle(id,committed){
  if(!tick(id)||typeof committed!=="boolean")throw Error("invalid settlement");
  const o=this.#rows.get(id);if(!o||o.status!=="accepted")return {status:"unavailable"};
  this.#rows.delete(id);return {status:committed?"committed":"failed",offer:copy(o)}
 }
 checkpoint(){return {version:1,now:this.#now,serial:this.#serial,capacity:this.#capacity,maxLegs:this.#maxLegs,offers:[...this.#rows.values()].map(copy)}}
 static restore(s){
  if(!s||s.version!==1||!tick(s.now)||!tick(s.serial)||!Array.isArray(s.offers))throw Error("invalid offer checkpoint");
  const b=new LocalOffers(s);if(s.offers.length>b.#capacity)throw Error("offer capacity");
  let previous=0;
  for(const o of s.offers){
   if(!tick(o?.id)||o.id<=previous||o.id>s.serial||!label(o.from)||!label(o.to)||o.from===o.to||!tick(o.expires)||o.expires<=s.now||!["offered","accepted"].includes(o.status))throw Error("invalid saved offer");
   previous=o.id;b.#rows.set(o.id,{id:o.id,from:o.from,to:o.to,terms:b.#terms(o.terms),expires:o.expires,status:o.status})
  }
  b.#now=s.now;b.#serial=s.serial;return b
 }
}
