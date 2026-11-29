import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {branchTree} from "../lib/branching.mjs";
import {obj} from "../lib/geometry.mjs";
import {addOBJUV} from "../lib/uv.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: branching.mjs RECIPE.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir))throw Error("output directory exists");
 const tree=branchTree(spec),manifest={schema:1,seed:tree.seed,triangles:tree.triangles,branches:[],tips:tree.tips},out=[];
 for(const b of tree.branches){const file=b.id+".obj";out.push([file,addOBJUV(obj(b.mesh,b.id),b.mesh,spec.uvScale??1)]);manifest.branches.push({id:b.id,parent:b.parent,level:b.level,file,report:b.report});}
 mkdirSync(dir,{recursive:true});
 for(const [f,s] of out)writeFileSync(join(dir,f),s,{flag:"wx"});
 writeFileSync(join(dir,"branches.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({branches:manifest.branches.length,tips:manifest.tips.length,triangles:manifest.triangles}));
}catch(e){console.error(e.message);process.exitCode=1;}
