import {solveContactWrench} from "./contact-wrench-support.mjs";
// PD feedback requests a load; only explicit physically admissible contacts
// can supply it. This is a bounded controller proposal, not an integrator.
export function planDynamicContactSupport({center,velocity,targetCenter,targetVelocity=[0,0,0],rotationError=[0,0,0],angularVelocity=[0,0,0],gravity=[0,-9.8,0],mass,contacts,positionGain=12,velocityGain=6,rotationGain=8,angularGain=4,maxAcceleration=30,maxTorque=100,tolerance=.02,torqueScale=1,maxChecks=2000000,warmStart=[]}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
 if(![center,velocity,targetCenter,targetVelocity,rotationError,angularVelocity,gravity].every(vec)||!Number.isFinite(mass)||mass<=0||mass>1e6||![positionGain,velocityGain,rotationGain,angularGain,maxAcceleration,maxTorque].every(x=>Number.isFinite(x)&&x>=0&&x<=1e6))throw Error("invalid feedback inputs");
 const limit=(v,cap)=>{const n=Math.hypot(...v);return n>cap?v.map(x=>x*cap/n):v};
 const acceleration=limit(center.map((v,i)=>(targetCenter[i]-v)*positionGain+(targetVelocity[i]-velocity[i])*velocityGain),maxAcceleration);
 const force=acceleration.map((v,i)=>mass*(v-gravity[i])),torque=limit(rotationError.map((v,i)=>v*rotationGain-angularVelocity[i]*angularGain),maxTorque);
 const result=solveContactWrench({center,contacts,force,torque,tolerance,torqueScale,maxChecks,warmStart});
 if(result.status!=="complete")return {status:result.status,acceleration,force,torque,diagnostic:result,loads:[]};
 const positions=new Map(contacts.map(c=>[c.id,c.position]));
 return {status:"complete",acceleration,force,torque,diagnostic:result,warmStart:result.contacts.map(c=>({id:c.id,coefficients:c.coefficients})),loads:result.contacts.map(c=>({id:c.id,position:[...positions.get(c.id)],force:[...c.force]}))};
}
