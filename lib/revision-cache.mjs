// Weighted LRU cache for caller-owned revision-tagged data. No wall clock,
// automatic disposal, threads or implicit regeneration.
export class RevisionCache{
 #entries=new Map();#used=0;
 constructor({capacity=1024}={}){if(!Number.isSafeInteger(capacity)||capacity<1)throw Error("invalid cache capacity");this.capacity=capacity}
 #check(key,revision){if(typeof key!=="string"||!key||typeof revision!=="string"||!revision)throw Error("invalid cache identity")}
 get(key,revision){this.#check(key,revision);const e=this.#entries.get(key);if(!e||e.revision!==revision)return {hit:false};this.#entries.delete(key);this.#entries.set(key,e);return {hit:true,value:e.value}}
 put(key,revision,value,weight=1){
  this.#check(key,revision);if(!Number.isSafeInteger(weight)||weight<1)throw Error("invalid cache weight");
  if(weight>this.capacity)return {stored:false,evicted:[]};
  const evicted=[],old=this.#entries.get(key);
  if(old){this.#entries.delete(key);this.#used-=old.weight;evicted.push({key,...old})}
  while(weight>this.capacity-this.#used){const [k,e]=this.#entries.entries().next().value;this.#entries.delete(k);this.#used-=e.weight;evicted.push({key:k,...e})}
  this.#entries.set(key,{revision,value,weight});this.#used+=weight;return {stored:true,evicted};
 }
 invalidate(key){if(typeof key!=="string"||!key)throw Error("invalid cache key");const e=this.#entries.get(key);if(!e)return null;this.#entries.delete(key);this.#used-=e.weight;return {key,...e}}
 get size(){return this.#entries.size}
 get used(){return this.#used}
}
