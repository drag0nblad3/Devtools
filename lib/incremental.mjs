import {createHash} from "node:crypto";
import {lstatSync,readFileSync,readdirSync,realpathSync,mkdirSync,writeFileSync,renameSync,rmSync,existsSync,mkdtempSync} from "node:fs";
import {join,resolve,dirname,relative,isAbsolute} from "node:path";
import {spawnSync} from "node:child_process";
import {safePath} from "./pack-plan.mjs";
const hash=b=>createHash("sha256").update(b).digest("hex");
const MAX_BYTES=128*1024*1024, MAX_FILES=4096;
function inside(root,path){
 const p=relative(root,path);
 return p!==""&&p!==".."&&!p.startsWith("../")&&!p.startsWith("..\\")&&!isAbsolute(p);
}
function contained(root,path){
 let p=root;for(const part of safePath(path).split("/")){p=join(p,part);const st=lstatSync(p);if(st.isSymbolicLink())throw Error("symlink refused: "+path);}
 if(!inside(root,realpathSync(p)))throw Error("outside root");
 return p;
}
function inventory(root){
 const files=[];let total=0;const stack=[["",root]];
 while(stack.length){
  const [prefix,dir]=stack.pop();
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   const rel=prefix?prefix+"/"+entry.name:entry.name;safePath(rel);
   const p=join(dir,entry.name);
   if(entry.isSymbolicLink())throw Error("symlink in output");
   if(entry.isDirectory()){stack.push([rel,p]);continue}
   if(!entry.isFile())throw Error("nonregular output");
   const size=lstatSync(p).size;total+=size;
   if(total>MAX_BYTES||files.length>=MAX_FILES)throw Error("artifact exceeds limits");
   files.push({path:rel,bytes:size,sha256:hash(readFileSync(p))});
  }
 }
 if(!files.length)throw Error("no output");
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
const generators={
 geometry:{script:"bin/geometry.mjs",args:["batch"],deps:["lib/geometry.mjs"]},
 assembly:{script:"bin/assembly.mjs",args:[],deps:["lib/geometry.mjs","lib/assembly.mjs","lib/sweep.mjs"]},
 textures:{script:"bin/textures.mjs",args:[],deps:["lib/texture.mjs","lib/png.mjs"]},
 terrain:{script:"bin/terrain.mjs",args:[],deps:["lib/terrain.mjs"]},
 audio:{script:"bin/audio.mjs",args:[],deps:["lib/audio.mjs","lib/wav.mjs"]},
 animation:{script:"bin/animation.mjs",args:[],deps:["lib/animation.mjs"]}
};
// This cache intentionally accepts only known local generator commands; recipes are data.
export function buildAsset(toolRoot,sourceRoot,cacheRoot,{generator,recipe},run=spawnSync){
 toolRoot=realpathSync(toolRoot);sourceRoot=realpathSync(sourceRoot);
 if(!Object.hasOwn(generators,generator))throw Error("unknown generator");
 const g=generators[generator],source=contained(sourceRoot,recipe);
 if(!lstatSync(source).isFile()||lstatSync(source).size>2*1024*1024)throw Error("invalid recipe");
 const dependencies=[g.script,...g.deps,"lib/incremental.mjs"];
 const key=hash(JSON.stringify({schema:1,generator,node:process.version,platform:process.platform,arch:process.arch,recipe:hash(readFileSync(source)),deps:dependencies.map(p=>[p,hash(readFileSync(contained(toolRoot,p)))])}));
 mkdirSync(cacheRoot,{recursive:true});const root=realpathSync(cacheRoot),destination=join(root,key);
 const verify=()=>{
   const st=lstatSync(destination);if(!st.isDirectory()||st.isSymbolicLink())throw Error("invalid cache entry");
   const data=join(destination,"data"),stamp=join(destination,"stamp.json");
   for(const p of [data,stamp])if(lstatSync(p).isSymbolicLink())throw Error("invalid cache link");
   const m=JSON.parse(readFileSync(stamp,"utf8")),files=inventory(data);
   if(m.schema!==1||m.key!==key||JSON.stringify(files)!==JSON.stringify(m.files))throw Error("cache verification failed; remove this entry explicitly");
   return {key,directory:data,files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0)};
 };
 if(existsSync(destination))return {...verify(),cache:"hit"};
 const tmp=mkdtempSync(join(root,"work-"));
 try{
   const result=run(process.execPath,[join(toolRoot,g.script),...g.args,source,join(tmp,"data")],{cwd:toolRoot,encoding:"utf8",timeout:120000,maxBuffer:1024*1024});
   if(result.status!==0||result.error)throw Error("generation failed: "+String(result.stderr??result.error??result.status).slice(-2000));
   const files=inventory(join(tmp,"data"));
   writeFileSync(join(tmp,"stamp.json"),JSON.stringify({schema:1,key,files},null,2)+"\n",{flag:"wx"});
   // Publish only after successful generation and inventory. Another concurrent builder can win.
   try{renameSync(tmp,destination)}catch(e){if(!existsSync(destination))throw e;}
   return {...verify(),cache:"miss"};
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
