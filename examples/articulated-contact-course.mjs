import {advanceArticulatedMotion} from "../lib/articulated-motion-frame.mjs";
import {contactFrictionRays} from "../lib/contact-wrench-support.mjs";
// Six-limb reference organism: simulated observed planar terrain contacts.
// No implicit reattachment: a swing is unloaded until the endpoint is reached.
// Full rigid-body limb dynamics are covered separately by the native hinge test.
export function runArticulatedContactCourse({mode="walk",cycles=2,disturbance=true}={}){
 if(!["walk","climb"].includes(mode)||!Number.isSafeInteger(cycles)||cycles<1||cycles>8)throw Error("invalid course");
 const climb=mode==="climb",dt=.04,travel=climb?[0,1,0]:[0,0,1],normal=climb?[1,0,0]:[0,1,0],directions=contactFrictionRays({normal,friction:1,grip:climb});
 const add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,s)=>a.map(x=>x*s);
 let state={center:climb?[.55,1,0]:[0,.55,0],velocity:[0,0,0],angle:0,angularSpeed:0};
 // Three contact pairs, deliberately broad support throughout one swing.
 const offsets=Array.from({length:6},(_,i)=>climb?[0,(i%3-1)*.55,i<3?-.4:.4]:[i<3?-.4:.4,0,(i%3-1)*.55]);
 const resting=state.center.map((x,i)=>x-normal[i]*.55);
 let endpoints=offsets.map((p,i)=>({id:"limb-"+i,position:add(resting,p),maxForce:80,directions}));
 let goal=[...state.center],checks=0,frames=0,releases=0,acquisitions=0,maxTilt=0,maxError=0,peakTorque=0;
 const sample=(contactRows,free,release=[],acquire=[])=>{
  const all=[...contactRows,...acquire.filter(c=>c.confirmed)],map=new Map(all.map(c=>[c.id,c]));
  const limbs=endpoints.map((c,i)=>{
   const at=map.get(c.id)?.position??free.get(c.id);
   if(!at)throw Error("missing limb target");
   const origin=add(state.center,scale(offsets[i],.65)),restJoint=add(origin,scale(normal,-.45)),restEnd=add(origin,scale(normal,-.9)),pole=add(restJoint,travel);
   return {id:c.id,contact:map.has(c.id)?c.id:null,target:at,origin,restJoint,restEnd,pole};
  });
  const joints=all.map(c=>{const i=Number(c.id.slice(5));return {id:"actuator-"+i,position:add(state.center,scale(offsets[i],.65)),axis:[0,0,1],maxTorque:80,reserve:10,contacts:[c.id]}});
  const r=advanceArticulatedMotion({state,dt,feedback:{targetCenter:goal,targetAngle:0,tolerance:.08,positionGain:10,velocityGain:6,rotationGain:8,angularGain:4,maxAcceleration:3,maxTorque:12},contacts:contactRows,joints,limbs,release,acquire,mass:2,inertia:1});
  if(r.status!=="complete")throw Error("course frame "+frames+" "+r.status);
  state=r.state;checks+=r.checks;frames++;maxTilt=Math.max(maxTilt,Math.abs(state.angle));maxError=Math.max(maxError,Math.hypot(...state.center.map((x,i)=>x-goal[i])));
  for(const j of r.jointAudit)peakTorque=Math.max(peakTorque,Math.abs(j.torque));
  return r;
 };
 const stride=.1;
 for(let cycle=0;cycle<cycles;cycle++){
  for(let index=0;index<endpoints.length;index++){
   const foot=endpoints[index],next={...foot,position:add(foot.position,scale(travel,stride)),confirmed:true};
   // Gate release against the current support and then leave the limb unloaded.
   const free=new Map([[foot.id,foot.position]]);
   const r=sample(endpoints,free,[{id:foot.id}]);if(!r.admitted.includes(foot.id))throw Error("release deferred");releases++;
   const remaining=endpoints.filter(c=>c.id!==foot.id);
   for(let k=1;k<=4;k++){const f=k/4;free.set(foot.id,add(add(foot.position,scale(travel,stride*f)),scale(normal,.05*Math.sin(Math.PI*f))));sample(remaining,free)}
   // Confirmation is the fixture's known plane observation at the endpoint.
   sample(remaining,free,[],[next]);acquisitions++;endpoints[index]=next;
   goal=add(goal,scale(travel,stride/6));
  }
  if(disturbance&&cycle===0)state={...state,velocity:add(state.velocity,scale(travel,-.2)),angularSpeed:.12};
  for(let i=0;i<20;i++)sample(endpoints,new Map());
 }
 for(let i=0;i<50;i++)sample(endpoints,new Map());
 return {mode,frames,checks,releases,acquisitions,center:state.center,goal,velocity:state.velocity,angle:state.angle,angularSpeed:state.angularSpeed,maxTilt,maxError,peakTorque};
}
