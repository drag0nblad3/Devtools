// Small deterministic point-mass reference simulator, not a rigid-body engine.
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function ballistic(position,velocity,acceleration,t){
 if(![position,velocity,acceleration].every(vector)||!Number.isFinite(t)||t<0)throw Error("invalid trajectory");
 return {position:add(add(position,mul(velocity,t)),mul(acceleration,.5*t*t)),velocity:add(velocity,mul(acceleration,t))};
}
export function sphereSweep(a,delta,r,b,radius){
 if(![a,delta,b].every(vector)||![r,radius].every(v=>Number.isFinite(v)&&v>=0))throw Error("invalid sweep");
 const m=sub(a,b),R=r+radius,c=dot(m,m)-R*R;
 if(c<=0)return 0;
 const A=dot(delta,delta),B=dot(m,delta),disc=B*B-A*c;
 if(A===0||B>=0||disc<0)return null;
 const t=c/(-B+Math.sqrt(disc));return t>=0&&t<=1?t:null;
}
export function planeImpact(position,velocity,acceleration,height=0,radius=0,maxTime=1){
 if(![position,velocity,acceleration].every(vector)||![height,radius,maxTime].every(Number.isFinite)||radius<0||maxTime<0)throw Error("invalid plane query");
 const c=position[1]-height-radius,b=velocity[1],a=.5*acceleration[1];
 if(c<0||c===0&&b<=0)return 0;
 let roots=[];
 if(Math.abs(a)<1e-12){if(b<0)roots=[-c/b]}
 else{const d=b*b-4*a*c;if(d>=0){const q=-.5*(b+(b>=0?1:-1)*Math.sqrt(d));roots=q===0?[0]:[q/a,c/q]}}
 return roots.filter(t=>t>=0&&t<=maxTime&&b+2*a*t<0).sort((a,b)=>a-b)[0]??null;
}
export function impulse(a,b,normal,restitution=0){
 if(!vector(a.velocity)||!vector(b.velocity)||!vector(normal)||![a.invMass,b.invMass].every(v=>Number.isFinite(v)&&v>=0)||!Number.isFinite(restitution)||restitution<0||restitution>1)throw Error("invalid impulse");
 const length=Math.hypot(...normal);if(length<1e-12)throw Error("zero normal");
 const n=mul(normal,1/length),closing=dot(sub(b.velocity,a.velocity),n),den=a.invMass+b.invMass;
 const j=closing<0&&den>0?-(1+restitution)*closing/den:0;
 return {a:sub(a.velocity,mul(n,j*a.invMass)),b:add(b.velocity,mul(n,j*b.invMass)),impulse:j};
}
// Analytic gravity and plane impact, bounded contact iterations, no hidden time loss.
export function bounceStep(body,dt,{gravity=[0,-9.81,0],height=0,restitution=.4,friction=.1,maxContacts=16,restSpeed=.05}={}){
 if(!vector(body.position)||!vector(body.velocity)||!vector(gravity)||gravity[1]>0||!Number.isFinite(body.radius)||body.radius<0||!Number.isFinite(dt)||dt<0||dt>1||!Number.isFinite(height)||![restitution,friction].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!Number.isInteger(maxContacts)||maxContacts<1||maxContacts>128||!Number.isFinite(restSpeed)||restSpeed<0)throw Error("invalid body or timestep");
 let p=body.position.slice(),v=body.velocity.slice(),remaining=dt,contacts=0;
 p[1]=Math.max(p[1],height+body.radius);
 while(remaining>1e-12){
  if(p[1]<=height+body.radius+1e-10&&Math.abs(v[1])<=restSpeed){
   p[1]=height+body.radius;v[1]=0;const s=ballistic(p,v,[gravity[0],0,gravity[2]],remaining);return {...s,radius:body.radius,contacts,remaining:0,status:"resting"};
  }
  const t=planeImpact(p,v,gravity,height,body.radius,remaining);
  if(t===null){const s=ballistic(p,v,gravity,remaining);return {...s,radius:body.radius,contacts,remaining:0,status:"advanced"}}
  if(contacts>=maxContacts)return {position:p,velocity:v,radius:body.radius,contacts,remaining,status:"budget"};
  const s=ballistic(p,v,gravity,t);p=s.position;v=s.velocity;p[1]=height+body.radius;
  v=[v[0]*(1-friction),Math.max(0,-v[1]*restitution),v[2]*(1-friction)];remaining-=t;contacts++;
 }
 return {position:p,velocity:v,radius:body.radius,contacts,remaining:0,status:"advanced"};
}
export class FixedStepper{
 constructor({step=1/60,maxSteps=8}={}){if(!Number.isFinite(step)||step<=0||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>10000)throw Error("invalid clock");this.step=step;this.maxSteps=maxSteps;this.accumulator=0;this.tick=0}
 advance(elapsed,callback){if(!Number.isFinite(elapsed)||elapsed<0||typeof callback!=="function")throw Error("invalid advance");this.accumulator+=elapsed;let steps=0;while(this.accumulator+1e-12>=this.step&&steps<this.maxSteps){callback(this.step,this.tick);this.tick++;steps++;this.accumulator=Math.max(0,this.accumulator-this.step)}return {steps,tick:this.tick,backlog:this.accumulator,behind:this.accumulator+1e-12>=this.step,alpha:Math.min(1,this.accumulator/this.step)}}
}
