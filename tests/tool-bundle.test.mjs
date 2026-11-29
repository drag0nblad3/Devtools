import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {planToolBundle,literalDependencies} from "../lib/tool-bundle.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
test("actual AI and worker tools resolve transitive local dependencies",()=>{
 const r=planToolBundle(root,["lib/local-agent.mjs","lib/parallel-map.mjs","godot-lab/runtime/local_agent.gd"]);
 const paths=r.files.map(f=>f.source);
 for(const p of ["lib/decision.mjs","lib/simulation.mjs","lib/checkpoint.mjs","lib/map-worker.mjs","lib/pathfinding.mjs","godot-lab/runtime/fact_planner.gd","godot-lab/runtime/utility_ai.gd"])assert.ok(paths.includes(p),p);
 assert.equal(r.files.find(f=>f.source==="godot-lab/runtime/fact_planner.gd").target,"runtime/fact_planner.gd");assert.equal(new Set(paths).size,paths.length);
});
test("destination drift inspection is read-only",()=>{
 const dest=mkdtempSync(join(tmpdir(),"tool-audit-"));
 try{
  const r=planToolBundle(root,["lib/parallel-map.mjs"],{destination:dest});
  assert.ok(r.files.every(f=>f.status==="missing"));
  const first=r.files[0];mkdirSync(dirname(join(dest,first.target)),{recursive:true});writeFileSync(join(dest,first.target),readFileSync(join(root,first.source)));
  assert.equal(planToolBundle(root,["lib/parallel-map.mjs"],{destination:dest}).files[0].status,"identical");
  writeFileSync(join(dest,first.target),"local modifications");
  assert.equal(planToolBundle(root,["lib/parallel-map.mjs"],{destination:dest}).files[0].status,"different");assert.equal(readFileSync(join(dest,first.target),"utf8"),"local modifications");
 }finally{rmSync(dest,{recursive:true,force:true})}
});
test("unsafe paths and symlink destination are rejected",()=>{
 assert.throws(()=>planToolBundle(root,["../outside.mjs"]));
 assert.throws(()=>literalDependencies("lib/a.mjs","import '../outside.mjs'"));
 const dest=mkdtempSync(join(tmpdir(),"tool-audit-"));
 try{symlinkSync(join(root,"lib"),join(dest,"lib"));assert.throws(()=>planToolBundle(root,["lib/parallel-map.mjs"],{destination:dest}))}finally{rmSync(dest,{recursive:true,force:true})}
});
