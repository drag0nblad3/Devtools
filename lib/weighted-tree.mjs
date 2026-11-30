const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// Mutable exact integer weighted selection, fixed index order. Fenwick tree.
// Integer totals fit the existing portable Random.int range.
export class WeightedTree{
 #weights;#tree;#total=0;
 constructor(weights){
  if(!Array.isArray(weights)||!weights.length||weights.length>100000||weights.some(w=>!int(w,0,4294967296)))throw Error("invalid weights");
  this.#weights=Float64Array.from(weights);this.#tree=new Float64Array(weights.length+1);
  for(let i=1;i<this.#tree.length;i++){
   const w=this.#weights[i-1];this.#total+=w;if(this.#total>4294967296)throw Error("weight overflow");
   this.#tree[i]+=w;const parent=i+(i&-i);if(parent<this.#tree.length)this.#tree[parent]+=this.#tree[i]
  }
 }
 get size(){return this.#weights.length}
 get total(){return this.#total}
 get maxVisits(){return Math.ceil(Math.log2(this.size+1))+1}
 weight(i){if(!int(i,0,this.size-1))throw Error("invalid index");return this.#weights[i]}
 set(i,w){
  const old=this.weight(i);
  if(!int(w,0,4294967296)||this.#total-old+w>4294967296)throw Error("invalid weight update");
  const delta=w-old;this.#weights[i]=w;this.#total+=delta;
  for(let k=i+1;k<this.#tree.length;k+=k&-k)this.#tree[k]+=delta;
 }
 select(roll){
  if(!int(roll,0,this.#total-1))throw Error("invalid weighted roll");
  let index=0,bit=1;while(bit*2<=this.size)bit*=2;
  for(;bit>=1;bit>>=1){
   const k=index+bit;if(k<=this.size&&this.#tree[k]<=roll){index=k;roll-=this.#tree[k]}
  }
  return index
 }
 draw(rng){return this.#total?this.select(rng.int(this.#total)):-1}
}
