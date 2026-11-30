import {execFileSync} from "node:child_process";
import {readFileSync,lstatSync,realpathSync,writeFileSync} from "node:fs";
import {resolve,join,relative} from "node:path";
import {allowedSourcePath,buildDevelopmentIndex,selectDevelopmentContext,analyzeDevelopmentIndex} from "../lib/development-index.mjs";
// Explicit local git checkout only. Never scan untracked credentials or follow symlinks.
try{
 const [command,rootArg,arg="",extra=""] = process.argv.slice(2);
 if(!rootArg||!["build","query","impact","audit"].includes(command))throw Error("Usage: development-index.mjs build ROOT INDEX | query INDEX QUERY [MAX_CHARS] | impact INDEX CHANGED_JSON | audit INDEX");
 if(command==="build"){
  if(!arg)throw Error("output path required");const root=realpathSync(rootArg),tracked=execFileSync("git",["-C",root,"ls-files","-z"],{encoding:"utf8",maxBuffer:16*1024*1024}).split("\0").filter(Boolean),files=[],omitted=[];let chars=0;
  const revision=execFileSync("git",["-C",root,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
  const dirty=execFileSync("git",["-C",root,"status","--porcelain","--untracked-files=no"],{encoding:"utf8",maxBuffer:16*1024*1024}).length>0;
  for(const path of tracked.sort()){if(!allowedSourcePath(path))continue;try{let p=root;for(const part of path.split("/")){p=join(p,part);if(lstatSync(p).isSymbolicLink())throw Error("symlink")}if(!lstatSync(p).isFile()||lstatSync(p).size>524288||chars+lstatSync(p).size>80000000||files.length>=20000){omitted.push({path,reason:"budget"});continue}const source=readFileSync(p,"utf8");chars+=source.length;files.push({path,source})}catch{omitted.push({path,reason:"unreadable"})}}
  const index=buildDevelopmentIndex({files});index.omitted.push(...omitted);index.complete=index.complete&&!omitted.length;index.revision=revision;index.dirty=dirty;
  const dest=resolve(arg),rel=relative(root,dest);if(tracked.includes(rel.replaceAll("\\","/")))throw Error("refusing to overwrite tracked file");writeFileSync(dest,JSON.stringify(index),{flag:"wx"});console.log(JSON.stringify({revision,dirty,indexed:index.files.length,omitted:index.omitted.length,chars:index.chars,complete:index.complete,output:dest}));
 }else{
  const index=JSON.parse(readFileSync(rootArg,"utf8"));let result;
  if(command==="query")result=selectDevelopmentContext({index,query:arg,maxChars:extra?Number(extra):12000});
  else if(command==="impact")result=analyzeDevelopmentIndex({index,changed:JSON.parse(arg)});
  else result=analyzeDevelopmentIndex({index});
  console.log(JSON.stringify(result));
 }
}catch(e){console.error(e.message);process.exitCode=1}
