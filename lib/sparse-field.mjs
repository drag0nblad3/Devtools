import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
// Sparse conservative transport with atomic work slices. Face-connected finite lattice.
const integer=n=>Number.isSafeInteger(n)&&n>0;
const nonnegative=n=>Number.isFinite(n)&&n>=0;
export class SparseField{
 #shape;#values=new Map();#walls=new Set();#pending=null;#capacity;#revision=0;
 constructor(width,height,{depth=1,capacity=100000}={}){
  if(![width,height,depth,capacity].every(integer)||!Number.isSafeInteger(width*height*depth)||capacity>2000000)throw Error("invalid field");
  this.#shape=[width,height,depth];this.#capacity=capacity;
 }
 #index(x,y,z){const [w,h,d]=this.#shape;if(![x,y,z].every(Number.isSafeInteger)||x<0||y<0||z<0||x>=w||y>=h||z>=d)throw Error("outside field");return x+w*(y+h*z)}
 #idle(){if(this.#pending)throw Error("field step in progress")}
 #xyz(id){const [w,h]=this.#shape;return [id%w,Math.floor(id/w)%h,Math.floor(id/(w*h))]}
 get(x,y,z=0){return this.#values.get(this.#index(x,y,z))??0}
 get active(){return this.#values.size}
 get revision(){return this.#revision}
 mass(){let m=0;for(const v of this.#values.values())m+=v;return m}
 snapshot(){return [...this.#values].sort((a,b)=>a[0]-b[0]).map(([id,value])=>({cell:this.#xyz(id),value}))}
 setBlocked(x,y,z,blocked=true){
  this.#idle();const id=this.#index(x,y,z);
  if(typeof blocked!=="boolean")throw Error("invalid wall state");
  if(blocked&&this.#values.has(id))return false;
  if(blocked===this.#walls.has(id))return true;
  if(blocked)this.#walls.add(id);else this.#walls.delete(id);this.#revision++;return true
 }
 add(x,y,z,amount){
  this.#idle();const id=this.#index(x,y,z),old=this.#values.get(id)??0;
  if(!nonnegative(amount)||!Number.isFinite(old+amount)||this.#walls.has(id))throw Error("invalid deposit");
  if(amount===0)return true;
  if(old===0&&this.#values.size>=this.#capacity)return false;
  this.#values.set(id,old+amount);this.#revision++;return true
 }
 take(x,y,z,amount){
  this.#idle();const id=this.#index(x,y,z),old=this.#values.get(id)??0;
  if(!nonnegative(amount))throw Error("invalid withdrawal");
  const taken=Math.min(old,amount);if(taken===0)return 0;
  if(old===taken)this.#values.delete(id);else this.#values.set(id,old-taken);
  this.#revision++;return taken
 }
 checkpoint(){
  this.#idle();
  return sealCheckpoint("sparse-field",1,{shape:this.#shape,capacity:this.#capacity,revision:this.#revision,walls:[...this.#walls],values:[...this.#values]})
 }
 static restore(packet){
  const s=openCheckpoint(packet,"sparse-field",1);
  if(!Array.isArray(s.shape)||s.shape.length!==3||!s.shape.every(integer)||!Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(s.walls)||!Array.isArray(s.values))throw Error("invalid sparse checkpoint");
  const [w,h,d]=s.shape,f=new SparseField(w,h,{depth:d,capacity:s.capacity}),validId=id=>Number.isSafeInteger(id)&&id>=0&&id<w*h*d;
  if(s.values.length>s.capacity||s.walls.length>w*h*d)throw Error("invalid field capacity");
  for(const id of s.walls){if(!validId(id)||f.#walls.has(id))throw Error("invalid saved wall");f.#walls.add(id)}
  for(const entry of s.values){
   if(!Array.isArray(entry)||entry.length!==2)throw Error("invalid saved value");
   const [id,value]=entry;if(!validId(id)||!Number.isFinite(value)||value<=0||f.#walls.has(id)||f.#values.has(id))throw Error("invalid saved value");
   f.#values.set(id,value)
  }
  f.#revision=s.revision;return f
 }
 // Six directional transfer fractions [x+,x-,y+,y-,z+,z-]. Symmetric = diffusion;
 // asymmetric = first-order directed drift. Walls reflect transfers to the source.
 begin({fractions=[.1,.1,.1,.1,0,0],decay=0}={}){
  this.#idle();
  if(!Array.isArray(fractions)||fractions.length!==6||!fractions.every(nonnegative)||fractions.reduce((s,v)=>s+v,0)>1||!nonnegative(decay)||decay>1)throw Error("unstable transport");
  this.#pending={iterator:this.#values.entries(),next:new Map(),fractions:fractions.slice(),decay,processed:0,total:this.#values.size};
 }
 cancel(){if(!this.#pending)return false;this.#pending=null;return true}
 advance(budget=1000){
  if(!integer(budget)||!this.#pending)throw Error("invalid slice");
  const p=this.#pending,[w,h,d]=this.#shape,plane=w*h;
  let used=0;
  const accumulate=(id,value)=>{
   if(value===0)return true;
   if(!p.next.has(id)&&p.next.size>=this.#capacity)return false;
   const total=(p.next.get(id)??0)+value;if(!Number.isFinite(total))return false;
   p.next.set(id,total);return true
  };
  const abort=()=>{this.#pending=null;return {status:"capacity_or_overflow",used,processed:p.processed,remaining:p.total-p.processed}};
  while(used<budget&&p.processed<p.total){
   const [id,mass]=p.iterator.next().value,[x,y,z]=this.#xyz(id);
   const ns=[x+1<w?id+1:-1,x>0?id-1:-1,y+1<h?id+w:-1,y>0?id-w:-1,z+1<d?id+plane:-1,z>0?id-plane:-1];
   let sent=0;used++;p.processed++;
   for(let j=0;j<6;j++)if(ns[j]>=0&&!this.#walls.has(ns[j])&&p.fractions[j]>0){
    sent+=p.fractions[j];if(!accumulate(ns[j],mass*p.fractions[j]*(1-p.decay)))return abort()
   }
   if(!accumulate(id,mass*Math.max(0,1-sent)*(1-p.decay)))return abort()
  }
  if(p.processed<p.total)return {status:"pending",used,processed:p.processed,remaining:p.total-p.processed};
  this.#values=p.next;this.#pending=null;this.#revision++;
  return {status:"complete",used,processed:p.processed,remaining:0,active:this.active}
 }
}
