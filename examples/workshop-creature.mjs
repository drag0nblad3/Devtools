import {generateCreatureBodyPlan} from "../lib/creature-body-plan.mjs";
import {buildLimbMesh} from "../lib/limb-mesh.mjs";
import {computeSkinInfluences} from "../lib/skin-influences.mjs";
import {buildSkeletonRest} from "../lib/skeleton-rest.mjs";
import {deformSkin} from "../lib/skin-deformation.mjs";
import {auditMeshDeformation} from "../lib/mesh-deformation-audit.mjs";
import {auditMeshTopology} from "../lib/asset-topology-audit.mjs";
import {sampleGaitCycle} from "../lib/gait-cycle.mjs";
import {exportSkinnedGLTF} from "../lib/skinned-gltf.mjs";

// Original six-legged radial creature. Local gait targets and authored
// periodic limb rotations are separate diagnostics, not IK-driven feet.
export function generateWorkshopCreature({seed=17}={}){
 const plan=generateCreatureBodyPlan({seed,bodyHeight:1,variation:.08,rings:[{id:"legs",count:6,radius:.35,height:0,segments:[{length:.55,slope:-.35,radius:.085},{length:.95,slope:-1.15,radius:.065}]}]});
 const core=buildLimbMesh({rings:[{center:[0,.85,0],radius:.27},{center:[0,1,0],radius:.4},{center:[0,1.25,0],radius:.23}],segments:12});
 const positions=core.positions.slice(),indices=core.indices.slice(),influences=positions.map(()=>[{bone:"body",weight:1}]);
 for(const limb of plan.limbs){const mesh=buildLimbMesh({rings:limb.points.map((center,i)=>({center,radius:limb.radii[i]})),segments:8}),offset=positions.length;const skin=computeSkinInfluences({vertices:mesh.positions,bones:limb.joints.map((id,i)=>({id,start:limb.points[i],end:limb.points[i+1]})),maxInfluences:2});positions.push(...mesh.positions);indices.push(...mesh.indices.map(f=>f.map(i=>i+offset)));influences.push(...skin.influences)}
 const topology=auditMeshTopology({positions,indices,requireClosed:true}),rest=buildSkeletonRest({bones:plan.bones});
 const q=(angle,axis)=>[axis[0]*Math.sin(angle/2),axis[1]*Math.sin(angle/2),axis[2]*Math.sin(angle/2),Math.cos(angle/2)];
 const rotation=(limb,i,phase)=>{const p=phase+(limb.index%2)*.5,theta=(i===0?.22:.35)*Math.sin(p*2*Math.PI),axis=[-Math.sin(limb.angle),0,Math.cos(limb.angle)];return q(theta,axis)};
 const tracks=plan.limbs.flatMap(l=>l.joints.map((bone,i)=>({bone,keys:Array.from({length:9},(_,k)=>({time:k/8,rotation:rotation(l,i,k/8)}))})));
 const gaitLimbs=plan.limbs.map(l=>({id:l.id,rest:l.points.at(-1),offset:(l.index%2)*.5})),gait=[],deformation=[];
 for(let k=0;k<=16;k++){const phase=k/16;gait.push(sampleGaitCycle({limbs:gaitLimbs,phase,stride:.4,lift:.16,stance:.6}).support);const poses=new Map(plan.limbs.flatMap(l=>l.joints.map((id,i)=>[id,rotation(l,i,phase)]))),pose=buildSkeletonRest({bones:plan.bones.map(b=>({...b,rotation:poses.get(b.id)??[0,0,0,1]}))});const moved=deformSkin({positions,influences,joints:plan.bones.map((b,i)=>({id:b.id,pose:pose.matrices[i],inverseBind:rest.inverseBindMatrices[i]}))});const check=auditMeshDeformation({rest:positions,posed:moved.positions,indices,minAreaRatio:.3,maxEdgeRatio:1.8});deformation.push({phase,ok:check.ok,minAreaRatio:check.minAreaRatio,maxEdgeRatio:check.maxEdgeRatio,issues:check.issues.length})}
 const rig=exportSkinnedGLTF({positions,indices,influences,bones:plan.bones,uri:"creature.bin",name:"RadialCreature",animations:[{id:"cycle",tracks}]});
 return {rig,summary:{limbs:plan.limbs.length,bones:plan.bones.length,vertices:positions.length,triangles:indices.length,topologyOk:topology.ok,poses:deformation.length,failedPoses:deformation.filter(d=>!d.ok).length,minAreaRatio:Math.min(...deformation.map(d=>d.minAreaRatio)),maxEdgeRatio:Math.max(...deformation.map(d=>d.maxEdgeRatio)),minimumSupport:Math.min(...gait),binaryBytes:rig.binary.length},deformation,gait};
}
