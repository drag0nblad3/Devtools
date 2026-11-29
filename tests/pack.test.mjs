import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {safePath,packPlan} from "../lib/pack-plan.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
test("safe path",()=>assert.ok((()=>safePath("meshes/a.obj")==="meshes/a.obj")()));
test("reject traversal",()=>assert.ok((()=>["../a","a/../b","/a","a\\b","a//b","a/.hidden","C:/a","aux.txt","a/"].every(p=>{try{safePath(p);return false}catch{return true}}))()));
test("deterministic target sorting",()=>assert.ok((()=>packPlan({name:"kit",files:[{source:"b"},{source:"a"}]}).files[0].target==="a")()));
test("reject duplicate case",()=>assert.ok((()=>{try{packPlan({name:"kit",files:[{source:"a",target:"X.obj"},{source:"b",target:"x.obj"}]});return false}catch{return true}})()));
test("reject ambiguous directory case",()=>assert.ok((()=>{try{packPlan({name:"kit",files:[{source:"a",target:"X/a"},{source:"b",target:"x/b"}]});return false}catch{return true}})()));
test("reject path prefix file",()=>assert.ok((()=>{try{packPlan({name:"kit",files:[{source:"a",target:"a"},{source:"b",target:"a/b"}]});return false}catch{return true}})()));
test("reject manifest collision",()=>assert.ok((()=>{try{packPlan({name:"kit",files:[{source:"a",target:"Pack.json"}]});return false}catch{return true}})()));
test("copy, deterministic manifest, tamper and extra-file checks",()=>{
 const root=mkdtempSync(join(tmpdir(),"devtools-pack-"));
 try{
   const src=join(root,"src");mkdirSync(src);writeFileSync(join(src,"a"),"abc");
   const spec={name:"kit",files:[{source:"a",target:"dir/a"}]};
   const a=join(root,"a"),b=join(root,"b");assert.equal(createPack(src,spec,a).files,1);createPack(src,spec,b);
   assert.deepEqual(readFileSync(join(a,"pack.json")),readFileSync(join(b,"pack.json")));
   assert.equal(verifyPack(a).ok,true);writeFileSync(join(a,"dir/a"),"bad");assert.throws(()=>verifyPack(a));
   writeFileSync(join(b,"extra"),"bad");assert.throws(()=>verifyPack(b));assert.throws(()=>createPack(src,spec,b));
 }finally{rmSync(root,{recursive:true,force:true})}
});
test("source symlink refused",{skip:process.platform==="win32"},()=>{
 const root=mkdtempSync(join(tmpdir(),"devtools-pack-"));
 try{const src=join(root,"src");mkdirSync(src);writeFileSync(join(root,"secret"),"no");symlinkSync(join(root,"secret"),join(src,"link"));assert.throws(()=>createPack(src,{name:"kit",files:[{source:"link"}]},join(root,"out")));}finally{rmSync(root,{recursive:true,force:true})}
});
