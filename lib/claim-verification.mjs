// Private receipt tracker. No transport, trust model, policy, or world access.
// A caller decides whether an observation genuinely verifies a past claim.
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const tick=x=>Number.isSafeInteger(x)&&x>=0;
const atom=x=>x===null||typeof x==="boolean"||typeof x==="string"&&x.length<=1024||typeof x==="number"&&Number.isFinite(x);
const copy=x=>structuredClone(x);
export class ClaimVerification{
 #rows=new Map();#keys=new Map();#now=0;#serial=0;#capacity;#retention;
 constructor({capacity=128,retention=100}={}){
  if(!tick(capacity)||capacity<1||capacity>10000||!tick(retention)||retention<1||retention>1000000000)throw Error("invalid claim tracker");
  this.#capacity=capacity;this.#retention=retention
 }
 advance(now){
  if(!tick(now)||now<this.#now)throw Error("invalid claim time");
  this.#now=now;const expired=[];
  for(const [token,row] of this.#rows){
   if(row.expires>now)continue;
   this.#rows.delete(token);this.#keys.delete(JSON.stringify([row.sender,row.claim]));
   if(row.status==="pending")expired.push(token)
  }
  return expired
 }
 track({sender,claim,context,key,value,observedAt}){
  if(!id(sender)||!id(claim)||!id(context)||!id(key)||!atom(value)||!tick(observedAt)||observedAt>this.#now||!tick(observedAt+this.#retention))throw Error("invalid claim");
  const k=JSON.stringify([sender,claim]),expires=observedAt+this.#retention;
  if(expires<=this.#now)return {status:"expired"};
  if(this.#keys.has(k)){
   const token=this.#keys.get(k),old=this.#rows.get(token);
   return {status:old.context===context&&old.key===key&&Object.is(old.value,value)&&old.observedAt===observedAt?"duplicate":"conflict",token}
  }
  if(this.#rows.size>=this.#capacity||!tick(this.#serial+1))return {status:"capacity"};
  const token=++this.#serial,row={token,sender,claim,context,key,value,observedAt,expires,status:"pending"};
  this.#rows.set(token,row);this.#keys.set(k,token);
  return {status:"tracked",token}
 }
 inspect(token){if(!tick(token))throw Error("invalid claim token");const row=this.#rows.get(token);return row?copy(row):null}
 // Only a trusted verification adapter supplies quality; a received claim
 // is not an observation. A later observation need not prove an old fact.
 resolve(token,quality){
  if(!tick(token)||typeof quality!=="number"||!Number.isFinite(quality)||quality<0||quality>1)throw Error("invalid verification receipt");
  const row=this.#rows.get(token);if(!row||row.status!=="pending")return {status:"unavailable"};
  row.status="resolved";row.quality=quality;
  return {status:"verified",token,peer:row.sender,context:row.context,quality,now:this.#now}
 }
 checkpoint(){return {version:1,capacity:this.#capacity,retention:this.#retention,now:this.#now,serial:this.#serial,rows:[...this.#rows.values()].map(copy)}}
 static restore(s){
  if(!s||s.version!==1||!tick(s.now)||!tick(s.serial)||!Array.isArray(s.rows))throw Error("invalid claim checkpoint");
  const b=new ClaimVerification(s);if(s.rows.length>b.#capacity)throw Error("claim capacity");b.#now=s.now;b.#serial=s.serial;let previous=0;
  for(const row of s.rows){
   if(!row||!tick(row.token)||row.token<=previous||row.token>s.serial||!id(row.sender)||!id(row.claim)||!id(row.context)||!id(row.key)||!atom(row.value)||!tick(row.observedAt)||row.observedAt>s.now||!tick(row.expires)||row.expires!==row.observedAt+b.#retention||row.expires<=s.now||!["pending","resolved"].includes(row.status)||row.status==="resolved"&&(typeof row.quality!=="number"||!Number.isFinite(row.quality)||row.quality<0||row.quality>1)||row.status==="pending"&&Object.hasOwn(row,"quality"))throw Error("invalid saved claim");
   const key=JSON.stringify([row.sender,row.claim]);if(b.#keys.has(key))throw Error("duplicate saved claim");
   previous=row.token;b.#keys.set(key,row.token);b.#rows.set(row.token,{token:row.token,sender:row.sender,claim:row.claim,context:row.context,key:row.key,value:row.value,observedAt:row.observedAt,expires:row.expires,status:row.status,...(row.status==="resolved"?{quality:row.quality}:{})})
  }
  return b
 }
}
