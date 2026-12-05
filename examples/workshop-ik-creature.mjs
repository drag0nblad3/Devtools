import {generateCreatureBodyPlan} from "../lib/creature-body-plan.mjs";
import {buildLimbMesh} from "../lib/limb-mesh.mjs";
import {computeSkinInfluences} from "../lib/skin-influences.mjs";
import {buildSkeletonRest} from "../lib/skeleton-rest.mjs";
import {sampleGaitCycle} from "../lib/gait-cycle.mjs";
import {solveTwoBonePose} from "../lib/two-bone-pose.mjs";
import {deformSkin} from "../lib/skin-deformation.mjs";
import {auditMeshDeformation} from "../lib/mesh-deformation-audit.mjs";
import {resolveBoneSockets} from "../lib/bone-socket-transforms.mjs";
import {exportSkinnedGLTF} from "../lib/skinned-gltf.mjs";

// Deterministic local foot-driven radial gait. Targets are local, not
// ground-locked; rest and posed hierarchy share identity local rest axes.
export function generateIKCreature({seed=17}={}){
 const plan=generateCreatureBodyPlan({seed,bodyHeight:1,variation:.06,rings:[{id:"legs",count:6,radius:.35,height:0,segments:[{length:.65,slope:-.18,radius:.09},{length:.8,slope:-1.25,radius:.065}]}]});
 const body=buildLimbMesh({rings:[{center:[0,.8,0],radius:.25},{center:[0,1,0],radius:.4},{center:[0,1.25,0],radius:.25}],segments:12}),positions=body.positions.slice(),indices=body.indices.slice(),influences=positions.map(()=>[{bone:"body",weight:1}]);
 for(const l of plan.limbs){const m=buildLimbMesh({rings:l.points.map((center,i)=>({center,radius:l.radii[i]})),segments:8}),offset=positions.length,skin=computeSkinInfluences({vertices:m.positions,bones:l.joints.map((id,i)=>({id,start:l.points[i],end:l.points[i+1]})),maxInfluences:2});positions.push(...m.positions);indices.push(...m.indices.map(f=>f.map(i=>i+offset)));influences.push(...skin.influences)}
 const rest=buildSkeletonRest({bones:plan.bones}),index=new Map(plan.bones.map((b,i)=>[b.id,i])),tracks=new Map(plan.limbs.flatMap(l=>l.joints.map(b=>[b,[]]))),metrics=[],identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const gaitLimbs=plan.limbs.map(l=>({id:l.id,rest:l.points.at(-1),offset:l.index%2*.5}));
 for(let k=0;k<=16;k++){const phase=k/16,gait=sampleGaitCycle({limbs:gaitLimbs,phase,stride:.18,lift:.1,stance:.6}),rotations=new Map(),solutions=[];let maxTargetError=0,clamped=0;
  for(let i=0;i<plan.limbs.length;i++){const l=plan.limbs[i],s=solveTwoBonePose({origin:l.points[0],restJoint:l.points[1],restEnd:l.points[2],target:gait.feet[i].position,pole:l.points[1]});rotations.set(l.joints[0],s.upper);rotations.set(l.joints[1],s.lower);solutions.push(s);if(s.clamped)clamped++;maxTargetError=Math.max(maxTargetError,s.error);tracks.get(l.joints[0]).push({time:phase,rotation:s.upper});tracks.get(l.joints[1]).push({time:phase,rotation:s.lower})}
  const pose=buildSkeletonRest({bones:plan.bones.map(b=>({...b,rotation:rotations.get(b.id)??[0,0,0,1]}))}),moved=deformSkin({positions,influences,joints:plan.bones.map((b,i)=>({id:b.id,pose:pose.matrices[i],inverseBind:rest.inverseBindMatrices[i]}))});
  const audit=auditMeshDeformation({rest:positions,posed:moved.positions,indices,minAreaRatio:.25,maxEdgeRatio:2});
  let fkError=0;for(let i=0;i<plan.limbs.length;i++){const l=plan.limbs[i],m=pose.matrices[index.get(l.joints[1])],d=l.points[2].map((v,k)=>v-l.points[1][k]),p=[0,1,2].map(k=>m[k]*d[0]+m[k+4]*d[1]+m[k+8]*d[2]+m[k+12]);fkError=Math.max(fkError,Math.hypot(...p.map((v,k)=>v-solutions[i].end[k])))}
  const local=identity.slice();local[13]=.05;const socket=resolveBoneSockets({joints:[{id:plan.limbs[0].joints[1],matrix:pose.matrices[index.get(plan.limbs[0].joints[1])]}],sockets:[{id:"equipment",bone:plan.limbs[0].joints[1],local}]});
  metrics.push({phase,support:gait.support,clamped,maxTargetError,fkError,ok:audit.ok,minAreaRatio:audit.minAreaRatio,maxEdgeRatio:audit.maxEdgeRatio,socket:socket.sockets[0].matrix.slice(12,15)});
 }
 const rig=exportSkinnedGLTF({positions,indices,influences,bones:plan.bones,name:"IKCreature",uri:"ik-creature.bin",animations:[{id:"walk",tracks:[...tracks].map(([bone,keys])=>({bone,keys}))}]});
 return {rig,metrics,summary:{limbs:plan.limbs.length,bones:plan.bones.length,vertices:positions.length,triangles:indices.length,poses:metrics.length,failedPoses:metrics.filter(m=>!m.ok).length,clamped:metrics.reduce((s,m)=>s+m.clamped,0),maxTargetError:Math.max(...metrics.map(m=>m.maxTargetError)),maxFKError:Math.max(...metrics.map(m=>m.fkError)),minAreaRatio:Math.min(...metrics.map(m=>m.minAreaRatio)),maxEdgeRatio:Math.max(...metrics.map(m=>m.maxEdgeRatio)),minimumSupport:Math.min(...metrics.map(m=>m.support)),binaryBytes:rig.binary.length}};
}
