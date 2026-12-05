import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {buildWearableShell} from "../lib/wearable-shell-geometry.mjs";
import {blendJointWeights} from "../lib/joint-influence-weights.mjs";
export function createWearableFixture(){
 const shell=buildWearableShell({rings:[{y:0,radiusX:.42,radiusZ:.30},{y:.55,radiusX:.34,radiusZ:.25},{y:1.1,radiusX:.46,radiusZ:.31}],segments:24,clearance:.035});
 const skin=blendJointWeights({vertices:shell.vertices,joints:[{bone:0,position:[0,0,0],radius:1.1},{bone:1,position:[0,1.1,0],radius:1.1}]});
 if(shell.status!=="complete"||skin.status!=="complete")throw Error("wearable generation failed");
 return {version:1,vertices:shell.vertices,normals:shell.normals,uvs:shell.uvs,indices:shell.indices,bones:skin.weights.flatMap(w=>w.bones),weights:skin.weights.flatMap(w=>w.weights)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==3)throw Error("usage: node examples/advanced-wearable.mjs output.json");
 writeFileSync(process.argv[2],JSON.stringify(createWearableFixture()));
}
