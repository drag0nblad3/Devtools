import {readFileSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {buildAsset} from "../lib/incremental.mjs";
try{
 const [root,cache,plan,...extra]=process.argv.slice(2);
 if(!root||!cache||!plan||extra.length)throw Error("Usage: asset-cache.mjs SOURCE_ROOT CACHE_ROOT PLAN.json");
 const spec=JSON.parse(readFileSync(plan,"utf8"));
 if(!Array.isArray(spec.jobs)||!spec.jobs.length||spec.jobs.length>64)throw Error("invalid jobs");
 const toolRoot=resolve(dirname(fileURLToPath(import.meta.url)),"..");
 const out=spec.jobs.map(j=>({generator:j.generator,recipe:j.recipe,...buildAsset(toolRoot,root,cache,j)}));
 console.log(JSON.stringify({jobs:out,hits:out.filter(x=>x.cache==="hit").length,misses:out.filter(x=>x.cache==="miss").length},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
