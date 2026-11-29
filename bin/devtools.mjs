#!/usr/bin/env node
import {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {plan,assess,renderRows,compare,voxelRows} from "../lib/core.mjs";
const [cmd,...args]=process.argv.slice(2);
const read=p=>readFileSync(p,"utf8");
const print=v=>console.log(JSON.stringify(v,null,2));
function single(path){
 const rows=renderRows(read(path));
 if(rows.length!==1)throw Error("Expected exactly one render_stats row per log");
 return rows[0];
}
function check(path,exe="godot"){
 const root=resolve(path);
 const config=read(join(root,"project.godot"));
 const name=config.match(/^config\/name="([^"]+)"\s*$/m)?.[1];
 const steps=plan(name);
 for(const step of steps)if(step.requiredFile&&!existsSync(join(root,step.requiredFile)))throw Error("Missing "+step.requiredFile);
 const dir=mkdtempSync(join(tmpdir(),"devtools-"));
 const env={...process.env};
 // Godot uses XDG directories on Linux; isolate generated saves and settings.
 if(process.platform==="linux")for(const k of ["XDG_DATA_HOME","XDG_CONFIG_HOME","XDG_CACHE_HOME"]){env[k]=join(dir,k);mkdirSync(env[k]);}
 const results=[];
 for(const step of steps){
  const start=Date.now();
  const p=spawnSync(exe,["--path",root,...step.args],{cwd:root,env,encoding:"utf8",timeout:step.timeout,maxBuffer:64*1024*1024,windowsHide:true});
  const log=(p.stdout??"")+"\n"+(p.stderr??"");
  const file=join(dir,step.id+".log");
  writeFileSync(file,log);
  const result={id:step.id,ms:Date.now()-start,log:file,...assess(step,log,p.status,Boolean(p.error)||Boolean(p.signal)),failure:p.error?.message??p.signal??null};
  results.push(result);
  if(!result.ok)break;
 }
 const ok=results.length===steps.length&&results.every(r=>r.ok);
 print({project:name,ok,logs:dir,results});
 if(!ok)process.exitCode=1;
}
try{
 if(cmd==="check"&&args.length>=1&&args.length<=2)check(...args);
 else if(cmd==="plan"&&args.length===1)print(plan(args[0]));
 else if(cmd==="render"&&args.length===1)print(renderRows(read(args[0])));
 else if(cmd==="compare-render"&&args.length===3&&args[2].trim())print({case:args[2],metrics:compare(single(args[0]),single(args[1])),note:"Primitive count rounded to thousands by source; CPU time not compared."});
 else if(cmd==="voxels"&&args.length===1)print(voxelRows(read(args[0])));
 else throw Error("Usage: devtools.mjs plan PROJECT | check PROJECT_PATH [GODOT] | render LOG | compare-render BEFORE AFTER CASE | voxels LOG");
}catch(e){console.error(e.message);process.exitCode=2;}
