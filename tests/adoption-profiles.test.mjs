import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {listProfiles,profileRoots,planProfile} from "../lib/adoption-profiles.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
import {auditToolLock} from "../lib/tool-lock.mjs";
const root=fileURLToPath(new URL("../",import.meta.url)),revision="a".repeat(40);
test("all adoption profiles resolve actual transitive roots and pack recipes",()=>{
 for(const p of listProfiles()){
  const plan=planProfile(root,p.id,{mode:"both",revision});
  const source=new Set(plan.files.map(f=>f.source));
  assert.ok([...p.roots,...p.reference].every(path=>source.has(path)),p.id);
  assert.equal(source.size,plan.files.length);
  assert.ok(plan.files.every(f=>f.dependencies.every(dep=>source.has(dep))),p.id);
  assert.equal(auditToolLock(root,plan.lock,{revision}).ok,true,p.id);
  assert.ok(plan.checks.length>=2);
 }
});
test("native profile stages verified pack without installing in consumer",()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-profile-"));
 try{
  const plan=planProfile(root,"independent-agents",{revision,destination:temp}),target=join(temp,"bundle");
  assert.ok(plan.files.every(f=>f.status==="missing"&&f.target.startsWith("runtime/")));
  assert.equal(createPack(root,plan.recipe,target).ok,true);
  assert.equal(verifyPack(target).files,plan.files.length);
  assert.equal(auditToolLock(root,plan.lock,{revision,destination:target}).ok,true);
 }finally{rmSync(temp,{recursive:true,force:true})}
});
test("profiles are detached; reject unknown profile/mode",()=>{
 const a=listProfiles();a[0].roots.length=0;assert.ok(listProfiles()[0].roots.length);
 assert.throws(()=>profileRoots("missing"));assert.throws(()=>profileRoots("local-ecology","invalid"));
});
