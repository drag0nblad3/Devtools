import {realpathSync,statSync,existsSync,mkdtempSync,mkdirSync,writeFileSync} from "node:fs";
import {join,resolve,relative,isAbsolute} from "node:path";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {assess} from "./core.mjs";
const safeId=s=>typeof s==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(s);
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
function contained(root,path){const rel=relative(root,path);return rel!==""&&!isAbsolute(rel)&&rel!==".."&&!rel.startsWith("../")&&!rel.startsWith("..\\")}
export function validateScenePlan(root,manifest){
 root=realpathSync(root);
 if(!existsSync(join(root,"project.godot"))||!manifest||manifest.version!==1||!Array.isArray(manifest.cases)||!manifest.cases.length||manifest.cases.length>128)throw Error("invalid scene regression plan");
 const ids=new Set();
 return manifest.cases.map(c=>{
  if(!c||!safeId(c.id)||ids.has(c.id)||typeof c.script!=="string"||!c.script.endsWith(".gd")||isAbsolute(c.script)||typeof c.marker!=="string"||!c.marker.trim()||c.marker.length>160||/[\r\n]/.test(c.marker)||!int(c.timeoutMs??30000,100,180000)||!int(c.minimum??1,1,10000))throw Error("invalid scene regression case");
  const script=realpathSync(resolve(root,c.script));
  if(!contained(root,script)||!statSync(script).isFile())throw Error("script must be inside project");
  ids.add(c.id);
  return {id:c.id,script:relative(root,script),marker:c.marker,minimum:c.minimum??1,timeout:c.timeoutMs??30000}
 })
}
// Trusted consumer scripts, local execution, no shell. Injected runner is for tests.
export function runSceneRegression(root,manifest,{godot="godot",run=spawnSync}={}){
 root=realpathSync(root);const cases=validateScenePlan(root,manifest);
 if(typeof godot!=="string"||!godot||typeof run!=="function")throw Error("invalid engine");
 const logs=mkdtempSync(join(tmpdir(),"devtools-scene-")),results=[];
 for(const c of cases){
  const dir=join(logs,c.id);mkdirSync(dir);
  const env={...process.env};
  if(process.platform==="linux")for(const key of ["XDG_DATA_HOME","XDG_CONFIG_HOME","XDG_CACHE_HOME"]){env[key]=join(dir,key);mkdirSync(env[key])}
  const p=run(godot,["--headless","--path",root,"-s",c.script],{cwd:root,env,encoding:"utf8",timeout:c.timeout,maxBuffer:16*1024*1024,windowsHide:true});
  const log=(p.stdout??"")+"\n"+(p.stderr??""),path=join(dir,"engine.log");
  writeFileSync(path,log);
  const a=assess(c,log,p.status,Boolean(p.error)||Boolean(p.signal));
  // A scene regression deliberately rejects every error line, including
  // resource leak errors that the legacy project runner tolerates.
  const strictErrors=log.split(/\r?\n/).filter(l=>/SCRIPT ERROR|Parse Error|^\s*ERROR\b/.test(l));
  const ok=a.ok&&strictErrors.length===0;
  results.push({id:c.id,...a,ok,errors:strictErrors.slice(0,10),log:path,failure:p.error?.message??p.signal??null,...(!ok?{tail:log.slice(-4000)}:{})});
 }
 return {ok:results.every(x=>x.ok),logs,results,isolatedUserData:process.platform==="linux"}
}
