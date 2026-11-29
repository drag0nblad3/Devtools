import {mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {buildDistrict,staticBatches} from "../lib/district.mjs";
import {extrude} from "../lib/extrude.mjs";
import {inspect,obj} from "../lib/geometry.mjs";
try{
 const [type,seed,destination,...extra]=process.argv.slice(2);
 if(!type||seed===undefined||!destination||extra.length)throw Error("Usage: district.mjs gatehouse|roofed_hall SEED NEW_DIRECTORY");
 const dir=resolve(destination);
 if(existsSync(dir))throw Error("Output directory already exists");
 const district=buildDistrict({type,seed:Number(seed)}),r=staticBatches(district,extrude,inspect);
 const content=[],manifest={schema:1,type,seed:district.seed,materials:district.materials,triangles:r.triangles,individual:[],batches:[]};
 for(const key of ["individual","batches"])for(const p of r[key]){
   const file=key+"_"+p.id+".obj";
   const report=inspect(p.mesh);
   if(!report.ok)throw Error("Invalid mesh "+file);
   content.push([file,obj(p.mesh,key+"_"+p.id,true)]);
   manifest[key].push({file,material:p.material,triangles:p.triangles,report});
 }
 mkdirSync(dir,{recursive:true});
 for(const [file,s] of content)writeFileSync(join(dir,file),s,{flag:"wx"});
 writeFileSync(join(dir,"district.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({type,individual:r.individual.length,batches:r.batches.length,triangles:r.triangles}));
}catch(e){console.error(e.message);process.exitCode=1;}
