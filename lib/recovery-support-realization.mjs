import {solveTwoBonePose} from "./two-bone-pose.mjs";
import {planDynamicContactSupport} from "./dynamic-contact-support.mjs";
import {auditSweptLimbBounds} from "./swept-limb-bounds.mjs";
// Bounded search over actual observed contact anchors and body-relative
// rise frames. Geometry and obstacle authorization remain caller-owned.
export function discoverRecoverySupports({limbs,anchors,frames,obstacles,feedback,maxAttempts=64,maxChecks=2000000,maxTargetError=.001}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,v=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(limbs)||!limbs.length||limbs.length>8||!Array.isArray(anchors)||anchors.length>64||!Array.isArray(frames)||!frames.length||frames.length>32||!Array.isArray(obstacles)||!feedback||!u(maxAttempts)||!u(maxChecks)||!Number.isFinite(maxTargetError)||maxTargetError<0)throw Error("invalid recovery support query");
 const known=new Set();for(const a of anchors){if(!id(a?.id)||known.has(a.id)||!v(a.position)||typeof a.confirmed!=="boolean")throw Error("invalid anchor");known.add(a.id)}
 const seen=new Set();for(const l of limbs){if(!id(l?.id)||seen.has(l.id)||![l.currentOrigin,l.currentJoint,l.currentEnd].every(v)||!Number.isFinite(l.radius)||l.radius<0||!Array.isArray(l.eligible)||new Set(l.eligible).size!==l.eligible.length||l.eligible.some(k=>!known.has(k)))throw Error("invalid limb");seen.add(l.id)}
 for(const f of frames){if(!v(f?.center)||!Array.isArray(f.chains)||f.chains.length!==limbs.length||new Set(f.chains.map(c=>c.id)).size!==limbs.length||f.chains.some(c=>!seen.has(c.id)||![c.origin,c.restJoint,c.restEnd,c.pole].every(v)))throw Error("invalid rise frame")}
 const ordered=[...limbs].sort((a,b)=>a.id<b.id?-1:1),options=ordered.map(l=>anchors.filter(a=>a.confirmed&&l.eligible.includes(a.id)).sort((a,b)=>Math.hypot(...a.position.map((x,k)=>x-l.currentEnd[k]))-Math.hypot(...b.position.map((x,k)=>x-l.currentEnd[k]))||(a.id<b.id?-1:1)));
 let attempts=0,checks=0,stop=false,found=null;
 function charge(n){if(n>maxChecks-checks){stop=true;return false}checks+=n;return true}
 function assess(assignment){
  if(attempts>=maxAttempts){stop=true;return}attempts++;
  let prior=new Map(limbs.map(l=>[l.id,{origin:l.currentOrigin,joint:l.currentJoint,end:l.currentEnd}]));
  let seed=[];const plan=[];
  for(const frame of frames){
   if(!charge(limbs.length))return;
   const poses=[],motions=[];
   for(const l of ordered){const c=frame.chains.find(c=>c.id===l.id),a=assignment.get(l.id),p=solveTwoBonePose({origin:c.origin,restJoint:c.restJoint,restEnd:c.restEnd,pole:c.pole,target:a.position});
    if(p.error>maxTargetError)return;
    const old=prior.get(l.id);motions.push({id:l.id+":upper",a0:old.origin,b0:old.joint,a1:c.origin,b1:p.joint,radius:l.radius},{id:l.id+":lower",a0:old.joint,b0:old.end,a1:p.joint,b1:p.end,radius:l.radius});poses.push({id:l.id,anchor:a.id,origin:c.origin,...p});
   }
   const sweep=auditSweptLimbBounds({motions,obstacles,maxChecks:maxChecks-checks});checks+=sweep.checks;if(sweep.status==="budget"){stop=true;return}if(sweep.status!=="clear")return;
   const support=planDynamicContactSupport({...feedback,center:frame.center,targetCenter:frame.center,velocity:[0,0,0],contacts:[...assignment.values()],maxChecks:maxChecks-checks,warmStart:seed});checks+=support.diagnostic.checks;
   if(support.status==="budget"){stop=true;return}if(support.status!=="complete")return;seed=support.warmStart;
   prior=new Map(poses.map(p=>[p.id,p]));plan.push({center:frame.center,poses,loads:support.loads});
  }
  found={assignment:[...assignment].map(([limb,a])=>({limb,anchor:a.id})),frames:plan};
 }
 const selected=new Map(),used=new Set();
 function walk(i){if(found||stop)return;if(!charge(1))return;if(i===ordered.length){assess(selected);return}for(const a of options[i]){if(used.has(a.id))continue;selected.set(ordered[i].id,a);used.add(a.id);walk(i+1);used.delete(a.id);selected.delete(ordered[i].id);if(found||stop)return}}
 walk(0);return found?{status:"selected",...found,attempts,checks}:{status:stop?"budget":"unavailable",attempts,checks};
}
