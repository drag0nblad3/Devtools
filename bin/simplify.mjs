import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {buildMesh,inspect,obj} from "../lib/geometry.mjs";
import {sweep} from "../lib/sweep.mjs";
import {simplify} from "../lib/simplify.mjs";
try{
 const [source,target,dest,...extra]=process.argv.slice(2);
 if(!source||!target||!dest||extra.length)throw Error("Usage: simplify.mjs MESH_OR_RECIPE.json TARGET_TRIANGLES NEW_DIRECTORY");
 const dir=resolve(dest);
 if(existsSync(dir))throw Error("Output directory already exists");
 const spec=JSON.parse(readFileSync(source,"utf8"));
 const mesh=spec.vertices?spec:spec.path?sweep(spec):buildMesh(spec),before=inspect(mesh);
 if(!before.ok)throw Error("Input fails topology inspection");
 const {mesh:reduced,report}=simplify(mesh,{...spec.simplify,targetTriangles:Number(target)}),after=inspect(reduced);
 if(!after.ok)throw Error("Output fails topology inspection");
 const manifest={schema:1,assets:[{file:"original.obj",report:before},{file:"simplified.obj",report:after}],simplification:report};
 const outputs=[["original.obj",obj({...mesh,smooth:mesh.smooth??mesh.faces.map(()=>1)},"original")],["simplified.obj",obj(reduced,"simplified")],["manifest.json",JSON.stringify(manifest,null,2)+"\n"]];
 mkdirSync(dir,{recursive:true});
 for(const [file,content] of outputs)writeFileSync(join(dir,file),content,{flag:"wx"});
 console.log(JSON.stringify(report));
}catch(e){console.error(e.message);process.exitCode=1;}
