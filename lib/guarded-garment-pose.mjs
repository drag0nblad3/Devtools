import {auditTriangleContacts} from "./garment-self-contact.mjs";
import {auditMeshDeformation} from "./mesh-deformation-audit.mjs";
// Discrete pose limiter: never publish a candidate with incomplete evidence.
export function guardGarmentPose({rest,safe,candidate,faces,weldIds=null,steps=8,maxChecks=2000000,minAreaRatio=.1,maxEdgeRatio=2}){
 if(!Array.isArray(rest)||!Array.isArray(safe)||!Array.isArray(candidate)||rest.length!==safe.length||safe.length!==candidate.length||!Number.isSafeInteger(steps)||steps<1||steps>64||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid pose guard");
 let checks=0;
 const check=vertices=>{
  const shape=auditMeshDeformation({rest,posed:vertices,indices:faces,minAreaRatio,maxEdgeRatio,maxChecks:maxChecks-checks});checks+=shape.checks;
  if(shape.status!=="complete")return {status:"budget"};
  if(!shape.ok)return {status:"deformation"};
  const contact=auditTriangleContacts({vertices,faces,weldIds,maxChecks:maxChecks-checks});checks+=contact.checks;
  return {status:contact.status==="complete"?(contact.ok?"clear":"contact"):contact.status};
 };
 const opening=check(safe);if(opening.status!=="clear")return {status:"opening_"+opening.status,checks};
 let accepted=safe.map(p=>[...p]),fraction=0;
 // Advance from the last clear pose; do not skip an observed blocked sample.
 for(let i=1;i<=steps;i++){const f=i/steps,vertices=safe.map((p,j)=>p.map((v,k)=>v+(candidate[j][k]-v)*f));const r=check(vertices);
  if(r.status!=="clear")return {status:r.status==="budget"||r.status==="hit_limit"?"incomplete":"limited",reason:r.status,fraction,vertices:accepted,checks};
  accepted=vertices;fraction=f;
 }
 return {status:"complete",fraction,vertices:accepted,checks};
}
