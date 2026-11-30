// Spherical plates sampled on equal-area latitude bands. Coordinates are
// unit vectors, angular velocity is radians per model epoch.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);if(n<1e-12)throw Error("zero vector");return a.map(v=>v/n)};
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6);
export function seedSphericalPlates({count=12,seed=1,speed=.01}={}){
 if(!Number.isInteger(count)||count<2||count>256||!Number.isSafeInteger(seed)||!Number.isFinite(speed)||speed<0||speed>1)throw Error("invalid spherical seed");
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const golden=Math.PI*(3-Math.sqrt(5)),phase=rand()*2*Math.PI;
 return Array.from({length:count},(_,id)=>{
  const z=1-2*(id+.5)/count,a=id*golden+phase,r=Math.sqrt(1-z*z);
  const axis=norm([rand()-.5,rand()-.5,rand()-.5]),rate=speed*(.2+.8*rand());
  return {id,site:[r*Math.cos(a),r*Math.sin(a),z],omega:axis.map(v=>v*rate),continental:rand()<.4?1:0};
 });
}
function validate(plates){
 if(!Array.isArray(plates)||plates.length<2||plates.length>256)throw Error("invalid spherical plates");
 const ids=new Set();
 return plates.map(p=>{if(!p||!Number.isInteger(p.id)||p.id<0||p.id>2147483647||ids.has(p.id)||!vector(p.site)||!vector(p.omega)||Math.hypot(...p.omega)>1||![0,1].includes(p.continental))throw Error("invalid spherical plate");ids.add(p.id);return {...p,site:norm(p.site)}});
}
export function rotateSphericalPlates(plates,dt=1){
 if(!Number.isFinite(dt)||dt<0||dt>10000)throw Error("invalid spherical time");
 return validate(plates).map(p=>{
  const rate=Math.hypot(...p.omega);if(!rate||!dt)return {...p,omega:p.omega.slice()};
  const axis=p.omega.map(v=>v/rate),angle=rate*dt,c=Math.cos(angle),s=Math.sin(angle),v=p.site,w=cross(axis,v),d=dot(axis,v);
  return {...p,omega:p.omega.slice(),site:norm(v.map((x,i)=>x*c+w[i]*s+axis[i]*d*(1-c)))};
 });
}
export function sphericalPlateSampler(plates){
 const P=validate(plates);
 return point=>{
  if(!vector(point))throw Error("invalid sphere coordinate");
  const v=norm(point);let best=null,score=-Infinity;
  for(const p of P){const d=dot(v,p.site);if(d>score||d===score&&p.id<best.id){best=p;score=d}}
  return {owner:best.id,continental:best.continental,velocity:cross(best.omega,v)};
 };
}
export function sphericalPlateGrid({width,height,plates,maxComparisons=50000000}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<2||n>1000000||!Number.isSafeInteger(maxComparisons)||maxComparisons<0)throw Error("invalid spherical grid");
 const sample=sphericalPlateSampler(plates);
 if(n*plates.length>maxComparisons)return {status:"budget",comparisons:0};
 const owner=new Int32Array(n),continental=new Uint8Array(n),points=[],velocity=[];
 for(let i=0;i<n;i++){
  const y=Math.floor(i/width),z=1-2*(y+.5)/height,a=(i%width+.5)*2*Math.PI/width,r=Math.sqrt(1-z*z),p=[r*Math.cos(a),r*Math.sin(a),z],v=sample(p);
  owner[i]=v.owner;continental[i]=v.continental;points.push(p);velocity.push(v.velocity);
 }
 const boundaries=[];
 function edge(i,j){
  if(owner[i]===owner[j])return;
  const a=points[i],b=points[j],mid=norm(a.map((v,k)=>v+b[k])),t=norm(b.map((v,k)=>v-a[k])),side=cross(mid,t),relative=velocity[i].map((v,k)=>v-velocity[j][k]),normal=dot(relative,t),shear=Math.abs(dot(relative,side));
  boundaries.push({a:i,b:j,convergence:Math.max(0,normal),divergence:Math.max(0,-normal),shear});
 }
 for(let i=0;i<n;i++){const x=i%width,y=Math.floor(i/width);edge(i,y*width+(x+1)%width);if(y+1<height)edge(i,i+width)}
 return {status:"complete",owner,continental,boundaries,comparisons:n*plates.length};
}
