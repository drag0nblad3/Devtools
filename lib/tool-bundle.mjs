import {createHash} from "node:crypto";
import {readFileSync,lstatSync,realpathSync} from "node:fs";
import {join,posix} from "node:path";
import {safePath,packPlan} from "./pack-plan.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const allowed=p=>/^(?:lib\/[a-zA-Z0-9_./-]+\.mjs|godot-lab\/runtime\/[a-zA-Z0-9_./-]+\.gd)$/.test(p);
function read(root,path,optional=false){
 const parts=safePath(path).split("/");let p=root;
 for(let i=0;i<parts.length;i++){
  p=join(p,parts[i]);let s;
  try{s=lstatSync(p)}catch(e){if(optional&&e.code==="ENOENT")return null;throw e}
  if(s.isSymbolicLink()||(i===parts.length-1?!s.isFile():!s.isDirectory()))throw Error("unsafe bundle path "+path);
  if(i===parts.length-1&&s.size>2*1024*1024)throw Error("bundle file too large "+path)
 }
 return readFileSync(p)
}
// Heuristic literal reference discovery for this repository's conventions.
// Not a complete JS or GDScript parser; explicit additional roots cover dynamic references.
export function literalDependencies(path,text){
 if(!allowed(path))throw Error("unsupported tool path");
 const deps=new Set(),external=new Set();
 if(path.endsWith(".mjs")){
  const re=/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\bnew\s+URL\s*\(\s*)["']([^"'\r\n]+)["']/g;
  for(const m of text.matchAll(re)){
   const spec=m[1];if(spec.startsWith(".")){
    const p=posix.normalize(posix.join(posix.dirname(path),spec));safePath(p);
    if(!allowed(p))throw Error("unsupported relative dependency "+p);deps.add(p)
   }else if(!spec.startsWith("node:"))external.add(spec)
  }
 }else{
  for(const m of text.matchAll(/["']res:\/\/([^"'\r\n]+)["']/g)){
   const p="godot-lab/"+m[1];safePath(p);if(!allowed(p))throw Error("non-runtime resource dependency "+p);deps.add(p)
  }
 }
 return {dependencies:[...deps].sort(),external:[...external].sort()}
}
export function planToolBundle(root,roots,{name="devtools_runtime",destination=null}={}){
 if(!Array.isArray(roots)||!roots.length||roots.length>128)throw Error("invalid tool roots");
 root=realpathSync(root);const target=destination===null?null:realpathSync(destination);
 const todo=[...new Set(roots)],seen=new Map(),external=new Set();
 for(let i=0;i<todo.length;i++){
  const path=safePath(todo[i]);if(seen.has(path))continue;if(!allowed(path)||seen.size>=512)throw Error("invalid tool dependency "+path);
  const data=read(root,path),refs=literalDependencies(path,data.toString("utf8"));
  for(const d of refs.dependencies)if(!seen.has(d))todo.push(d);
  for(const d of refs.external)external.add(d);
  const targetPath=path.startsWith("godot-lab/")?path.slice("godot-lab/".length):path;
  const current=target===null?null:read(target,targetPath,true),hash=sha(data);
  seen.set(path,{source:path,target:targetPath,bytes:data.length,sha256:hash,status:target===null?"uninspected":current===null?"missing":sha(current)===hash?"identical":"different",dependencies:refs.dependencies})
 }
 const rows=[...seen.values()].sort((a,b)=>a.target<b.target?-1:1),recipe=packPlan({name,files:rows.map(({source,target})=>({source,target}))});
 return {roots:[...new Set(roots)].sort(),files:rows,external:[...external].sort(),bytes:rows.reduce((s,f)=>s+f.bytes,0),recipe}
}
