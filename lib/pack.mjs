import {readFileSync,writeFileSync,mkdirSync,lstatSync,realpathSync,readdirSync,existsSync} from "node:fs";
import {resolve,join,dirname,relative,isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {safePath,packPlan} from "./pack-plan.mjs";
const limit=128*1024*1024;
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
function readSafe(root,path){
 const parts=safePath(path).split("/");
 let p=root;
 for(let i=0;i<parts.length;i++){
   p=join(p,parts[i]);const info=lstatSync(p);
   if(info.isSymbolicLink()||(i===parts.length-1?!info.isFile():!info.isDirectory()))throw Error("not a regular contained file: "+path);
   if(i===parts.length-1&&info.size>limit)throw Error("file too large: "+path);
 }
 const rel=relative(root,realpathSync(p));
 if(rel===".."||rel.startsWith("../")||rel.startsWith("..\\")||isAbsolute(rel))throw Error("source outside root");
 return readFileSync(p);
}
export function createPack(root,spec,destination){
 root=realpathSync(root);const dir=resolve(destination);
 if(existsSync(dir))throw Error("destination must be new");
 const plan=packPlan(spec),manifest={schema:1,name:plan.name,files:[]},outputs=[];
 let total=0;
 for(const f of plan.files){
   const bytes=readSafe(root,f.source);total+=bytes.length;if(total>limit)throw Error("pack exceeds 128 MiB");
   manifest.files.push({path:f.target,bytes:bytes.length,sha256:hash(bytes)});outputs.push([f.target,bytes]);
 }
 mkdirSync(dirname(dir),{recursive:true});mkdirSync(dir);
 for(const [path,bytes] of outputs){const p=join(dir,path);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,bytes,{flag:"wx"});}
 writeFileSync(join(dir,"pack.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 return verifyPack(dir);
}
export function verifyPack(directory){
 const root=realpathSync(directory),m=JSON.parse(readSafe(root,"pack.json").toString("utf8"));
 if(m.schema!==1||!Array.isArray(m.files))throw Error("invalid manifest");
 const plan=packPlan({name:m.name,files:m.files.map(f=>({source:f.path,target:f.path}))});
 const expected=new Set(["pack.json"]),actual=[],dirs=[["",root]];
 let total=0;
 for(const f of m.files){
   if(!Number.isSafeInteger(f.bytes)||f.bytes<0||typeof f.sha256!=="string"||! /^[0-9a-f]{64}$/.test(f.sha256))throw Error("invalid manifest entry");
   const b=readSafe(root,f.path);total+=b.length;if(total>limit||b.length!==f.bytes||hash(b)!==f.sha256)throw Error("hash or size mismatch: "+f.path);expected.add(f.path);
 }
 while(dirs.length){
   const [prefix,path]=dirs.pop();
   for(const item of readdirSync(path,{withFileTypes:true})){
     const rel=prefix?prefix+"/"+item.name:item.name;safePath(rel);
     if(item.isSymbolicLink())throw Error("symlink in pack: "+rel);
     if(item.isDirectory())dirs.push([rel,join(path,item.name)]);
     else if(item.isFile())actual.push(rel);else throw Error("unexpected file type: "+rel);
   }
 }
 if(actual.length!==expected.size||actual.some(p=>!expected.has(p)))throw Error("unexpected or missing pack files");
 return {ok:true,name:plan.name,files:m.files.length,bytes:total};
}
