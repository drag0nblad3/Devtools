#!/usr/bin/env node
import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {batch,obj} from "../lib/geometry.mjs";
try {
 const [cmd,source,dest,...extra]=process.argv.slice(2);
 if(cmd!=="batch"||!source||!dest||extra.length)throw Error("Usage: geometry.mjs batch RECIPE.json NEW_OUTPUT_DIR");
 const spec=JSON.parse(readFileSync(source,"utf8"));
 const output=resolve(dest);
 if(existsSync(output))throw Error("Output directory already exists; choose a new path");
 const assets=batch(spec);
 const flat=new Map(spec.assets.map(a=>[a.id,a.flat===true]));
 // Serialize everything before writing, so validation failures leave no partial output.
 const records=assets.map(({mesh,...a})=>({a,content:obj(mesh,a.name,flat.get(a.asset))}));
 mkdirSync(output,{recursive:true});
 for(const {a,content} of records)writeFileSync(join(output,a.name+".obj"),content,{flag:"wx"});
 const manifest={schema:1,seed:spec.seed??1,assets:records.map(({a})=>({...a,file:a.name+".obj"}))};
 writeFileSync(join(output,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({output,count:records.length,triangles:records.reduce((n,r)=>n+r.a.report.triangles,0)}));
} catch(e){console.error(e.message);process.exitCode=1;}
