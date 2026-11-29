// Face-connected diffusion on a regular 2D/3D lattice. Double-buffered, no global perception.
const integer=n=>Number.isSafeInteger(n)&&n>0;
export class ScalarField {
 #data; #next; #solid; #width; #height; #depth; #edges;
 constructor(width,height,{depth=1,blocked=[]}={}){
  if(![width,height,depth].every(integer)||width*height*depth>2000000||!Array.isArray(blocked))throw Error("invalid field shape");
  this.#width=width;this.#height=height;this.#depth=depth;const n=width*height*depth;
  this.#data=new Float64Array(n);this.#next=new Float64Array(n);this.#solid=new Uint8Array(n);
  for(const p of blocked){if(!Array.isArray(p)||p.length<2||p.length>3)throw Error("invalid blocked cell");this.#solid[this.#index(...p)]=1}
  this.#edges=new Uint8Array(n); // bit flags for each positive axis neighbor
  for(let z=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=this.#index(x,y,z);if(this.#solid[i])continue;
   if(x+1<width&&!this.#solid[i+1])this.#edges[i]|=1;
   if(y+1<height&&!this.#solid[i+width])this.#edges[i]|=2;
   if(z+1<depth&&!this.#solid[i+width*height])this.#edges[i]|=4;
  }
 }
 #index(x,y,z=0){if(![x,y,z].every(Number.isSafeInteger)||x<0||x>=this.#width||y<0||y>=this.#height||z<0||z>=this.#depth)throw Error("outside field");return x+this.#width*(y+this.#height*z)}
 get(x,y,z=0){return this.#data[this.#index(x,y,z)]}
 add(x,y,z,amount){const i=this.#index(x,y,z);if(this.#solid[i]||!Number.isFinite(amount)||amount<0||!Number.isFinite(this.#data[i]+amount))throw Error("invalid deposit");this.#data[i]+=amount}
 take(x,y,z,amount){const i=this.#index(x,y,z);if(!Number.isFinite(amount)||amount<0)throw Error("invalid withdrawal");const removed=Math.min(amount,this.#data[i]);this.#data[i]-=removed;return removed}
 mass(){let sum=0;for(const v of this.#data)sum+=v;return sum}
 snapshot(){return this.#data.slice()}
 gradient(x,y,z=0){
  const i=this.#index(x,y,z),a=this.#data,e=this.#edges,w=this.#width,p=w*this.#height;
  if(this.#solid[i])return [0,0,0];
  const diff=(positive,negative)=>((positive?a[i+positive]:a[i])-(negative?a[i-negative]:a[i]))/(positive&&negative?2:1);
  return [diff(e[i]&1?1:0,x>0&&e[i-1]&1?1:0),diff(e[i]&2?w:0,y>0&&e[i-w]&2?w:0),diff(e[i]&4?p:0,z>0&&e[i-p]&4?p:0)]
 }
 step({x=.1,y=.1,z=this.#depth>1?.1:0,decay=0}={}){
  if(![x,y,z,decay].every(v=>Number.isFinite(v)&&v>=0)||decay>1||2*(x+y+z)>1+1e-15)throw Error("unstable diffusion coefficients");
  const a=this.#data,b=this.#next,w=this.#width,p=w*this.#height,e=this.#edges;
  // Accumulate nonnegative contributions; no cancellation near zero.
  b.fill(0);
  for(let i=0;i<a.length;i++){
   if(this.#solid[i]||a[i]===0)continue;
   let sent=0;
   if(e[i]&1){b[i+1]+=a[i]*x;sent+=x}
   if(i%w>0&&(e[i-1]&1)){b[i-1]+=a[i]*x;sent+=x}
   if(e[i]&2){b[i+w]+=a[i]*y;sent+=y}
   if(i>=w&&(e[i-w]&2)){b[i-w]+=a[i]*y;sent+=y}
   if(e[i]&4){b[i+p]+=a[i]*z;sent+=z}
   if(i>=p&&(e[i-p]&4)){b[i-p]+=a[i]*z;sent+=z}
   b[i]+=a[i]*Math.max(0,1-sent)
  }
  for(let i=0;i<b.length;i++){b[i]*=1-decay;if(!Number.isFinite(b[i]))throw Error("field overflow")}
  this.#data=b;this.#next=a;return this
 }
}
