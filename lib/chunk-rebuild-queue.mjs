// Main-thread logical rebuild queue. Per-key latest revision, bounded
// active leases and dirty entries. Unrelated edits do not invalidate work.
const q=Number.isSafeInteger,t=x=>typeof x==="string"&&x.length>0&&x.length<=256;
export class ChunkRebuildQueue{
 #dirty=new Map();#ready=new Set();#active=new Map();#serial=0;#revision=-1;#capacity;#limit;
 constructor({capacity=4096,maxInFlight=8}={}){
  if(!q(capacity)||capacity<1||capacity>100000||!q(maxInFlight)||maxInFlight<1||maxInFlight>capacity)throw Error("invalid rebuild queue");
  this.#capacity=capacity;this.#limit=maxInFlight;
 }
 stats(){return {revision:this.#revision,dirty:this.#dirty.size,ready:this.#ready.size,inFlight:this.#active.size,capacity:this.#capacity}}
 invalidate(ids,revision){
  if(!Array.isArray(ids)||ids.length>100000||!ids.every(t)||new Set(ids).size!==ids.length||!q(revision)||revision<0)throw Error("invalid invalidation");
  if(revision<=this.#revision)return {status:"stale",...this.stats()};
  let added=0;for(const id of ids)if(!this.#dirty.has(id))added++;
  if(this.#dirty.size+added>this.#capacity)return {status:"capacity",...this.stats()};
  this.#revision=revision;
  for(const id of ids){const old=this.#dirty.get(id);if(old){old.revision=revision;if(old.token===null)this.#ready.add(id)}else{this.#dirty.set(id,{revision,token:null});this.#ready.add(id)}}
  return {status:"committed",...this.stats()};
 }
 take(limit=this.#limit,rank=null){
  if(!q(limit)||limit<0||(rank!==null&&typeof rank!=="function"))throw Error("invalid rebuild limit");
  const jobs=[],count=Math.min(limit,this.#limit-this.#active.size,this.#ready.size);
  if(!q(this.#serial+count))throw Error("lease overflow");
  const ordered=rank===null?this.#ready:[...this.#ready].map((id,i)=>{const score=rank(id,this.#dirty.get(id).revision);if(!Number.isFinite(score))throw Error("invalid chunk rank");return {id,i,score}}).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.id);
  for(const id of ordered){if(jobs.length>=count)break;this.#ready.delete(id);const row=this.#dirty.get(id),job={id,revision:row.revision,token:++this.#serial};row.token=job.token;this.#active.set(job.token,job);jobs.push({...job})}
  return jobs;
 }
 complete({id,revision,token,status}){
  if(!t(id)||!q(revision)||revision<0||!q(token)||token<1||!["complete","failed"].includes(status))throw Error("invalid completion");
  const job=this.#active.get(token);if(!job||job.id!==id||job.revision!==revision)return {status:"stale",publish:false};
  this.#active.delete(token);const row=this.#dirty.get(id);row.token=null;
  if(row.revision!==revision){this.#ready.add(id);return {status:"stale",publish:false}}
  if(status==="failed"){this.#ready.add(id);return {status:"retry",publish:false}}
  this.#dirty.delete(id);return {status:"accepted",publish:true};
 }
}
