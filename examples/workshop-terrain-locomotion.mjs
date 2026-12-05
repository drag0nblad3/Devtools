import {generateCreatureBodyPlan} from "../lib/creature-body-plan.mjs";
import {sampleTerrainFeet} from "../lib/terrain-foot-sampling.mjs";
import {advanceFootLocks} from "../lib/stance-foot-lock.mjs";
import {planBodyHeight} from "../lib/body-height-planning.mjs";
import {evaluateSupportPolygon} from "../lib/support-polygon.mjs";
import {solveTwoBonePose} from "../lib/two-bone-pose.mjs";

// Slow translation over an authored sloping heightfield. Stance feet
// remain in world space, swing interpolates toward a future contact.
export function simulateTerrainLocomotion(){
 const width=24,height=24,cellSize=.5,heights=Float64Array.from({length:width*height},(_,i)=>.04*(i%width)*cellSize+.025*Math.sin(Math.floor(i/width)*.5));
 const plan=generateCreatureBodyPlan({bodyHeight:1,rings:[{id:"leg",count:6,radius:.3,height:0,segments:[{length:.65,slope:-.3,radius:.08},{length:.85,slope:-1.2,radius:.06}]}]});
 const offsets=plan.limbs.map(l=>l.points[2].map((x,k)=>k===1?0:x)),stance=.65,cycle=20,speed=.012;
 let locks=[],bodyY=1.15;const last=new Map(),swingStarts=new Map(),swingGoals=new Map(),metrics=[];
 for(let tick=0;tick<=80;tick++){
  const bx=5,bz=4+speed*tick,feet=[];
  for(let i=0;i<plan.limbs.length;i++){const l=plan.limbs[i],p=((tick+(i%2)*cycle/2)%cycle)/cycle,ground=p<stance,offset=offsets[i],old=locks.find(x=>x.id===l.id),prior=last.get(l.id);
   const sample=(z)=>sampleTerrainFeet({width,height,heights,cellSize,feet:[{id:l.id,position:[bx+offset[0],0,z+offset[2]]}],maxStep:2})[0].position;
   let target=old?.position??sample(bz+speed*cycle*stance/2);
   if(!ground){if(!swingStarts.has(l.id)){swingStarts.set(l.id,prior??target);swingGoals.set(l.id,sample(bz+speed*cycle*(1-stance/2)))}const a=(p-stance)/(1-stance),s=a*a*(3-2*a),from=swingStarts.get(l.id),to=swingGoals.get(l.id);target=from.map((x,k)=>x+(to[k]-x)*s+(k===1?.09*Math.sin(Math.PI*a):0))}
   else if(swingGoals.has(l.id)){target=swingGoals.get(l.id);swingStarts.delete(l.id);swingGoals.delete(l.id)}
   feet.push({id:l.id,stance:ground,swing:target,touchdown:ground?target:null})
  }
  const advanced=advanceFootLocks({locks,feet,tick}),oldLocks=new Map(locks.map(l=>[l.id,l.position]));locks=advanced.locks;
  const support=evaluateSupportPolygon({contacts:locks.map(l=>[l.position[0],l.position[2]]),center:[bx,bz]});
  const body=planBodyHeight({current:bodyY,minHeight:.85,maxHeight:1.4,maxDelta:.04,legs:advanced.targets.map((t,i)=>({id:t.id,footY:t.position[1],hipOffsetY:0,horizontal:Math.hypot(t.position[0]-bx-plan.limbs[i].points[0][0],t.position[2]-bz-plan.limbs[i].points[0][2]),maxReach:1.48,minVertical:.15}))});
  bodyY=body.height;let error=0,drift=0,clamped=0;
  for(let i=0;i<plan.limbs.length;i++){const l=plan.limbs[i],t=advanced.targets[i],origin=l.points[0],target=[t.position[0]-bx,t.position[1]-bodyY+1,t.position[2]-bz],ik=solveTwoBonePose({origin,restJoint:l.points[1],restEnd:l.points[2],target,pole:l.points[1]});error=Math.max(error,ik.error);clamped+=Number(ik.clamped);if(t.status==="locked")drift=Math.max(drift,Math.hypot(...t.position.map((x,k)=>x-oldLocks.get(l.id)[k])));last.set(t.id,t.position)}
  metrics.push({tick,stance:locks.length,support:support.stable,margin:support.margin,height:bodyY,heightStatus:body.status,error,clamped,drift})
 }
 return {metrics,summary:{frames:metrics.length,stableFrames:metrics.filter(m=>m.support).length,minimumSupport:Math.min(...metrics.map(m=>m.stance)),minimumMargin:Math.min(...metrics.map(m=>m.margin??-1)),heightConflicts:metrics.filter(m=>m.heightStatus!=="complete").length,clamped:metrics.reduce((s,m)=>s+m.clamped,0),maxTargetError:Math.max(...metrics.map(m=>m.error)),maxStanceDrift:Math.max(...metrics.map(m=>m.drift)),distance:80*speed}};
}
