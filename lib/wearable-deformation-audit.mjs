import {buildWearableShell} from "./wearable-shell-geometry.mjs";
import {computeSkinInfluences} from "./skin-influences.mjs";
import {deformSkin} from "./skin-deformation.mjs";
// Rest-space fit and CPU deformation oracle, not a cloth/collision solver.
export function auditWearableDeformation({bodyRings,ease,segments=24,bones,joints,maxChecks=2000000}){
 if(!Array.isArray(bodyRings)||bodyRings.length<2||!Number.isFinite(ease)||ease<0||ease>100||!Array.isArray(joints)||!Array.isArray(bones)||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid garment audit");
 const shell=buildWearableShell({rings:bodyRings,segments,clearance:ease});
 if(shell.status!=="complete")return {status:shell.status};
 const skin=computeSkinInfluences({vertices:shell.vertices,bones,maxChecks});
 if(skin.status!=="complete")return {status:skin.status};
 const result=deformSkin({positions:shell.vertices,influences:skin.influences,joints,maxChecks:maxChecks-skin.checks});
 if(result.status!=="complete")return {status:result.status};
 let maxDisplacement=0,maxStretch=0,minStretch=Infinity;
 for(let i=0;i<shell.vertices.length;i++)maxDisplacement=Math.max(maxDisplacement,Math.hypot(...shell.vertices[i].map((x,k)=>x-result.positions[i][k])));
 const edges=new Set();
 for(let i=0;i<shell.indices.length;i+=3)for(let j=0;j<3;j++){
  const a=shell.indices[i+j],b=shell.indices[i+(j+1)%3],key=Math.min(a,b)+":"+Math.max(a,b);if(edges.has(key))continue;edges.add(key);
  const rest=Math.hypot(...shell.vertices[a].map((x,k)=>x-shell.vertices[b][k]));
  if(rest<=1e-12)throw Error("degenerate garment edge");
  const ratio=Math.hypot(...result.positions[a].map((x,k)=>x-result.positions[b][k]))/rest;
  if(!Number.isFinite(ratio))throw Error("deformation overflow");
  maxStretch=Math.max(maxStretch,ratio);minStretch=Math.min(minStretch,ratio);
 }
 return {status:"complete",shell,influences:skin.influences,positions:result.positions,metrics:{vertices:shell.vertices.length,edges:edges.size,maxDisplacement,maxStretch,minStretch,checks:skin.checks+result.checks}};
}
