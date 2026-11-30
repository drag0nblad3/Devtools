import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createToolLock,auditToolLock} from "../lib/tool-lock.mjs";
const rev="a".repeat(40);
test("tool lock detects revision, source closure and destination drift",()=>{
 const root=mkdtempSync(join(tmpdir(),"lock-source-")),dest=mkdtempSync(join(tmpdir(),"lock-dest-"));
 try{
  for(const d of [root,dest])mkdirSync(join(d,"lib"));
  writeFileSync(join(root,"lib/a.mjs"),'import "./b.mjs";');writeFileSync(join(root,"lib/b.mjs"),"export const b=1;");
  const lock=createToolLock(root,["lib/a.mjs"],rev);
  assert.equal(auditToolLock(root,lock,{revision:rev}).ok,true);
  assert.equal(auditToolLock(root,lock,{revision:"b".repeat(40)}).revisionMatches,false);
  assert.equal(auditToolLock(root,lock,{revision:rev,destination:dest}).destinationChanges.length,2);
  for(const f of ["a","b"])writeFileSync(join(dest,"lib/"+f+".mjs"),readFileSync(join(root,"lib/"+f+".mjs")));
  assert.equal(auditToolLock(root,lock,{revision:rev,destination:dest}).ok,true);
  writeFileSync(join(dest,"lib/b.mjs"),"local");assert.deepEqual(auditToolLock(root,lock,{revision:rev,destination:dest}).destinationChanges,[{path:"lib/b.mjs",status:"different"}]);
  writeFileSync(join(root,"lib/a.mjs"),'import "./c.mjs";');writeFileSync(join(root,"lib/c.mjs"),"export const c=2;");
  assert.deepEqual(auditToolLock(root,lock,{revision:rev}).sourceChanges,[{path:"lib/a.mjs",status:"changed"},{path:"lib/b.mjs",status:"removed"},{path:"lib/c.mjs",status:"added"}]);
  lock.state.revision="c".repeat(40);assert.throws(()=>auditToolLock(root,lock,{revision:rev}));
 }finally{rmSync(root,{recursive:true,force:true});rmSync(dest,{recursive:true,force:true})}
});
