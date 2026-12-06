import {execFileSync} from "node:child_process";
import {readFileSync,lstatSync,realpathSync} from "node:fs";
import {join} from "node:path";
import {allowedSourcePath} from "../lib/development-index.mjs";
import {recommendToolkitAdoption} from "../lib/toolkit-adoption-advisor.mjs";
try{
 const [rootArg,mode,...needs]=process.argv.slice(2);if(!rootArg||!mode||!needs.length)throw Error("Usage: adoption-advisor.mjs CONSUMER_ROOT reference|native|both 'need' ...");
 const root=realpathSync(rootArg),tracked=execFileSync("git",["-C",root,"ls-files","-z"],{encoding:"utf8",maxBuffer:16*1024*1024}).split("\0").filter(Boolean),files=[],omitted=[];let chars=0;
 for(const path of tracked.sort()){if(!allowedSourcePath(path))continue;try{let p=root;for(const part of path.split("/")){p=join(p,part);if(lstatSync(p).isSymbolicLink())throw Error("symlink")}const st=lstatSync(p);if(!st.isFile()||st.size>524288||chars+st.size>80000000||files.length>=20000){omitted.push(path);continue}const source=readFileSync(p,"utf8");chars+=source.length;files.push({path,source})}catch{omitted.push(path)}}
 const revision=execFileSync("git",["-C",root,"rev-parse","HEAD"],{encoding:"utf8"}).trim(),dirty=execFileSync("git",["-C",root,"status","--porcelain","--untracked-files=no"],{encoding:"utf8",maxBuffer:16*1024*1024}).length>0;
 const result=recommendToolkitAdoption({files,needs,mode});console.log(JSON.stringify({...result,revision,dirty,indexComplete:result.indexComplete&&!omitted.length,omittedFiles:omitted},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
