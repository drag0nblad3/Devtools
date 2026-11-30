// Trusted world-side adapter. Only visible observations leave this function.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function sense(observer,candidates,{range=10,fov=180,maxChecks=10000,visible=()=>true}={}){
 if(!observer||typeof observer.id!=="string"||!vec(observer.position)||!vec(observer.forward)||!Array.isArray(candidates)||candidates.length>100000||!Number.isFinite(range)||range<0||!Number.isFinite(fov)||fov<0||fov>360||!Number.isSafeInteger(maxChecks)||maxChecks<1||typeof visible!=="function")throw Error("invalid sensor");
 const length=Math.hypot(...observer.forward);if(length===0)throw Error("zero forward");
 const direction=observer.forward.map(v=>v/length),limit=Math.cos(fov*Math.PI/360),ids=new Set(),observations=[];
 let checks=0,rays=0;
 for(const c of candidates){
  if(!c||typeof c.id!=="string"||!c.id||ids.has(c.id)||!vec(c.position)||!c.facts||typeof c.facts!=="object"||Array.isArray(c.facts))throw Error("invalid candidate");
  ids.add(c.id);if(c.id===observer.id)continue;
  if(checks>=maxChecks)return {status:"budget",observations,checks,rays};
  checks++;
  const delta=c.position.map((v,i)=>v-observer.position[i]),distance=Math.hypot(...delta);
  if(distance>range||distance>0&&fov<360&&delta.reduce((s,v,i)=>s+v*direction[i],0)/distance<limit-1e-12)continue;
  rays++;if(visible(observer.position.slice(),c.position.slice(),c.id)!==true)continue;
  // Never copy world-only fields (health, plans, inventory, etc.) unless the
  // trusted consumer explicitly placed them in this observable facts object.
  observations.push({id:c.id,position:c.position.slice(),distance,facts:structuredClone(c.facts)});
 }
 return {status:"complete",observations,checks,rays};
}

// Explicit point-to-point reports. No implicit broadcast or global knowledge.
export class ReportQueue{
 #queue=[];#serial=0;#time=0;#capacity;
 constructor(capacity=256){if(!Number.isInteger(capacity)||capacity<1||capacity>10000)throw Error("invalid capacity");this.#capacity=capacity}
 #advance(now){if(!Number.isFinite(now)||now<this.#time)throw Error("time must be monotonic");this.#time=now}
 send(agent,recipient,key,now,{delay=0,trust=1}={}){
  if(!agent||typeof agent.report!=="function"||typeof recipient!=="string"||!recipient||typeof key!=="string"||!key||!Number.isFinite(delay)||delay<0||!Number.isFinite(now+delay)||!Number.isFinite(trust)||trust<0||trust>1)throw Error("invalid message");
  this.#advance(now);if(this.#queue.length>=this.#capacity)return {status:"full"};
  const message=agent.report(key,now);if(!message)return {status:"unknown"};
  if(recipient===message.sender)return {status:"self"};
  const id=++this.#serial;this.#queue.push({id,recipient,message:structuredClone(message),due:now+delay,trust});
  return {status:"queued",id,due:now+delay};
 }
 deliver(now,resolveAgent,{maxMessages=256}={}){
  if(typeof resolveAgent!=="function"||!Number.isInteger(maxMessages)||maxMessages<1||maxMessages>10000)throw Error("invalid delivery");
  this.#advance(now);this.#queue.sort((a,b)=>a.due-b.due||a.id-b.id);
  const delivered=[];while(this.#queue.length&&this.#queue[0].due<=now&&delivered.length<maxMessages){
   const item=this.#queue.shift(),agent=resolveAgent(item.recipient);
   const accepted=agent&&typeof agent.receive==="function"?agent.receive(item.message,now,item.trust):false;
   delivered.push({id:item.id,recipient:item.recipient,status:accepted?"accepted":"discarded"});
  }
  return {delivered,pending:this.#queue.length,dueRemaining:this.#queue.some(item=>item.due<=now)};
 }
}
