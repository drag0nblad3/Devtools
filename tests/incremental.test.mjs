import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {buildAsset} from "../lib/incremental.mjs";
const tool=resolve(fileURLToPath(new URL("..",import.meta.url)));
test("incremental cache uses content and verifies hits",()=>{
 const root=mkdtempSync(join(tmpdir(),"devtools-cache-"));
 try{
   const recipe=join(root,"recipe.json"),cache=join(root,"cache");
   const spec={assets:[{id:"a",segments:8,rings:[{y:0,rx:1,rz:1},{y:1,rx:1,rz:1}]}]};
   writeFileSync(recipe,JSON.stringify(spec));
   const job={generator:"geometry",recipe:"recipe.json"};
   const a=buildAsset(tool,root,cache,job),b=buildAsset(tool,root,cache,job);
   assert.equal(a.cache,"miss");assert.equal(b.cache,"hit");assert.equal(a.key,b.key);assert.equal(a.files,2);
   spec.assets[0].segments=12;writeFileSync(recipe,JSON.stringify(spec));
   const c=buildAsset(tool,root,cache,job);assert.equal(c.cache,"miss");assert.notEqual(c.key,a.key);
   writeFileSync(join(c.directory,"a-0-lod0.obj"),"tampered");
   assert.throws(()=>buildAsset(tool,root,cache,job),/verification failed/);
   assert.throws(()=>buildAsset(tool,root,cache,{generator:"anything",recipe:"recipe.json"}));
   assert.throws(()=>buildAsset(tool,root,cache,{generator:"geometry",recipe:"../recipe.json"}));
 }finally{rmSync(root,{recursive:true,force:true})}
});
test("failed generator does not publish entry",()=>{
 const root=mkdtempSync(join(tmpdir(),"devtools-cache-"));
 try{
   writeFileSync(join(root,"bad.json"),"{}");
   assert.throws(()=>buildAsset(tool,root,join(root,"cache"),{generator:"geometry",recipe:"bad.json"}));
 }finally{rmSync(root,{recursive:true,force:true})}
});
