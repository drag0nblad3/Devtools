// Coalescing dirty-ID journal for incremental rendering, saves and derived caches.
// Multiple readers keep independent revision cursors; old cursors require rescan.
const validId=id=>typeof id==="string"&&id.length>0&&id.length<=160;
const rev=n=>Number.isSafeInteger(n)&&n>=0;
export class ChangeJournal{
 #changes=new Map();#capacity;#revision=0;#floor=0;
 constructor(capacity=4096){if(!rev(capacity)||capacity<1||capacity>1000000)throw Error("invalid journal capacity");this.#capacity=capacity}
 get revision(){return this.#revision}
 mark(ids){
  if(!Array.isArray(ids)||ids.length>100000||ids.some(id=>!validId(id))||!rev(this.#revision+1))throw Error("invalid dirty batch");
  if(!ids.length)return this.#revision;
  const revision=++this.#revision;
  for(const id of new Set(ids)){
   this.#changes.delete(id);this.#changes.set(id,revision);
   if(this.#changes.size>this.#capacity){
    const oldest=this.#changes.keys().next().value;
    this.#floor=Math.max(this.#floor,this.#changes.get(oldest));this.#changes.delete(oldest)
   }
  }
  return revision
 }
 since(cursor){
  if(!rev(cursor)||cursor>this.#revision)throw Error("invalid cursor");
  if(cursor<this.#floor)return {status:"rescan",revision:this.#revision,ids:[]};
  return {status:"delta",revision:this.#revision,ids:[...this.#changes].filter(([,v])=>v>cursor).map(([id])=>id)}
 }
}
