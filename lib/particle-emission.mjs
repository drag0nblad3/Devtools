import {Random} from "./random.mjs";
// Seeded presentation emission descriptors, uniformly distributed in solid
// angle within a cone. No physics, pooling or gameplay RNG consumption.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),range=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>=0&&v[1]>=v[0];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>{const n=Math.hypot(...v);if(n<1e-12||!Number.isFinite(n))throw Error("invalid emission axis");return v.map(x=>x/n)};
export function particleEmission({origin=[0,0,0],direction=[0,1,0],cone=Math.PI/4,count,seed=1,speed=[1,3],life=[.3,.8],size=[.05,.15],maxParticles=4096}){
 if(!vec(origin)||!vec(direction)||!Number.isFinite(cone)||cone<0||cone>Math.PI||!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(maxParticles)||maxParticles<0||maxParticles>100000||!Number.isSafeInteger(seed)||![speed,life,size].every(range)||life[0]<=0||size[0]<=0)throw Error("invalid emission");
 if(count>maxParticles)return {status:"budget",particles:[]};
 const rng=new Random(seed),n=norm(direction),u=norm(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),v=cross(n,u),lerp=r=>r[0]+(r[1]-r[0])*rng.next(),particles=[];
 for(let i=0;i<count;i++){
  const cos=1-rng.next()*(1-Math.cos(cone)),sin=Math.sqrt(Math.max(0,1-cos*cos)),a=rng.next()*Math.PI*2,sp=lerp(speed);
  particles.push({origin:[...origin],velocity:n.map((x,j)=>(x*cos+u[j]*sin*Math.cos(a)+v[j]*sin*Math.sin(a))*sp),life:lerp(life),size:lerp(size)});
 }
 return {status:"complete",particles};
}
