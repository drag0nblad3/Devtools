import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {terrainChunk,terrainOBJ,scatterChunk} from "../lib/terrain.mjs";
try{
 const [source,dest,...extra]=process.argv.slice(2);
 if(!source||!dest||extra.length)throw Error("Usage: terrain.mjs RECIPE.json NEW_DIRECTORY");
 const dir=resolve(dest),spec=JSON.parse(readFileSync(source,"utf8"));
 if(existsSync(dir)||!Array.isArray(spec.chunks)||!spec.chunks.length||spec.chunks.length>16)throw Error("invalid directory or chunks");
 const seen=new Set(),manifest={schema:1,chunks:[]},outputs=[];
 for(const pair of spec.chunks){
   if(!Array.isArray(pair)||pair.length!==2||seen.has(pair.join(":")))throw Error("invalid or duplicate chunk");seen.add(pair.join(":"));
   const [x,z]=pair,m=terrainChunk(x,z,spec.terrain),id=("terrain_"+x+"_"+z).replace(/-/g,"n"),file=id+".obj";
   const scatter=scatterChunk(x,z,spec.terrain,spec.scatter??{});
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const v of m.vertices)for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}
   outputs.push([file,terrainOBJ(m,id)]);
   manifest.chunks.push({file,chunk:pair,triangles:m.faces.length,min,max,scatter});
 }
 mkdirSync(dir,{recursive:true});
 for(const [file,data] of outputs)writeFileSync(join(dir,file),data,{flag:"wx"});
 writeFileSync(join(dir,"terrain.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({chunks:manifest.chunks.length,triangles:manifest.chunks.reduce((n,c)=>n+c.triangles,0),placements:manifest.chunks.reduce((n,c)=>n+c.scatter.length,0)}));
}catch(e){console.error(e.message);process.exitCode=1;}
