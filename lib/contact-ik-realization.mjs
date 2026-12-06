import {solveTwoBonePose} from "./two-bone-pose.mjs";
import {evaluateSupportPolygon} from "./support-polygon.mjs";
// Offline frame realization: all points share one parent frame, Y is up.
export function realizeContactFrame({targets,chains,center,minimumMargin=0,maxCorrection=0,maxTargetError=.001,supportContacts=null}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 if(!Array.isArray(targets)||targets.length>64||!Array.isArray(chains)||chains.length>64||!vec(center)||![minimumMargin,maxCorrection,maxTargetError].every(x=>Number.isFinite(x)&&x>=0&&x<=1e9)||supportContacts!==null&&(!Array.isArray(supportContacts)||supportContacts.length>256||supportContacts.some(p=>!vec(p))))throw Error("invalid contact realization");
 const by=new Map();
 for(const t of targets){if(typeof t?.limb!=="string"||!t.limb||by.has(t.limb)||!vec(t.position)||typeof t.locked!=="boolean")throw Error("invalid target");by.set(t.limb,t)}
 const seen=new Set(),ground=[];
 for(const c of chains){if(typeof c?.limb!=="string"||!c.limb||seen.has(c.limb)||!by.has(c.limb)||![c.origin,c.restJoint,c.restEnd,c.pole].every(vec)||typeof c.support!=="boolean")throw Error("invalid chain");seen.add(c.limb);const t=by.get(c.limb);if(c.support&&t.locked)ground.push([t.position[0],t.position[2]])}
 if(by.size!==seen.size)throw Error("unbound target");
 // Explicit foot patch points, if supplied, are caller-validated actual stance support.
 const points=supportContacts===null?ground:supportContacts.map(p=>[p[0],p[2]]);
 const start=[center[0],center[2]],support=evaluateSupportPolygon({contacts:points,center:start});
 let shift=[0,0,0],corrected=support;
 if(support.status==="complete"&&support.margin<minimumMargin&&maxCorrection>0){
  const mean=support.hull.reduce((s,p)=>[s[0]+p[0]/support.hull.length,s[1]+p[1]/support.hull.length],[0,0]);
  const d=mean.map((v,i)=>v-start[i]),length=Math.hypot(...d),cap=length===0?0:Math.min(1,maxCorrection/length);
  const candidate=d.map(v=>v*cap);
  const evaluate=f=>evaluateSupportPolygon({contacts:points,center:start.map((v,i)=>v+candidate[i]*f)});
  if(evaluate(1).margin>=minimumMargin){
   let lo=0,hi=1;for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(evaluate(mid).margin>=minimumMargin)hi=mid;else lo=mid}
   shift=[candidate[0]*hi,0,candidate[1]*hi];corrected=evaluate(hi);
  }else if(evaluate(1).margin>support.margin){shift=[candidate[0],0,candidate[1]];corrected=evaluate(1)}
 }
 const move=p=>p.map((v,i)=>v+shift[i]),poses=[];
 for(const c of chains){const target=by.get(c.limb),pose=solveTwoBonePose({origin:move(c.origin),restJoint:move(c.restJoint),restEnd:move(c.restEnd),pole:move(c.pole),target:target.position});poses.push({limb:c.limb,locked:target.locked,...pose})}
 const reachable=poses.every(p=>p.error<=maxTargetError),stable=corrected.status==="complete"&&corrected.margin>=minimumMargin;
 return {status:reachable&&stable?"complete":"needs_review",reachable,stable,shift,openingSupport:support,support:corrected,poses};
}
