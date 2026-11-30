import {buildLimbMesh} from "../lib/limb-mesh.mjs";
import {assembleCharacterMesh} from "../lib/character-mesh-assembly.mjs";
import {computeVertexNormals} from "../lib/mesh-vertex-normals.mjs";
import {layoutTriangleUVs} from "../lib/triangle-uv-layout.mjs";
import {bakeChartMaterials} from "../lib/chart-material-bake.mjs";
import {exportSkinnedGLTF} from "../lib/skinned-gltf.mjs";

// Original stylized segmented figure, explicit authoring proportions and
// shared skeleton. Separate parts are not welded or anatomically generated.
export function generateWorkshopCharacter(){
 const bones=[{id:"body",parent:null,translation:[0,0,0]},{id:"head",parent:"body",translation:[0,1.05,0]},{id:"left",parent:"body",translation:[-.48,.85,0]},{id:"right",parent:"body",translation:[.48,.85,0]}];
 const specs=[{id:"body",translation:[0,0,0],rings:[{center:[0,0,0],radius:.27},{center:[0,.5,0],radius:.43},{center:[0,1,0],radius:.32}],color:[54,112,145]},
 {id:"head",translation:[0,1.05,0],rings:[{center:[0,0,0],radius:.19},{center:[0,.25,0],radius:.29},{center:[0,.49,0],radius:.15}],color:[202,164,118]},
 {id:"left",translation:[-.48,.85,0],rings:[{center:[0,0,0],radius:.14},{center:[-.14,-.38,0],radius:.12},{center:[-.2,-.72,0],radius:.09}],color:[117,149,169]},
 {id:"right",translation:[.48,.85,0],rings:[{center:[0,0,0],radius:.14},{center:[.14,-.38,0],radius:.12},{center:[.2,-.72,0],radius:.09}],color:[117,149,169]}];
 const parts=specs.map(s=>{const mesh=buildLimbMesh({rings:s.rings,segments:8});return {...mesh,id:s.id,translation:s.translation,scale:1,boneMap:{local:s.id},influences:mesh.positions.map(()=>[{bone:"local",weight:1}])}});
 const a=assembleCharacterMesh({parts,bones});if(a.status!=="complete")throw Error("assembly failed");const normals=computeVertexNormals(a.mesh);
 const uv=layoutTriangleUVs({...a.mesh,normals,chartSize:16,padding:2});if(uv.status!=="complete")throw Error("UV budget");
 const charts=uv.charts.map(c=>({...c,material:a.mesh.ranges.find(p=>c.face>=p.triangleStart&&c.face<p.triangleStart+p.triangleCount).id}));
 const atlas=bakeChartMaterials({width:uv.width,height:uv.height,charts,materials:specs.map(s=>({id:s.id,color:s.color})),padding:2});
 const rig=exportSkinnedGLTF({...uv.mesh,bones,uri:"character.bin",name:"WorkshopCharacter",material:{color:[1,1,1,1],roughness:.8,metallic:0,texture:"character.png"},animations:[{id:"gesture",tracks:[{bone:"right",keys:[{time:0,rotation:[0,0,0,1]},{time:.5,rotation:[0,0,Math.sin(Math.PI/6),Math.cos(Math.PI/6)]},{time:1,rotation:[0,0,0,1]}]}]}]});
 return {rig,atlas,summary:{parts:parts.length,sourceVertices:a.mesh.positions.length,triangles:a.mesh.indices.length,uvVertices:uv.mesh.positions.length,bones:bones.length,width:atlas.width,height:atlas.height,covered:atlas.covered,binaryBytes:rig.binary.length}};
}
