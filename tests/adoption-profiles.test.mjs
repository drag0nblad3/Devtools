import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {mkdtempSync,rmSync,mkdirSync,copyFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {listProfiles,profileRoots,planProfile} from "../lib/adoption-profiles.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
import {auditToolLock} from "../lib/tool-lock.mjs";
const childEnv={...process.env};delete childEnv.NODE_TEST_CONTEXT;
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

test("portable workshop authoring profile stages and executes an isolated editor session",()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-workshop-profile-"));
 try{
  const plan=planProfile(root,"workshop-authoring",{mode:"reference",revision}),target=join(temp,"bundle");
  assert.equal(plan.files.length,34);
  assert.ok(plan.files.every(f=>f.target.startsWith("lib/")));
  for(const dependency of ["lib/campaign-branches.mjs","lib/heightfield-chunk-mesh.mjs","lib/map-worker.mjs"])assert.ok(plan.files.some(f=>f.source===dependency),dependency);
  assert.equal(createPack(root,plan.recipe,target).ok,true);
  assert.equal(verifyPack(target).files,34);
  assert.equal(auditToolLock(root,plan.lock,{revision,destination:target}).ok,true);
  // Keep the verified pack itself immutable; fixture and sibling lib copies
  // form a disposable consumer layout with no dependency on the lab.
  const consumer=join(temp,"consumer");mkdirSync(join(consumer,"lib"),{recursive:true});mkdirSync(join(consumer,"examples"));mkdirSync(join(consumer,"tests"));
  for(const f of plan.files)copyFileSync(join(target,f.target),join(consumer,f.target));
  copyFileSync(join(root,"examples/workshop-authoring-session.mjs"),join(consumer,"examples/workshop-authoring-session.mjs"));
  copyFileSync(join(root,"tests/workshop-editor-integration.test.mjs"),join(consumer,"tests/workshop-editor-integration.test.mjs"));
  for(const path of ["examples/workshop-terrain-rebuild.mjs","examples/workshop-terrain-workers.mjs","tests/workshop-terrain-rebuild.test.mjs","tests/workshop-terrain-workers.test.mjs","tests/workshop-terrain-persistence.test.mjs","tests/workshop-terrain-streaming.test.mjs","examples/workshop-procedural-terrain.mjs","tests/workshop-procedural-terrain.test.mjs"])copyFileSync(join(root,path),join(consumer,path));
  const result=spawnSync(process.execPath,["--test","--test-reporter=tap","tests/workshop-editor-integration.test.mjs","tests/workshop-terrain-rebuild.test.mjs","tests/workshop-terrain-workers.test.mjs","tests/workshop-terrain-persistence.test.mjs","tests/workshop-terrain-streaming.test.mjs","tests/workshop-procedural-terrain.test.mjs"],{cwd:consumer,env:childEnv,encoding:"utf8",timeout:60000,maxBuffer:1024*1024});
  assert.equal(result.status,0,(result.error?.message??"")+"\n"+result.stdout+"\n"+result.stderr);
  assert.match(result.stdout,/# pass 29\b/);
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test("living landscape reference bundle runs independently with region I/O and worker tests",()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-living-landscape-"));
 try{
  const plan=planProfile(root,"local-ecology",{mode:"reference",revision}),target=join(temp,"bundle"),consumer=join(temp,"consumer");
  assert.equal(createPack(root,plan.recipe,target).ok,true);assert.equal(verifyPack(target).files,plan.files.length);
  assert.equal(auditToolLock(root,plan.lock,{revision,destination:target}).ok,true);
  for(const dir of ["lib","examples","tests"])mkdirSync(join(consumer,dir),{recursive:true});
  for(const f of plan.files)copyFileSync(join(target,f.target),join(consumer,f.target));
  for(const p of ["examples/living-landscape.mjs","tests/living-landscape.test.mjs","tests/terrain-region-io.test.mjs","tests/ecosystem-complexity.test.mjs","tests/living-landscape-complex.test.mjs","tests/ecosystem-individual-traits.test.mjs","tests/region-generation-store.test.mjs","examples/regional-ecology.mjs","tests/regional-ecology.test.mjs","examples/biome-mosaic.mjs","tests/ecosystem-biomes.test.mjs","examples/terrain-ecology-world.mjs","tests/ecosystem-terrain-world.test.mjs","examples/managed-ecology.mjs","tests/ecosystem-managed.test.mjs","tests/ecosystem-region-clock.test.mjs","tests/ecosystem-region-save.test.mjs"])copyFileSync(join(root,p),join(consumer,p));
  const result=spawnSync(process.execPath,["--test","--test-reporter=tap","tests/living-landscape.test.mjs","tests/terrain-region-io.test.mjs","tests/ecosystem-complexity.test.mjs","tests/living-landscape-complex.test.mjs","tests/ecosystem-individual-traits.test.mjs","tests/region-generation-store.test.mjs","tests/regional-ecology.test.mjs","tests/ecosystem-biomes.test.mjs","tests/ecosystem-terrain-world.test.mjs","tests/ecosystem-managed.test.mjs","tests/ecosystem-region-clock.test.mjs","tests/ecosystem-region-save.test.mjs"],{cwd:consumer,env:childEnv,encoding:"utf8",timeout:120000,maxBuffer:1024*1024});
  assert.equal(result.status,0,(result.error?.message??"")+"\n"+result.stdout+"\n"+result.stderr);
  assert.match(result.stdout,/# pass 56\b/);
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test("production and presentation utilities execute from isolated verified profile union",()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-production-"));
 try{
  const consumer=join(temp,"consumer");for(const dir of ["lib","tests"])mkdirSync(join(consumer,dir),{recursive:true});
  for(const id of ["gameplay-foundations","player-presentation","runtime-services","runtime-diagnostics"]){
   const plan=planProfile(root,id,{mode:"reference",revision}),target=join(temp,id);
   assert.equal(createPack(root,plan.recipe,target).ok,true);assert.equal(verifyPack(target).files,plan.files.length);
   assert.equal(auditToolLock(root,plan.lock,{revision,destination:target}).ok,true);
   for(const f of plan.files)copyFileSync(join(target,f.target),join(consumer,f.target));
  }
  for(const p of ["tests/production-utilities.test.mjs","tests/production-presentation.test.mjs","tests/production-interaction.test.mjs","tests/combat-presentation.test.mjs"])copyFileSync(join(root,p),join(consumer,p));
  const result=spawnSync(process.execPath,["--test","--test-reporter=tap","tests/production-utilities.test.mjs","tests/production-presentation.test.mjs","tests/production-interaction.test.mjs","tests/combat-presentation.test.mjs"],{cwd:consumer,env:childEnv,encoding:"utf8",timeout:60000,maxBuffer:1024*1024});
  assert.equal(result.status,0,(result.error?.message??"")+"\n"+result.stdout+"\n"+result.stderr);assert.match(result.stdout,/# pass 32\b/);
 }finally{rmSync(temp,{recursive:true,force:true})}
});
