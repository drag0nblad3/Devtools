// Position-based distance constraints with XPBD compliance, no rotation or self collision.
const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function solveParticles(particles,links,{dt=1/60,iterations=8,gravity=[0,-9.81,0],floor=null,damping=.01}={}){
 if(!Array.isArray(particles)||!particles.length||particles.length>10000||!Array.isArray(links)||links.length>50000||!Number.isFinite(dt)||dt<=0||dt>.25||!Number.isInteger(iterations)||iterations<1||iterations>100||!valid(gravity)||!Number.isFinite(damping)||damping<0||damping>1||floor!==null&&!Number.isFinite(floor))throw Error("invalid solver settings");
 const ps=particles.map(p=>{
  if(!valid(p.position)||!valid(p.velocity)||!Number.isFinite(p.invMass)||p.invMass<0||!Number.isFinite(p.radius??0)||(p.radius??0)<0)throw Error("invalid particle");
  return {...p,position:p.position.slice(),velocity:p.velocity.slice(),radius:p.radius??0};
 });
 const ls=links.map(l=>{
  if(![l.a,l.b].every(i=>Number.isInteger(i)&&i>=0&&i<ps.length)||l.a===l.b||!Number.isFinite(l.length)||l.length<0||!Number.isFinite(l.compliance??0)||(l.compliance??0)<0)throw Error("invalid constraint");
  return {...l,compliance:l.compliance??0,lambda:0};
 });
 for(const p of ps)if(p.invMass>0)for(let k=0;k<3;k++)p.position[k]+=(p.velocity[k]*(1-damping)+gravity[k]*dt)*dt;
 let degenerate=0;
 for(let iter=0;iter<iterations;iter++){
  for(const l of ls){
   const a=ps[l.a],b=ps[l.b],delta=b.position.map((v,k)=>v-a.position[k]),length=Math.hypot(...delta),alpha=l.compliance/(dt*dt),den=a.invMass+b.invMass+alpha;
   if(!den)continue;
   // For coincident endpoints use a deterministic axis rather than NaN.
   const n=length>1e-12?delta.map(v=>v/length):[1,0,0];
   if(length<=1e-12&&l.length>0)degenerate++;
   const d=(-(length-l.length)-alpha*l.lambda)/den;l.lambda+=d;
   for(let k=0;k<3;k++){a.position[k]-=a.invMass*d*n[k];b.position[k]+=b.invMass*d*n[k];}
  }
  if(floor!==null)for(const p of ps)if(p.invMass>0)p.position[1]=Math.max(p.position[1],floor+p.radius);
 }
 let maxError=0;for(const l of ls){const a=ps[l.a].position,b=ps[l.b].position;maxError=Math.max(maxError,Math.abs(Math.hypot(...a.map((v,k)=>v-b[k]))-l.length));}
 for(let i=0;i<ps.length;i++){const p=ps[i];p.velocity=p.invMass===0?[0,0,0]:p.position.map((v,k)=>(v-particles[i].position[k])/dt);if(!valid(p.position)||!valid(p.velocity))throw Error("nonfinite solver state");}
 return {particles:ps,maxError,degenerate,iterations};
}
