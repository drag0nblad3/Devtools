// Bounded entity-local optimistic transaction store. Clone only touched rows.
// JSON-like values must be structured-cloneable. Revisions prevent stale writes.
export class RevisionedEntities{
 #rows=new Map();#capacity;#epoch=0;
 constructor(capacity=1000000){if(!Number.isSafeInteger(capacity)||capacity<1||capacity>1000000)throw Error("invalid capacity");this.#capacity=capacity}
 #tag(x){return typeof x==="string"&&x.length>0&&x.length<=160}
 read(id){const r=this.#rows.get(id);return r?structuredClone(r):null}
 commit(changes){
  if(!Array.isArray(changes)||changes.length>100000)throw Error("invalid changes");
  const seen=new Set(),next=[];let size=this.#rows.size;
  for(const c of changes){if(!c||!this.#tag(c.id)||seen.has(c.id)||!["put","delete"].includes(c.kind)||c.expected!==null&&(!Number.isSafeInteger(c.expected)||c.expected<1)||c.kind==="put"&&!Object.hasOwn(c,"value"))throw Error("invalid change");seen.add(c.id);const prior=this.#rows.get(c.id);if((prior?.revision??null)!==c.expected)return {status:"conflict",id:c.id,epoch:this.#epoch};if(c.kind==="delete"){if(!prior)throw Error("missing delete");size--}else{if(!prior)size++;next.push({id:c.id,value:structuredClone(c.value)})}}
  if(size>this.#capacity)return {status:"capacity",epoch:this.#epoch};if(!changes.length)return {status:"committed",epoch:this.#epoch,changed:[]};
  const revision=this.#epoch+1;if(!Number.isSafeInteger(revision))throw Error("epoch overflow");
  for(const c of changes)if(c.kind==="delete")this.#rows.delete(c.id);
  for(const r of next)this.#rows.set(r.id,{id:r.id,revision,value:r.value});this.#epoch=revision;
  return {status:"committed",epoch:revision,changed:changes.map(c=>c.id)};
 }
 snapshot(){return structuredClone({capacity:this.#capacity,epoch:this.#epoch,rows:[...this.#rows.values()]})}
 static restore(s){if(!s||!Number.isSafeInteger(s.epoch)||s.epoch<0||!Array.isArray(s.rows))throw Error("invalid entity snapshot");const x=new RevisionedEntities(s.capacity);if(s.rows.length>s.capacity)throw Error("entity capacity");for(const r of s.rows){if(!r||!x.#tag(r.id)||x.#rows.has(r.id)||!Number.isSafeInteger(r.revision)||r.revision<1||r.revision>s.epoch||!Object.hasOwn(r,"value"))throw Error("invalid entity");x.#rows.set(r.id,structuredClone(r))}x.#epoch=s.epoch;return x}
}
