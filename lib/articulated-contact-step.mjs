import {limitJointContactLoads,auditJointContactLoads} from "./joint-contact-limits.mjs";
import {planContactStep} from "./contact-step-controller.mjs";
import {solveTwoBonePose} from "./two-bone-pose.mjs";
// Solve limb IK, reserve actuator capacity, then admit contact changes.
export function planArticulatedContactStep({feedback,contacts,release=[],acquire=[],joints,limbs,maxTargetError=.001,maxChecks=2000000,warmStart=[]}){
 if(!Array.isArray(limbs)||limbs.length>32||!Number.isFinite(maxTargetError)||maxTargetError<0||!Array.isArray(contacts)||!Array.isArray(acquire)||!Array.isArray(joints))throw Error("invalid articulated step");
 const all=[...contacts,...acquire.filter(c=>c.confirmed)],by=new Map(all.map(c=>[c.id,c])),poses=[],seen=new Set();
 if(all.length>32)return {status:"capacity",loads:[],poses:[]};
 for(const l of limbs){if(typeof l?.id!=="string"||seen.has(l.id)||l.contact!==null&&!by.has(l.contact))throw Error("invalid limb binding");seen.add(l.id);
  const target=l.contact===null?l.target:by.get(l.contact).position;
  const p=solveTwoBonePose({origin:l.origin,restJoint:l.restJoint,restEnd:l.restEnd,pole:l.pole,target});
  if(p.error>maxTargetError)return {status:"unreachable",limb:l.id,loads:[],poses:[]};
  poses.push({id:l.id,contact:l.contact,...p});
 }
 const bounded=limitJointContactLoads({contacts:all,joints}),caps=new Map(bounded.contacts.map(c=>[c.id,c.maxForce]));
 const result=planContactStep({feedback,contacts:contacts.map(c=>({...c,maxForce:caps.get(c.id)})),release,acquire:acquire.map(c=>c.confirmed?{...c,maxForce:caps.get(c.id)}:c),maxChecks,warmStart});
 if(result.status!=="complete")return {...result,poses:[]};
 const active=new Set(result.contacts),audit=auditJointContactLoads({loads:result.loads,joints:joints.map(j=>({...j,contacts:j.contacts.filter(c=>active.has(c))}))});
 if(!audit.ok)return {status:"joint_overload",loads:[],poses:[]};
 return {...result,poses,jointAudit:audit.joints};
}
