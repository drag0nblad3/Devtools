import {planArticulatedContactStep} from "./articulated-contact-step.mjs";
import {planHingeTorque} from "./hinge-torque-control.mjs";
// Closed-loop centroidal rigid-body reference step. Translation and one
// angular DOF are integrated from admitted contact loads, not desired velocity.
// Articulated targets are IK, not independent link dynamics. SI units.
export function advanceArticulatedMotion({state,dt,feedback,contacts,joints,limbs,release=[],acquire=[],actuators=[],mass,inertia,axis=[0,0,1],maxChecks=2000000,warmStart=[]}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
 if(!state||!vec(state.center)||!vec(state.velocity)||!Number.isFinite(state.angle)||!Number.isFinite(state.angularSpeed)||!Number.isFinite(dt)||dt<=0||dt>.05||!Number.isFinite(mass)||mass<=0||!Number.isFinite(inertia)||inertia<=0||!vec(axis)||Math.abs(Math.hypot(...axis)-1)>1e-6||!Array.isArray(actuators)||actuators.length>128||!feedback||!vec(feedback.targetCenter)||!Number.isFinite(feedback.targetAngle??0))throw Error("invalid motion frame");
 const gravity=feedback.gravity??[0,-9.8,0];if(!vec(gravity))throw Error("invalid gravity");
 const angularError=(feedback.targetAngle??0)-state.angle;
 const plan=planArticulatedContactStep({feedback:{...feedback,mass,center:state.center,velocity:state.velocity,gravity,rotationError:axis.map(x=>x*angularError),angularVelocity:axis.map(x=>x*state.angularSpeed)},contacts,joints,limbs,release,acquire,maxChecks,warmStart});
 if(plan.status!=="complete")return {status:plan.status,state,loads:[],poses:[],actuators:[]};
 const torques=actuators.map(a=>({id:a.id,...planHingeTorque(a)}));
 const total=[0,0,0],moment=[0,0,0];for(const l of plan.loads){
  const r=l.position.map((x,i)=>x-state.center[i]),f=l.force;for(let k=0;k<3;k++)total[k]+=f[k];
  moment[0]+=r[1]*f[2]-r[2]*f[1];moment[1]+=r[2]*f[0]-r[0]*f[2];moment[2]+=r[0]*f[1]-r[1]*f[0];
 }
 const acceleration=total.map((x,i)=>x/mass+gravity[i]),velocity=state.velocity.map((x,i)=>x+acceleration[i]*dt),center=state.center.map((x,i)=>x+velocity[i]*dt);
 const angularAcceleration=moment.reduce((s,x,i)=>s+x*axis[i],0)/inertia,angularSpeed=state.angularSpeed+angularAcceleration*dt,angle=state.angle+angularSpeed*dt;
 if(!vec(center)||!vec(velocity)||!Number.isFinite(angle)||!Number.isFinite(angularSpeed))throw Error("integration overflow");
 return {status:"complete",state:{center,velocity,angle,angularSpeed},loads:plan.loads,poses:plan.poses,jointAudit:plan.jointAudit,actuators:torques,admitted:plan.admitted,deferred:plan.deferred,acceleration,angularAcceleration,checks:plan.checks,warmStart:plan.warmStart};
}
