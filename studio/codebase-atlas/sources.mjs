import {allowedSourcePath,buildDevelopmentIndex} from "../../lib/development-index.mjs";
export const LIMITS={maxFiles:500,maxChars:10000000,maxFileChars:524288};
export const sample=[
 {path:"src/main.ts",source:'import {turn} from "./combat.ts";\nimport {draw} from "./ui.ts";\nexport function play(){turn();draw();}'},
 {path:"src/combat.ts",source:'import {effects} from "./effects.ts";\nexport function turn(){effects();}'},
 {path:"src/effects.ts",source:'import {turn} from "./combat.ts";\nexport function effects(){}'},
 {path:"src/ui.ts",source:'import {turn} from "./combat.ts";\nexport function draw(){}'},
 {path:"tests/combat.test.ts",source:'import {turn} from "../src/combat.ts";\nexport function testTurn(){turn();}'},
 {path:"docs/design.md",source:'See [combat](../src/combat.ts) and [future](../src/ai.ts).'},
 {path:"src/legacy.ts",source:Array.from({length:520},(_,i)=>'export const value'+i+' = '+i+';').join("\n")}
];
export function sampleIndex(){return {...buildDevelopmentIndex({files:sample}),label:"Synthetic demo",revision:"demo-v1",dirty:false};}
function candidate(path){return allowedSourcePath(path);}
const rank=p=>/\.(?:md|json|toml|ya?ml)$/i.test(p)?1:0;
export async function collect(entries,read,{label,revision=null,complete=true,signal,onProgress=()=>{},buildIndex=buildDevelopmentIndex,previous=null}={}){
 const files=[], omitted=[], planned=[];let chars=0,reserved=0,done=0;
 const selected=entries.filter(e=>candidate(e.path)).sort((a,b)=>rank(a.path)-rank(b.path)||a.path.localeCompare(b.path));
 for(const e of selected){
  signal?.throwIfAborted();
  if(planned.length>=LIMITS.maxFiles||e.size>LIMITS.maxFileChars||reserved+e.size>LIMITS.maxChars){omitted.push({path:e.path,reason:"budget"});continue;}
  planned.push(e);reserved+=e.size;
 }
 // Small concurrent batches; deterministic admission and result order.
 for(let offset=0;offset<planned.length;offset+=6){
  signal?.throwIfAborted();
  const batch=await Promise.all(planned.slice(offset,offset+6).map(async e=>{
   try{return {e,source:await read(e,signal)};}
   catch(error){if(signal?.aborted)throw error;return {e,error};}
  }));
  for(const {e,source,error} of batch){
   if(error)omitted.push({path:e.path,reason:"unreadable"});
   else if(typeof source!=="string"||source.includes("\0"))omitted.push({path:e.path,reason:"non-text"});
   else if(source.length>LIMITS.maxFileChars||chars+source.length>LIMITS.maxChars)omitted.push({path:e.path,reason:"budget"});
   else {files.push({path:e.path,source});chars+=source.length;}
   onProgress(++done,planned.length);
  }
 }
 signal?.throwIfAborted();
 const index=await buildIndex({files,previous,...LIMITS});
 signal?.throwIfAborted();
 index.omitted.push(...omitted);index.complete=complete&&index.complete&&!omitted.length;
 return {...index,label,revision,dirty:null};
}
export function localIndex(fileList,options={}){
 const list=Array.from(fileList);
 const root=list[0]?.webkitRelativePath.split("/")[0];
 if(!root)throw Error("Choose a directory using the folder picker");
 const entries=list.map(file=>({path:file.webkitRelativePath.slice(root.length+1),size:file.size,file}));
 return collect(entries,e=>e.file.text(),{...options,label:root});
}
async function request(url,signal,asJson=true){
 const response=await fetch(url,{signal,credentials:"omit",referrerPolicy:"no-referrer"});
 if(!response.ok)throw Error("GitHub request failed: "+response.status);
 return asJson?response.json():response.text();
}
export async function githubIndex(repo,options={}){
 const name=repo.trim().replace(/^https:\/\/github\.com\//,"").replace(/\/$/,"");
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(name)||name.split("/").some(x=>x==="."||x===".."))throw Error("Enter owner/repository for a public GitHub repository");
 const api="https://api.github.com/repos/"+name, signal=options.signal;
 const meta=await request(api,signal);
 const commit=await request(api+"/commits/"+encodeURIComponent(meta.default_branch),signal);
 if(!/^[a-f0-9]{40}$/i.test(commit.sha)||!/^[a-f0-9]{40}$/i.test(commit.commit.tree.sha))throw Error("Invalid GitHub revision");
 const tree=await request(api+"/git/trees/"+commit.commit.tree.sha+"?recursive=1",signal);
 const entries=tree.tree.filter(e=>e.type==="blob"&&/^100[0-9]{3}$/.test(e.mode)&&Number.isFinite(e.size));
 const index=await collect(entries,(e,s)=>request("https://raw.githubusercontent.com/"+name+"/"+commit.sha+"/"+e.path.split("/").map(encodeURIComponent).join("/"),s,false),
 {...options,label:name,revision:commit.sha,complete:!tree.truncated});
 return {...index,dirty:false};
}
