import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {assembly} from "../lib/assembly.mjs";
import {sweep} from "../lib/sweep.mjs";
import {buildMesh,inspect,obj} from "../lib/geometry.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: assembly.mjs RECIPE.json NEW_OUTPUT_DIR");
 const dir=resolve(dest);
 if(existsSync(dir))throw Error("Output directory already exists");
 const {manifest,meshes}=assembly(JSON.parse(readFileSync(source,"utf8")),(g,n)=>g.path?sweep(g,n):buildMesh(g,n),inspect);
 const outputs=meshes.map(m=>[m.name+".obj",obj(m.mesh,m.name,m.flat)]);
 mkdirSync(dir,{recursive:true});
 for(const [name,data] of outputs)writeFileSync(join(dir,name),data,{flag:"wx"});
 writeFileSync(join(dir,"assembly.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({parts:manifest.parts.length,meshes:meshes.length,triangles:manifest.triangleCount}));
}catch(e){console.error(e.message);process.exitCode=1;}
